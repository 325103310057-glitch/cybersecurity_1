export type CertificateStatus = 'valid' | 'revoked' | 'expired';

export interface CourseCompletionRequirement {
  courseId: string;
  courseTitle: string;
  trackType: 'academy' | 'cyber_labs' | 'packet_tracer' | 'soc_range' | 'ctf';
  achievementDescription: string;
  issuingEnabled: boolean;
  minLessonPercent: number;
  requiredLabIds: string[];
  requiredPacketTracerLabIds: string[];
  requiredExamId?: string;
  minExamScorePercent: number;
  requireAssignmentSubmission: boolean;
  expiryMonths: number; // 0 = no expiration policy
  templateId: string;
  updatedAt?: string;
}

export interface CertificateTemplate {
  id: string;
  name: string;
  certificateTitle: string;
  organizationName: string;
  descriptor: string;
  authorizedIssuer: string;
  signatoryTitle: string;
  accentColor: string;
  disclaimer: string;
  updatedAt?: string;
}

export interface CertificateAuditEntry {
  id: string;
  certificateCode: string;
  action: 'issued' | 'revoked' | 'reissued' | 'verified' | 'requirements_updated' | 'template_updated';
  actorUid: string;
  actorEmail?: string;
  reason?: string;
  timestamp: string;
}

export interface IssuedCertificateRecord {
  id: string;
  certificateCode: string;
  userId: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  achievementDescription: string;
  completionDate: string;
  issuedAt: string;
  expiresAt?: string | null;
  status: CertificateStatus;
  issuerName: string;
  signatoryTitle: string;
  templateId: string;
  certificateTitle: string;
  disclaimer: string;
  signature: string;
  signatureVersion: string;
  revocationReason?: string | null;
  revokedAt?: string | null;
  reissuedFromCode?: string | null;
}

export interface RequirementCheckDetail {
  label: string;
  required: string;
  actual: string;
  met: boolean;
}

export interface CertificateEligibilityResult {
  courseId: string;
  courseTitle: string;
  trackType: CourseCompletionRequirement['trackType'];
  issuingEnabled: boolean;
  eligible: boolean;
  checks: {
    lessons: RequirementCheckDetail;
    labs: RequirementCheckDetail;
    packetTracerLabs: RequirementCheckDetail;
    exam: RequirementCheckDetail;
    assignments: RequirementCheckDetail;
  };
  missingReasons: string[];
  existingCertificate?: IssuedCertificateRecord | null;
}

export interface PublicVerificationResult {
  found: boolean;
  valid: boolean;
  status?: CertificateStatus;
  certificateCode?: string;
  studentName?: string;
  courseTitle?: string;
  certificateTitle?: string;
  achievementDescription?: string;
  completionDate?: string;
  issuedAt?: string;
  expiresAt?: string | null;
  issuerName?: string;
  signatoryTitle?: string;
  signatureValid?: boolean;
  signatureFingerprint?: string;
  revocationReason?: string | null;
  revokedAt?: string | null;
  reissuedFromCode?: string | null;
  disclaimer?: string;
  message?: string;
}

export interface CertificateStats {
  totalIssued: number;
  validCount: number;
  revokedCount: number;
  expiredCount: number;
  enabledCourses: number;
  recentAudits: CertificateAuditEntry[];
}
