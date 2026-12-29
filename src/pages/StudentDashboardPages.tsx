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
  const [verifyMsg, setVerifyMsg] = useState('');

  useEffect(() => {
    if (!user) return;
    void Promise.all([
      fetchUserEnrollments(user.uid).catch(() => []),
      fetchUserExamResults(user.uid).catch(() => []),
      fetchUserCertificates(user.uid).catch(() => []),
      fetchUserNotifications(user.uid).catch(() => []),
      fetchUserVideoProgress(user.uid).catch(() => []),
    ]).then(([enr, ex, certs, notifs, vids]) => {
      setEnrollments(enr);
      setExamResults(ex);
      setCertificates(certs);
      setNotifications(notifs);
      setVideoProgress(vids);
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
        <p className="text-xs tracking-[0.2em] text-[#C7A875]">Student Overview</p>
        <h1 className="font-display text-4xl text-[#F2EBDD]">
          Welcome, {profile?.displayName || 'Learner'}
        </h1>
        <p className="text-sm text-[#B8B0A3]">
          All metrics below reflect your live Cloud Firestore records.
        </p>
      </div>

      {user && !user.emailVerified && (
        <div className="p-4 border hairline-gold bg-[#191817] flex flex-wrap items-center justify-between gap-4 text-xs">
          <span className="text-[#F2EBDD]">
            Your email address is not yet verified. Verify it to unlock full role privileges.
          </span>
          <button
            type="button"
            onClick={async () => {
              await resendVerification().catch(() => {});
              setVerifyMsg('Verification email sent.');
            }}
            className="text-[#C7A875] hover:underline cursor-pointer"
          >
            {verifyMsg || 'Resend Verification Email'}
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-l hairline-border">
        <div className="p-6 border-r border-b hairline-border bg-[#141312]">
          <p className="text-xs text-[#B8B0A3]">Enrolled Courses</p>
          <p className="font-display text-3xl text-[#C7A875] tabular-nums mt-2">
            {enrollments.length}
          </p>
        </div>
        <div className="p-6 border-r border-b hairline-border bg-[#141312]">
          <p className="text-xs text-[#B8B0A3]">Average Progress</p>
          <p className="font-display text-3xl text-[#F2EBDD] tabular-nums mt-2">
            {avgProgress}%
          </p>
        </div>
        <div className="p-6 border-r border-b hairline-border bg-[#141312]">
          <p className="text-xs text-[#B8B0A3]">Exams Completed</p>
          <p className="font-display text-3xl text-[#F2EBDD] tabular-nums mt-2">
            {examResults.length}
          </p>
        </div>
        <div className="p-6 border-r border-b hairline-border bg-[#141312]">
          <p className="text-xs text-[#B8B0A3]">Certificates Earned</p>
          <p className="font-display text-3xl text-[#C7A875] tabular-nums mt-2">
            {certificates.length}
          </p>
        </div>
      </div>

      {/* Continue Learning */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl text-[#F2EBDD]">Active Enrollments</h2>
          <Link to="/courses" className="text-xs text-[#C7A875] hover:underline">
            Browse Catalogue
          </Link>
        </div>

        {enrollments.length === 0 ? (
          <div className="p-8 border hairline-border bg-[#141312] space-y-3">
            <p className="text-sm text-[#B8B0A3]">
              You have not enrolled in any courses yet.
            </p>
            <Link
              to="/courses"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C7A875] text-[#101010] text-xs font-semibold"
            >
              <span>Start Foundations Track</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-[#F2EBDD]/10 border hairline-border bg-[#141312]">
            {enrollments.map((e) => (
              <Link
                key={e.id}
                to={`/courses/${e.courseId}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 hover:bg-[#191817] transition-colors"
              >
                <div>
                  <p className="text-sm text-[#F2EBDD]">{e.courseTitle}</p>
                  <p className="text-xs text-[#B8B0A3] tabular-nums mt-0.5">
                    {e.completedLessons} / {e.totalLessons} lessons completed
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-32 h-1 bg-[#292725]">
                    <div
                      className="h-full bg-[#C7A875]"
                      style={{ width: `${e.progressPercent}%` }}
                    />
                  </div>
                  <span className="text-xs text-[#C7A875] tabular-nums w-10 text-right">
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
          <h2 className="font-display text-2xl text-[#F2EBDD]">Continue Watching</h2>
          <Link to="/youtube-hub" className="text-xs text-[#C7A875] hover:underline">
            Open Video Learning Centre
          </Link>
        </div>

        {videoProgress.length === 0 ? (
          <div className="p-6 border hairline-border bg-[#141312] flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[#B8B0A3]">
              Videos you play or mark watched inside OBSIDIAN will appear here automatically.
            </p>
            <Link
              to="/youtube-hub"
              className="text-xs text-[#C7A875] hover:underline whitespace-nowrap"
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
                className="group border hairline-border bg-[#141312] hover:border-[#C7A875]/60 transition-colors overflow-hidden"
              >
                <div className="relative aspect-video bg-[#101010] overflow-hidden">
                  <img
                    src={getYouTubeThumbnailUrl(vp.youtubeId)}
                    alt={vp.videoTitle}
                    className="w-full h-full object-cover opacity-80 group-hover:scale-[1.03] transition-transform duration-500"
                    loading="lazy"
                  />
                  <span className="absolute inset-0 flex items-center justify-center bg-[#101010]/25">
                    <Play className="w-5 h-5 text-[#F2EBDD] fill-current" />
                  </span>
                  {vp.watched && (
                    <span className="absolute top-2 right-2 inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#101010]/90 text-[10px] text-[#6B9E78]">
                      <CheckCircle2 className="w-3 h-3" /> Watched
                    </span>
                  )}
                </div>
                <div className="p-3.5 space-y-1">
                  <p className="text-xs text-[#F2EBDD] line-clamp-2 leading-snug">
                    {vp.videoTitle}
                  </p>
                  <p className="text-[11px] text-[#B8B0A3] truncate">{vp.channelName}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Unread Notifications Summary */}
      {unreadCount > 0 && (
        <div className="p-5 border hairline-border bg-[#141312] flex items-center justify-between text-xs">
          <span className="text-[#F2EBDD]">
            You have {unreadCount} unread notification{unreadCount > 1 ? 's' : ''}.
          </span>
          <Link to="/dashboard/notifications" className="text-[#C7A875] hover:underline">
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
      <h1 className="font-display text-4xl text-[#F2EBDD]">My Courses</h1>
      {enrollments.length === 0 ? (
        <div className="p-8 border hairline-border bg-[#141312] space-y-4">
          <p className="text-sm text-[#B8B0A3]">No enrolled courses yet.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {COURSES.slice(0, 2).map((c) => (
              <Link
                key={c.id}
                to={`/courses/${c.id}`}
                className="p-5 border hairline-border hover:border-[#C7A875] transition-colors"
              >
                <p className="text-xs text-[#C7A875]">{c.level}</p>
                <p className="font-display text-xl text-[#F2EBDD] mt-1">{c.title}</p>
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
              className="border hairline-border bg-[#141312] p-6 space-y-4 hover:border-[#C7A875]"
            >
              <div className="flex justify-between text-xs text-[#B8B0A3]">
                <span className="capitalize">{enr.status}</span>
                <span className="tabular-nums text-[#C7A875]">{enr.progressPercent}%</span>
              </div>
              <h2 className="font-display text-2xl text-[#F2EBDD]">{enr.courseTitle}</h2>
              <div className="h-1 bg-[#292725]">
                <div
                  className="h-full bg-[#C7A875]"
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
      <h1 className="font-display text-4xl text-[#F2EBDD]">Learning Roadmap</h1>
      <div className="space-y-5">
        {LEARNING_PATHS.map((p) => (
          <div key={p.id} className="border hairline-border bg-[#141312] p-6 space-y-3">
            <p className="text-xs text-[#C7A875]">
              {p.levelNumber} · {p.estimatedDuration}
            </p>
            <h2 className="font-display text-2xl text-[#F2EBDD]">{p.title}</h2>
            <p className="text-xs text-[#B8B0A3]">{p.topics.join(' · ')}</p>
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
      <h1 className="font-display text-4xl text-[#F2EBDD]">Saved Resources</h1>
      {items.length === 0 ? (
        <div className="p-8 border hairline-border bg-[#141312] space-y-3">
          <p className="text-sm text-[#B8B0A3]">No bookmarked courses, videos, or channels yet.</p>
          <Link to="/youtube-hub" className="text-xs text-[#C7A875] hover:underline">
            Explore Video Learning Centre →
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-[#F2EBDD]/10 border hairline-border bg-[#141312]">
          {items.map((item) => (
            <div
              key={item.id}
              className="p-5 flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <p className="text-xs text-[#C7A875] capitalize">{item.itemType}</p>
                <p className="text-sm text-[#F2EBDD] truncate">{item.title}</p>
                {item.subtitle && (
                  <p className="text-xs text-[#B8B0A3] truncate">{item.subtitle}</p>
                )}
              </div>
              <div className="flex items-center gap-3 shrink-0">
                {item.url && item.url.startsWith('http') ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-[#C7A875] hover:underline"
                  >
                    Open
                  </a>
                ) : item.url ? (
                  <Link to={item.url} className="text-xs text-[#C7A875] hover:underline">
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
                  className="p-1.5 text-[#B8B0A3] hover:text-red-300 cursor-pointer"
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
      <div className="flex items-center justify-between">
        <h1 className="font-display text-4xl text-[#F2EBDD]">My Examinations</h1>
        <Link
          to="/exams"
          className="px-4 py-2 bg-[#C7A875] text-[#101010] text-xs font-semibold"
        >
          Take an Exam
        </Link>
      </div>

      {results.length === 0 ? (
        <div className="p-8 border hairline-border bg-[#141312] text-sm text-[#B8B0A3]">
          No completed examination attempts recorded yet.
        </div>
      ) : (
        <div className="overflow-x-auto border hairline-border bg-[#141312]">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b hairline-border text-left text-xs text-[#B8B0A3]">
                <th className="py-3.5 px-5 font-medium">Assessment</th>
                <th className="py-3.5 px-5 font-medium text-right">Score</th>
                <th className="py-3.5 px-5 font-medium text-right">Percentage</th>
                <th className="py-3.5 px-5 font-medium text-right">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EBDD]/10">
              {results.map((r) => (
                <tr key={r.id}>
                  <td className="py-4 px-5 text-[#F2EBDD]">{r.examTitle}</td>
                  <td className="py-4 px-5 text-right tabular-nums text-[#B8B0A3]">
                    {r.score}/{r.totalMarks}
                  </td>
                  <td className="py-4 px-5 text-right tabular-nums text-[#F2EBDD]">
                    {r.percentage}%
                  </td>
                  <td
                    className={`py-4 px-5 text-right text-xs ${
                      r.passed ? 'text-[#C7A875]' : 'text-red-300'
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
      <div className="flex items-center justify-between">
        <h1 className="font-display text-4xl text-[#F2EBDD]">My Certificates</h1>
        <Link to="/verify" className="text-xs text-[#C7A875] hover:underline">
          Verification Page
        </Link>
      </div>
      {certs.length === 0 ? (
        <div className="p-8 border hairline-border bg-[#141312] text-sm text-[#B8B0A3]">
          Complete 100% of a course&apos;s lessons to claim an official downloadable PDF certificate.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {certs.map((c) => (
            <div key={c.id} className="border hairline-gold bg-[#141312] p-6 space-y-4">
              <p className="text-xs text-[#C7A875] font-mono">{c.certificateCode}</p>
              <h2 className="font-display text-2xl text-[#F2EBDD]">{c.courseTitle}</h2>
              <p className="text-xs text-[#B8B0A3]">Issued to {c.studentName}</p>
              <button
                type="button"
                onClick={() => downloadCertificatePdf(c)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#C7A875] text-[#101010] text-xs font-semibold cursor-pointer"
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
      <h1 className="font-display text-4xl text-[#F2EBDD]">Notifications</h1>
      {items.length === 0 ? (
        <div className="p-8 border hairline-border bg-[#141312] text-sm text-[#B8B0A3]">
          No notifications right now.
        </div>
      ) : (
        <div className="divide-y divide-[#F2EBDD]/10 border hairline-border bg-[#141312]">
          {items.map((n) => (
            <div
              key={n.id}
              className="p-5 flex items-start justify-between gap-4"
            >
              <div className="space-y-1">
                <p className="text-xs text-[#C7A875] capitalize">
                  {n.category} {n.read ? '' : '· Unread'}
                </p>
                <p className="text-sm text-[#F2EBDD]">{n.title}</p>
                <p className="text-xs text-[#B8B0A3]">{n.message}</p>
              </div>
              {!n.read && (
                <button
                  type="button"
                  onClick={async () => {
                    await markNotificationRead(n.id);
                    reload();
                  }}
                  className="text-xs text-[#C7A875] hover:underline shrink-0 cursor-pointer"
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
      <h1 className="font-display text-4xl text-[#F2EBDD]">Profile & Settings</h1>
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="border hairline-border bg-[#141312] p-8 space-y-5"
      >
        <div className="space-y-1.5">
          <label className="text-xs text-[#B8B0A3]">Full Name</label>
          <input
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full px-4 py-2.5 bg-[#191817] border hairline-border text-sm text-[#F2EBDD] outline-none focus:border-[#C7A875]"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs text-[#B8B0A3]">Email (Read-Only)</label>
          <input
            type="email"
            disabled
            value={profile?.email || ''}
            className="w-full px-4 py-2.5 bg-[#101010] border hairline-border text-sm text-[#B8B0A3]"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs text-[#B8B0A3]">Target Specialization</label>
          <select
            value={specialization}
            onChange={(e) => setSpecialization(e.target.value)}
            className="w-full px-4 py-2.5 bg-[#191817] border hairline-border text-sm text-[#F2EBDD] outline-none focus:border-[#C7A875]"
          >
            <option>Foundations Track</option>
            <option>Web Application Security</option>
            <option>SOC & Incident Response</option>
            <option>Cloud Security Architecture</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs text-[#B8B0A3]">Bio</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full p-4 bg-[#191817] border hairline-border text-sm text-[#F2EBDD] outline-none focus:border-[#C7A875]"
          />
        </div>
        <label className="flex items-center gap-2.5 text-xs text-[#B8B0A3] cursor-pointer">
          <input
            type="checkbox"
            checked={notificationsEnabled}
            onChange={(e) => setNotificationsEnabled(e.target.checked)}
            className="accent-[#C7A875]"
          />
          <span>Enable in-app course and examination notifications</span>
        </label>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-[#C7A875] text-[#101010] text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
          {savedMsg && <span className="text-xs text-[#C7A875]">{savedMsg}</span>}
          {errorMsg && <span className="text-xs text-red-300" role="alert">{errorMsg}</span>}
        </div>
      </form>
    </div>
  );
}
