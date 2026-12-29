import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Printer, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  fetchUserCertificates,
  fetchUserEnrollments,
  fetchUserExamResults,
  fetchUserLabProgress,
  fetchUserVideoProgress,
} from '../services/firestoreService';
import type {
  CertificateRecord,
  EnrollmentRecord,
  VideoProgressRecord,
} from '../../shared/types';

interface SkillRow {
  domain: string;
  evidenceLabel: string;
  pct: number;
}

export function SkillPassportPage() {
  const { user, profile } = useAuth();
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [labProgress, setLabProgress] = useState<
    Record<string, { completedTasks: number; totalTasks: number; completed: boolean }>
  >({});
  const [examResults, setExamResults] = useState<
    Array<{ id: string; examTitle: string; percentage: number; passed: boolean }>
  >([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [videos, setVideos] = useState<VideoProgressRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    void Promise.all([
      fetchUserEnrollments(user.uid).catch(() => []),
      fetchUserLabProgress(user.uid).catch(() => ({})),
      fetchUserExamResults(user.uid).catch(() => []),
      fetchUserCertificates(user.uid).catch(() => []),
      fetchUserVideoProgress(user.uid).catch(() => []),
    ]).then(([enr, labs, ex, certs, vids]) => {
      setEnrollments(enr);
      setLabProgress(labs || {});
      setExamResults(ex);
      setCertificates(certs);
      setVideos(vids);
      setLoading(false);
    });
  }, [user]);

  const ratio = (ids: string[]) => {
    if (ids.length === 0) return { done: 0, total: 1, pct: 0 };
    let done = 0;
    let total = 0;
    for (const id of ids) {
      const p = labProgress[id];
      if (p) {
        done += p.completedTasks;
        total += p.totalTasks;
      } else {
        total += 3;
      }
    }
    return { done, total, pct: total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0 };
  };

  const linux = ratio([
    'linux-l1-fundamentals',
    'linux-l2-files',
    'linux-l3-permissions',
    'linux-l4-sysadmin',
    'linux-l7-security',
  ]);
  const net = ratio(['linux-l5-networking', 'net-packet-topology']);
  const prog = ratio(['linux-l6-bash', 'python-soc-parser']);
  const web = ratio(['web-owasp-audit']);
  const soc = ratio(['soc-siem-triage']);
  const foren = ratio(['forensics-evidence']);
  const cloud = ratio(['cloud-devsecops-hardening']);

  const skills: SkillRow[] = [
    { domain: 'Linux Systems & Hardening', evidenceLabel: `${linux.done}/${linux.total} lab tasks verified`, pct: linux.pct },
    { domain: 'Networking & Packet Analysis', evidenceLabel: `${net.done}/${net.total} lab tasks verified`, pct: net.pct },
    { domain: 'Bash & Python Security Automation', evidenceLabel: `${prog.done}/${prog.total} lab tasks verified`, pct: prog.pct },
    { domain: 'Web Application Security (OWASP)', evidenceLabel: `${web.done}/${web.total} lab tasks verified`, pct: web.pct },
    { domain: 'SOC Operations & Incident Response', evidenceLabel: `${soc.done}/${soc.total} lab tasks verified`, pct: soc.pct },
    { domain: 'Digital Forensics & Custody', evidenceLabel: `${foren.done}/${foren.total} lab tasks verified`, pct: foren.pct },
    { domain: 'Cloud & DevSecOps Security', evidenceLabel: `${cloud.done}/${cloud.total} lab tasks verified`, pct: cloud.pct },
  ];

  const completedLabs = Object.values(labProgress).filter((l) => l.completed).length;
  const passedExams = examResults.filter((e) => e.passed).length;

  return (
    <div className="bg-[#F1F5F7] text-[#15232D] min-h-screen">
      <section className="border-b border-[#D3DEE5] bg-[#FAFCFD]">
        <div className="max-w-6xl mx-auto px-6 py-14 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#477F9B]">
              Division N // Evidence-Based Competency Record
            </p>
            <h1 className="font-display text-4xl font-medium tracking-tight">
              DRAQENOR Skill Passport
            </h1>
            <p className="text-sm text-[#586B79] max-w-2xl">
              Every percentage below is computed strictly from server-verified Cyber Labs tasks, examinations, enrollments, and certificates stored in Cloud Firestore — never fabricated or awarded merely for viewing pages.
            </p>
          </div>
          {user && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#15232D] text-[#FAFCFD] text-xs font-medium hover:bg-[#202D39] cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Passport</span>
            </button>
          )}
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-6 py-12 space-y-10">
        {!user ? (
          <div className="p-10 border border-[#D3DEE5] bg-[#FAFCFD] text-center space-y-4">
            <ShieldCheck className="w-8 h-8 text-[#477F9B] mx-auto" />
            <h2 className="font-display text-2xl font-medium">Sign in to view your Skill Passport</h2>
            <p className="text-sm text-[#586B79] max-w-md mx-auto">
              Your competency profile pulls live evidence directly from your authenticated DRAQENOR account.
            </p>
            <Link
              to="/login"
              className="inline-block px-6 py-2.5 bg-[#15232D] text-[#FAFCFD] text-xs font-medium"
            >
              Sign In with Google
            </Link>
          </div>
        ) : loading ? (
          <p className="font-mono text-xs text-[#477F9B] uppercase tracking-[0.2em]">
            Loading verified Firestore records...
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-5 border-t border-l border-[#D3DEE5] bg-[#FAFCFD]">
              <div className="p-5 border-r border-b border-[#D3DEE5]">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#586B79]">
                  Operator
                </p>
                <p className="text-sm font-semibold mt-1 truncate">
                  {profile?.displayName || user.email}
                </p>
              </div>
              <div className="p-5 border-r border-b border-[#D3DEE5]">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#586B79]">
                  Courses
                </p>
                <p className="font-display text-3xl font-medium text-[#477F9B] tabular-nums mt-1">
                  {enrollments.length}
                </p>
              </div>
              <div className="p-5 border-r border-b border-[#D3DEE5]">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#586B79]">
                  Labs Verified
                </p>
                <p className="font-display text-3xl font-medium tabular-nums mt-1">
                  {completedLabs}
                </p>
              </div>
              <div className="p-5 border-r border-b border-[#D3DEE5]">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#586B79]">
                  Exams Passed
                </p>
                <p className="font-display text-3xl font-medium tabular-nums mt-1">
                  {passedExams}
                </p>
              </div>
              <div className="p-5 border-r border-b border-[#D3DEE5]">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#586B79]">
                  Certificates
                </p>
                <p className="font-display text-3xl font-medium text-[#477F9B] tabular-nums mt-1">
                  {certificates.length}
                </p>
              </div>
            </div>

            <section className="border border-[#D3DEE5] bg-[#FAFCFD] p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-[#D3DEE5] pb-3">
                <h2 className="font-display text-2xl font-medium">Demonstrated Domain Competencies</h2>
                <Link to="/cyber-labs" className="font-mono text-xs text-[#477F9B] hover:underline">
                  Verify More Skills →
                </Link>
              </div>
              <div className="space-y-4">
                {skills.map((s) => (
                  <div key={s.domain} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[#15232D]">{s.domain}</span>
                      <span className="font-mono text-[11px] text-[#586B79] tabular-nums">
                        {s.evidenceLabel} • <strong className="text-[#477F9B]">{s.pct}%</strong>
                      </span>
                    </div>
                    <div className="h-2 bg-[#DCE5EB]">
                      <div className="h-full bg-[#477F9B]" style={{ width: `${s.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="border border-[#D3DEE5] bg-[#FAFCFD] p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#477F9B]" />
                <h2 className="font-display text-2xl font-medium">Verified Certificates &amp; Study Activity</h2>
              </div>
              {certificates.length === 0 ? (
                <p className="text-xs text-[#586B79]">
                  No internal certificates issued yet. Pass an examination in the{' '}
                  <Link to="/exams" className="text-[#477F9B] hover:underline">
                    Examination Centre
                  </Link>{' '}
                  to earn a verifiable record.
                </p>
              ) : (
                <div className="divide-y divide-[#D3DEE5]">
                  {certificates.map((cert) => (
                    <div key={cert.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                      <div>
                        <p className="font-medium text-[#15232D]">{cert.courseTitle}</p>
                        <p className="font-mono text-[10px] text-[#586B79]">
                          Verification Code: {cert.certificateCode}
                        </p>
                      </div>
                      <Link
                        to={`/verify?code=${encodeURIComponent(cert.certificateCode)}`}
                        className="font-mono text-[#477F9B] hover:underline"
                      >
                        Verify Record →
                      </Link>
                    </div>
                  ))}
                </div>
              )}
              <p className="text-[11px] text-[#586B79] pt-2 border-t border-[#D3DEE5]">
                Additional activity recorded: {videos.filter((v) => v.watched).length} video lectures watched. Internal DRAQENOR certificates represent platform training completion and are not government-accredited qualifications.
              </p>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
