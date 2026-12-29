import { useEffect, useState, type FormEvent } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CheckCircle2, Lock, RefreshCw, Shield, ShieldCheck, Trash2, Tv, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getAuthBearerHeader } from '../lib/firebase';
import { COURSES } from '../data/catalog';
import { DEFAULT_YOUTUBE_CHANNELS, YOUTUBE_CATEGORIES } from '../data/youtube';
import {
  VERIFIED_YOUTUBE_VIDEOS,
  VIDEO_CATEGORIES,
  extractYouTubeVideoId,
  getYouTubeThumbnailUrl,
} from '../data/videos';
import {
  adminReconcileUsers,
  adminToggleUserSuspend,
  deleteYouTubeChannel,
  deleteYouTubeVideo,
  fetchAdminOverview,
  fetchAnnouncements,
  fetchFirestoreYouTubeChannels,
  fetchFirestoreYouTubeVideos,
  publishAnnouncement,
  upsertYouTubeChannel,
  upsertYouTubeVideo,
} from '../services/firestoreService';
import type {
  UserProfile,
  VideoCategory,
  YouTubeChannelItem,
  YouTubeVideoItem,
} from '../../shared/types';

export function AdminOverviewPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<{
    users: UserProfile[];
    enrollmentsCount: number;
    examResultsCount: number;
    certificatesCount: number;
  }>({
    users: [],
    enrollmentsCount: 0,
    examResultsCount: 0,
    certificatesCount: 0,
  });
  const [serverStatus, setServerStatus] = useState<{
    allowlistCount: number;
    verified: boolean;
    error?: string;
  } | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const headers = await getAuthBearerHeader();
        const res = await fetch('/api/admin/overview', { headers });
        if (res.status === 401 || res.status === 403) {
          setServerStatus({
            allowlistCount: 2,
            verified: false,
            error: 'Access denied by server authorization.',
          });
          navigate('/dashboard', { replace: true });
          return;
        }
        if (res.ok) {
          const json = (await res.json()) as { allowlistCount?: number; authorized?: boolean };
          setServerStatus({
            allowlistCount: json.allowlistCount ?? 2,
            verified: Boolean(json.authorized),
          });
        }
      } catch {
        setServerStatus({ allowlistCount: 2, verified: false });
      }
    })();
    void fetchAdminOverview()
      .then((res) => setData(res))
      .catch(() => {});
  }, [navigate]);

  const chartData = [
    { name: 'Users', count: data.users.length },
    { name: 'Courses', count: COURSES.length },
    { name: 'Enrollments', count: data.enrollmentsCount },
    { name: 'Exams', count: data.examResultsCount },
    { name: 'Certificates', count: data.certificatesCount },
  ];

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#8BC7D8]">
            Intelligence Command Centre
          </p>
          <h1 className="font-display text-4xl font-medium tracking-tight text-[#F2F6F9]">
            Platform Overview
          </h1>
          <p className="text-sm text-[#A9B8C5]">
            Real-time totals aggregated directly from Cloud Firestore.
          </p>
        </div>
        {serverStatus?.verified && (
          <div className="inline-flex items-center gap-2 px-3.5 py-2 border hairline-glacial bg-[#121B25] font-mono text-[11px] text-[#8BC7D8]">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Two-Account Authorization Active ({serverStatus.allowlistCount} verified admins)</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-l hairline-dark">
        <div className="p-6 border-r border-b hairline-dark bg-[#121B25]">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A9B8C5]">
            Registered Users
          </p>
          <p className="font-display text-3xl font-medium text-[#8BC7D8] tabular-nums mt-2">
            {data.users.length}
          </p>
        </div>
        <div className="p-6 border-r border-b hairline-dark bg-[#121B25]">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A9B8C5]">
            Active Enrollments
          </p>
          <p className="font-display text-3xl font-medium text-[#F2F6F9] tabular-nums mt-2">
            {data.enrollmentsCount}
          </p>
        </div>
        <div className="p-6 border-r border-b hairline-dark bg-[#121B25]">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A9B8C5]">
            Graded Exams
          </p>
          <p className="font-display text-3xl font-medium text-[#F2F6F9] tabular-nums mt-2">
            {data.examResultsCount}
          </p>
        </div>
        <div className="p-6 border-r border-b hairline-dark bg-[#121B25]">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A9B8C5]">
            Issued Certificates
          </p>
          <p className="font-display text-3xl font-medium text-[#8BC7D8] tabular-nums mt-2">
            {data.certificatesCount}
          </p>
        </div>
      </div>

      <div className="border hairline-dark bg-[#121B25] p-6 space-y-4">
        <h2 className="font-display text-2xl font-medium text-[#F2F6F9]">Platform Activity</h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <XAxis dataKey="name" stroke="#A9B8C5" fontSize={12} tickLine={false} />
              <YAxis stroke="#A9B8C5" fontSize={12} tickLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#121B25',
                  borderColor: '#2A3946',
                  color: '#F2F6F9',
                  fontSize: 12,
                }}
              />
              <Bar dataKey="count" fill="#8BC7D8" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

export function AdminUsersPage() {
  const { user } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState('');
  const [reconciling, setReconciling] = useState(false);

  const reload = () => {
    void fetchAdminOverview()
      .then((res) => setUsers(res.users))
      .catch(() => {});
  };
  useEffect(reload, []);

  const handleReconcile = async () => {
    if (!user) return;
    setReconciling(true);
    setMsg('');
    try {
      const result = await adminReconcileUsers(users, user.uid, user.email || '');
      setMsg(
        `Checked ${result.checked} accounts: ${result.authorizedCount} authorized administrator(s), ${result.revokedCount} stale privilege(s) reverted to Student.`
      );
      reload();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Unable to reconcile roles.');
    } finally {
      setReconciling(false);
    }
  };

  const filtered = users.filter((u) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      u.displayName?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#8BC7D8]">
            Access Control
          </p>
          <h1 className="font-display text-4xl font-medium text-[#F2F6F9]">User Management</h1>
          <p className="text-xs text-[#A9B8C5]">
            Roles are strictly governed by the verified two-account server policy and cannot be escalated manually.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={reconciling || users.length === 0}
            onClick={() => void handleReconcile()}
            className="inline-flex items-center gap-2 px-4 py-2 border hairline-glacial text-[#8BC7D8] font-mono text-xs hover:bg-[#8BC7D8]/10 cursor-pointer disabled:opacity-50 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${reconciling ? 'animate-spin' : ''}`} />
            <span>Reconcile Roles</span>
          </button>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search users..."
            className="px-4 py-2 bg-[#080C12] border hairline-dark text-xs text-[#F2F6F9] placeholder-[#A9B8C5]/50 outline-none focus:border-[#8BC7D8] transition-colors"
          />
        </div>
      </div>
      {msg && (
        <p className="font-mono text-xs text-[#8BC7D8]" role="status">
          {msg}
        </p>
      )}
      <div className="overflow-x-auto border hairline-dark bg-[#121B25]">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b hairline-dark text-left font-mono text-[10px] uppercase tracking-[0.14em] text-[#A9B8C5] bg-[#18212B]/60">
              <th className="py-3 px-5 font-medium">User</th>
              <th className="py-3 px-5 font-medium">Email</th>
              <th className="py-3 px-5 font-medium">Role</th>
              <th className="py-3 px-5 font-medium text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2A3946]">
            {filtered.map((u) => {
              const isPrivileged = u.role === 'super_admin' || u.role === 'admin' || u.role === 'instructor';
              return (
                <tr key={u.uid} className="hover:bg-[#18212B]/40 transition-colors">
                  <td className="py-3.5 px-5 text-[#F2F6F9]">{u.displayName}</td>
                  <td className="py-3.5 px-5 text-xs font-mono text-[#A9B8C5]">{u.email}</td>
                  <td className="py-3.5 px-5">
                    {u.role === 'super_admin' ? (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 font-mono text-[10px] tracking-wider uppercase border hairline-glacial text-[#8BC7D8]">
                        <Shield className="w-3 h-3" />
                        Administrator
                      </span>
                    ) : isPrivileged ? (
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 font-mono text-[10px] tracking-wider uppercase border border-[#D6A75D]/50 text-[#D6A75D]">
                        Legacy ({u.role}) — Reconcile
                      </span>
                    ) : (
                      <span className="text-xs text-[#A9B8C5]">Student</span>
                    )}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        if (!user) return;
                        await adminToggleUserSuspend(
                          u.uid,
                          !u.suspended,
                          user.uid,
                          user.email || ''
                        );
                        reload();
                      }}
                      className="font-mono text-xs text-[#A9B8C5] hover:text-[#8BC7D8] cursor-pointer transition-colors"
                    >
                      {u.suspended ? 'Reactivate' : 'Suspend'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminYouTubePage() {
  const { user } = useAuth();
  const [adminTab, setAdminTab] = useState<'videos' | 'channels'>('videos');

  // Channels state
  const [channels, setChannels] = useState<YouTubeChannelItem[]>(DEFAULT_YOUTUBE_CHANNELS);
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [category, setCategory] =
    useState<YouTubeChannelItem['category']>('Networking & Fundamentals');
  const [level, setLevel] = useState<YouTubeChannelItem['level']>('Beginner');
  const [officialUrl, setOfficialUrl] = useState('https://www.youtube.com/@');
  const [description, setDescription] = useState('');

  // Videos state
  const [videos, setVideos] = useState<YouTubeVideoItem[]>(VERIFIED_YOUTUBE_VIDEOS);
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [videoChannelName, setVideoChannelName] = useState('');
  const [videoCategory, setVideoCategory] = useState<VideoCategory>('Cybersecurity Fundamentals');
  const [videoLevel, setVideoLevel] = useState<YouTubeVideoItem['level']>('Beginner');
  const [videoCourseId, setVideoCourseId] = useState('');
  const [videoLessonId, setVideoLessonId] = useState('');
  const [videoDescription, setVideoDescription] = useState('');
  const [videoEmbedAllowed, setVideoEmbedAllowed] = useState(true);
  const [videoVerified, setVideoVerified] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [msg, setMsg] = useState('');

  const reload = () => {
    void fetchFirestoreYouTubeChannels().then((remote) => {
      const merged = new Map<string, YouTubeChannelItem>();
      DEFAULT_YOUTUBE_CHANNELS.forEach((c) => merged.set(c.id, c));
      remote.forEach((r) => merged.set(r.id, { ...merged.get(r.id), ...r }));
      setChannels(Array.from(merged.values()));
    });
    void fetchFirestoreYouTubeVideos().then((remote) => {
      const merged = new Map<string, YouTubeVideoItem>();
      VERIFIED_YOUTUBE_VIDEOS.forEach((v) => merged.set(v.id, v));
      remote.forEach((r) => merged.set(r.id, { ...merged.get(r.id), ...r }));
      setVideos(Array.from(merged.values()));
    });
  };
  useEffect(reload, []);

  const selectedCourseObj = COURSES.find((c) => c.id === videoCourseId);
  const availableLessons = selectedCourseObj
    ? selectedCourseObj.modules.flatMap((m) => m.lessons)
    : [];

  const handleVerifyVideo = async () => {
    const id = extractYouTubeVideoId(videoUrlInput);
    if (!id) {
      setMsg('Enter a valid YouTube video URL or 11-character video ID first.');
      return;
    }
    setVerifying(true);
    setMsg('');
    try {
      const headers = await getAuthBearerHeader();
      const res = await fetch('/api/youtube/oembed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ videoId: id }),
      });
      const data = await res.json();
      if (data?.available || data?.verified) {
        setVideoTitle(data.title || '');
        setVideoChannelName(data.authorName || '');
        setVideoEmbedAllowed(Boolean(data.embedAllowed));
        setVideoVerified(true);
        setMsg(`Verified "${data.title}" by ${data.authorName}.`);
      } else {
        setVideoVerified(false);
        setMsg(data?.error || 'Could not verify embed availability on YouTube.');
      }
    } catch {
      setMsg('Network error while checking YouTube oEmbed API.');
    } finally {
      setVerifying(false);
    }
  };

  const handleAddVideo = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const ytId = extractYouTubeVideoId(videoUrlInput);
    if (!ytId) {
      setMsg('Invalid YouTube video URL or ID.');
      return;
    }
    const id = `vid-${ytId}`;
    await upsertYouTubeVideo(
      {
        id,
        youtubeId: ytId,
        title: videoTitle.trim(),
        channelName: videoChannelName.trim(),
        category: videoCategory,
        level: videoLevel,
        description: videoDescription.trim(),
        courseId: videoCourseId || undefined,
        lessonId: videoLessonId || undefined,
        embedAllowed: videoEmbedAllowed,
        verified: videoVerified,
      },
      user.uid,
      user.email || ''
    );
    setVideoUrlInput('');
    setVideoTitle('');
    setVideoChannelName('');
    setVideoDescription('');
    setVideoCourseId('');
    setVideoLessonId('');
    setVideoVerified(false);
    setMsg('Video saved to Cloud Firestore and published to the Video Learning Centre.');
    reload();
  };

  const handleAddChannel = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const id = `yt-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48)}`;
    await upsertYouTubeChannel(
      {
        id,
        name,
        handle,
        category,
        level,
        description,
        officialUrl,
        verified: true,
        relatedCourseIds: [],
      },
      user.uid,
      user.email || ''
    );
    setName('');
    setHandle('');
    setDescription('');
    setOfficialUrl('https://www.youtube.com/@');
    setMsg('Channel reference saved to Cloud Firestore.');
    reload();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#8BC7D8] mb-1">
            Media Curation
          </p>
          <h1 className="font-display text-4xl font-medium text-[#F2F6F9]">
            Video &amp; Channel Management
          </h1>
          <p className="text-xs text-[#A9B8C5] mt-1">
            Verify live YouTube embeds via oEmbed, assign videos to lessons, and curate official channels.
          </p>
        </div>

        <div className="flex items-center border hairline-dark bg-[#121B25] p-1">
          <button
            type="button"
            onClick={() => {
              setAdminTab('videos');
              setMsg('');
            }}
            className={`px-4 py-2 font-mono text-xs inline-flex items-center gap-2 cursor-pointer transition-colors ${
              adminTab === 'videos'
                ? 'bg-[#8BC7D8] text-[#080C12] font-semibold'
                : 'text-[#A9B8C5] hover:text-[#F2F6F9]'
            }`}
          >
            <Tv className="w-3.5 h-3.5" />
            <span>Videos ({videos.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAdminTab('channels');
              setMsg('');
            }}
            className={`px-4 py-2 font-mono text-xs inline-flex items-center gap-2 cursor-pointer transition-colors ${
              adminTab === 'channels'
                ? 'bg-[#8BC7D8] text-[#080C12] font-semibold'
                : 'text-[#A9B8C5] hover:text-[#F2F6F9]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Channels ({channels.length})</span>
          </button>
        </div>
      </div>

      {msg && (
        <p className="font-mono text-xs text-[#8BC7D8]" role="status">
          {msg}
        </p>
      )}

      {adminTab === 'videos' ? (
        <div className="space-y-8">
          <form
            onSubmit={(e) => void handleAddVideo(e)}
            className="border hairline-dark bg-[#121B25] p-6 space-y-4"
          >
            <h2 className="text-sm font-medium text-[#F2F6F9]">
              Add Verified Embedded Video
            </h2>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                required
                placeholder="Paste YouTube URL (watch, youtu.be, or embed) or 11-char ID"
                value={videoUrlInput}
                onChange={(e) => {
                  setVideoUrlInput(e.target.value);
                  setVideoVerified(false);
                }}
                className="flex-1 px-3.5 py-2 bg-[#080C12] border hairline-dark text-xs text-[#F2F6F9] placeholder-[#A9B8C5]/50 outline-none focus:border-[#8BC7D8] transition-colors"
              />
              <button
                type="button"
                disabled={verifying}
                onClick={() => void handleVerifyVideo()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 border hairline-glacial text-[#8BC7D8] font-mono text-xs hover:bg-[#8BC7D8]/10 cursor-pointer shrink-0 disabled:opacity-50 transition-colors"
              >
                {verifying ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : videoVerified ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#64B99A]" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>Verify via YouTube</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                required
                placeholder="Exact Video Title"
                value={videoTitle}
                onChange={(e) => setVideoTitle(e.target.value)}
                className="px-3.5 py-2 bg-[#080C12] border hairline-dark text-xs text-[#F2F6F9] placeholder-[#A9B8C5]/50 outline-none focus:border-[#8BC7D8] transition-colors"
              />
              <input
                required
                placeholder="Channel / Educator Name"
                value={videoChannelName}
                onChange={(e) => setVideoChannelName(e.target.value)}
                className="px-3.5 py-2 bg-[#080C12] border hairline-dark text-xs text-[#F2F6F9] placeholder-[#A9B8C5]/50 outline-none focus:border-[#8BC7D8] transition-colors"
              />
              <select
                value={videoCategory}
                onChange={(e) => setVideoCategory(e.target.value as VideoCategory)}
                className="px-3.5 py-2 bg-[#080C12] border hairline-dark text-xs text-[#F2F6F9]"
              >
                {VIDEO_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={videoLevel}
                onChange={(e) =>
                  setVideoLevel(e.target.value as YouTubeVideoItem['level'])
                }
                className="px-3.5 py-2 bg-[#080C12] border hairline-dark text-xs text-[#F2F6F9]"
              >
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
              <select
                value={videoCourseId}
                onChange={(e) => {
                  setVideoCourseId(e.target.value);
                  setVideoLessonId('');
                }}
                className="px-3.5 py-2 bg-[#080C12] border hairline-dark text-xs text-[#F2F6F9]"
              >
                <option value="">Assign to Course (Optional)</option>
                {COURSES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
              <select
                value={videoLessonId}
                disabled={!selectedCourseObj}
                onChange={(e) => setVideoLessonId(e.target.value)}
                className="px-3.5 py-2 bg-[#080C12] border hairline-dark text-xs text-[#F2F6F9] disabled:opacity-50"
              >
                <option value="">Assign to Lesson (Optional)</option>
                {availableLessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.title}
                  </option>
                ))}
              </select>
            </div>

            <textarea
              rows={2}
              placeholder="Concise educational description"
              value={videoDescription}
              onChange={(e) => setVideoDescription(e.target.value)}
              className="w-full p-3 bg-[#080C12] border hairline-dark text-xs text-[#F2F6F9] placeholder-[#A9B8C5]/50 outline-none focus:border-[#8BC7D8] transition-colors"
            />

            <label className="inline-flex items-center gap-2 text-xs text-[#A9B8C5] cursor-pointer">
              <input
                type="checkbox"
                checked={videoEmbedAllowed}
                onChange={(e) => setVideoEmbedAllowed(e.target.checked)}
                className="accent-[#8BC7D8]"
              />
              <span>Embedding permitted by publisher</span>
            </label>

            <div>
              <button
                type="submit"
                className="px-5 py-2 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold hover:bg-[#A6D7E5] transition-colors cursor-pointer"
              >
                Save Video
              </button>
            </div>
          </form>

          <div className="divide-y divide-[#2A3946] border hairline-dark bg-[#121B25]">
            {videos.map((v) => (
              <div key={v.id} className="p-4 flex items-center justify-between gap-4 hover:bg-[#18212B]/40 transition-colors">
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={getYouTubeThumbnailUrl(v.youtubeId)}
                    alt={v.title}
                    className="w-20 aspect-video object-cover bg-[#080C12] border border-[#2A3946] shrink-0"
                    loading="lazy"
                  />
                  <div className="min-w-0">
                    <p className="text-sm text-[#F2F6F9] truncate">{v.title}</p>
                    <p className="text-xs text-[#A9B8C5] truncate">
                      {v.channelName} · {v.category} · {v.level} ·{' '}
                      <span className="font-mono text-[#8BC7D8]">{v.youtubeId}</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!user) return;
                    await deleteYouTubeVideo(v.id, user.uid, user.email || '');
                    reload();
                  }}
                  className="p-1.5 text-[#A9B8C5] hover:text-[#D97979] cursor-pointer shrink-0 transition-colors"
                  aria-label={`Remove ${v.title}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          <form
            onSubmit={(e) => void handleAddChannel(e)}
            className="border hairline-dark bg-[#121B25] p-6 space-y-4"
          >
            <h2 className="text-sm font-medium text-[#F2F6F9]">Add Verified Channel</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                required
                placeholder="Channel Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="px-3.5 py-2 bg-[#080C12] border hairline-dark text-xs text-[#F2F6F9] placeholder-[#A9B8C5]/50 outline-none focus:border-[#8BC7D8]"
              />
              <input
                placeholder="@handle"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                className="px-3.5 py-2 bg-[#080C12] border hairline-dark text-xs text-[#F2F6F9] placeholder-[#A9B8C5]/50 outline-none focus:border-[#8BC7D8]"
              />
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as YouTubeChannelItem['category'])
                }
                className="px-3.5 py-2 bg-[#080C12] border hairline-dark text-xs text-[#F2F6F9]"
              >
                {YOUTUBE_CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as YouTubeChannelItem['level'])}
                className="px-3.5 py-2 bg-[#080C12] border hairline-dark text-xs text-[#F2F6F9]"
              >
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
                <option>All Levels</option>
              </select>
            </div>
            <input
              type="url"
              required
              placeholder="https://www.youtube.com/@channel"
              value={officialUrl}
              onChange={(e) => setOfficialUrl(e.target.value)}
              className="w-full px-3.5 py-2 bg-[#080C12] border hairline-dark text-xs text-[#F2F6F9] outline-none focus:border-[#8BC7D8]"
            />
            <textarea
              rows={2}
              placeholder="Channel description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 bg-[#080C12] border hairline-dark text-xs text-[#F2F6F9] placeholder-[#A9B8C5]/50 outline-none focus:border-[#8BC7D8]"
            />
            <div>
              <button
                type="submit"
                className="px-5 py-2 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold hover:bg-[#A6D7E5] transition-colors cursor-pointer"
              >
                Save Channel
              </button>
            </div>
          </form>

          <div className="divide-y divide-[#2A3946] border hairline-dark bg-[#121B25]">
            {channels.map((ch) => (
              <div key={ch.id} className="p-4 flex items-center justify-between gap-4 hover:bg-[#18212B]/40 transition-colors">
                <div className="min-w-0">
                  <p className="text-sm text-[#F2F6F9] truncate">{ch.name}</p>
                  <p className="text-xs text-[#A9B8C5] truncate">
                    {ch.category} · {ch.level} · {ch.officialUrl}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!user) return;
                    await deleteYouTubeChannel(ch.id, user.uid, user.email || '');
                    reload();
                  }}
                  className="p-1.5 text-[#A9B8C5] hover:text-[#D97979] cursor-pointer transition-colors"
                  aria-label={`Remove ${ch.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminAnnouncementsPage() {
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<'all' | 'students' | 'instructors'>('all');
  const [list, setList] = useState<
    Array<{ id: string; title: string; body: string; audience: string }>
  >([]);

  const reload = () => {
    void fetchAnnouncements().then(setList).catch(() => {});
  };
  useEffect(reload, []);

  const handlePublish = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    await publishAnnouncement(title, body, audience, user.uid, user.email || '');
    setTitle('');
    setBody('');
    reload();
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#8BC7D8] mb-1">
          Broadcasts
        </p>
        <h1 className="font-display text-4xl font-medium text-[#F2F6F9]">Announcements</h1>
      </div>
      <form
        onSubmit={(e) => void handlePublish(e)}
        className="border hairline-dark bg-[#121B25] p-6 space-y-4"
      >
        <input
          required
          placeholder="Announcement title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full px-4 py-2.5 bg-[#080C12] border hairline-dark text-sm text-[#F2F6F9] placeholder-[#A9B8C5]/50 outline-none focus:border-[#8BC7D8]"
        />
        <textarea
          required
          rows={3}
          placeholder="Announcement message"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="w-full p-4 bg-[#080C12] border hairline-dark text-sm text-[#F2F6F9] placeholder-[#A9B8C5]/50 outline-none focus:border-[#8BC7D8]"
        />
        <div className="flex items-center gap-4">
          <select
            value={audience}
            onChange={(e) =>
              setAudience(e.target.value as 'all' | 'students' | 'instructors')
            }
            className="px-3 py-2 bg-[#080C12] border hairline-dark text-xs text-[#F2F6F9]"
          >
            <option value="all">All Users</option>
            <option value="students">Students</option>
            <option value="instructors">Instructors</option>
          </select>
          <button
            type="submit"
            className="px-5 py-2 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold hover:bg-[#A6D7E5] transition-colors cursor-pointer"
          >
            Publish
          </button>
        </div>
      </form>

      <div className="space-y-4">
        {list.map((ann) => (
          <div key={ann.id} className="border hairline-dark bg-[#121B25] p-5 space-y-1.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8BC7D8]">
              Audience: {ann.audience}
            </p>
            <h2 className="text-base font-medium text-[#F2F6F9]">{ann.title}</h2>
            <p className="text-xs text-[#A9B8C5]">{ann.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminAuditPage() {
  const [logs, setLogs] = useState<
    Array<{ id: string; actorEmail: string; action: string; target: string; details: string }>
  >([]);

  useEffect(() => {
    void fetchAdminOverview()
      .then((res) => setLogs(res.auditLogs))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#8BC7D8] mb-1">
          Compliance
        </p>
        <h1 className="font-display text-4xl font-medium text-[#F2F6F9]">Audit Logs</h1>
      </div>
      {logs.length === 0 ? (
        <div className="p-8 border hairline-dark bg-[#121B25] text-sm text-[#A9B8C5]">
          No administrative audit entries recorded yet.
        </div>
      ) : (
        <div className="overflow-x-auto border hairline-dark bg-[#121B25]">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b hairline-dark text-left font-mono text-[10px] uppercase tracking-[0.14em] text-[#A9B8C5] bg-[#18212B]/60">
                <th className="py-3 px-4 font-medium">Actor</th>
                <th className="py-3 px-4 font-medium">Action</th>
                <th className="py-3 px-4 font-medium">Target</th>
                <th className="py-3 px-4 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2A3946]">
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-[#18212B]/40 transition-colors">
                  <td className="py-3 px-4 text-[#F2F6F9]">{l.actorEmail}</td>
                  <td className="py-3 px-4 font-mono text-[#8BC7D8]">{l.action}</td>
                  <td className="py-3 px-4 font-mono text-[#A9B8C5]">{l.target}</td>
                  <td className="py-3 px-4 text-[#A9B8C5]">{l.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function AdminSettingsPage() {
  const navigate = useNavigate();
  const [settings, setSettings] = useState<{
    strictTwoAdminMode: boolean;
    authorizedAdmins: string[];
    requireVerifiedEmail: boolean;
    selfPromotionBlocked: boolean;
    customClaimsNote: string;
  } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    void (async () => {
      try {
        const headers = await getAuthBearerHeader();
        const res = await fetch('/api/admin/settings', { headers });
        if (res.status === 401 || res.status === 403) {
          navigate('/dashboard', { replace: true });
          return;
        }
        if (!res.ok) {
          setError('Unable to load server security posture.');
          return;
        }
        const json = await res.json();
        setSettings(json);
      } catch {
        setError('Unable to reach server security endpoint.');
      }
    })();
  }, [navigate]);

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#8BC7D8]">
          Access Governance
        </p>
        <h1 className="font-display text-4xl font-medium text-[#F2F6F9]">Security Settings</h1>
        <p className="text-sm text-[#A9B8C5]">
          Live authorization posture retrieved from the authenticated backend policy service.
        </p>
      </div>

      {error && (
        <div className="p-4 border border-[#D97979]/40 bg-[#121B25] font-mono text-xs text-[#D97979]">
          {error}
        </div>
      )}

      {settings && (
        <div className="space-y-6">
          <div className="border hairline-dark bg-[#121B25] p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-[#8BC7D8]">
              <Lock className="w-4 h-4" />
              <h2 className="text-sm font-medium">Authorized Administrator Accounts</h2>
            </div>
            <p className="text-xs text-[#A9B8C5]">
              Only these verified Google accounts are permitted to access administrative routes, APIs, and privileged Firestore operations. Matching is case-insensitive and enforced server-side.
            </p>
            <ul className="divide-y divide-[#2A3946] border hairline-dark">
              {settings.authorizedAdmins.map((email) => (
                <li
                  key={email}
                  className="px-4 py-3 flex items-center justify-between gap-4 text-sm"
                >
                  <span className="font-mono text-[#F2F6F9]">{email}</span>
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 font-mono text-[10px] tracking-wider uppercase border hairline-glacial text-[#8BC7D8]">
                    <Shield className="w-3 h-3" />
                    Authorized Admin
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 border-t border-l hairline-dark">
            <div className="p-5 border-r border-b hairline-dark bg-[#121B25] space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A9B8C5]">
                Strict Two-Admin Mode
              </p>
              <p className="text-sm font-medium text-[#64B99A]">
                {settings.strictTwoAdminMode ? 'Enforced' : 'Inactive'}
              </p>
            </div>
            <div className="p-5 border-r border-b hairline-dark bg-[#121B25] space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A9B8C5]">
                Verified Email Required
              </p>
              <p className="text-sm font-medium text-[#64B99A]">
                {settings.requireVerifiedEmail ? 'Required' : 'Optional'}
              </p>
            </div>
            <div className="p-5 border-r border-b hairline-dark bg-[#121B25] space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A9B8C5]">
                Self-Promotion &amp; Legacy Grants
              </p>
              <p className="text-sm font-medium text-[#64B99A]">
                {settings.selfPromotionBlocked ? 'Blocked' : 'Permitted'}
              </p>
            </div>
          </div>

          <div className="border hairline-dark bg-[#121B25] p-5 text-xs text-[#A9B8C5] leading-relaxed">
            <span className="text-[#F2F6F9] font-medium">Enforcement Architecture: </span>
            {settings.customClaimsNote}
          </div>
        </div>
      )}
    </div>
  );
}
