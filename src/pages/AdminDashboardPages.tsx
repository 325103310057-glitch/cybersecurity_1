import { useEffect, useState, type FormEvent } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CheckCircle2, RefreshCw, Trash2, Tv, Users } from 'lucide-react';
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
  adminToggleUserSuspend,
  adminUpdateUserRole,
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

  useEffect(() => {
    void fetchAdminOverview()
      .then((res) => setData(res))
      .catch(() => {});
  }, []);

  const chartData = [
    { name: 'Users', count: data.users.length },
    { name: 'Courses', count: COURSES.length },
    { name: 'Enrollments', count: data.enrollmentsCount },
    { name: 'Exams', count: data.examResultsCount },
    { name: 'Certificates', count: data.certificatesCount },
  ];

  return (
    <div className="space-y-10">
      <div className="space-y-2">
        <p className="text-xs tracking-[0.2em] text-[#C7A875]">Control Center</p>
        <h1 className="font-display text-4xl text-[#F2EBDD]">Platform Overview</h1>
        <p className="text-sm text-[#B8B0A3]">
          Real-time totals aggregated directly from Cloud Firestore.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-l hairline-border">
        <div className="p-6 border-r border-b hairline-border bg-[#141312]">
          <p className="text-xs text-[#B8B0A3]">Registered Users</p>
          <p className="font-display text-3xl text-[#C7A875] tabular-nums mt-2">
            {data.users.length}
          </p>
        </div>
        <div className="p-6 border-r border-b hairline-border bg-[#141312]">
          <p className="text-xs text-[#B8B0A3]">Active Enrollments</p>
          <p className="font-display text-3xl text-[#F2EBDD] tabular-nums mt-2">
            {data.enrollmentsCount}
          </p>
        </div>
        <div className="p-6 border-r border-b hairline-border bg-[#141312]">
          <p className="text-xs text-[#B8B0A3]">Graded Exams</p>
          <p className="font-display text-3xl text-[#F2EBDD] tabular-nums mt-2">
            {data.examResultsCount}
          </p>
        </div>
        <div className="p-6 border-r border-b hairline-border bg-[#141312]">
          <p className="text-xs text-[#B8B0A3]">Issued Certificates</p>
          <p className="font-display text-3xl text-[#C7A875] tabular-nums mt-2">
            {data.certificatesCount}
          </p>
        </div>
      </div>

      <div className="border hairline-border bg-[#141312] p-6 space-y-4">
        <h2 className="font-display text-2xl text-[#F2EBDD]">Platform Activity</h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <XAxis dataKey="name" stroke="#B8B0A3" fontSize={12} tickLine={false} />
              <YAxis stroke="#B8B0A3" fontSize={12} tickLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#191817',
                  borderColor: 'rgba(199,168,117,0.35)',
                  color: '#F2EBDD',
                  fontSize: 12,
                }}
              />
              <Bar dataKey="count" fill="#C7A875" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

export function AdminUsersPage() {
  const { user, isSuperAdmin } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState('');

  const reload = () => {
    void fetchAdminOverview()
      .then((res) => setUsers(res.users))
      .catch(() => {});
  };
  useEffect(reload, []);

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
        <h1 className="font-display text-4xl text-[#F2EBDD]">User Management</h1>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search users..."
          className="px-4 py-2 bg-[#191817] border hairline-border text-xs text-[#F2EBDD] outline-none focus:border-[#C7A875]"
        />
      </div>
      {msg && <p className="text-xs text-[#C7A875]">{msg}</p>}
      <div className="overflow-x-auto border hairline-border bg-[#141312]">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b hairline-border text-left text-xs text-[#B8B0A3]">
              <th className="py-3 px-5 font-medium">User</th>
              <th className="py-3 px-5 font-medium">Email</th>
              <th className="py-3 px-5 font-medium">Role</th>
              <th className="py-3 px-5 font-medium text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F2EBDD]/10">
            {filtered.map((u) => (
              <tr key={u.uid}>
                <td className="py-3.5 px-5 text-[#F2EBDD]">{u.displayName}</td>
                <td className="py-3.5 px-5 text-xs text-[#B8B0A3]">{u.email}</td>
                <td className="py-3.5 px-5">
                  {isSuperAdmin ? (
                    <select
                      value={u.role}
                      onChange={async (e) => {
                        if (!user) return;
                        await adminUpdateUserRole(
                          u.uid,
                          e.target.value as UserProfile['role'],
                          user.uid,
                          user.email || ''
                        );
                        setMsg(`Updated role for ${u.displayName}.`);
                        reload();
                      }}
                      className="bg-[#191817] border hairline-border px-2.5 py-1 text-xs text-[#F2EBDD]"
                    >
                      <option value="student">student</option>
                      <option value="instructor">instructor</option>
                      <option value="admin">admin</option>
                      <option value="super_admin">super_admin</option>
                    </select>
                  ) : (
                    <span className="text-xs text-[#C7A875] capitalize">
                      {u.role.replace('_', ' ')}
                    </span>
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
                    className="text-xs text-[#B8B0A3] hover:text-[#C7A875] cursor-pointer"
                  >
                    {u.suspended ? 'Reactivate' : 'Suspend'}
                  </button>
                </td>
              </tr>
            ))}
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
      if (data?.verified) {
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
          <h1 className="font-display text-4xl text-[#F2EBDD]">
            Video &amp; Channel Management
          </h1>
          <p className="text-xs text-[#B8B0A3] mt-1">
            Verify live YouTube embeds via oEmbed, assign videos to lessons, and curate official channels.
          </p>
        </div>

        <div className="flex items-center border hairline-border bg-[#141312] p-1">
          <button
            type="button"
            onClick={() => {
              setAdminTab('videos');
              setMsg('');
            }}
            className={`px-4 py-2 text-xs inline-flex items-center gap-2 cursor-pointer ${
              adminTab === 'videos'
                ? 'bg-[#C7A875] text-[#101010] font-semibold'
                : 'text-[#B8B0A3] hover:text-[#F2EBDD]'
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
            className={`px-4 py-2 text-xs inline-flex items-center gap-2 cursor-pointer ${
              adminTab === 'channels'
                ? 'bg-[#C7A875] text-[#101010] font-semibold'
                : 'text-[#B8B0A3] hover:text-[#F2EBDD]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Channels ({channels.length})</span>
          </button>
        </div>
      </div>

      {msg && <p className="text-xs text-[#C7A875]" role="status">{msg}</p>}

      {adminTab === 'videos' ? (
        <div className="space-y-8">
          <form
            onSubmit={(e) => void handleAddVideo(e)}
            className="border hairline-border bg-[#141312] p-6 space-y-4"
          >
            <h2 className="text-sm font-medium text-[#F2EBDD]">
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
                className="flex-1 px-3.5 py-2 bg-[#191817] border hairline-border text-xs text-[#F2EBDD] outline-none focus:border-[#C7A875]"
              />
              <button
                type="button"
                disabled={verifying}
                onClick={() => void handleVerifyVideo()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 border border-[#C7A875] text-[#C7A875] text-xs hover:bg-[#C7A875]/10 cursor-pointer shrink-0 disabled:opacity-50"
              >
                {verifying ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : videoVerified ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#6B9E78]" />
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
                className="px-3.5 py-2 bg-[#191817] border hairline-border text-xs text-[#F2EBDD] outline-none focus:border-[#C7A875]"
              />
              <input
                required
                placeholder="Channel / Educator Name"
                value={videoChannelName}
                onChange={(e) => setVideoChannelName(e.target.value)}
                className="px-3.5 py-2 bg-[#191817] border hairline-border text-xs text-[#F2EBDD] outline-none focus:border-[#C7A875]"
              />
              <select
                value={videoCategory}
                onChange={(e) => setVideoCategory(e.target.value as VideoCategory)}
                className="px-3.5 py-2 bg-[#191817] border hairline-border text-xs text-[#F2EBDD]"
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
                className="px-3.5 py-2 bg-[#191817] border hairline-border text-xs text-[#F2EBDD]"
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
                className="px-3.5 py-2 bg-[#191817] border hairline-border text-xs text-[#F2EBDD]"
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
                className="px-3.5 py-2 bg-[#191817] border hairline-border text-xs text-[#F2EBDD] disabled:opacity-50"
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
              className="w-full p-3 bg-[#191817] border hairline-border text-xs text-[#F2EBDD] outline-none focus:border-[#C7A875]"
            />

            <label className="inline-flex items-center gap-2 text-xs text-[#B8B0A3] cursor-pointer">
              <input
                type="checkbox"
                checked={videoEmbedAllowed}
                onChange={(e) => setVideoEmbedAllowed(e.target.checked)}
                className="accent-[#C7A875]"
              />
              <span>Embedding permitted by publisher</span>
            </label>

            <div>
              <button
                type="submit"
                className="px-5 py-2 bg-[#C7A875] text-[#101010] text-xs font-semibold cursor-pointer"
              >
                Save Video
              </button>
            </div>
          </form>

          <div className="divide-y divide-[#F2EBDD]/10 border hairline-border bg-[#141312]">
            {videos.map((v) => (
              <div key={v.id} className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={getYouTubeThumbnailUrl(v.youtubeId)}
                    alt={v.title}
                    className="w-20 aspect-video object-cover bg-[#101010] border border-[#292725] shrink-0"
                    loading="lazy"
                  />
                  <div className="min-w-0">
                    <p className="text-sm text-[#F2EBDD] truncate">{v.title}</p>
                    <p className="text-xs text-[#B8B0A3] truncate">
                      {v.channelName} · {v.category} · {v.level} ·{' '}
                      <span className="font-mono text-[#C7A875]">{v.youtubeId}</span>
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
                  className="p-1.5 text-[#B8B0A3] hover:text-red-300 cursor-pointer shrink-0"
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
            className="border hairline-border bg-[#141312] p-6 space-y-4"
          >
            <h2 className="text-sm font-medium text-[#F2EBDD]">Add Verified Channel</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                required
                placeholder="Channel Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="px-3.5 py-2 bg-[#191817] border hairline-border text-xs text-[#F2EBDD] outline-none"
              />
              <input
                placeholder="@handle"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                className="px-3.5 py-2 bg-[#191817] border hairline-border text-xs text-[#F2EBDD] outline-none"
              />
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as YouTubeChannelItem['category'])
                }
                className="px-3.5 py-2 bg-[#191817] border hairline-border text-xs text-[#F2EBDD]"
              >
                {YOUTUBE_CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as YouTubeChannelItem['level'])}
                className="px-3.5 py-2 bg-[#191817] border hairline-border text-xs text-[#F2EBDD]"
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
              className="w-full px-3.5 py-2 bg-[#191817] border hairline-border text-xs text-[#F2EBDD] outline-none"
            />
            <textarea
              rows={2}
              placeholder="Channel description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 bg-[#191817] border hairline-border text-xs text-[#F2EBDD] outline-none"
            />
            <div>
              <button
                type="submit"
                className="px-5 py-2 bg-[#C7A875] text-[#101010] text-xs font-semibold cursor-pointer"
              >
                Save Channel
              </button>
            </div>
          </form>

          <div className="divide-y divide-[#F2EBDD]/10 border hairline-border bg-[#141312]">
            {channels.map((ch) => (
              <div key={ch.id} className="p-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm text-[#F2EBDD] truncate">{ch.name}</p>
                  <p className="text-xs text-[#B8B0A3] truncate">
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
                  className="p-1.5 text-[#B8B0A3] hover:text-red-300 cursor-pointer"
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
      <h1 className="font-display text-4xl text-[#F2EBDD]">Announcements</h1>
      <form
        onSubmit={(e) => void handlePublish(e)}
        className="border hairline-border bg-[#141312] p-6 space-y-4"
      >
        <input
          required
          placeholder="Announcement title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full px-4 py-2.5 bg-[#191817] border hairline-border text-sm text-[#F2EBDD] outline-none"
        />
        <textarea
          required
          rows={3}
          placeholder="Announcement message"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="w-full p-4 bg-[#191817] border hairline-border text-sm text-[#F2EBDD] outline-none"
        />
        <div className="flex items-center gap-4">
          <select
            value={audience}
            onChange={(e) =>
              setAudience(e.target.value as 'all' | 'students' | 'instructors')
            }
            className="px-3 py-2 bg-[#191817] border hairline-border text-xs text-[#F2EBDD]"
          >
            <option value="all">All Users</option>
            <option value="students">Students</option>
            <option value="instructors">Instructors</option>
          </select>
          <button
            type="submit"
            className="px-5 py-2 bg-[#C7A875] text-[#101010] text-xs font-semibold cursor-pointer"
          >
            Publish
          </button>
        </div>
      </form>

      <div className="space-y-4">
        {list.map((ann) => (
          <div key={ann.id} className="border hairline-border bg-[#141312] p-5 space-y-1.5">
            <p className="text-xs text-[#C7A875] capitalize">Audience: {ann.audience}</p>
            <h2 className="text-base text-[#F2EBDD]">{ann.title}</h2>
            <p className="text-xs text-[#B8B0A3]">{ann.body}</p>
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
      <h1 className="font-display text-4xl text-[#F2EBDD]">Audit Logs</h1>
      {logs.length === 0 ? (
        <div className="p-8 border hairline-border bg-[#141312] text-sm text-[#B8B0A3]">
          No administrative audit entries recorded yet.
        </div>
      ) : (
        <div className="overflow-x-auto border hairline-border bg-[#141312]">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b hairline-border text-left text-[#B8B0A3]">
                <th className="py-3 px-4 font-medium">Actor</th>
                <th className="py-3 px-4 font-medium">Action</th>
                <th className="py-3 px-4 font-medium">Target</th>
                <th className="py-3 px-4 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EBDD]/10">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="py-3 px-4 text-[#F2EBDD]">{l.actorEmail}</td>
                  <td className="py-3 px-4 font-mono text-[#C7A875]">{l.action}</td>
                  <td className="py-3 px-4 font-mono text-[#B8B0A3]">{l.target}</td>
                  <td className="py-3 px-4 text-[#B8B0A3]">{l.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
