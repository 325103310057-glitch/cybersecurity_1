import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Download, Play, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { formatFirestoreError } from '../lib/firebase';
import { COURSES, LEARNING_PATHS } from '../data/catalog';
import { getYouTubeThumbnailUrl } from '../data/videos';
import { downloadCertificatePdf } from '../lib/certificatePdf';
import {
  fetchUserBookmarks,
  fetchUserCertificates,
  fetchUserEnrollments,
  fetchUserExamResults,
  fetchUserLabProgress,
  fetchUserNotifications,
  fetchUserVideoProgress,
  markNotificationRead,
  toggleBookmark,
} from '../services/firestoreService';
import type {
  BookmarkRecord,
  CertificateRecord,
  EnrollmentRecord,
  NotificationRecord,
  VideoProgressRecord,
} from '../../shared/types';

export function StudentOverviewPage() {
  const { user, profile, resendVerification } = useAuth();
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [examResults, setExamResults] = useState<
    Array<{ id: string; examTitle: string; percentage: number; passed: boolean }>
  >([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [videoProgress, setVideoProgress] = useState<VideoProgressRecord[]>([]);
  const [labProgress, setLabProgress] = useState<
    Record<string, { completedTasks: number; totalTasks: number; completed: boolean }>
  >({});
  const [verifyMsg, setVerifyMsg] = useState('');

  useEffect(() => {
    if (!user) return;
    void Promise.all([
      fetchUserEnrollments(user.uid).catch(() => []),
      fetchUserExamResults(user.uid).catch(() => []),
      fetchUserCertificates(user.uid).catch(() => []),
      fetchUserNotifications(user.uid).catch(() => []),
      fetchUserVideoProgress(user.uid).catch(() => []),
      fetchUserLabProgress(user.uid).catch(() => ({})),
    ]).then(([enr, ex, certs, notifs, vids, labs]) => {
      setEnrollments(enr);
      setExamResults(ex);
      setCertificates(certs);
      setNotifications(notifs);
      setVideoProgress(vids);
      setLabProgress(labs || {});
    });
  }, [user]);

  const avgProgress =
    enrollments.length > 0
      ? Math.round(
          enrollments.reduce((s, e) => s + (e.progressPercent || 0), 0) /
            enrollments.length
        )
      : 0;
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-10">
      <div className="space-y-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#477F9B]">
          Student Overview
        </p>
        <h1 className="font-display text-4xl font-medium tracking-tight text-[#15232D]">
          Welcome, {profile?.displayName || 'Learner'}
        </h1>
        <p className="text-sm text-[#586B79]">
          All metrics below reflect your live Cloud Firestore records.
        </p>
      </div>

      {user && !user.emailVerified && (
        <div className="p-4 border border-[#477F9B]/35 bg-[#FAFCFD] flex flex-wrap items-center justify-between gap-4 text-xs">
          <span className="text-[#15232D]">
            Your email address is not yet verified. Verify it to unlock full account privileges.
          </span>
          <button
            type="button"
            onClick={async () => {
              await resendVerification().catch(() => {});
              setVerifyMsg('Verification email sent.');
            }}
            className="font-mono text-[#477F9B] font-medium hover:underline cursor-pointer"
          >
            {verifyMsg || 'Resend Verification Email'}
          </button>
        </div>
      )}

      {/* KPI Strip — Porcelain & Titanium */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-l border-[#D3DEE5] bg-[#FAFCFD]">
        <div className="p-6 border-r border-b border-[#D3DEE5]">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#586B79]">
            Enrolled Courses
          </p>
          <p className="font-display text-3xl font-medium text-[#477F9B] tabular-nums mt-2">
            {enrollments.length}
          </p>
        </div>
        <div className="p-6 border-r border-b border-[#D3DEE5]">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#586B79]">
            Average Progress
          </p>
          <p className="font-display text-3xl font-medium text-[#15232D] tabular-nums mt-2">
            {avgProgress}%
          </p>
        </div>
        <div className="p-6 border-r border-b border-[#D3DEE5]">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#586B79]">
            Exams Completed
          </p>
          <p className="font-display text-3xl font-medium text-[#15232D] tabular-nums mt-2">
            {examResults.length}
          </p>
        </div>
        <div className="p-6 border-r border-b border-[#D3DEE5]">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#586B79]">
            Certificates Earned
          </p>
          <p className="font-display text-3xl font-medium text-[#477F9B] tabular-nums mt-2">
            {certificates.length}
          </p>
        </div>
      </div>

      {/* Cyber Labs Quick Launch & Progress Strip */}
      <section className="border border-[#D3DEE5] bg-[#FAFCFD] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#477F9B]">
            DRAQENOR Cyber Labs
          </p>
          <h2 className="font-display text-xl font-medium text-[#15232D]">
            {Object.values(labProgress).filter((l) => l.completed).length} labs completed •{' '}
            {Object.values(labProgress).reduce((s, l) => s + l.completedTasks, 0)} tasks verified
          </h2>
          <p className="text-xs text-[#586B79]">
            Launch an isolated Linux terminal across Linux L1–L7, Networking, Python, Bash, Web Security, SOC, Forensics, and Cloud labs.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link
            to="/cyber-labs"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#15232D] text-[#FAFCFD] text-xs font-medium hover:bg-[#202D39] transition-colors whitespace-nowrap"
          >
            <span>Cyber Labs</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            to="/missions"
            className="px-3.5 py-2.5 border border-[#D3DEE5] text-[#15232D] text-xs font-medium hover:border-[#477F9B] whitespace-nowrap"
          >
            Missions
          </Link>
          <Link
            to="/soc-centre"
            className="px-3.5 py-2.5 border border-[#D3DEE5] text-[#15232D] text-xs font-medium hover:border-[#477F9B] whitespace-nowrap"
          >
            SOC Range
          </Link>
          <Link
            to="/ai-mentor"
            className="px-3.5 py-2.5 border border-[#D3DEE5] text-[#15232D] text-xs font-medium hover:border-[#477F9B] whitespace-nowrap"
          >
            AI Mentor
          </Link>
          <Link
            to="/skill-passport"
            className="px-3.5 py-2.5 border border-[#D3DEE5] text-[#15232D] text-xs font-medium hover:border-[#477F9B] whitespace-nowrap"
          >
            Skill Passport
          </Link>
        </div>
      </section>

      {/* Active Enrollments */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-medium text-[#15232D]">Active Enrollments</h2>
          <Link
            to="/courses"
            className="font-mono text-xs text-[#477F9B] hover:text-[#15232D] transition-colors hover:underline"
          >
            Browse Catalogue
          </Link>
        </div>

        {enrollments.length === 0 ? (
          <div className="p-8 border border-[#D3DEE5] bg-[#FAFCFD] space-y-4">
            <p className="text-sm text-[#586B79]">
              You have not enrolled in any courses yet.
            </p>
            <Link
              to="/courses"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#15232D] text-[#FAFCFD] text-xs font-medium hover:bg-[#202D39] transition-colors"
            >
              <span>Start Foundations Track</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-[#D3DEE5] border border-[#D3DEE5] bg-[#FAFCFD]">
            {enrollments.map((e) => (
              <Link
                key={e.id}
                to={`/courses/${e.courseId}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 hover:bg-[#DCE5EB]/45 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium text-[#15232D]">{e.courseTitle}</p>
                  <p className="text-xs text-[#586B79] font-mono tabular-nums mt-0.5">
                    {e.completedLessons} / {e.totalLessons} lessons completed
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-32 h-1.5 bg-[#DCE5EB]">
                    <div
                      className="h-full bg-[#477F9B]"
                      style={{ width: `${e.progressPercent}%` }}
                    />
                  </div>
                  <span className="font-mono text-xs text-[#477F9B] font-medium tabular-nums w-10 text-right">
                    {e.progressPercent}%
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Continue Watching Videos */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-medium text-[#15232D]">Continue Watching</h2>
          <Link
            to="/youtube-hub"
            className="font-mono text-xs text-[#477F9B] hover:text-[#15232D] transition-colors hover:underline"
          >
            Open Video Learning Centre
          </Link>
        </div>

        {videoProgress.length === 0 ? (
          <div className="p-6 border border-[#D3DEE5] bg-[#FAFCFD] flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#586B79]">
              Videos you play or mark watched inside DRAQENOR will appear here automatically.
            </p>
            <Link
              to="/youtube-hub"
              className="font-mono text-xs text-[#477F9B] hover:underline whitespace-nowrap"
            >
              Browse Verified Lectures →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {videoProgress.slice(0, 4).map((vp) => (
              <Link
                key={vp.id}
                to={`/youtube-hub?v=${encodeURIComponent(vp.videoId)}`}
                className="group border border-[#D3DEE5] bg-[#FAFCFD] hover:border-[#477F9B] transition-colors overflow-hidden"
              >
                <div className="relative aspect-video bg-[#15232D] overflow-hidden">
                  <img
                    src={getYouTubeThumbnailUrl(vp.youtubeId)}
                    alt={vp.videoTitle}
                    className="w-full h-full object-cover opacity-85 group-hover:scale-[1.03] transition-transform duration-500"
                    loading="lazy"
                  />
                  <span className="absolute inset-0 flex items-center justify-center bg-[#080C12]/30">
                    <Play className="w-5 h-5 text-[#FAFCFD] fill-current" />
                  </span>
                  {vp.watched && (
                    <span className="absolute top-2 right-2 inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#080C12]/90 font-mono text-[10px] text-[#64B99A]">
                      <CheckCircle2 className="w-3 h-3" /> Watched
                    </span>
                  )}
                </div>
                <div className="p-3.5 space-y-1">
                  <p className="text-xs font-medium text-[#15232D] line-clamp-2 leading-snug">
                    {vp.videoTitle}
                  </p>
                  <p className="font-mono text-[10px] text-[#586B79] truncate">{vp.channelName}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Unread Notifications Summary */}
      {unreadCount > 0 && (
        <div className="p-5 border border-[#D3DEE5] bg-[#FAFCFD] flex items-center justify-between text-xs">
          <span className="text-[#15232D]">
            You have {unreadCount} unread notification{unreadCount > 1 ? 's' : ''}.
          </span>
          <Link
            to="/dashboard/notifications"
            className="font-mono text-[#477F9B] hover:underline"
          >
            View Notifications
          </Link>
        </div>
      )}
    </div>
  );
}

export function StudentCoursesPage() {
  const { user } = useAuth();
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);

  useEffect(() => {
    if (!user) return;
    void fetchUserEnrollments(user.uid).then(setEnrollments).catch(() => {});
  }, [user]);

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#477F9B]">
          Curriculum
        </p>
        <h1 className="font-display text-4xl font-medium text-[#15232D]">My Courses</h1>
      </div>
      {enrollments.length === 0 ? (
        <div className="p-8 border border-[#D3DEE5] bg-[#FAFCFD] space-y-5">
          <p className="text-sm text-[#586B79]">No enrolled courses yet.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {COURSES.slice(0, 2).map((c) => (
              <Link
                key={c.id}
                to={`/courses/${c.id}`}
                className="p-5 border border-[#D3DEE5] bg-[#F1F5F7] hover:border-[#477F9B] transition-colors"
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#477F9B]">
                  {c.level}
                </p>
                <p className="font-display text-xl font-medium text-[#15232D] mt-1">
                  {c.title}
                </p>
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {enrollments.map((enr) => (
            <Link
              key={enr.id}
              to={`/courses/${enr.courseId}`}
              className="border border-[#D3DEE5] bg-[#FAFCFD] p-6 space-y-4 hover:border-[#477F9B] transition-colors"
            >
              <div className="flex justify-between font-mono text-[11px] text-[#586B79]">
                <span className="capitalize">{enr.status}</span>
                <span className="tabular-nums text-[#477F9B] font-medium">
                  {enr.progressPercent}%
                </span>
              </div>
              <h2 className="font-display text-2xl font-medium text-[#15232D]">
                {enr.courseTitle}
              </h2>
              <div className="h-1.5 bg-[#DCE5EB]">
                <div
                  className="h-full bg-[#477F9B]"
                  style={{ width: `${enr.progressPercent}%` }}
                />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function StudentRoadmapPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#477F9B]">
          Progression
        </p>
        <h1 className="font-display text-4xl font-medium text-[#15232D]">Learning Roadmap</h1>
      </div>
      <div className="space-y-5">
        {LEARNING_PATHS.map((p) => (
          <div key={p.id} className="border border-[#D3DEE5] bg-[#FAFCFD] p-6 space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#477F9B]">
              {p.levelNumber} · {p.estimatedDuration}
            </p>
            <h2 className="font-display text-2xl font-medium text-[#15232D]">{p.title}</h2>
            <p className="text-xs text-[#586B79]">{p.topics.join(' · ')}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function StudentSavedPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<BookmarkRecord[]>([]);

  const reload = () => {
    if (!user) return;
    void fetchUserBookmarks(user.uid).then(setItems).catch(() => {});
  };

  useEffect(reload, [user]);

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#477F9B]">
          Bookmarks
        </p>
        <h1 className="font-display text-4xl font-medium text-[#15232D]">Saved Resources</h1>
      </div>
      {items.length === 0 ? (
        <div className="p-8 border border-[#D3DEE5] bg-[#FAFCFD] space-y-3">
          <p className="text-sm text-[#586B79]">
            No bookmarked courses, videos, or channels yet.
          </p>
          <Link to="/youtube-hub" className="font-mono text-xs text-[#477F9B] hover:underline">
            Explore Video Learning Centre →
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-[#D3DEE5] border border-[#D3DEE5] bg-[#FAFCFD]">
          {items.map((item) => (
            <div
              key={item.id}
              className="p-5 flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#477F9B]">
                  {item.itemType}
                </p>
                <p className="text-sm font-medium text-[#15232D] truncate">{item.title}</p>
                {item.subtitle && (
                  <p className="text-xs text-[#586B79] truncate">{item.subtitle}</p>
                )}
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {item.url && item.url.startsWith('http') ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-xs text-[#477F9B] hover:underline"
                  >
                    Open
                  </a>
                ) : item.url ? (
                  <Link
                    to={item.url}
                    className="font-mono text-xs text-[#477F9B] hover:underline"
                  >
                    Open
                  </Link>
                ) : null}
                <button
                  type="button"
                  onClick={async () => {
                    if (!user) return;
                    await toggleBookmark(user.uid, {
                      itemId: item.itemId,
                      itemType: item.itemType,
                      title: item.title,
                    });
                    reload();
                  }}
                  className="p-1.5 text-[#586B79] hover:text-[#B84B4B] cursor-pointer"
                  aria-label="Remove bookmark"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function StudentExamsPage() {
  const { user } = useAuth();
  const [results, setResults] = useState<
    Array<{
      id: string;
      examTitle: string;
      score: number;
      totalMarks: number;
      percentage: number;
      passed: boolean;
    }>
  >([]);

  useEffect(() => {
    if (!user) return;
    void fetchUserExamResults(user.uid).then(setResults).catch(() => {});
  }, [user]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#477F9B]">
            Assessments
          </p>
          <h1 className="font-display text-4xl font-medium text-[#15232D]">My Examinations</h1>
        </div>
        <Link
          to="/exams"
          className="px-5 py-2.5 bg-[#15232D] text-[#FAFCFD] text-xs font-medium hover:bg-[#202D39] transition-colors"
        >
          Take an Exam
        </Link>
      </div>

      {results.length === 0 ? (
        <div className="p-8 border border-[#D3DEE5] bg-[#FAFCFD] text-sm text-[#586B79]">
          No completed examination attempts recorded yet.
        </div>
      ) : (
        <div className="overflow-x-auto border border-[#D3DEE5] bg-[#FAFCFD]">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#D3DEE5] text-left font-mono text-[10px] uppercase tracking-[0.14em] text-[#586B79] bg-[#F1F5F7]">
                <th className="py-3.5 px-5 font-medium">Assessment</th>
                <th className="py-3.5 px-5 font-medium text-right">Score</th>
                <th className="py-3.5 px-5 font-medium text-right">Percentage</th>
                <th className="py-3.5 px-5 font-medium text-right">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D3DEE5]">
              {results.map((r) => (
                <tr key={r.id}>
                  <td className="py-4 px-5 font-medium text-[#15232D]">{r.examTitle}</td>
                  <td className="py-4 px-5 text-right font-mono tabular-nums text-[#586B79]">
                    {r.score}/{r.totalMarks}
                  </td>
                  <td className="py-4 px-5 text-right font-mono tabular-nums text-[#15232D]">
                    {r.percentage}%
                  </td>
                  <td
                    className={`py-4 px-5 text-right font-mono text-xs font-medium ${
                      r.passed ? 'text-[#2E7D63]' : 'text-[#B84B4B]'
                    }`}
                  >
                    {r.passed ? 'Passed' : 'Needs Review'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function StudentCertificatesPage() {
  const { user } = useAuth();
  const [certs, setCerts] = useState<CertificateRecord[]>([]);

  useEffect(() => {
    if (!user) return;
    void fetchUserCertificates(user.uid).then(setCerts).catch(() => {});
  }, [user]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#477F9B]">
            Credentials
          </p>
          <h1 className="font-display text-4xl font-medium text-[#15232D]">My Certificates</h1>
        </div>
        <Link to="/verify" className="font-mono text-xs text-[#477F9B] hover:underline">
          Verification Page
        </Link>
      </div>
      {certs.length === 0 ? (
        <div className="p-8 border border-[#D3DEE5] bg-[#FAFCFD] text-sm text-[#586B79]">
          Complete 100% of a course&apos;s lessons to claim an official downloadable PDF certificate.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {certs.map((c) => (
            <div
              key={c.id}
              className="border border-[#477F9B]/40 bg-[#FAFCFD] p-6 space-y-4"
            >
              <p className="text-xs text-[#477F9B] font-mono">{c.certificateCode}</p>
              <h2 className="font-display text-2xl font-medium text-[#15232D]">
                {c.courseTitle}
              </h2>
              <p className="text-xs text-[#586B79]">Issued to {c.studentName}</p>
              <button
                type="button"
                onClick={() => downloadCertificatePdf(c)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#15232D] text-[#FAFCFD] text-xs font-medium hover:bg-[#202D39] transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function StudentNotificationsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<NotificationRecord[]>([]);

  const reload = () => {
    if (!user) return;
    void fetchUserNotifications(user.uid).then(setItems).catch(() => {});
  };
  useEffect(reload, [user]);

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#477F9B]">
          Updates
        </p>
        <h1 className="font-display text-4xl font-medium text-[#15232D]">Notifications</h1>
      </div>
      {items.length === 0 ? (
        <div className="p-8 border border-[#D3DEE5] bg-[#FAFCFD] text-sm text-[#586B79]">
          No notifications right now.
        </div>
      ) : (
        <div className="divide-y divide-[#D3DEE5] border border-[#D3DEE5] bg-[#FAFCFD]">
          {items.map((n) => (
            <div
              key={n.id}
              className="p-5 flex items-start justify-between gap-4"
            >
              <div className="space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#477F9B]">
                  {n.category} {n.read ? '' : '· Unread'}
                </p>
                <p className="text-sm font-medium text-[#15232D]">{n.title}</p>
                <p className="text-xs text-[#586B79]">{n.message}</p>
              </div>
              {!n.read && (
                <button
                  type="button"
                  onClick={async () => {
                    await markNotificationRead(n.id);
                    reload();
                  }}
                  className="font-mono text-xs text-[#477F9B] hover:underline shrink-0 cursor-pointer"
                >
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function StudentProfilePage() {
  const { profile, updateOwnProfile } = useAuth();
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [specialization, setSpecialization] = useState(
    profile?.specialization || 'Foundations Track'
  );
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    profile?.notificationsEnabled ?? true
  );
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName || '');
    setBio(profile.bio || '');
    setSpecialization(profile.specialization || 'Foundations Track');
    setNotificationsEnabled(profile.notificationsEnabled ?? true);
  }, [profile]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSavedMsg('');
    setErrorMsg('');
    setSaving(true);
    try {
      await updateOwnProfile({
        displayName,
        bio,
        specialization,
        notificationsEnabled,
      });
      setSavedMsg('Profile preferences updated in Cloud Firestore.');
    } catch (err) {
      setErrorMsg(formatFirestoreError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-8">
      <div className="space-y-1">
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#477F9B]">
          Account
        </p>
        <h1 className="font-display text-4xl font-medium text-[#15232D]">
          Profile &amp; Settings
        </h1>
      </div>
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="border border-[#D3DEE5] bg-[#FAFCFD] p-8 space-y-5"
      >
        <div className="space-y-1.5">
          <label className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#586B79]">
            Full Name
          </label>
          <input
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full px-4 py-2.5 bg-[#F1F5F7] border border-[#D3DEE5] text-sm text-[#15232D] outline-none focus:border-[#477F9B] transition-colors"
          />
        </div>
        <div className="space-y-1.5">
          <label className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#586B79]">
            Email (Read-Only)
          </label>
          <input
            type="email"
            disabled
            value={profile?.email || ''}
            className="w-full px-4 py-2.5 bg-[#DCE5EB]/55 border border-[#D3DEE5] text-sm text-[#586B79]"
          />
        </div>
        <div className="space-y-1.5">
          <label className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#586B79]">
            Target Specialization
          </label>
          <select
            value={specialization}
            onChange={(e) => setSpecialization(e.target.value)}
            className="w-full px-4 py-2.5 bg-[#F1F5F7] border border-[#D3DEE5] text-sm text-[#15232D] outline-none focus:border-[#477F9B] transition-colors"
          >
            <option>Foundations Track</option>
            <option>Web Application Security</option>
            <option>SOC &amp; Incident Response</option>
            <option>Cloud Security Architecture</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#586B79]">
            Bio
          </label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full p-4 bg-[#F1F5F7] border border-[#D3DEE5] text-sm text-[#15232D] outline-none focus:border-[#477F9B] transition-colors"
          />
        </div>
        <label className="flex items-center gap-2.5 text-xs text-[#586B79] cursor-pointer">
          <input
            type="checkbox"
            checked={notificationsEnabled}
            onChange={(e) => setNotificationsEnabled(e.target.checked)}
            className="accent-[#477F9B]"
          />
          <span>Enable in-app course and examination notifications</span>
        </label>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-[#15232D] text-[#FAFCFD] text-xs font-medium hover:bg-[#202D39] transition-colors cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
          {savedMsg && <span className="font-mono text-xs text-[#2E7D63]">{savedMsg}</span>}
          {errorMsg && (
            <span className="font-mono text-xs text-[#B84B4B]" role="alert">
              {errorMsg}
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
