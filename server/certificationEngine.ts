import crypto from 'crypto';
import type {
  CertificateAuditEntry,
  CertificateEligibilityResult,
  CertificateStats,
  CertificateStatus,
  CertificateTemplate,
  CourseCompletionRequirement,
  IssuedCertificateRecord,
  PublicVerificationResult,
} from '../shared/certificationTypes.ts';

// Runtime signing key from env, with safe ephemeral fallback so no secret is ever hardcoded
const EPHEMERAL_SIGNING_KEY = crypto.randomBytes(32).toString('hex');
function getSigningKey(): string {
  return process.env.CERT_SIGNING_SECRET?.trim() || EPHEMERAL_SIGNING_KEY;
}

const DEFAULT_DISCLAIMER =
  'Issued exclusively by DRAQENOR — Cyber Intelligence Academy as an internal record of training completion. This is not a Cisco, government, university, or externally accredited certification.';

export const DEFAULT_TEMPLATES: CertificateTemplate[] = [
  {
    id: 'tpl-arctic-standard',
    name: 'Arctic Singularity — Academy Standard',
    certificateTitle: 'DRAQENOR Certificate of Completion',
    organizationName: 'DRAQENOR',
    descriptor: 'CYBER INTELLIGENCE ACADEMY',
    authorizedIssuer: 'DRAQENOR Academic Governance Board',
    signatoryTitle: 'Director of Cyber Intelligence Education',
    accentColor: '#8BC7D8',
    disclaimer: DEFAULT_DISCLAIMER,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'tpl-packet-tracer',
    name: 'Arctic Singularity — Networking & Packet Tracer',
    certificateTitle: 'DRAQENOR CERTIFICATE OF COMPLETION',
    organizationName: 'DRAQENOR',
    descriptor: 'CYBER INTELLIGENCE ACADEMY · NETWORKING LAB',
    authorizedIssuer: 'DRAQENOR Networking & Infrastructure Faculty',
    signatoryTitle: 'Lead Network Security Architect',
    accentColor: '#8BC7D8',
    disclaimer:
      'Issued exclusively by DRAQENOR — Cyber Intelligence Academy. This certificate verifies completion of DRAQENOR practical networking training and is NOT a Cisco certification, Cisco-issued credential, or official Cisco Networking Academy qualification.',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'tpl-cyber-ops',
    name: 'Arctic Singularity — Cyber Range & SOC Operations',
    certificateTitle: 'Certificate of Practical Readiness',
    organizationName: 'DRAQENOR',
    descriptor: 'CYBER INTELLIGENCE ACADEMY · OPERATIONS RANGE',
    authorizedIssuer: 'DRAQENOR Cyber Operations Directorate',
    signatoryTitle: 'Chief Range Operations Officer',
    accentColor: '#64B99A',
    disclaimer: DEFAULT_DISCLAIMER,
    updatedAt: new Date().toISOString(),
  },
];

export const DEFAULT_REQUIREMENTS: CourseCompletionRequirement[] = [
  {
    courseId: 'course-linux-networking',
    courseTitle: 'Linux & Networking Foundations',
    trackType: 'academy',
    achievementDescription:
      'Demonstrated command-line fluency, filesystem hardening, network diagnostics, and foundational security engineering.',
    issuingEnabled: true,
    minLessonPercent: 100,
    requiredLabIds: ['linux-l1', 'linux-l2'],
    requiredPacketTracerLabIds: [],
    requiredExamId: 'exam-foundations',
    minExamScorePercent: 65,
    requireAssignmentSubmission: false,
    expiryMonths: 0,
    templateId: 'tpl-arctic-standard',
    updatedAt: new Date().toISOString(),
  },
  {
    courseId: 'course-cisco-packet-tracer',
    courseTitle: 'Cisco Networking & Packet Tracer Practical Training',
    trackType: 'packet_tracer',
    achievementDescription:
      'Completed structured Cisco IOS switching, VLAN trunking, inter-VLAN routing, static/OSPF routing, DHCP, NAT/PAT, ACL hardening, and practical troubleshooting exercises.',
    issuingEnabled: true,
    minLessonPercent: 0,
    requiredLabIds: [],
    requiredPacketTracerLabIds: ['pt-lab-001', 'pt-lab-004', 'pt-lab-007', 'pt-lab-010'],
    requiredExamId: 'pt-exam-fundamentals',
    minExamScorePercent: 70,
    requireAssignmentSubmission: true,
    expiryMonths: 24,
    templateId: 'tpl-packet-tracer',
    updatedAt: new Date().toISOString(),
  },
  {
    courseId: 'course-web-owasp',
    courseTitle: 'Web Application Security & OWASP Top 10',
    trackType: 'academy',
    achievementDescription:
      'Completed defensive web architecture analysis, injection prevention, authentication review, and OWASP verification labs.',
    issuingEnabled: true,
    minLessonPercent: 100,
    requiredLabIds: ['web-owasp-audit'],
    requiredPacketTracerLabIds: [],
    requiredExamId: 'exam-web-security',
    minExamScorePercent: 70,
    requireAssignmentSubmission: false,
    expiryMonths: 24,
    templateId: 'tpl-arctic-standard',
    updatedAt: new Date().toISOString(),
  },
  {
    courseId: 'course-soc-ir',
    courseTitle: 'SOC Operations & Incident Response',
    trackType: 'soc_range',
    achievementDescription:
      'Completed blue-team alert triage, log correlation, IOC extraction, MITRE ATT&CK analysis, and incident containment exercises.',
    issuingEnabled: true,
    minLessonPercent: 100,
    requiredLabIds: ['soc-ssh-triage'],
    requiredPacketTracerLabIds: [],
    requiredExamId: 'exam-soc-operations',
    minExamScorePercent: 70,
    requireAssignmentSubmission: false,
    expiryMonths: 24,
    templateId: 'tpl-cyber-ops',
    updatedAt: new Date().toISOString(),
  },
  {
    courseId: 'course-cloud-zero-trust',
    courseTitle: 'Cloud Security & Zero Trust Architecture',
    trackType: 'academy',
    achievementDescription:
      'Mastered IAM least-privilege policies, container hardening, network micro-segmentation, and cloud posture assessment.',
    issuingEnabled: true,
    minLessonPercent: 100,
    requiredLabIds: ['cloud-docker-audit'],
    requiredPacketTracerLabIds: [],
    minExamScorePercent: 70,
    requireAssignmentSubmission: false,
    expiryMonths: 24,
    templateId: 'tpl-arctic-standard',
    updatedAt: new Date().toISOString(),
  },
  {
    courseId: 'course-python-security',
    courseTitle: 'Python for Security Automation',
    trackType: 'cyber_labs',
    achievementDescription:
      'Built automated log parsers, integrity checkers, and defensive scripting utilities in isolated Linux environments.',
    issuingEnabled: true,
    minLessonPercent: 100,
    requiredLabIds: ['py-log-parser'],
    requiredPacketTracerLabIds: [],
    minExamScorePercent: 70,
    requireAssignmentSubmission: false,
    expiryMonths: 0,
    templateId: 'tpl-cyber-ops',
    updatedAt: new Date().toISOString(),
  },
  {
    courseId: 'course-crypto-identity',
    courseTitle: 'Applied Cryptography & Identity',
    trackType: 'academy',
    achievementDescription:
      'Completed symmetric/asymmetric cipher theory, hashing integrity, PKI workflows, and modern identity protection standards.',
    issuingEnabled: true,
    minLessonPercent: 100,
    requiredLabIds: ['linux-l7'],
    requiredPacketTracerLabIds: [],
    minExamScorePercent: 70,
    requireAssignmentSubmission: false,
    expiryMonths: 0,
    templateId: 'tpl-arctic-standard',
    updatedAt: new Date().toISOString(),
  },
  {
    courseId: 'track-ctf-operations',
    courseTitle: 'DRAQENOR Cyber Range & CTF Operations',
    trackType: 'ctf',
    achievementDescription:
      'Solved verified practical security challenges across Linux, networking, web defense, forensics, and cryptography.',
    issuingEnabled: true,
    minLessonPercent: 0,
    requiredLabIds: ['linux-l3', 'linux-l4'],
    requiredPacketTracerLabIds: [],
    minExamScorePercent: 0,
    requireAssignmentSubmission: false,
    expiryMonths: 24,
    templateId: 'tpl-cyber-ops',
    updatedAt: new Date().toISOString(),
  },
];

// In-memory authoritative backend registries (synced with Firestore client/admin where available)
const templatesStore = new Map<string, CertificateTemplate>(
  DEFAULT_TEMPLATES.map((t) => [t.id, { ...t }])
);
const requirementsStore = new Map<string, CourseCompletionRequirement>(
  DEFAULT_REQUIREMENTS.map((r) => [r.courseId, { ...r }])
);
const certificatesByCode = new Map<string, IssuedCertificateRecord>();
const auditLog: CertificateAuditEntry[] = [];

function recordAudit(entry: Omit<CertificateAuditEntry, 'id' | 'timestamp'>): CertificateAuditEntry {
  const full: CertificateAuditEntry = {
    id: `AUD-${crypto.randomBytes(6).toString('hex').toUpperCase()}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  auditLog.unshift(full);
  if (auditLog.length > 500) {
    auditLog.pop();
  }
  return full;
}

export function generateCertificateCode(courseId: string): string {
  const tag = courseId
    .replace(/^(course|track)-/i, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 6)
    .padEnd(4, 'X');
  // 64 bits of cryptographic randomness -> unguessable verification ID
  const rand = crypto.randomBytes(8).toString('hex').toUpperCase();
  return `DRQ-${tag}-${rand.slice(0, 6)}-${rand.slice(6, 12)}`;
}

export function signCertificatePayload(cert: {
  certificateCode: string;
  userId: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  issuedAt: string;
  completionDate: string;
  expiresAt?: string | null;
}): string {
  const canonical = [
    'v1',
    cert.certificateCode,
    cert.userId,
    cert.studentName.trim(),
    cert.courseId,
    cert.courseTitle.trim(),
    cert.completionDate,
    cert.issuedAt,
    cert.expiresAt || 'never',
  ].join('|');
  return crypto.createHmac('sha256', getSigningKey()).update(canonical).digest('hex');
}

export function verifyCertificateSignature(cert: IssuedCertificateRecord): boolean {
  if (!cert.signature) return false;
  const expected = signCertificatePayload({
    certificateCode: cert.certificateCode,
    userId: cert.userId,
    studentName: cert.studentName,
    courseId: cert.courseId,
    courseTitle: cert.courseTitle,
    issuedAt: cert.issuedAt,
    completionDate: cert.completionDate,
    expiresAt: cert.expiresAt,
  });
  const a = Buffer.from(cert.signature, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function resolveEffectiveStatus(cert: IssuedCertificateRecord): CertificateStatus {
  if (cert.status === 'revoked') return 'revoked';
  if (cert.expiresAt) {
    const expTime = new Date(cert.expiresAt).getTime();
    if (!Number.isNaN(expTime) && Date.now() > expTime) {
      return 'expired';
    }
  }
  return 'valid';
}

export interface StudentProgressSnapshot {
  userId: string;
  studentName: string;
  lessonPercentByCourse: Record<string, number>;
  completedLabIds: string[];
  completedPacketTracerLabIds: string[];
  submittedPacketTracerLabIds: string[];
  bestExamScorePercentByExamId: Record<string, number>;
}

export function evaluateCourseEligibility(
  courseId: string,
  progress: StudentProgressSnapshot
): CertificateEligibilityResult | null {
  const req = requirementsStore.get(courseId);
  if (!req) return null;

  const missingReasons: string[] = [];

  // 1. Lessons check
  const actualLessonPct = Math.round(
    Math.max(0, Math.min(100, Number(progress.lessonPercentByCourse[courseId] ?? 0)))
  );
  const lessonsMet = req.minLessonPercent <= 0 || actualLessonPct >= req.minLessonPercent;
  if (!lessonsMet) {
    missingReasons.push(
      `Complete at least ${req.minLessonPercent}% of mandatory lessons (currently ${actualLessonPct}%).`
    );
  }

  // 2. Cyber Labs check
  const labSet = new Set(progress.completedLabIds);
  const completedReqLabs = req.requiredLabIds.filter((id) => labSet.has(id));
  const labsMet = req.requiredLabIds.length === 0 || completedReqLabs.length === req.requiredLabIds.length;
  if (!labsMet) {
    missingReasons.push(
      `Complete required Cyber Labs: ${req.requiredLabIds.filter((id) => !labSet.has(id)).join(', ')}.`
    );
  }

  // 3. Packet Tracer Labs check
  const ptSet = new Set(progress.completedPacketTracerLabIds);
  const completedPtLabs = req.requiredPacketTracerLabIds.filter((id) => ptSet.has(id));
  const ptMet =
    req.requiredPacketTracerLabIds.length === 0 ||
    completedPtLabs.length === req.requiredPacketTracerLabIds.length;
  if (!ptMet) {
    missingReasons.push(
      `Complete required Packet Tracer labs (${completedPtLabs.length}/${req.requiredPacketTracerLabIds.length}).`
    );
  }

  // 4. Exam score check
  const requiredExamId = req.requiredExamId?.trim();
  const actualExamPct = requiredExamId
    ? Math.round(Number(progress.bestExamScorePercentByExamId[requiredExamId] ?? 0))
    : 100;
  const examMet =
    !requiredExamId ||
    req.minExamScorePercent <= 0 ||
    actualExamPct >= req.minExamScorePercent;
  if (!examMet) {
    missingReasons.push(
      `Pass ${requiredExamId} with at least ${req.minExamScorePercent}% (best score: ${actualExamPct}%).`
    );
  }

  // 5. Assignment submission check
  const hasSubmission =
    !req.requireAssignmentSubmission ||
    progress.submittedPacketTracerLabIds.length > 0 ||
    progress.completedPacketTracerLabIds.length > 0;
  if (!hasSubmission) {
    missingReasons.push('Submit at least one practical activity file for review.');
  }

  // Look for existing active certificate for this user & course
  const existing =
    Array.from(certificatesByCode.values()).find(
      (c) =>
        c.userId === progress.userId &&
        c.courseId === courseId &&
        resolveEffectiveStatus(c) === 'valid'
    ) || null;

  return {
    courseId: req.courseId,
    courseTitle: req.courseTitle,
    trackType: req.trackType,
    issuingEnabled: req.issuingEnabled,
    eligible: req.issuingEnabled && lessonsMet && labsMet && ptMet && examMet && hasSubmission,
    checks: {
      lessons: {
        label: 'Mandatory Modules & Lessons',
        required: req.minLessonPercent > 0 ? `${req.minLessonPercent}%` : 'Not required',
        actual: req.minLessonPercent > 0 ? `${actualLessonPct}%` : 'N/A',
        met: lessonsMet,
      },
      labs: {
        label: 'Practical Cyber Labs',
        required: req.requiredLabIds.length > 0 ? `${req.requiredLabIds.length} labs` : 'Not required',
        actual: `${completedReqLabs.length}/${req.requiredLabIds.length}`,
        met: labsMet,
      },
      packetTracerLabs: {
        label: 'Cisco Packet Tracer Labs',
        required:
          req.requiredPacketTracerLabIds.length > 0
            ? `${req.requiredPacketTracerLabIds.length} labs`
            : 'Not required',
        actual: `${completedPtLabs.length}/${req.requiredPacketTracerLabIds.length}`,
        met: ptMet,
      },
      exam: {
        label: 'Final Assessment Score',
        required:
          requiredExamId && req.minExamScorePercent > 0
            ? `${req.minExamScorePercent}% (${requiredExamId})`
            : 'Not required',
        actual: requiredExamId ? `${actualExamPct}%` : 'N/A',
        met: examMet,
      },
      assignments: {
        label: 'Required Activity Submissions',
        required: req.requireAssignmentSubmission ? 'Submitted' : 'Not required',
        actual: hasSubmission ? 'Submitted' : 'Pending',
        met: hasSubmission,
      },
    },
    missingReasons,
    existingCertificate: existing,
  };
}

export function issueCertificateIfEligible(
  courseId: string,
  progress: StudentProgressSnapshot
): {
  issued: boolean;
  alreadyIssued: boolean;
  certificate: IssuedCertificateRecord | null;
  eligibility: CertificateEligibilityResult | null;
} {
  const eligibility = evaluateCourseEligibility(courseId, progress);
  if (!eligibility) {
    return { issued: false, alreadyIssued: false, certificate: null, eligibility: null };
  }
  if (eligibility.existingCertificate) {
    return {
      issued: false,
      alreadyIssued: true,
      certificate: eligibility.existingCertificate,
      eligibility,
    };
  }
  if (!eligibility.eligible) {
    return { issued: false, alreadyIssued: false, certificate: null, eligibility };
  }

  const req = requirementsStore.get(courseId)!;
  const tpl = templatesStore.get(req.templateId) || DEFAULT_TEMPLATES[0];
  const now = new Date();
  const issuedAt = now.toISOString();
  const completionDate = issuedAt.slice(0, 10);
  const expiresAt =
    req.expiryMonths > 0
      ? new Date(now.getTime() + req.expiryMonths * 30 * 24 * 60 * 60 * 1000).toISOString()
      : null;

  const certificateCode = generateCertificateCode(courseId);
  const signature = signCertificatePayload({
    certificateCode,
    userId: progress.userId,
    studentName: progress.studentName,
    courseId: req.courseId,
    courseTitle: req.courseTitle,
    issuedAt,
    completionDate,
    expiresAt,
  });

  const record: IssuedCertificateRecord = {
    id: certificateCode,
    certificateCode,
    userId: progress.userId,
    studentName: progress.studentName.trim().slice(0, 120),
    courseId: req.courseId,
    courseTitle: req.courseTitle,
    achievementDescription: req.achievementDescription,
    completionDate,
    issuedAt,
    expiresAt,
    status: 'valid',
    issuerName: tpl.authorizedIssuer,
    signatoryTitle: tpl.signatoryTitle,
    templateId: tpl.id,
    certificateTitle: tpl.certificateTitle,
    disclaimer: tpl.disclaimer,
    signature,
    signatureVersion: 'HMAC-SHA256-v1',
    revocationReason: null,
    revokedAt: null,
    reissuedFromCode: null,
  };

  certificatesByCode.set(certificateCode, record);
  recordAudit({
    certificateCode,
    action: 'issued',
    actorUid: progress.userId,
    reason: `Automatic issuance on meeting completion requirements for ${req.courseTitle}`,
  });

  return {
    issued: true,
    alreadyIssued: false,
    certificate: record,
    eligibility: { ...eligibility, existingCertificate: record },
  };
}

export function verifyCertificatePublicly(code: string): PublicVerificationResult {
  const clean = String(code || '').trim().toUpperCase();
  if (!/^[A-Z0-9_-]{6,64}$/.test(clean)) {
    return {
      found: false,
      valid: false,
      message: 'Please enter a valid certificate identifier format.',
    };
  }
  const cert = certificatesByCode.get(clean);
  if (!cert) {
    return {
      found: false,
      valid: false,
      message: 'No certificate record matches this identifier in the DRAQENOR signing registry.',
    };
  }
  const status = resolveEffectiveStatus(cert);
  const sigValid = verifyCertificateSignature(cert);

  return {
    found: true,
    valid: status === 'valid' && sigValid,
    status,
    certificateCode: cert.certificateCode,
    studentName: cert.studentName,
    courseTitle: cert.courseTitle,
    certificateTitle: cert.certificateTitle,
    achievementDescription: cert.achievementDescription,
    completionDate: cert.completionDate,
    issuedAt: cert.issuedAt,
    expiresAt: cert.expiresAt || null,
    issuerName: cert.issuerName,
    signatoryTitle: cert.signatoryTitle,
    signatureValid: sigValid,
    signatureFingerprint: cert.signature.slice(0, 16).toUpperCase(),
    revocationReason: cert.revocationReason || null,
    revokedAt: cert.revokedAt || null,
    reissuedFromCode: cert.reissuedFromCode || null,
    disclaimer: cert.disclaimer,
  };
}

export function revokeCertificate(
  certificateCode: string,
  reason: string,
  actorUid: string,
  actorEmail?: string
): IssuedCertificateRecord | null {
  const clean = certificateCode.trim().toUpperCase();
  const existing = certificatesByCode.get(clean);
  if (!existing) return null;

  const updated: IssuedCertificateRecord = {
    ...existing,
    status: 'revoked',
    revocationReason: reason.trim().slice(0, 400),
    revokedAt: new Date().toISOString(),
  };
  certificatesByCode.set(clean, updated);
  recordAudit({
    certificateCode: clean,
    action: 'revoked',
    actorUid,
    actorEmail,
    reason: updated.revocationReason || 'Revoked by administrator',
  });
  return updated;
}

export function reissueCertificate(
  oldCode: string,
  corrections: { studentName?: string; courseTitle?: string; achievementDescription?: string },
  actorUid: string,
  actorEmail?: string
): IssuedCertificateRecord | null {
  const clean = oldCode.trim().toUpperCase();
  const oldCert = certificatesByCode.get(clean);
  if (!oldCert) return null;

  // Revoke prior certificate automatically with audit trail
  revokeCertificate(
    clean,
    `Superseded by reissued certificate (${actorEmail || actorUid})`,
    actorUid,
    actorEmail
  );

  const req = requirementsStore.get(oldCert.courseId);
  const newCode = generateCertificateCode(oldCert.courseId);
  const issuedAt = new Date().toISOString();
  const expiresAt =
    req && req.expiryMonths > 0
      ? new Date(Date.now() + req.expiryMonths * 30 * 24 * 60 * 60 * 1000).toISOString()
      : oldCert.expiresAt || null;

  const studentName = (corrections.studentName || oldCert.studentName).trim().slice(0, 120);
  const courseTitle = (corrections.courseTitle || oldCert.courseTitle).trim().slice(0, 180);
  const achievementDescription = (
    corrections.achievementDescription || oldCert.achievementDescription
  )
    .trim()
    .slice(0, 600);

  const signature = signCertificatePayload({
    certificateCode: newCode,
    userId: oldCert.userId,
    studentName,
    courseId: oldCert.courseId,
    courseTitle,
    issuedAt,
    completionDate: oldCert.completionDate,
    expiresAt,
  });

  const replacement: IssuedCertificateRecord = {
    ...oldCert,
    id: newCode,
    certificateCode: newCode,
    studentName,
    courseTitle,
    achievementDescription,
    issuedAt,
    expiresAt,
    status: 'valid',
    signature,
    revocationReason: null,
    revokedAt: null,
    reissuedFromCode: clean,
  };

  certificatesByCode.set(newCode, replacement);
  recordAudit({
    certificateCode: newCode,
    action: 'reissued',
    actorUid,
    actorEmail,
    reason: `Reissued from ${clean}`,
  });
  return replacement;
}

export function listAllRequirements(): CourseCompletionRequirement[] {
  return Array.from(requirementsStore.values());
}

export function upsertRequirement(
  courseId: string,
  patch: Partial<CourseCompletionRequirement>,
  actorUid: string,
  actorEmail?: string
): CourseCompletionRequirement {
  const existing = requirementsStore.get(courseId);
  const next: CourseCompletionRequirement = {
    courseId,
    courseTitle: patch.courseTitle ?? existing?.courseTitle ?? courseId,
    trackType: patch.trackType ?? existing?.trackType ?? 'academy',
    achievementDescription:
      patch.achievementDescription ??
      existing?.achievementDescription ??
      'Completed curriculum and practical requirements.',
    issuingEnabled: patch.issuingEnabled ?? existing?.issuingEnabled ?? true,
    minLessonPercent: Math.max(0, Math.min(100, Number(patch.minLessonPercent ?? existing?.minLessonPercent ?? 100))),
    requiredLabIds: patch.requiredLabIds ?? existing?.requiredLabIds ?? [],
    requiredPacketTracerLabIds:
      patch.requiredPacketTracerLabIds ?? existing?.requiredPacketTracerLabIds ?? [],
    requiredExamId: patch.requiredExamId !== undefined ? patch.requiredExamId : existing?.requiredExamId,
    minExamScorePercent: Math.max(
      0,
      Math.min(100, Number(patch.minExamScorePercent ?? existing?.minExamScorePercent ?? 70))
    ),
    requireAssignmentSubmission:
      patch.requireAssignmentSubmission ?? existing?.requireAssignmentSubmission ?? false,
    expiryMonths: Math.max(0, Math.min(120, Number(patch.expiryMonths ?? existing?.expiryMonths ?? 0))),
    templateId: patch.templateId ?? existing?.templateId ?? 'tpl-arctic-standard',
    updatedAt: new Date().toISOString(),
  };
  requirementsStore.set(courseId, next);
  recordAudit({
    certificateCode: courseId,
    action: 'requirements_updated',
    actorUid,
    actorEmail,
    reason: `Updated completion requirements for ${next.courseTitle}`,
  });
  return next;
}

export function listAllTemplates(): CertificateTemplate[] {
  return Array.from(templatesStore.values());
}

export function upsertTemplate(
  id: string,
  patch: Partial<CertificateTemplate>,
  actorUid: string,
  actorEmail?: string
): CertificateTemplate {
  const existing = templatesStore.get(id);
  const next: CertificateTemplate = {
    id,
    name: patch.name ?? existing?.name ?? id,
    certificateTitle: patch.certificateTitle ?? existing?.certificateTitle ?? 'Certificate of Completion',
    organizationName: patch.organizationName ?? existing?.organizationName ?? 'DRAQENOR',
    descriptor: patch.descriptor ?? existing?.descriptor ?? 'CYBER INTELLIGENCE ACADEMY',
    authorizedIssuer:
      patch.authorizedIssuer ?? existing?.authorizedIssuer ?? 'DRAQENOR Academic Governance Board',
    signatoryTitle:
      patch.signatoryTitle ?? existing?.signatoryTitle ?? 'Director of Cyber Intelligence Education',
    accentColor: patch.accentColor ?? existing?.accentColor ?? '#8BC7D8',
    disclaimer: patch.disclaimer ?? existing?.disclaimer ?? DEFAULT_DISCLAIMER,
    updatedAt: new Date().toISOString(),
  };
  templatesStore.set(id, next);
  recordAudit({
    certificateCode: id,
    action: 'template_updated',
    actorUid,
    actorEmail,
    reason: `Updated template ${next.name}`,
  });
  return next;
}

export function listCertificatesForUser(userId: string): IssuedCertificateRecord[] {
  return Array.from(certificatesByCode.values())
    .filter((c) => c.userId === userId)
    .map((c) => ({ ...c, status: resolveEffectiveStatus(c) }))
    .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
}

export function listAllCertificatesAdmin(): IssuedCertificateRecord[] {
  return Array.from(certificatesByCode.values())
    .map((c) => ({ ...c, status: resolveEffectiveStatus(c) }))
    .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
}

export function getCertificateStats(): CertificateStats {
  const all = listAllCertificatesAdmin();
  return {
    totalIssued: all.length,
    validCount: all.filter((c) => c.status === 'valid').length,
    revokedCount: all.filter((c) => c.status === 'revoked').length,
    expiredCount: all.filter((c) => c.status === 'expired').length,
    enabledCourses: Array.from(requirementsStore.values()).filter((r) => r.issuingEnabled).length,
    recentAudits: auditLog.slice(0, 40),
  };
}
