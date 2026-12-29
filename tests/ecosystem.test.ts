import assert from 'node:assert/strict';
import test from 'node:test';
import { MENTOR_MODE_DEFINITIONS } from '../server/aiMentor.ts';
import {
  createCommunityPost,
  deleteCommunityPost,
  getPublicSocIncidents,
  listCommunityPosts,
  replyToCommunityPost,
  verifySocQuestion,
} from '../server/ecosystemData.ts';

test('SOC Command Centre strips server answer hashes and verifies verdicts safely', () => {
  const incidents = getPublicSocIncidents();
  assert.equal(incidents.length, 3);
  assert.equal(JSON.stringify(incidents).includes('acceptedHashes'), false);

  const wrong = verifySocQuestion('inc-ssh-exfil', 'inc1-ip', '10.0.0.1');
  assert.equal(wrong.found, true);
  assert.equal(wrong.correct, false);
  assert.equal(wrong.points, 0);

  const right = verifySocQuestion('inc-ssh-exfil', 'inc1-ip', '192.0.2.77');
  assert.equal(right.found, true);
  assert.equal(right.correct, true);
  assert.equal(right.points, 100);
});

test('AI Mentor defines all 6 required learning modes', () => {
  const keys = Object.keys(MENTOR_MODE_DEFINITIONS);
  assert.equal(keys.length, 6);
  for (const required of [
    'beginner_tutor',
    'technical_mentor',
    'lab_assistant',
    'interview_coach',
    'research_assistant',
    'soc_analyst',
  ]) {
    assert.ok(keys.includes(required));
  }
});

test('Community posts support creation, reply, and ownership-enforced deletion', () => {
  const initialCount = listCommunityPosts().length;
  const created = createCommunityPost('alice-uid', 'Alice', 'Linux', 'Testing chmod', 'How does 0600 differ from 0700?');
  assert.equal(listCommunityPosts().length, initialCount + 1);

  const reply = replyToCommunityPost(created.id, 'bob-uid', 'Bob', '0700 adds owner execute/search permission.');
  assert.ok(reply);

  // Non-author non-admin cannot delete
  const denied = deleteCommunityPost(created.id, 'bob-uid', false);
  assert.equal(denied.ok, false);
  assert.equal(denied.status, 403);

  // Author can delete
  const deleted = deleteCommunityPost(created.id, 'alice-uid', false);
  assert.equal(deleted.ok, true);
  assert.equal(listCommunityPosts().length, initialCount);
});
