import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

test('firestore.rules enforces default-deny and contains no blanket allow read, write: if true', () => {
  const rules = fs.readFileSync('firestore.rules', 'utf8');
  assert.match(rules, /allow read, write: if false;/);
  assert.equal(/allow\s+read,\s*write:\s*if\s+true\s*;/.test(rules), false);
  assert.match(rules, /email_verified == true/);
  assert.match(rules, /isValidId\(/);
  assert.match(rules, /request\.time/);
});

test('storage.rules enforces default-deny and path-scoped size limits', () => {
  const rules = fs.readFileSync('storage.rules', 'utf8');
  assert.match(rules, /allow read, write: if false;/);
  assert.match(rules, /request\.resource\.size/);
  assert.match(rules, /users\/\{userId\}\/profile/);
});

test('.env.example exposes no private credentials with VITE_ prefix', () => {
  const envExample = fs.readFileSync('.env.example', 'utf8');
  assert.equal(/^VITE_.*SERVICE_ACCOUNT/m.test(envExample), false);
  assert.equal(/^VITE_.*PRIVATE_KEY/m.test(envExample), false);
});

test('YouTube Learning Hub preserves all 22 official verified educator channels', () => {
  const yt = fs.readFileSync('src/data/youtube.ts', 'utf8');
  const required = [
    'Professor Messer',
    'PowerCert Animated Videos',
    'NetworkChuck',
    'David Bombal',
    'The Cyber Mentor',
    'John Hammond',
    'HackerSploit',
    'NahamSec',
    'LiveOverflow',
    'IppSec',
    'freeCodeCamp.org',
    'Traversy Media',
    'PortSwigger',
    'OWASP Foundation',
    'Rana Khalil',
    'CyberDefenders',
    'Simply Cyber',
    'Security Onion',
    'Microsoft Security',
    'AWS',
    'Google Cloud Tech',
    'TechWorld with Nana',
  ];
  for (const ch of required) {
    assert.ok(yt.includes(ch), `Missing required YouTube channel: ${ch}`);
  }
});

test('firestore.rules protects youtubeVideos and videoProgress collections', () => {
  const rules = fs.readFileSync('firestore.rules', 'utf8');
  assert.match(rules, /match \/youtubeVideos\/\{videoId\}/);
  assert.match(rules, /match \/videoProgress\/\{progressId\}/);
  assert.match(rules, /isValidYouTubeVideo\(/);
  assert.match(rules, /isValidVideoProgress\(/);
});

test('VERIFIED_YOUTUBE_VIDEOS contain only valid 11-character YouTube IDs and cover all 16 categories', async () => {
  const { VERIFIED_YOUTUBE_VIDEOS, VIDEO_CATEGORIES, extractYouTubeVideoId } = await import(
    '../src/data/videos.ts'
  );
  assert.equal(VIDEO_CATEGORIES.length, 16);
  assert.ok(VERIFIED_YOUTUBE_VIDEOS.length >= 15);
  for (const vid of VERIFIED_YOUTUBE_VIDEOS) {
    assert.match(vid.youtubeId, /^[a-zA-Z0-9_-]{11}$/, `Invalid ID for ${vid.title}`);
    assert.ok(vid.title.length >= 4);
    assert.equal(vid.verified, true);
  }
  assert.equal(extractYouTubeVideoId('https://www.youtube.com/watch?v=SBcDGb9l6yo'), 'SBcDGb9l6yo');
  assert.equal(extractYouTubeVideoId('https://youtu.be/mpQZVYPuDGU?si=abc'), 'mpQZVYPuDGU');
  assert.equal(extractYouTubeVideoId('https://www.youtube-nocookie.com/embed/1nJgupaUPEQ'), '1nJgupaUPEQ');
  assert.equal(extractYouTubeVideoId('https://evil.example.com/watch?v=SBcDGb9l6yo'), null);
  assert.equal(extractYouTubeVideoId('not-a-valid-id'), null);
});

test('users/{uid} rules enforce owner-only creation, protect privileged fields, and guard null resource gets', () => {
  const rules = fs.readFileSync('firestore.rules', 'utf8');
  assert.match(rules, /'325103310057@gvpce\.ac\.in'/);
  assert.match(rules, /'dheerajchukka886@gmail\.com'/);
  assert.match(rules, /request\.auth\.token\.email\.lower\(\) in \[/);
  assert.match(rules, /incoming\(\)\.uid == request\.auth\.uid/);
  assert.match(rules, /incoming\(\)\.role == existing\(\)\.role/);
  assert.match(rules, /incoming\(\)\.suspended == existing\(\)\.suspended/);
  assert.match(rules, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
  assert.match(
    rules,
    /affectedKeys\(\)\.hasOnly\(\['displayName', 'photoURL', 'bio', 'specialization', 'emailVerified', 'notificationsEnabled', 'updatedAt'\]\)/
  );
  // Owner-scoped collections must tolerate non-existent single-doc getDoc checks
  for (const col of ['enrollments', 'lessonProgress', 'bookmarks', 'labProgress', 'videoProgress', 'notifications']) {
    const colBlock = rules.slice(rules.indexOf(`match /${col}/`));
    assert.match(
      colBlock.slice(0, 260),
      /resource == null \|\| resource\.data\.userId == request\.auth\.uid/,
      `Collection ${col} allow get must guard against resource == null`
    );
  }
});

test('AuthContext deduplicates concurrent profile syncs using runTransaction and never dumps raw permission JSON', () => {
  const authCtx = fs.readFileSync('src/contexts/AuthContext.tsx', 'utf8');
  assert.match(authCtx, /inFlightProfileSyncs/);
  assert.match(authCtx, /runTransaction\(/);
  assert.match(authCtx, /formatFirestoreError/);
  assert.match(authCtx, /getIdToken\(\)/);

  const fb = fs.readFileSync('src/lib/firebase.ts', 'utf8');
  assert.match(fb, /export function formatFirestoreError\(/);
});


