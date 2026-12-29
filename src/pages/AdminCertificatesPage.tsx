import { useEffect, useState } from 'react';
import { Award, CheckCircle2, RefreshCw, ShieldAlert, XCircle } from 'lucide-react';
import {
  fetchAdminCertificatesOverview,
  fetchAdminPtSubmissions,
  reissueCertificateAdmin,
  reviewAdminPtSubmission,
  revokeCertificateAdmin,
  updateAdminCourseRequirement,
} from '../services/platformExtensionsApi';
import type {
  CertificateStats,
  CertificateTemplate,
  CourseCompletionRequirement,
  IssuedCertificateRecord,
} from '../../shared/certificationTypes';
import type { PtSubmissionRecord } from '../../shared/packetTracerTypes';

export function AdminCertificatesPage() {
  const [stats, setStats] = useState<CertificateStats | null>(null);
  const [certificates, setCertificates] = useState<IssuedCertificateRecord[]>([]);
  const [requirements, setRequirements] = useState<CourseCompletionRequirement[]>([]);
  const [templates, setTemplates] = useState<CertificateTemplate[]>([]);
  const [ptSubmissions, setPtSubmissions] = useState<PtSubmissionRecord[]>([]);
  const [activeTab, setActiveTab] = useState<'registry' | 'requirements' | 'submissions' | 'templates'>('registry');
  const [message, setMessage] = useState('');
  const [revokeReasonMap, setRevokeReasonMap] = useState<Record<string, string>>({});
  const [feedbackMap, setFeedbackMap] = useState<Record<string, string>>({});

  const reload = async () => {
    try {
      const [overview, subs] = await Promise.all([
        fetchAdminCertificatesOverview(),
        fetchAdminPtSubmissions(),
      ]);
      setStats(overview.stats);
      setCertificates(overview.certificates);
      setRequirements(overview.requirements);
      setTemplates(overview.templates);
      setPtSubmissions(subs);
    } catch (err) {
      setMessage((err as Error).message);
    }
  };

  useEffect(() => {
    void reload();
  }, []);

  const handleToggleIssuing = async (req: CourseCompletionRequirement) => {
    try {
      await updateAdminCourseRequirement(req.courseId, { issuingEnabled: !req.issuingEnabled });
      setMessage(`Updated issuance status for ${req.courseTitle}.`);
      await reload();
    } catch (err) {
      setMessage((err as Error).message);
    }
  };

  const handleSaveRequirementScore = async (req: CourseCompletionRequirement, minExam: number, expiry: number) => {
    try {
      await updateAdminCourseRequirement(req.courseId, {
        minExamScorePercent: minExam,
        expiryMonths: expiry,
      });
      setMessage(`Saved policy for ${req.courseTitle}.`);
      await reload();
    } catch (err) {
      setMessage((err as Error).message);
    }
  };

  const handleRevoke = async (code: string) => {
    const reason = (revokeReasonMap[code] || '').trim();
    if (reason.length < 4) {
      setMessage('Enter an audit reason (4+ characters) before revoking a certificate.');
      return;
    }
    try {
      await revokeCertificateAdmin(code, reason);
      setMessage(`Certificate ${code} revoked with audit reason recorded.`);
      await reload();
    } catch (err) {
      setMessage((err as Error).message);
    }
  };

  const handleReissue = async (cert: IssuedCertificateRecord) => {
    try {
      const next = await reissueCertificateAdmin(cert.certificateCode, {
        studentName: cert.studentName,
      });
      setMessage(`Reissued ${next.certificateCode} replacing ${cert.certificateCode}.`);
      await reload();
    } catch (err) {
      setMessage((err as Error).message);
    }
  };

  const handleReviewSubmission = async (
    sub: PtSubmissionRecord,
    decision: 'approved' | 'revision_requested'
  ) => {
    const feedback =
      (feedbackMap[sub.id] || '').trim() ||
      (decision === 'approved' ? 'Configuration verified and approved.' : 'Please review lab objectives and resubmit.');
    try {
      await reviewAdminPtSubmission(sub.id, decision, feedback);
      setMessage(`Submission ${sub.id} marked ${decision}.`);
      await reload();
    } catch (err) {
      setMessage((err as Error).message);
    }
  };

  return (
    <div className="space-y-8 text-[#F2F6F9]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#8BC7D8]">
            Administrator Console
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium">
            Certificate &amp; Packet Tracer Management
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void reload()}
          className="inline-flex items-center gap-2 px-4 py-2 border border-[#2A3946] bg-[#121B25] text-xs hover:border-[#8BC7D8] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {message && (
        <div className="p-3.5 border border-[#8BC7D8]/40 bg-[#121B25] font-mono text-xs text-[#8BC7D8]">
          {message}
        </div>
      )}

      {/* Stats Strip */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-5 border-t border-l border-[#2A3946] bg-[#121B25]">
          {[
            ['Issued', stats.totalIssued, 'text-[#F2F6F9]'],
            ['Valid', stats.validCount, 'text-[#64B99A]'],
            ['Revoked', stats.revokedCount, 'text-[#D97979]'],
            ['Expired', stats.expiredCount, 'text-[#D6A75D]'],
            ['Active Tracks', stats.enabledCourses, 'text-[#8BC7D8]'],
          ].map(([label, value, color]) => (
            <div key={String(label)} className="p-4 border-r border-b border-[#2A3946]">
              <p className="font-mono text-[10px] uppercase text-[#A9B8C5]">{label}</p>
              <p className={`font-display text-3xl tabular-nums mt-1 ${color}`}>{value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'registry', label: `Issuance Registry (${certificates.length})` },
          { id: 'requirements', label: `Course Requirements (${requirements.length})` },
          { id: 'submissions', label: `Packet Tracer Reviews (${ptSubmissions.length})` },
          { id: 'templates', label: `Templates (${templates.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id as typeof activeTab)}
            className={`px-4 py-2 font-mono text-xs border cursor-pointer ${
              activeTab === t.id
                ? 'bg-[#8BC7D8] text-[#080C12] border-[#8BC7D8] font-semibold'
                : 'bg-[#121B25] text-[#C5D1DA] border-[#2A3946]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Issuance Registry */}
      {activeTab === 'registry' && (
        <div className="border border-[#2A3946] bg-[#121B25] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#2A3946] font-mono text-[10px] uppercase text-[#A9B8C5]">
                <th className="p-4">Certificate ID</th>
                <th className="p-4">Student / Course</th>
                <th className="p-4">Status</th>
                <th className="p-4">Revoke / Reissue Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2A3946]">
              {certificates.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-6 text-center text-[#A9B8C5]">
                    No signed certificates have been issued in this server session yet.
                  </td>
                </tr>
              ) : (
                certificates.map((cert) => (
                  <tr key={cert.certificateCode}>
                    <td className="p-4 font-mono text-[#8BC7D8]">{cert.certificateCode}</td>
                    <td className="p-4">
                      <p className="font-medium text-[#F2F6F9]">{cert.studentName}</p>
                      <p className="text-[#A9B8C5]">{cert.courseTitle}</p>
                    </td>
                    <td className="p-4 font-mono uppercase">
                      <span
                        className={
                          cert.status === 'valid'
                            ? 'text-[#64B99A]'
                            : cert.status === 'revoked'
                              ? 'text-[#D97979]'
                              : 'text-[#D6A75D]'
                        }
                      >
                        {cert.status}
                      </span>
                      {cert.revocationReason && (
                        <p className="text-[10px] text-[#A9B8C5] normal-case mt-0.5">
                          {cert.revocationReason}
                        </p>
                      )}
                    </td>
                    <td className="p-4 space-y-2 min-w-[260px]">
                      {cert.status === 'valid' && (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="Audit reason..."
                            value={revokeReasonMap[cert.certificateCode] || ''}
                            onChange={(e) =>
                              setRevokeReasonMap((prev) => ({
                                ...prev,
                                [cert.certificateCode]: e.target.value,
                              }))
                            }
                            className="flex-1 px-2.5 py-1.5 bg-[#080C12] border border-[#2A3946] text-xs text-[#F2F6F9]"
                          />
                          <button
                            type="button"
                            onClick={() => void handleRevoke(cert.certificateCode)}
                            className="px-2.5 py-1.5 border border-[#D97979]/50 text-[#D97979] hover:bg-[#D97979]/10 text-[11px] cursor-pointer"
                          >
                            Revoke
                          </button>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleReissue(cert)}
                        className="px-2.5 py-1 border border-[#8BC7D8]/40 text-[#8BC7D8] text-[11px] hover:bg-[#8BC7D8]/10 cursor-pointer"
                      >
                        Reissue Corrected Copy
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Course Requirements */}
      {activeTab === 'requirements' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {requirements.map((req) => (
            <div key={req.courseId} className="border border-[#2A3946] bg-[#121B25] p-5 space-y-3 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-[10px] uppercase text-[#8BC7D8]">{req.trackType}</p>
                  <h3 className="font-display text-xl text-[#F2F6F9]">{req.courseTitle}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => void handleToggleIssuing(req)}
                  className={`px-3 py-1 border font-mono text-[10px] uppercase cursor-pointer ${
                    req.issuingEnabled
                      ? 'border-[#64B99A]/50 text-[#64B99A]'
                      : 'border-[#D97979]/50 text-[#D97979]'
                  }`}
                >
                  {req.issuingEnabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px] font-mono text-[#C5D1DA]">
                <span>Lessons: {req.minLessonPercent}%</span>
                <span>Min Exam: {req.minExamScorePercent}%</span>
                <span>Labs: {req.requiredLabIds.length}</span>
                <span>PT Labs: {req.requiredPacketTracerLabIds.length}</span>
                <span>Expiry: {req.expiryMonths === 0 ? 'Never' : `${req.expiryMonths} mo`}</span>
                <span>Submission: {req.requireAssignmentSubmission ? 'Req' : 'Opt'}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  void handleSaveRequirementScore(
                    req,
                    req.minExamScorePercent >= 80 ? 70 : 80,
                    req.expiryMonths
                  )
                }
                className="px-3 py-1.5 border border-[#2A3946] hover:border-[#8BC7D8] text-[11px] cursor-pointer"
              >
                Toggle Min Score ({req.minExamScorePercent}% → {req.minExamScorePercent >= 80 ? 70 : 80}%)
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Packet Tracer Submissions Review */}
      {activeTab === 'submissions' && (
        <div className="border border-[#2A3946] bg-[#121B25] divide-y divide-[#2A3946]">
          {ptSubmissions.length === 0 ? (
            <p className="p-6 text-xs text-[#A9B8C5] text-center">
              No Packet Tracer submissions awaiting review.
            </p>
          ) : (
            ptSubmissions.map((sub) => (
              <div key={sub.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <p className="font-mono text-[#8BC7D8]">
                    {sub.labCode} · {sub.studentName} · Attempt #{sub.attemptNumber}
                  </p>
                  <p className="text-[#F2F6F9] font-medium">
                    {sub.originalFileName} ({sub.status.replace(/_/g, ' ')})
                  </p>
                  <p className="text-[#A9B8C5]">{sub.validationSummary}</p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 w-full lg:w-auto lg:min-w-[300px]">
                  <input
                    type="text"
                    placeholder="Instructor feedback..."
                    value={feedbackMap[sub.id] || ''}
                    onChange={(e) => setFeedbackMap((prev) => ({ ...prev, [sub.id]: e.target.value }))}
                    className="flex-1 px-3 py-1.5 bg-[#080C12] border border-[#2A3946] text-xs text-[#F2F6F9]"
                  />
                  <button
                    type="button"
                    onClick={() => void handleReviewSubmission(sub, 'approved')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#64B99A]/50 text-[#64B99A] cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleReviewSubmission(sub, 'revision_requested')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#D97979]/50 text-[#D97979] cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Revise
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Certificate Templates */}
      {activeTab === 'templates' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {templates.map((tpl) => (
            <div key={tpl.id} className="border border-[#2A3946] bg-[#121B25] p-5 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-[#8BC7D8] font-mono text-[10px]">
                <Award className="w-4 h-4" />
                <span>{tpl.id}</span>
              </div>
              <h3 className="font-display text-xl text-[#F2F6F9]">{tpl.name}</h3>
              <p className="text-[#C5D1DA]">{tpl.certificateTitle}</p>
              <p className="text-[#A9B8C5]">Issuer: {tpl.authorizedIssuer}</p>
              <p className="text-[11px] text-[#7E92A2] pt-2 border-t border-[#2A3946]">
                <ShieldAlert className="w-3 h-3 inline mr-1" />
                {tpl.disclaimer}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
