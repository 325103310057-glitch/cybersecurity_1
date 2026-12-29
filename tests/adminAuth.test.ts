import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  AUTHORIZED_ADMIN_EMAILS,
  evaluateAdminAccess,
  isAuthorizedAdminEmailAddress,
  isAuthorizedAdminToken,
  resolveRoleFromToken,
} from '../server/adminAuth.ts';

function collectFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFiles(full));
    } else if (/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

test('1. allowlist contains strictly the two authorized administrator emails', () => {
  assert.equal(AUTHORIZED_ADMIN_EMAILS.length, 2);
  assert.deepEqual([...AUTHORIZED_ADMIN_EMAILS], [
    '325103310057@gvpce.ac.in',
    'dheerajchukka886@gmail.com',
  ]);
  assert.equal(Object.isFrozen(AUTHORIZED_ADMIN_EMAILS), true);
});

test('2. first authorized admin email is accepted case-insensitively when verified', () => {
  const token = {
    uid: 'uid-admin-1',
    email: '325103310057@GVPCE.AC.IN',
    email_verified: true,
  };
  assert.equal(isAuthorizedAdminToken(token), true);
  assert.equal(resolveRoleFromToken(token), 'super_admin');
  assert.deepEqual(evaluateAdminAccess(token), {
    allowed: true,
    status: 200,
    role: 'super_admin',
  });
});

test('3. second authorized admin email is accepted case-insensitively when verified', () => {
  const token = {
    uid: 'uid-admin-2',
    email: '  DheerajChukka886@GMAIL.COM  ',
    email_verified: true,
  };
  assert.equal(isAuthorizedAdminToken(token), true);
  assert.equal(resolveRoleFromToken(token), 'super_admin');
  assert.deepEqual(evaluateAdminAccess(token), {
    allowed: true,
    status: 200,
    role: 'super_admin',
  });
});

test('4. unverified email matching allowlist is strictly denied with 403 and student role', () => {
  for (const email of AUTHORIZED_ADMIN_EMAILS) {
    const token = {
      uid: 'uid-unverified',
      email,
      email_verified: false,
    };
    assert.equal(isAuthorizedAdminToken(token), false);
    assert.equal(resolveRoleFromToken(token), 'student');
    const decision = evaluateAdminAccess(token);
    assert.equal(decision.allowed, false);
    assert.equal(decision.status, 403);
    assert.equal(decision.role, 'student');
  }
});

test('5. arbitrary verified Google or email accounts always receive student role and 403', () => {
  const nonAdmins = [
    'student@gvpce.ac.in',
    'admin@obsidian.academy',
    '325103310057@gvpce.ac.in.evil.com',
    'dheerajchukka886+alias@gmail.com',
    'superadmin@gmail.com',
  ];
  for (const email of nonAdmins) {
    assert.equal(isAuthorizedAdminEmailAddress(email), false);
    const token = { uid: 'uid-student', email, email_verified: true };
    assert.equal(isAuthorizedAdminToken(token), false);
    assert.equal(resolveRoleFromToken(token), 'student');
    const decision = evaluateAdminAccess(token);
    assert.equal(decision.allowed, false);
    assert.equal(decision.status, 403);
    assert.equal(decision.role, 'student');
  }
});

test('6. unauthenticated or missing UID requests are rejected with 401', () => {
  assert.equal(evaluateAdminAccess(null).status, 401);
  assert.equal(evaluateAdminAccess(undefined).status, 401);
  assert.equal(evaluateAdminAccess({ email: '325103310057@gvpce.ac.in', email_verified: true }).status, 401);
});

test('7. firestore.rules enforces exact two-admin allowlist, blocks /admins writes, and permits downgrade only to student', () => {
  const rules = fs.readFileSync('firestore.rules', 'utf8');
  assert.match(rules, /function isAuthorizedAdminEmail\(\)/);
  assert.match(rules, /function isAdmin\(\)\s*\{\s*return isAuthorizedAdminEmail\(\);\s*\}/);
  assert.match(rules, /function isSuperAdmin\(\)\s*\{\s*return isAuthorizedAdminEmail\(\);\s*\}/);
  assert.match(rules, /function isInstructorOrAdmin\(\)\s*\{\s*return isAuthorizedAdminEmail\(\);\s*\}/);
  assert.match(rules, /match \/admins\/\{userId\}[\s\S]*?allow create, update: if false;/);
  assert.match(rules, /!isAuthorizedAdminEmail\(\) &&[\s\S]*?existing\(\)\.role != 'student' &&[\s\S]*?incoming\(\)\.role == 'student'/);
  assert.match(rules, /\(isAuthorizedAdminEmail\(\) && incoming\(\)\.role == 'super_admin'\) \|\|/);
  assert.match(rules, /\(!isAuthorizedAdminEmail\(\) && incoming\(\)\.role == 'student'\)/);
});

test('8. frontend src/ contains zero hardcoded admin email addresses and server protects all admin APIs', () => {
  const srcFiles = collectFiles('src');
  assert.ok(srcFiles.length > 0);
  for (const file of srcFiles) {
    const content = fs.readFileSync(file, 'utf8').toLowerCase();
    assert.equal(
      content.includes('325103310057@gvpce.ac.in'),
      false,
      `Hardcoded admin email found in frontend file: ${file}`
    );
    assert.equal(
      content.includes('dheerajchukka886@gmail.com'),
      false,
      `Hardcoded admin email found in frontend file: ${file}`
    );
  }

  const serverCode = fs.readFileSync('server.ts', 'utf8');
  assert.match(serverCode, /app\.get\('\/api\/admin\/overview',\s*requireAdminAuth/);
  assert.match(serverCode, /app\.get\('\/api\/admin\/settings',\s*requireAdminAuth/);
  assert.match(serverCode, /app\.post\('\/api\/admin\/users\/reconcile',\s*requireAdminAuth/);
  assert.match(serverCode, /'\/api\/youtube\/oembed',\s*requireAdminAuth/);

  const appCode = fs.readFileSync('src/App.tsx', 'utf8');
  assert.match(appCode, /function RequireAdmin/);
  assert.match(appCode, /if \(!isAdmin\) return <Navigate to="\/dashboard" replace \/>;/);
  assert.match(appCode, /<Route path="settings" element=\{<AdminSettingsPage \/>\} \/>/);
});
