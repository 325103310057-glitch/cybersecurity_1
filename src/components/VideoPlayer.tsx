import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  CheckCircle2,
  ExternalLink,
  Maximize2,
  Play,
  ShieldCheck,
  Tv,
} from 'lucide-react';
import { getYouTubeThumbnailUrl, getYouTubeWatchUrl } from '../data/videos';
import type { YouTubeVideoItem } from '../../shared/types';

interface VideoPlayerProps {
  video: YouTubeVideoItem;
  autoStart?: boolean;
  watched?: boolean;
  bookmarked?: boolean;
  showActions?: boolean;
  relatedCourseTitle?: string;
  onStartPlayback?: (video: YouTubeVideoItem) => void;
  onToggleWatched?: (video: YouTubeVideoItem) => void;
  onToggleBookmark?: (video: YouTubeVideoItem) => void;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  video,
  autoStart = false,
  watched = false,
  bookmarked = false,
  showActions = true,
  relatedCourseTitle,
  onStartPlayback,
  onToggleWatched,
  onToggleBookmark,
}) => {
  const [playing, setPlaying] = useState(autoStart);
  const [iframeFailed, setIframeFailed] = useState(false);

  useEffect(() => {
    setPlaying(autoStart);
    setIframeFailed(false);
  }, [video.id, autoStart]);

  const watchUrl = getYouTubeWatchUrl(video.youtubeId);
  const thumbnailUrl = getYouTubeThumbnailUrl(video.youtubeId);
  const embedSrc = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(
    video.youtubeId
  )}?rel=0&modestbranding=1&autoplay=1`;

  const handlePlay = () => {
    if (!video.embedAllowed) return;
    setPlaying(true);
    onStartPlayback?.(video);
  };

  const canEmbed = video.embedAllowed && !iframeFailed;

  return (
    <div className="bg-[#191817] border border-[#3E3934]/80 overflow-hidden">
      {/* Aspect-locked 16:9 cinema frame */}
      <div className="relative aspect-video w-full bg-[#101010] overflow-hidden">
        {canEmbed && playing ? (
          <iframe
            key={video.youtubeId}
            src={embedSrc}
            title={video.title}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            onError={() => setIframeFailed(true)}
          />
        ) : (
          <div className="relative w-full h-full group">
            <img
              src={thumbnailUrl}
              alt={video.title}
              className="w-full h-full object-cover opacity-75 group-hover:opacity-90 group-hover:scale-[1.015] transition-all duration-700"
              loading="lazy"
            />
            {/* Editorial Obsidian scrim */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#101010] via-[#101010]/35 to-[#101010]/20" />

            {canEmbed ? (
              <button
                type="button"
                onClick={handlePlay}
                aria-label={`Play ${video.title}`}
                className="absolute inset-0 w-full h-full flex flex-col items-center justify-center gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C7A875] focus-visible:ring-inset"
              >
                <span className="w-20 h-20 rounded-full border border-[#C7A875]/80 bg-[#101010]/80 text-[#C7A875] flex items-center justify-center transition-all duration-300 group-hover:scale-105 group-hover:bg-[#C7A875] group-hover:text-[#101010] shadow-2xl">
                  <Play className="w-7 h-7 ml-1 fill-current" />
                </span>
                <span className="text-[11px] uppercase tracking-[0.26em] text-[#F2EBDD] font-medium px-4 py-1.5 bg-[#101010]/70 border border-[#3E3934]/70">
                  Play Lesson Inside OBSIDIAN
                </span>
              </button>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
                <Tv className="w-8 h-8 text-[#C7A875]" />
                <p className="text-sm text-[#F2EBDD] max-w-md">
                  Embedded playback is restricted by the publisher for this title. Open it directly on the authorized YouTube page.
                </p>
                <a
                  href={watchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C7A875] text-[#101010] text-[11px] font-semibold uppercase tracking-[0.18em] hover:bg-[#D4BA8D] transition-colors"
                >
                  Open on YouTube <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            {/* Minimal bottom-left caption */}
            <div className="pointer-events-none absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.24em] text-[#C7A875] truncate">
                  {video.channelName} · {video.category} · {video.level}
                </p>
              </div>
              {watched && (
                <span className="shrink-0 inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-[#6B9E78]">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Watched
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Metadata & Action Bar */}
      <div className="p-6 border-t border-[#292725]">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] uppercase tracking-[0.22em] text-[#C7A875] mb-2">
              <span>{video.channelName}</span>
              <span className="text-[#4F4840]">·</span>
              <span className="text-[#B8B0A3]">{video.category}</span>
              <span className="text-[#4F4840]">·</span>
              <span className="text-[#B8B0A3]">{video.level}</span>
              {video.verified && (
                <>
                  <span className="text-[#4F4840]">·</span>
                  <span className="inline-flex items-center gap-1 text-[#6B9E78]">
                    <ShieldCheck className="w-3 h-3" /> Verified Embed
                  </span>
                </>
              )}
            </div>
            <h3 className="font-serif text-xl md:text-2xl text-[#F2EBDD] leading-snug mb-2">
              {video.title}
            </h3>
            {video.description && (
              <p className="text-sm text-[#B8B0A3] leading-relaxed max-w-3xl">
                {video.description}
              </p>
            )}
          </div>

          {showActions && (
            <div className="flex flex-wrap lg:flex-col items-stretch gap-2 shrink-0 lg:w-52">
              {onToggleWatched && (
                <button
                  type="button"
                  onClick={() => onToggleWatched(video)}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 border text-[11px] uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                    watched
                      ? 'border-[#6B9E78] text-[#6B9E78] bg-[#6B9E78]/10'
                      : 'border-[#3E3934] text-[#F2EBDD] hover:border-[#C7A875] hover:text-[#C7A875]'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {watched ? 'Watched' : 'Mark Watched'}
                </button>
              )}
              {onToggleBookmark && (
                <button
                  type="button"
                  onClick={() => onToggleBookmark(video)}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 border text-[11px] uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                    bookmarked
                      ? 'border-[#C7A875] text-[#C7A875] bg-[#C7A875]/10'
                      : 'border-[#3E3934] text-[#B8B0A3] hover:border-[#C7A875] hover:text-[#F2EBDD]'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${bookmarked ? 'fill-current' : ''}`} />
                  {bookmarked ? 'Saved' : 'Save Video'}
                </button>
              )}
              {video.courseId && (
                <Link
                  to={video.lessonId ? `/courses/${video.courseId}/learn/${video.lessonId}` : `/courses/${video.courseId}`}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#292725] bg-[#101010] text-[11px] uppercase tracking-[0.16em] text-[#B8B0A3] hover:text-[#C7A875] hover:border-[#C7A875]/60 transition-colors"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  {relatedCourseTitle ? 'Open Lesson' : 'Related Course'}
                </Link>
              )}
              <a
                href={watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-[10px] uppercase tracking-[0.2em] text-[#8E8577] hover:text-[#C7A875] transition-colors"
              >
                Source on YouTube <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
