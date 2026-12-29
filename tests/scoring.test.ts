import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getPublicChallenges,
  getPublicExams,
  scoreExamSubmission,
  verifyChallengeAnswer,
} from '../server/scoring.ts';

test('public exams strictly strip answer keys and explanations', () => {
  const exams = getPublicExams();
  assert.ok(exams.length >= 3);
  for (const exam of exams) {
    for (const q of exam.questions) {
      assert.equal('correctOptions' in q, false);
      assert.equal('explanation' in q, false);
    }
  }
});

test('public challenges strictly strip answer hashes', () => {
  const challenges = getPublicChallenges();
  assert.ok(challenges.length >= 6);
  for (const ch of challenges) {
    assert.equal('answerHash' in ch, false);
  }
});

test('server-side exam scoring applies positive marks, negative marking, and unanswered handling', () => {
  const perfect = scoreExamSubmission('exam-cyber-foundations', {
    'cf-1': ['b'],
    'cf-2': ['b'],
    'cf-3': ['true'],
    'cf-4': ['b', 'c'],
    'cf-5': ['b'],
    'cf-6': ['b'],
  });
  assert.ok(perfect);
  assert.equal(perfect.percentage, 100);
  assert.equal(perfect.passed, true);
  assert.equal(perfect.incorrectCount, 0);

  const mixed = scoreExamSubmission('exam-cyber-foundations', {
    'cf-1': ['b'], // +2
    'cf-2': ['a'], // -0.25
    'cf-3': [],    // unanswered (0)
  });
  assert.ok(mixed);
  assert.equal(mixed.correctCount, 1);
  assert.equal(mixed.incorrectCount, 1);
  assert.equal(mixed.unansweredCount, 4);
  assert.equal(mixed.score, 1.75);
  assert.equal(mixed.passed, false);
});

test('timing-safe challenge verification accepts valid answers and rejects wrong answers', () => {
  const ok = verifyChallengeAnswer(
    'chal-base64-beacon',
    'OBSIDIAN{base64_is_encoding_not_encryption}'
  );
  assert.equal(ok.found, true);
  assert.equal(ok.correct, true);
  assert.equal(ok.points, 100);

  const bad = verifyChallengeAnswer('chal-base64-beacon', 'OBSIDIAN{wrong}');
  assert.equal(bad.found, true);
  assert.equal(bad.correct, false);
  assert.equal(bad.points, 0);
});
