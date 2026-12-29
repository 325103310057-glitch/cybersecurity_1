import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Bookmark,
  CheckCircle2,
  Play,
  RefreshCw,
  Search,
  ShieldCheck,
  Tv,
  Users,
} from 'lucide-react';
import { DEFAULT_YOUTUBE_CHANNELS, YOUTUBE_CATEGORIES } from '../data/youtube';
import {
  VERIFIED_YOUTUBE_VIDEOS,
  VIDEO_CATEGORIES,
  getYouTubeThumbnailUrl,
} from '../data/videos';
import { COURSES } from '../data/catalog';
import { useAuth } from '../contexts/AuthContext';
import { getAuthBearerHeader } from '../lib/firebase';
import { VideoPlayer } from '../components/VideoPlayer';
import {
  fetchFirestoreYouTubeChannels,
  fetchFirestoreYouTubeVideos,
  fetchUserBookmarks,
  fetchUserVideoProgress,
  saveVideoProgress,
  toggleBookmark,
} from '../services/firestoreService';
import type {
  VideoProgressRecord,
  YouTubeChannelItem,
  YouTubeVideoItem,
} from '../../shared/types';

export function YouTubeHubPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const theaterRef = useRef<HTMLDivElement>(null);

  const [tab, setTab] = useState<'videos' | 'channels'>('videos');
  const [videos, setVideos] = useState<YouTubeVideoItem[]>(VERIFIED_YOUTUBE_VIDEOS);
  const [channels, setChannels] = useState<YouTubeChannelItem[]>(DEFAULT_YOUTUBE_CHANNELS);

  const [selectedVideoId, setSelectedVideoId] = useState<string>(
    searchParams.get('v') || VERIFIED_YOUTUBE_VIDEOS[0].id
  );
  const [autoPlaySelected, setAutoPlaySelected] = useState(false);

  const [videoCategory, setVideoCategory] = useState<string>('All');
  const [channelCategory, setChannelCategory] = useState<string>('All');
  const [level, setLevel] = useState<string>('All');
  const [search, setSearch] = useState('');

  const [savedVideoIds, setSavedVideoIds] = useState<Set<string>>(new Set());
  const [savedChannelIds, setSavedChannelIds] = useState<Set<string>>(new Set());
  const [videoProgress, setVideoProgress] = useState<VideoProgressRecord[]>([]);
  const [availability, setAvailability] = useState<Record<string, 'checking' | 'ok' | 'warn'>>({});
  const [notice, setNotice] = useState('');

  // Merge Firestore videos and channels with curated verified defaults
  useEffect(() => {
    void fetchFirestoreYouTubeVideos().then((remote) => {
      if (remote.length === 0) return;
      const merged = new Map<string, YouTubeVideoItem>();
      VERIFIED_YOUTUBE_VIDEOS.forEach((v) => merged.set(v.id, v));
      remote.forEach((r) => merged.set(r.id, { ...merged.get(r.id), ...r }));
      setVideos(Array.from(merged.values()));
    });
    void fetchFirestoreYouTubeChannels().then((remote) => {
      if (remote.length === 0) return;
      const merged = new Map<string, YouTubeChannelItem>();
      DEFAULT_YOUTUBE_CHANNELS.forEach((c) => merged.set(c.id, c));
      remote.forEach((r) => merged.set(r.id, { ...merged.get(r.id), ...r }));
      setChannels(Array.from(merged.values()));
    });
  }, []);

  // Load authenticated bookmarks & video watch history
  useEffect(() => {
    if (!user) {
      setSavedVideoIds(new Set());
      setSavedChannelIds(new Set());
      setVideoProgress([]);
      return;
    }
    void fetchUserBookmarks(user.uid)
      .then((list) => {
        setSavedVideoIds(
          new Set(list.filter((b) => b.itemType === 'video').map((b) => b.itemId))
        );
        setSavedChannelIds(
          new Set(list.filter((b) => b.itemType === 'channel').map((b) => b.itemId))
        );
      })
      .catch(() => {});
    void fetchUserVideoProgress(user.uid)
      .then(setVideoProgress)
      .catch(() => {});
  }, [user]);

  // Honor ?v= deep link
  useEffect(() => {
    const paramV = searchParams.get('v');
    if (paramV && videos.some((v) => v.id === paramV || v.youtubeId === paramV)) {
      const match = videos.find((v) => v.id === paramV || v.youtubeId === paramV);
      if (match) {
        setTab('videos');
        setSelectedVideoId(match.id);
      }
    }
  }, [searchParams, videos]);

  const progressMap = useMemo(() => {
    const map = new Map<string, VideoProgressRecord>();
    videoProgress.forEach((p) => map.set(p.videoId, p));
    return map;
  }, [videoProgress]);

  const activeVideo = useMemo(
    () => videos.find((v) => v.id === selectedVideoId) || videos[0],
    [videos, selectedVideoId]
  );

  const filteredVideos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return videos.filter((v) => {
      const catOk = videoCategory === 'All' || v.category === videoCategory;
      const lvlOk = level === 'All' || level === 'All Levels' || v.level === level;
      const qOk =
        !q ||
        v.title.toLowerCase().includes(q) ||
        v.channelName.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        v.description.toLowerCase().includes(q);
      return catOk && lvlOk && qOk;
    });
  }, [videos, videoCategory, level, search]);

  const filteredChannels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return channels.filter((ch) => {
      const catOk = channelCategory === 'All' || ch.category === channelCategory;
      const lvlOk = level === 'All' || ch.level === level;
      const qOk =
        !q ||
        ch.name.toLowerCase().includes(q) ||
        ch.description.toLowerCase().includes(q) ||
        ch.category.toLowerCase().includes(q);
      return catOk && lvlOk && qOk;
    });
  }, [channels, channelCategory, level, search]);

  const recommendedVideos = useMemo(() => {
    if (!activeVideo) return [];
    const sameCategory = videos.filter(
      (v) => v.id !== activeVideo.id && v.category === activeVideo.category
    );
    const sameCourse = videos.filter(
      (v) =>
        v.id !== activeVideo.id &&
        v.category !== activeVideo.category &&
        activeVideo.courseId &&
        v.courseId === activeVideo.courseId
    );
    const rest = videos.filter(
      (v) =>
        v.id !== activeVideo.id &&
        !sameCategory.includes(v) &&
        !sameCourse.includes(v)
    );
    return [...sameCategory, ...sameCourse, ...rest].slice(0, 6);
  }, [videos, activeVideo]);

  const continueWatching = useMemo(() => {
    if (videoProgress.length === 0) return [];
    return videoProgress
      .map((p) => ({
        progress: p,
        video: videos.find((v) => v.id === p.videoId),
      }))
      .filter((item): item is { progress: VideoProgressRecord; video: YouTubeVideoItem } =>
        Boolean(item.video)
      )
      .slice(0, 4);
  }, [videoProgress, videos]);

  const selectVideo = (video: YouTubeVideoItem, autoPlay = true) => {
    setSelectedVideoId(video.id);
    setAutoPlaySelected(autoPlay);
    setTab('videos');
    setSearchParams({ v: video.id }, { replace: true });
    theaterRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleStartPlayback = async (video: YouTubeVideoItem) => {
    if (!user) return;
    const alreadyWatched = Boolean(progressMap.get(video.id)?.watched);
    try {
      await saveVideoProgress(user.uid, video, alreadyWatched);
      setVideoProgress((prev) => {
        const filteredPrev = prev.filter((p) => p.videoId !== video.id);
        return [
          {
            id: `${user.uid}_${video.id}`,
            userId: user.uid,
            videoId: video.id,
            youtubeId: video.youtubeId,
            videoTitle: video.title,
            channelName: video.channelName,
            category: video.category,
            courseId: video.courseId,
            watched: alreadyWatched,
          },
          ...filteredPrev,
        ];
      });
    } catch {
      // Non-blocking playback progress error
    }
  };

  const handleToggleVideoWatched = async (video: YouTubeVideoItem) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const nextWatched = !progressMap.get(video.id)?.watched;
    try {
      await saveVideoProgress(user.uid, video, nextWatched);
      setVideoProgress((prev) => {
        const rest = prev.filter((p) => p.videoId !== video.id);
        return [
          {
            id: `${user.uid}_${video.id}`,
            userId: user.uid,
            videoId: video.id,
            youtubeId: video.youtubeId,
            videoTitle: video.title,
            channelName: video.channelName,
            category: video.category,
            courseId: video.courseId,
            watched: nextWatched,
          },
          ...rest,
        ];
      });
      setNotice(
        nextWatched
          ? `Marked "${video.title}" as watched.`
          : `Unmarked "${video.title}".`
      );
    } catch {
      setNotice('Unable to save progress right now.');
    }
  };

  const handleBookmarkVideo = async (video: YouTubeVideoItem) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const saved = await toggleBookmark(user.uid, {
      itemId: video.id,
      itemType: 'video',
      title: video.title,
      subtitle: `${video.channelName} · ${video.category}`,
      url: `/youtube-hub?v=${encodeURIComponent(video.id)}`,
    });
    setSavedVideoIds((prev) => {
      const next = new Set(prev);
      if (saved) next.add(video.id);
      else next.delete(video.id);
      return next;
    });
    setNotice(saved ? `Saved "${video.title}" to bookmarks.` : `Removed video bookmark.`);
  };

  const handleBookmarkChannel = async (ch: YouTubeChannelItem) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const saved = await toggleBookmark(user.uid, {
      itemId: ch.id,
      itemType: 'channel',
      title: ch.name,
      subtitle: `${ch.category} · ${ch.level}`,
      url: ch.officialUrl,
    });
    setSavedChannelIds((prev) => {
      const next = new Set(prev);
      if (saved) next.add(ch.id);
      else next.delete(ch.id);
      return next;
    });
    setNotice(saved ? `Saved ${ch.name} to bookmarks.` : `Removed ${ch.name} from bookmarks.`);
  };

  const handleVerifyLink = async (ch: YouTubeChannelItem) => {
    if (!user) {
      setNotice('Sign in to run server-side availability verification.');
      return;
    }
    setAvailability((prev) => ({ ...prev, [ch.id]: 'checking' }));
    try {
      const headers = await getAuthBearerHeader();
      const res = await fetch('/api/resources/check-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ url: ch.officialUrl }),
      });
      const data = await res.json();
      setAvailability((prev) => ({
        ...prev,
        [ch.id]: data?.reachable ? 'ok' : 'warn',
      }));
    } catch {
      setAvailability((prev) => ({ ...prev, [ch.id]: 'warn' }));
    }
  };

  const activeCourse = activeVideo?.courseId
    ? COURSES.find((c) => c.id === activeVideo.courseId)
    : undefined;

  return (
    <div className="max-w-7xl mx-auto px-6 py-14 space-y-12">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b hairline-border pb-8">
        <div className="space-y-3 max-w-3xl">
          <p className="text-xs tracking-[0.24em] text-[#C7A875] uppercase">
            Integrated Video Learning Centre
          </p>
          <h1 className="font-display text-4xl sm:text-5xl text-[#F2EBDD]">
            Watch, Study &amp; Bookmark Inside OBSIDIAN
          </h1>
          <p className="text-sm sm:text-base text-[#B8B0A3] leading-relaxed">
            Stream {videos.length} verified educational lectures directly via the official YouTube privacy-enhanced player, linked to structured lessons, alongside {channels.length} authorized reference channels.
          </p>
        </div>

        {/* Animated Segmented Tabs */}
        <div className="flex items-center border hairline-border bg-[#141312] p-1 shrink-0 self-start">
          <button
            type="button"
            onClick={() => setTab('videos')}
            className={`relative px-5 py-2.5 text-xs uppercase tracking-[0.16em] inline-flex items-center gap-2 cursor-pointer transition-colors ${
              tab === 'videos' ? 'text-[#101010] font-semibold' : 'text-[#B8B0A3] hover:text-[#F2EBDD]'
            }`}
          >
            {tab === 'videos' && (
              <motion.span
                layoutId="video-hub-tab"
                className="absolute inset-0 bg-[#C7A875]"
                transition={{ type: 'spring', stiffness: 400, damping: 34 }}
              />
            )}
            <Tv className="w-3.5 h-3.5 relative z-10" />
            <span className="relative z-10 tabular-nums">Videos ({videos.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('channels')}
            className={`relative px-5 py-2.5 text-xs uppercase tracking-[0.16em] inline-flex items-center gap-2 cursor-pointer transition-colors ${
              tab === 'channels' ? 'text-[#101010] font-semibold' : 'text-[#B8B0A3] hover:text-[#F2EBDD]'
            }`}
          >
            {tab === 'channels' && (
              <motion.span
                layoutId="video-hub-tab"
                className="absolute inset-0 bg-[#C7A875]"
                transition={{ type: 'spring', stiffness: 400, damping: 34 }}
              />
            )}
            <Users className="w-3.5 h-3.5 relative z-10" />
            <span className="relative z-10 tabular-nums">Channels ({channels.length})</span>
          </button>
        </div>
      </div>

      {notice && (
        <p className="text-xs text-[#C7A875]" role="status">
          {notice}
        </p>
      )}

      <AnimatePresence mode="wait">
        {tab === 'videos' ? (
          <motion.div
            key="videos-panel"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
            className="space-y-12"
          >
            {/* Cinema Theater Player + Up Next Queue */}
            {activeVideo && (
              <div ref={theaterRef} className="grid grid-cols-1 lg:grid-cols-12 gap-8 scroll-mt-24">
                <div className="lg:col-span-8">
                  <VideoPlayer
                    video={activeVideo}
                    autoStart={autoPlaySelected}
                    watched={Boolean(progressMap.get(activeVideo.id)?.watched)}
                    bookmarked={savedVideoIds.has(activeVideo.id)}
                    relatedCourseTitle={activeCourse?.title}
                    onStartPlayback={(v) => void handleStartPlayback(v)}
                    onToggleWatched={(v) => void handleToggleVideoWatched(v)}
                    onToggleBookmark={(v) => void handleBookmarkVideo(v)}
                  />
                </div>

                <aside className="lg:col-span-4 border hairline-border bg-[#141312] flex flex-col max-h-[640px]">
                  <div className="px-5 py-4 border-b hairline-border flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-[0.2em] text-[#C7A875]">
                      Recommended Next
                    </span>
                    <span className="text-[11px] text-[#B8B0A3] tabular-nums">
                      {recommendedVideos.length} queued
                    </span>
                  </div>
                  <div className="divide-y divide-[#F2EBDD]/10 overflow-y-auto flex-1">
                    {recommendedVideos.map((vid) => {
                      const isWatched = Boolean(progressMap.get(vid.id)?.watched);
                      return (
                        <button
                          key={vid.id}
                          type="button"
                          onClick={() => selectVideo(vid, true)}
                          className="w-full text-left p-4 flex gap-3.5 hover:bg-[#191817] transition-colors cursor-pointer group"
                        >
                          <div className="relative w-28 aspect-video shrink-0 bg-[#101010] overflow-hidden border border-[#292725]">
                            <img
                              src={getYouTubeThumbnailUrl(vid.youtubeId)}
                              alt={vid.title}
                              className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                              loading="lazy"
                            />
                            <span className="absolute inset-0 flex items-center justify-center bg-[#101010]/30 group-hover:bg-[#101010]/10 transition-colors">
                              <Play className="w-4 h-4 text-[#F2EBDD] fill-current" />
                            </span>
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="text-xs text-[#F2EBDD] leading-snug line-clamp-2 group-hover:text-[#C7A875] transition-colors">
                              {vid.title}
                            </p>
                            <p className="text-[11px] text-[#B8B0A3] truncate">
                              {vid.channelName} · {vid.level}
                            </p>
                            {isWatched && (
                              <span className="inline-flex items-center gap-1 text-[10px] text-[#6B9E78]">
                                <CheckCircle2 className="w-3 h-3" /> Watched
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </aside>
              </div>
            )}

            {/* Continue Watching Strip (authenticated users with watch records) */}
            {continueWatching.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl text-[#F2EBDD]">Continue Watching</h2>
                  <span className="text-xs text-[#B8B0A3] tabular-nums">
                    {videoProgress.filter((p) => p.watched).length} watched · Synced to Firestore
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {continueWatching.map(({ video, progress }) => (
                    <button
                      key={video.id}
                      type="button"
                      onClick={() => selectVideo(video, true)}
                      className="text-left border hairline-border bg-[#141312] hover:border-[#C7A875]/60 transition-colors overflow-hidden cursor-pointer group"
                    >
                      <div className="relative aspect-video bg-[#101010] overflow-hidden">
                        <img
                          src={getYouTubeThumbnailUrl(video.youtubeId)}
                          alt={video.title}
                          className="w-full h-full object-cover opacity-80 group-hover:scale-[1.03] transition-transform duration-500"
                          loading="lazy"
                        />
                        {progress.watched && (
                          <span className="absolute top-2.5 right-2.5 px-2 py-0.5 bg-[#101010]/85 text-[10px] text-[#6B9E78] border border-[#6B9E78]/40">
                            Watched
                          </span>
                        )}
                      </div>
                      <div className="p-4 space-y-1">
                        <p className="text-xs text-[#F2EBDD] line-clamp-2 leading-snug">
                          {video.title}
                        </p>
                        <p className="text-[11px] text-[#B8B0A3] truncate">{video.channelName}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Video Search & 16-Category Filter Bar */}
            <div className="space-y-4 border-y hairline-border py-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex flex-wrap gap-1.5">
                  {['All', 'Beginner', 'Intermediate', 'Advanced'].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLevel(lvl)}
                      className={`px-3 py-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap ${
                        level === lvl
                          ? 'bg-[#C7A875] text-[#101010] font-semibold'
                          : 'text-[#B8B0A3] hover:text-[#F2EBDD] hover:bg-[#191817]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
                <div className="relative w-full md:w-80">
                  <Search className="w-4 h-4 text-[#B8B0A3] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search videos, topics, or educators..."
                    className="w-full pl-9 pr-4 py-2 bg-[#191817] border hairline-border text-xs text-[#F2EBDD] focus:border-[#C7A875] outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setVideoCategory('All')}
                  className={`px-3 py-1.5 text-[11px] border transition-colors cursor-pointer whitespace-nowrap ${
                    videoCategory === 'All'
                      ? 'border-[#C7A875] text-[#C7A875]'
                      : 'border-transparent text-[#B8B0A3] hover:text-[#F2EBDD]'
                  }`}
                >
                  All 16 Topics
                </button>
                {VIDEO_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setVideoCategory(cat)}
                    className={`px-3 py-1.5 text-[11px] border transition-colors cursor-pointer whitespace-nowrap ${
                      videoCategory === cat
                        ? 'border-[#C7A875] text-[#C7A875]'
                        : 'border-transparent text-[#B8B0A3] hover:text-[#F2EBDD]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Video Library Grid */}
            {filteredVideos.length === 0 ? (
              <div className="py-16 text-center border hairline-border bg-[#141312] space-y-2">
                <p className="text-sm text-[#B8B0A3]">
                  No embedded videos match this topic filter yet.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setVideoCategory('All');
                    setLevel('All');
                    setSearch('');
                  }}
                  className="text-xs text-[#C7A875] hover:underline cursor-pointer"
                >
                  Show all verified videos
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredVideos.map((vid) => {
                  const isActive = activeVideo?.id === vid.id;
                  const isSaved = savedVideoIds.has(vid.id);
                  const isWatched = Boolean(progressMap.get(vid.id)?.watched);
                  const course = vid.courseId
                    ? COURSES.find((c) => c.id === vid.courseId)
                    : undefined;

                  return (
                    <article
                      key={vid.id}
                      className={`border bg-[#141312] transition-colors flex flex-col justify-between overflow-hidden group ${
                        isActive
                          ? 'border-[#C7A875]'
                          : 'hairline-border hover:border-[#C7A875]/50'
                      }`}
                    >
                      <div>
                        <button
                          type="button"
                          onClick={() => selectVideo(vid, true)}
                          className="relative block w-full aspect-video bg-[#101010] overflow-hidden cursor-pointer"
                          aria-label={`Play ${vid.title}`}
                        >
                          <img
                            src={getYouTubeThumbnailUrl(vid.youtubeId)}
                            alt={vid.title}
                            className="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-[1.03] transition-all duration-500"
                            loading="lazy"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#101010]/85 via-transparent to-transparent" />
                          <span className="absolute inset-0 flex items-center justify-center">
                            <span className="w-12 h-12 rounded-full border border-[#C7A875]/80 bg-[#101010]/75 text-[#C7A875] flex items-center justify-center group-hover:bg-[#C7A875] group-hover:text-[#101010] transition-colors">
                              <Play className="w-4 h-4 ml-0.5 fill-current" />
                            </span>
                          </span>
                          {isWatched && (
                            <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 py-0.5 bg-[#101010]/90 border border-[#6B9E78]/40 text-[10px] text-[#6B9E78]">
                              <CheckCircle2 className="w-3 h-3" /> Watched
                            </span>
                          )}
                          {isActive && (
                            <span className="absolute bottom-3 left-3 text-[10px] uppercase tracking-[0.2em] text-[#C7A875]">
                              Now Playing
                            </span>
                          )}
                        </button>

                        <div className="p-5 space-y-2.5">
                          <div className="flex items-center gap-2 text-[11px] text-[#B8B0A3]">
                            <span className="text-[#C7A875] truncate">{vid.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="shrink-0">{vid.level}</span>
                          </div>
                          <h3 className="font-display text-xl text-[#F2EBDD] leading-snug line-clamp-2">
                            <button
                              type="button"
                              onClick={() => selectVideo(vid, true)}
                              className="text-left hover:text-[#C7A875] transition-colors cursor-pointer"
                            >
                              {vid.title}
                            </button>
                          </h3>
                          <p className="text-xs text-[#B8B0A3]">{vid.channelName}</p>
                          <p className="text-xs text-[#B8B0A3]/85 leading-relaxed line-clamp-2">
                            {vid.description}
                          </p>
                        </div>
                      </div>

                      <div className="px-5 py-3.5 border-t hairline-border flex items-center justify-between gap-3">
                        {course ? (
                          <Link
                            to={
                              vid.lessonId
                                ? `/courses/${course.id}/learn/${vid.lessonId}`
                                : `/courses/${course.id}`
                            }
                            className="text-[11px] text-[#B8B0A3] hover:text-[#C7A875] truncate"
                          >
                            Course: {course.title}
                          </Link>
                        ) : (
                          <span className="text-[11px] text-[#8E8577]">Standalone Lecture</span>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleBookmarkVideo(vid)}
                          className="p-1.5 text-[#B8B0A3] hover:text-[#C7A875] cursor-pointer shrink-0"
                          title={isSaved ? 'Remove bookmark' : 'Bookmark video'}
                        >
                          <Bookmark
                            className={`w-4 h-4 ${isSaved ? 'fill-[#C7A875] text-[#C7A875]' : ''}`}
                          />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="channels-panel"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28 }}
            className="space-y-10"
          >
            {/* Channel Filters */}
            <div className="space-y-4 border-y hairline-border py-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex flex-wrap gap-1.5">
                  {['All', 'Beginner', 'Intermediate', 'Advanced', 'All Levels'].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLevel(lvl)}
                      className={`px-3 py-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap ${
                        level === lvl
                          ? 'bg-[#C7A875] text-[#101010] font-semibold'
                          : 'text-[#B8B0A3] hover:text-[#F2EBDD] hover:bg-[#191817]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
                <div className="relative w-full md:w-72">
                  <Search className="w-4 h-4 text-[#B8B0A3] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search channels..."
                    className="w-full pl-9 pr-4 py-2 bg-[#191817] border hairline-border text-xs text-[#F2EBDD] focus:border-[#C7A875] outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setChannelCategory('All')}
                  className={`px-3 py-1.5 text-xs border transition-colors cursor-pointer whitespace-nowrap ${
                    channelCategory === 'All'
                      ? 'border-[#C7A875] text-[#C7A875]'
                      : 'border-transparent text-[#B8B0A3] hover:text-[#F2EBDD]'
                  }`}
                >
                  All Categories
                </button>
                {YOUTUBE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setChannelCategory(cat)}
                    className={`px-3 py-1.5 text-xs border transition-colors cursor-pointer whitespace-nowrap ${
                      channelCategory === cat
                        ? 'border-[#C7A875] text-[#C7A875]'
                        : 'border-transparent text-[#B8B0A3] hover:text-[#F2EBDD]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {filteredChannels.length === 0 ? (
              <div className="py-16 text-center border hairline-border bg-[#141312]">
                <p className="text-sm text-[#B8B0A3]">No channels matched your filter criteria.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l hairline-border">
                {filteredChannels.map((ch) => {
                  const isSaved = savedChannelIds.has(ch.id);
                  const checkState = availability[ch.id];
                  const relatedCourse = COURSES.find((c) => ch.relatedCourseIds?.includes(c.id));

                  return (
                    <div
                      key={ch.id}
                      className="p-7 border-r border-b hairline-border bg-[#101010] hover:bg-[#191817]/70 transition-colors flex flex-col justify-between gap-6"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2 text-xs text-[#B8B0A3]">
                          <span className="text-[#C7A875] truncate">{ch.category}</span>
                          <span className="shrink-0">{ch.level}</span>
                        </div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h2 className="font-display text-2xl text-[#F2EBDD]">{ch.name}</h2>
                            <p className="text-xs text-[#B8B0A3] font-mono">{ch.handle}</p>
                          </div>
                          {ch.verified && (
                            <ShieldCheck
                              className="w-4 h-4 text-[#C7A875] shrink-0 mt-1"
                              aria-label="Verified official channel"
                            />
                          )}
                        </div>
                        <p className="text-xs text-[#B8B0A3] leading-relaxed">{ch.description}</p>
                      </div>

                      <div className="space-y-3 pt-4 border-t hairline-border">
                        {relatedCourse && (
                          <Link
                            to={`/courses/${relatedCourse.id}`}
                            className="block text-[11px] text-[#B8B0A3] hover:text-[#C7A875] truncate"
                          >
                            Related: {relatedCourse.title}
                          </Link>
                        )}
                        <div className="flex items-center justify-between gap-3">
                          <a
                            href={ch.officialUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs text-[#C7A875] hover:text-[#F2EBDD] transition-colors font-medium whitespace-nowrap"
                          >
                            <span>Open Channel</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleVerifyLink(ch)}
                              title="Check link availability"
                              className="p-1.5 text-[#B8B0A3] hover:text-[#F2EBDD] cursor-pointer"
                            >
                              {checkState === 'checking' ? (
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              ) : checkState === 'ok' ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <RefreshCw className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleBookmarkChannel(ch)}
                              title={isSaved ? 'Remove bookmark' : 'Bookmark channel'}
                              className="p-1.5 text-[#B8B0A3] hover:text-[#C7A875] cursor-pointer"
                            >
                              <Bookmark
                                className={`w-4 h-4 ${
                                  isSaved ? 'fill-[#C7A875] text-[#C7A875]' : ''
                                }`}
                              />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
