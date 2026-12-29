import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateCourseEligibility,
  getCertificateStats,
  issueCertificateIfEligible,
  reissueCertificate,
  revokeCertificate,
  verifyCertificatePublicly,
  verifyCertificateSignature,
} from '../server/certificationEngine.ts';
import {
  buildLabDownloadArtifact,
  getPublicPacketTracerLabs,
  getPublicPtAssessments,
  getUserPtSummary,
  gradePtAssessment,
  processPacketTracerSubmission,
  PT_CURRICULUM_LEVELS,
} from '../server/packetTracerData.ts';

test('certificates enforce completion requirements and sign validly with HMAC-SHA256', () => {
  // Incomplete student must be rejected
  const incomplete = issueCertificateIfEligible('course-linux-networking', {
    userId: 'user-cert-incomplete',
    studentName: 'Test Incomplete',
    lessonPercentByCourse: { 'course-linux-networking': 40 },
    completedLabIds: [],
    completedPacketTracerLabIds: [],
    submittedPacketTracerLabIds: [],
    bestExamScorePercentByExamId: {},
  });
  assert.equal(incomplete.issued, false);
  assert.equal(incomplete.certificate, null);
  assert.ok((incomplete.eligibility?.missingReasons.length || 0) >= 2);

  // Fully qualified student triggers automatic issuance
  const issued = issueCertificateIfEligible('course-linux-networking', {
    userId: 'user-cert-complete',
    studentName: 'Aarav Sharma',
    lessonPercentByCourse: { 'course-linux-networking': 100 },
    completedLabIds: ['linux-l1', 'linux-l2'],
    completedPacketTracerLabIds: [],
    submittedPacketTracerLabIds: [],
    bestExamScorePercentByExamId: { 'exam-foundations': 88 },
  });
  assert.equal(issued.issued, true);
  assert.ok(issued.certificate);
  assert.match(issued.certificate!.certificateCode, /^DRQ-/);
  assert.equal(verifyCertificateSignature(issued.certificate!), true);

  // Duplicate issuance returns existing certificate
  const duplicate = issueCertificateIfEligible('course-linux-networking', {
    userId: 'user-cert-complete',
    studentName: 'Aarav Sharma',
    lessonPercentByCourse: { 'course-linux-networking': 100 },
    completedLabIds: ['linux-l1', 'linux-l2'],
    completedPacketTracerLabIds: [],
    submittedPacketTracerLabIds: [],
    bestExamScorePercentByExamId: { 'exam-foundations': 88 },
  });
  assert.equal(duplicate.issued, false);
  assert.equal(duplicate.alreadyIssued, true);

  // Tampered signature must fail verification
  const tampered = { ...issued.certificate!, studentName: 'Forged Name' };
  assert.equal(verifyCertificateSignature(tampered), false);

  // Public verification returns valid + honest disclaimer
  const pub = verifyCertificatePublicly(issued.certificate!.certificateCode);
  assert.equal(pub.found, true);
  assert.equal(pub.valid, true);
  assert.equal(pub.status, 'valid');
  assert.match(pub.disclaimer || '', /not a Cisco/i);

  // Revocation & reissue lifecycle
  const reissued = reissueCertificate(
    issued.certificate!.certificateCode,
    { studentName: 'Aarav K. Sharma' },
    'admin-uid',
    '325103310057@gvpce.ac.in'
  );
  assert.ok(reissued);
  assert.notEqual(reissued!.certificateCode, issued.certificate!.certificateCode);

  const oldVerify = verifyCertificatePublicly(issued.certificate!.certificateCode);
  assert.equal(oldVerify.status, 'revoked');
  assert.equal(oldVerify.valid, false);

  const newVerify = verifyCertificatePublicly(reissued!.certificateCode);
  assert.equal(newVerify.status, 'valid');
  assert.equal(newVerify.valid, true);
  assert.equal(newVerify.studentName, 'Aarav K. Sharma');

  const revoked = revokeCertificate(reissued!.certificateCode, 'Audit correction test', 'admin-uid');
  assert.equal(revoked?.status, 'revoked');
  assert.ok(getCertificateStats().revokedCount >= 2);
});

test('Cisco Packet Tracer provides 8 curriculum levels, 15 practical labs, and real downloadable artifacts', () => {
  assert.equal(PT_CURRICULUM_LEVELS.length, 8);
  const labs = getPublicPacketTracerLabs();
  assert.equal(labs.length, 15);
  assert.equal(labs[0].code, 'LAB 001');
  assert.equal(labs[14].code, 'LAB 015');

  const manual = buildLabDownloadArtifact('pt-lab-004', 'manual');
  const cfg = buildLabDownloadArtifact('pt-lab-004', 'config');
  const topo = buildLabDownloadArtifact('pt-lab-004', 'topology');
  assert.ok(manual?.content.includes('netacad.com'));
  assert.ok(cfg?.content.includes('vlan 10'));
  assert.ok(topo?.content.includes('draqenor-packet-tracer-topology-spec-v1'));
});

test('Packet Tracer submissions validate file types safely, check IOS configs, and link to certificates', () => {
  const uid = 'pt-test-student-1';

  // Reject unsafe extension
  const bad = processPacketTracerSubmission({
    userId: uid,
    studentName: 'PT Student',
    labId: 'pt-lab-001',
    originalFileName: 'exploit.exe',
    contentBase64: Buffer.from('MZ').toString('base64'),
  });
  assert.equal(bad.ok, false);
  assert.equal(bad.status, 400);

  // Honest binary .pkt handling -> pending_instructor_review
  const pkt = processPacketTracerSubmission({
    userId: uid,
    studentName: 'PT Student',
    labId: 'pt-lab-001',
    originalFileName: '../../evil/LAB001.pkt',
    contentBase64: Buffer.from('SYNTHETIC_PKT_TEST_BYTES').toString('base64'),
  });
  assert.equal(pkt.ok, true);
  assert.equal(pkt.submission?.status, 'pending_instructor_review');
  assert.equal(pkt.submission?.originalFileName, 'LAB001.pkt');

  // Automated Cisco IOS config check for required certification labs
  const configs: Record<string, string> = {
    'pt-lab-001': 'hostname SW1\ninterface Vlan1\n ip address 192.168.10.2 255.255.255.0',
    'pt-lab-004': 'vlan 10\nvlan 20\nvlan 30\nswitchport access vlan 10',
    'pt-lab-007': 'ip route 192.168.3.0 255.255.255.0 10.0.12.2',
    'pt-lab-010': 'ip access-list extended PROTECT_DMZ\nip access-group PROTECT_DMZ in',
  };
  for (const [labId, cfg] of Object.entries(configs)) {
    const res = processPacketTracerSubmission({
      userId: uid,
      studentName: 'PT Student',
      labId,
      originalFileName: `${labId}.cfg`,
      contentBase64: Buffer.from(cfg).toString('base64'),
    });
    assert.equal(res.ok, true);
    assert.equal(res.submission?.status, 'auto_checked_pass');
    assert.equal(res.submission?.completed, true);
  }

  // Public assessment strips answer keys
  const exams = getPublicPtAssessments();
  assert.ok(exams.length >= 1);
  assert.equal('correctOptionId' in exams[0].questions[0], false);

  // Pass assessment with 100%
  const graded = gradePtAssessment(uid, 'pt-exam-fundamentals', {
    q1: 'b',
    q2: 'b',
    q3: 'b',
    q4: 'b',
    q5: 'b',
    q6: 'c',
    q7: 'b',
    q8: 'a',
    q9: 'b',
    q10: 'b',
  });
  assert.equal(graded?.passed, true);
  assert.equal(graded?.percentage, 100);

  // Now student qualifies for Cisco Networking & Packet Tracer Practical Training certificate
  const ptSummary = getUserPtSummary(uid);
  const elig = evaluateCourseEligibility('course-cisco-packet-tracer', {
    userId: uid,
    studentName: 'PT Student',
    lessonPercentByCourse: {},
    completedLabIds: [],
    completedPacketTracerLabIds: ptSummary.completedLabIds,
    submittedPacketTracerLabIds: ptSummary.submittedLabIds,
    bestExamScorePercentByExamId: ptSummary.bestScoresByAssessment,
  });
  assert.equal(elig?.eligible, true);
  const issued = issueCertificateIfEligible('course-cisco-packet-tracer', {
    userId: uid,
    studentName: 'PT Student',
    lessonPercentByCourse: {},
    completedLabIds: [],
    completedPacketTracerLabIds: ptSummary.completedLabIds,
    submittedPacketTracerLabIds: ptSummary.submittedLabIds,
    bestExamScorePercentByExamId: ptSummary.bestScoresByAssessment,
  });
  assert.equal(issued.issued, true);
  assert.equal(issued.certificate?.courseTitle, 'Cisco Networking & Packet Tracer Practical Training');
  assert.match(issued.certificate?.disclaimer || '', /NOT a Cisco certification/i);
});
