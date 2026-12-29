import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { getPublicCyberLabs } from '../server/cyberLabsCatalog.ts';
import {
  createLabSession,
  getBackendStatus,
  getSession,
  listUserSessions,
  listWorkspaceFiles,
  readWorkspaceFileForDownload,
  resetLabSession,
  resolveSafeWorkspacePath,
  spawnShellForSession,
  terminateLabSession,
  validateLabTask,
  writeShellInput,
} from '../server/cyberLabsEngine.ts';

test('public Cyber Labs catalog strips server-only validation rules and seeded contents', () => {
  const catalog = getPublicCyberLabs();
  assert.ok(catalog.length >= 13, 'Expected full Linux L1-L7 + cybersecurity tracks');
  const serialized = JSON.stringify(catalog);
  assert.equal(serialized.includes('acceptedHashes'), false);
  assert.equal(serialized.includes('mustContain'), false);
  assert.equal(serialized.includes('DRQ{linux_orientation_verified_01}'), false);
  assert.equal(serialized.includes('DRQ{forensics_chain_preserved_07}'), false);

  const linuxLevels = catalog.filter((l) => l.linuxLevel !== undefined);
  assert.equal(linuxLevels.length, 7, 'Expected exactly 7 Linux Academy levels');
});

test('backend status reports honest real execution environment', async () => {
  const status = await getBackendStatus();
  assert.ok(status.mode === 'local_sandbox' || status.mode === 'docker_runner');
  assert.equal(status.bashAvailable, true);
  assert.equal(status.pythonAvailable, true);
  assert.ok(status.transparencyNotice.length > 20);
});

test('path traversal and symlink escapes are strictly blocked', async () => {
  const created = await createLabSession('user-sec-test', 'sec@example.com', 'linux-l1-fundamentals');
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const session = getSession(created.session.sessionId);
  assert.ok(session);

  assert.equal(resolveSafeWorkspacePath(session.workspaceDir, '../../etc/passwd'), null);
  assert.equal(resolveSafeWorkspacePath(session.workspaceDir, '/etc/passwd'), null);
  assert.equal(resolveSafeWorkspacePath(session.workspaceDir, 'recon/../../secret'), null);

  const badDownload = readWorkspaceFileForDownload(session, '../../etc/passwd');
  assert.equal(badDownload.ok, false);
  if (!badDownload.ok) {
    assert.equal(badDownload.status, 400);
  }

  terminateLabSession(created.session.sessionId, 'user-sec-test', 'sec@example.com');
});

test('real isolated workspace validation fails before task execution and passes after', async () => {
  const created = await createLabSession('user-val-test', 'val@example.com', 'linux-l3-permissions');
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const session = getSession(created.session.sessionId);
  assert.ok(session);

  // Before chmod 600, validation MUST fail
  const before = await validateLabTask(session, 'lnx3-env');
  assert.equal(before.ok, true);
  if (before.ok) {
    assert.equal(before.result.passed, false);
    assert.equal(before.result.pointsAwarded, 0);
  }

  // Apply real permission fix inside isolated workspace
  fs.chmodSync(path.join(session.workspaceDir, 'vault/api_secret.env'), 0o600);
  const after = await validateLabTask(session, 'lnx3-env');
  assert.equal(after.ok, true);
  if (after.ok) {
    assert.equal(after.result.passed, true);
    assert.equal(after.result.pointsAwarded, 100);
  }

  // Reset wipes changes back to original insecure seeded permission
  const reset = resetLabSession(session, 'user-val-test', 'val@example.com');
  assert.ok(reset);
  assert.equal(reset.completedTaskIds.length, 0);
  const afterReset = await validateLabTask(session, 'lnx3-env');
  assert.equal(afterReset.ok && afterReset.result.passed, false);

  terminateLabSession(created.session.sessionId, 'user-val-test', 'val@example.com');
  assert.equal(getSession(created.session.sessionId), undefined);
});

test('real Python script execution validation works in isolated workspace', async () => {
  const created = await createLabSession('user-py-test', 'py@example.com', 'python-soc-parser');
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const session = getSession(created.session.sessionId);
  assert.ok(session);

  const script = [
    'import json, re',
    'from collections import Counter',
    't = open("data/proxy.log").read()',
    'c = Counter(re.findall(r"\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b", t))',
    'ip, n = c.most_common(1)[0]',
    'print(json.dumps({"top_ip": ip, "count": n, "scanner": "sqlmap"}))',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(session.workspaceDir, 'analyze.py'), script, 'utf8');

  const res = await validateLabTask(session, 'py1-script');
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.result.passed, true);
    assert.equal(res.result.pointsAwarded, 200);
  }

  terminateLabSession(created.session.sessionId, 'user-py-test', 'py@example.com');
});

test('cross-user session listing is isolated and real PTY bridge executes commands', async () => {
  const a = await createLabSession('user-alpha', 'alpha@example.com', 'linux-l1-fundamentals');
  assert.equal(a.ok, true);
  if (!a.ok) return;

  assert.equal(listUserSessions('user-alpha').length, 1);
  assert.equal(listUserSessions('user-beta').length, 0);

  const session = getSession(a.session.sessionId)!;
  let captured = '';

  const shell = spawnShellForSession(
    session,
    'test-tab',
    80,
    24,
    (b64) => {
      captured += Buffer.from(b64, 'base64').toString('utf8');
    },
    () => {}
  );

  // Execute real mkdir & echo inside the live PTY bash shell
  await new Promise((r) => setTimeout(r, 350));
  writeShellInput(shell, 'mkdir -p recon && echo "PTY_OK_DRAQENOR" > recon/pty_check.txt && cat recon/pty_check.txt\n');
  await new Promise((r) => setTimeout(r, 600));

  assert.ok(captured.includes('PTY_OK_DRAQENOR'), `Expected PTY output to echo marker, got: ${captured.slice(-200)}`);
  const files = listWorkspaceFiles(session);
  assert.ok(files.some((f) => f.path === 'recon/pty_check.txt'));

  // Validate real directory task created via live PTY shell
  const val = await validateLabTask(session, 'lnx1-dir');
  assert.equal(val.ok && val.result.passed, true);

  terminateLabSession(a.session.sessionId, 'user-alpha', 'alpha@example.com');
});
