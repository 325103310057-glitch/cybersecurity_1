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
    <div className="surface-graphite border border-[#2A3946] overflow-hidden">
      {/* Aspect-locked 16:9 cinema frame */}
      <div className="relative aspect-video w-full bg-[#080C12] overflow-hidden">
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
              className="w-full h-full object-cover opacity-80 group-hover:opacity-95 group-hover:scale-[1.015] transition-all duration-700"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#080C12] via-[#080C12]/35 to-[#080C12]/15" />

            {canEmbed ? (
              <button
                type="button"
                onClick={handlePlay}
                aria-label={`Play ${video.title}`}
                className="absolute inset-0 w-full h-full flex flex-col items-center justify-center gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8BC7D8] focus-visible:ring-inset"
              >
                <span className="w-20 h-20 rounded-full border border-[#8BC7D8]/70 bg-[#080C12]/70 backdrop-blur-md text-[#8BC7D8] flex items-center justify-center transition-all duration-300 group-hover:scale-105 group-hover:bg-[#8BC7D8] group-hover:text-[#080C12]">
                  <Play className="w-7 h-7 ml-1 fill-current" />
                </span>
                <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#F2F6F9] font-medium px-4 py-1.5 bg-[#080C12]/70 border border-[#2A3946]">
                  Play Inside DRAQENOR
                </span>
              </button>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
                <Tv className="w-8 h-8 text-[#8BC7D8]" />
                <p className="text-sm text-[#F2F6F9] max-w-md">
                  Embedded playback is restricted by the publisher for this title. Open it directly on the authorized YouTube page.
                </p>
                <a
                  href={watchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold hover:bg-[#A6D7E5] transition-colors"
                >
                  Open on YouTube <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            <div className="pointer-events-none absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4">
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#C5D1DA] truncate">
                  {video.channelName} · {video.category} · {video.level}
                </p>
              </div>
              {watched && (
                <span className="shrink-0 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#64B99A]">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Watched
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Metadata & Action Bar */}
      <div className="p-6 border-t border-[#2A3946] bg-[#121B25]">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] text-[#8BC7D8] mb-2">
              <span>{video.channelName}</span>
              <span className="text-[#2A3946]">·</span>
              <span className="text-[#A9B8C5]">{video.category}</span>
              <span className="text-[#2A3946]">·</span>
              <span className="text-[#A9B8C5]">{video.level}</span>
              {video.verified && (
                <>
                  <span className="text-[#2A3946]">·</span>
                  <span className="inline-flex items-center gap-1 text-[#64B99A]">
                    <ShieldCheck className="w-3.5 h-3.5" /> Verified Embed
                  </span>
                </>
              )}
            </div>
            <h3 className="font-display text-xl md:text-2xl font-medium text-[#F2F6F9] leading-snug mb-2">
              {video.title}
            </h3>
            {video.description && (
              <p className="text-sm text-[#A9B8C5] leading-relaxed max-w-3xl">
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
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 border text-xs font-medium transition-colors cursor-pointer ${
                    watched
                      ? 'border-[#64B99A] text-[#64B99A] bg-[#64B99A]/10'
                      : 'border-[#2A3946] text-[#F2F6F9] hover:border-[#8BC7D8] hover:text-[#8BC7D8]'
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
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 border text-xs font-medium transition-colors cursor-pointer ${
                    bookmarked
                      ? 'border-[#8BC7D8] text-[#8BC7D8] bg-[#8BC7D8]/10'
                      : 'border-[#2A3946] text-[#A9B8C5] hover:border-[#8BC7D8] hover:text-[#F2F6F9]'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${bookmarked ? 'fill-current' : ''}`} />
                  {bookmarked ? 'Saved' : 'Save Video'}
                </button>
              )}
              {video.courseId && (
                <Link
                  to={
                    video.lessonId
                      ? `/courses/${video.courseId}/learn/${video.lessonId}`
                      : `/courses/${video.courseId}`
                  }
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-[#2A3946] bg-[#080C12] text-xs text-[#C5D1DA] hover:text-[#8BC7D8] hover:border-[#8BC7D8]/60 transition-colors"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  {relatedCourseTitle ? 'Open Lesson' : 'Related Course'}
                </Link>
              )}
              <a
                href={watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-[#A9B8C5] hover:text-[#8BC7D8] transition-colors"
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
