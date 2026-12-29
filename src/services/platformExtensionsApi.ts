import { auth } from '../lib/firebase';
import type {
  CertificateEligibilityResult,
  CertificateStats,
  CertificateTemplate,
  CourseCompletionRequirement,
  IssuedCertificateRecord,
  PublicVerificationResult,
} from '../../shared/certificationTypes';
import type {
  PtAssessmentResult,
  PtCurriculumLevel,
  PtSubmissionRecord,
  PublicPacketTracerLab,
  PublicPtAssessment,
} from '../../shared/packetTracerTypes';

async function authHeaders(): Promise<HeadersInit> {
  const user = auth?.currentUser;
  const token = user ? await user.getIdToken() : '';
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function parseJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

// ---------- Certificates ----------

export async function fetchCertRequirementsPublic(): Promise<{
  requirements: CourseCompletionRequirement[];
  templates: CertificateTemplate[];
}> {
  const res = await fetch('/api/certificates/requirements');
  return parseJson(res);
}

export async function verifyCertificateApi(code: string): Promise<PublicVerificationResult> {
  const res = await fetch(`/api/certificates/verify/${encodeURIComponent(code.trim())}`);
  return parseJson(res);
}

export async function fetchMySignedCertificates(): Promise<IssuedCertificateRecord[]> {
  const res = await fetch('/api/certificates/my', { headers: await authHeaders() });
  const data = await parseJson<{ certificates: IssuedCertificateRecord[] }>(res);
  return data.certificates;
}

export async function checkCourseCertEligibility(payload: {
  courseId: string;
  studentName?: string;
  lessonPercentByCourse?: Record<string, number>;
  completedLabIds?: string[];
  bestExamScorePercentByExamId?: Record<string, number>;
}): Promise<CertificateEligibilityResult> {
  const res = await fetch('/api/certificates/eligibility', {
    method: 'POST',
    headers: await authHeaders(),
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function evaluateAndIssueCertificateApi(payload: {
  courseId: string;
  studentName?: string;
  lessonPercentByCourse?: Record<string, number>;
  completedLabIds?: string[];
  bestExamScorePercentByExamId?: Record<string, number>;
}): Promise<{
  issued: boolean;
  alreadyIssued: boolean;
  certificate: IssuedCertificateRecord | null;
  eligibility: CertificateEligibilityResult;
}> {
  const res = await fetch('/api/certificates/evaluate-and-issue', {
    method: 'POST',
    headers: await authHeaders(),
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function fetchAdminCertificatesOverview(): Promise<{
  stats: CertificateStats;
  certificates: IssuedCertificateRecord[];
  requirements: CourseCompletionRequirement[];
  templates: CertificateTemplate[];
}> {
  const res = await fetch('/api/admin/certificates/overview', {
    headers: await authHeaders(),
  });
  return parseJson(res);
}

export async function updateAdminCourseRequirement(
  courseId: string,
  patch: Partial<CourseCompletionRequirement>
): Promise<CourseCompletionRequirement> {
  const res = await fetch(`/api/admin/certificates/requirements/${encodeURIComponent(courseId)}`, {
    method: 'PUT',
    headers: await authHeaders(),
    body: JSON.stringify(patch),
  });
  const data = await parseJson<{ requirement: CourseCompletionRequirement }>(res);
  return data.requirement;
}

export async function updateAdminCertificateTemplate(
  templateId: string,
  patch: Partial<CertificateTemplate>
): Promise<CertificateTemplate> {
  const res = await fetch(`/api/admin/certificates/templates/${encodeURIComponent(templateId)}`, {
    method: 'PUT',
    headers: await authHeaders(),
    body: JSON.stringify(patch),
  });
  const data = await parseJson<{ template: CertificateTemplate }>(res);
  return data.template;
}

export async function revokeCertificateAdmin(
  code: string,
  reason: string
): Promise<IssuedCertificateRecord> {
  const res = await fetch(`/api/admin/certificates/${encodeURIComponent(code)}/revoke`, {
    method: 'POST',
    headers: await authHeaders(),
    body: JSON.stringify({ reason }),
  });
  const data = await parseJson<{ certificate: IssuedCertificateRecord }>(res);
  return data.certificate;
}

export async function reissueCertificateAdmin(
  code: string,
  corrections: { studentName?: string; courseTitle?: string; achievementDescription?: string }
): Promise<IssuedCertificateRecord> {
  const res = await fetch(`/api/admin/certificates/${encodeURIComponent(code)}/reissue`, {
    method: 'POST',
    headers: await authHeaders(),
    body: JSON.stringify(corrections),
  });
  const data = await parseJson<{ certificate: IssuedCertificateRecord }>(res);
  return data.certificate;
}

// ---------- Cisco Packet Tracer ----------

export async function fetchPacketTracerCatalog(): Promise<{
  officialUrls: { intro: string; downloads: string };
  curriculum: PtCurriculumLevel[];
  labs: PublicPacketTracerLab[];
  assessments: PublicPtAssessment[];
}> {
  const res = await fetch('/api/packet-tracer/catalog');
  return parseJson(res);
}

export async function fetchMyPacketTracerProgress(): Promise<{
  submissions: PtSubmissionRecord[];
  summary: {
    completedLabIds: string[];
    submittedLabIds: string[];
    bestScoresByAssessment: Record<string, number>;
  };
}> {
  const res = await fetch('/api/packet-tracer/my-progress', { headers: await authHeaders() });
  return parseJson(res);
}

export async function submitPacketTracerLabFile(
  labId: string,
  originalFileName: string,
  contentBase64: string
): Promise<PtSubmissionRecord> {
  const res = await fetch(`/api/packet-tracer/labs/${encodeURIComponent(labId)}/submit`, {
    method: 'POST',
    headers: await authHeaders(),
    body: JSON.stringify({ originalFileName, contentBase64 }),
  });
  const data = await parseJson<{ submission: PtSubmissionRecord }>(res);
  return data.submission;
}

export async function submitPacketTracerAssessment(
  assessmentId: string,
  answers: Record<string, string>
): Promise<PtAssessmentResult> {
  const res = await fetch(
    `/api/packet-tracer/assessments/${encodeURIComponent(assessmentId)}/submit`,
    {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({ answers }),
    }
  );
  const data = await parseJson<{ result: PtAssessmentResult }>(res);
  return data.result;
}

export async function fetchAdminPtSubmissions(): Promise<PtSubmissionRecord[]> {
  const res = await fetch('/api/admin/packet-tracer/submissions', {
    headers: await authHeaders(),
  });
  const data = await parseJson<{ submissions: PtSubmissionRecord[] }>(res);
  return data.submissions;
}

export async function reviewAdminPtSubmission(
  submissionId: string,
  decision: 'approved' | 'revision_requested',
  feedback: string
): Promise<PtSubmissionRecord> {
  const res = await fetch(
    `/api/admin/packet-tracer/submissions/${encodeURIComponent(submissionId)}/review`,
    {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({ decision, feedback }),
    }
  );
  const data = await parseJson<{ submission: PtSubmissionRecord }>(res);
  return data.submission;
}
