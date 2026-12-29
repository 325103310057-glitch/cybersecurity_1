import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Search,
} from 'lucide-react';
import { COURSES } from '../data/catalog';
import { VERIFIED_YOUTUBE_VIDEOS } from '../data/videos';
import { useAuth } from '../contexts/AuthContext';
import { SafeImage } from '../components/SafeImage';
import { VideoPlayer } from '../components/VideoPlayer';
import {
  enrollInCourse,
  fetchCourseLessonProgress,
  fetchFirestoreYouTubeVideos,
  fetchUserBookmarks,
  fetchUserVideoProgress,
  issueCourseCertificate,
  saveLessonProgress,
  saveVideoProgress,
  toggleBookmark,
} from '../services/firestoreService';
import type { CourseLevel, YouTubeVideoItem } from '../../shared/types';

export function CoursesPage() {
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<'All' | CourseLevel>('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return COURSES.filter((course) => {
      const matchLevel = levelFilter === 'All' || course.level === levelFilter;
      const matchQuery =
        !q ||
        course.title.toLowerCase().includes(q) ||
        course.category.toLowerCase().includes(q) ||
        course.description.toLowerCase().includes(q);
      return matchLevel && matchQuery;
    });
  }, [search, levelFilter]);

  const levels: Array<'All' | CourseLevel> = [
    'All',
    'Foundations',
    'Intermediate',
    'Advanced',
    'Specialization',
  ];

  return (
    <div className="max-w-7xl mx-auto px-6 py-16 space-y-12">
      <div className="space-y-4 max-w-2xl">
        <p className="text-xs tracking-[0.22em] text-[#C7A875]">Course Catalogue</p>
        <h1 className="font-display text-5xl text-[#F2EBDD]">
          Structured Cybersecurity Courses
        </h1>
        <p className="text-sm text-[#B8B0A3] leading-relaxed">
          Progress from operating system and networking fundamentals through web defense, incident response, and zero-trust architecture.
        </p>
      </div>

      {/* Interactive Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-y hairline-border py-4">
        <div className="flex flex-wrap items-center gap-1">
          {levels.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`px-3.5 py-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap ${
                levelFilter === lvl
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
            placeholder="Search courses..."
            className="w-full pl-9 pr-4 py-2 bg-[#191817] border hairline-border text-xs text-[#F2EBDD] focus:border-[#C7A875] outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-16 text-center border hairline-border bg-[#141312] space-y-3">
          <p className="text-sm text-[#F2EBDD]">No courses match your current search.</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setLevelFilter('All');
            }}
            className="text-xs text-[#C7A875] hover:underline cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map((course) => (
            <Link
              key={course.id}
              to={`/courses/${course.id}`}
              className="group border hairline-border bg-[#141312] hover:border-[#C7A875]/50 transition-colors flex flex-col"
            >
              <div className="aspect-[16/10] overflow-hidden bg-[#191817]">
                <SafeImage
                  src={course.imageUrl}
                  alt={course.title}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs text-[#B8B0A3]">
                    <span className="text-[#C7A875]">{course.level}</span>
                    <span aria-hidden="true">·</span>
                    <span>{course.duration}</span>
                  </div>
                  <h2 className="font-display text-2xl text-[#F2EBDD] group-hover:text-[#C7A875] transition-colors">
                    {course.title}
                  </h2>
                  <p className="text-xs text-[#B8B0A3] leading-relaxed">
                    {course.subtitle}
                  </p>
                </div>
                <div className="pt-3 border-t hairline-border flex items-center justify-between text-xs text-[#B8B0A3]">
                  <span>{course.lessonCount} lessons</span>
                  <span className="text-[#C7A875]">View Details →</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function CourseDetailPage() {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const course = COURSES.find((c) => c.id === courseId || c.slug === courseId);
  const [enrolling, setEnrolling] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [openModules, setOpenModules] = useState<Set<string>>(
    () => new Set(course?.modules.map((m) => m.id) || [])
  );

  const toggleModule = (modId: string) => {
    setOpenModules((prev) => {
      const next = new Set(prev);
      if (next.has(modId)) next.delete(modId);
      else next.add(modId);
      return next;
    });
  };

  if (!course) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-24 text-center space-y-4">
        <h1 className="font-display text-4xl text-[#F2EBDD]">Course Not Found</h1>
        <Link to="/courses" className="text-sm text-[#C7A875] hover:underline">
          Return to Catalogue
        </Link>
      </div>
    );
  }

  const firstLessonId = course.modules[0]?.lessons[0]?.id;

  const handleEnroll = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setEnrolling(true);
    setFeedback('');
    try {
      await enrollInCourse(user.uid, course.id, course.title, course.lessonCount);
      navigate(`/courses/${course.id}/learn/${firstLessonId}`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to enroll right now.');
    } finally {
      setEnrolling(false);
    }
  };

  const handleBookmark = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    const saved = await toggleBookmark(user.uid, {
      itemId: course.id,
      itemType: 'course',
      title: course.title,
      subtitle: `${course.level} · ${course.duration}`,
      url: `/courses/${course.id}`,
    });
    setBookmarked(saved);
    setFeedback(saved ? 'Course saved to your bookmarks.' : 'Removed from bookmarks.');
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-14 space-y-14">
      <Link
        to="/courses"
        className="inline-flex items-center gap-2 text-xs text-[#B8B0A3] hover:text-[#F2EBDD]"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>All Courses</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-7 space-y-5 flex flex-col justify-center">
          <div className="flex items-center gap-2 text-xs text-[#B8B0A3]">
            <span className="text-[#C7A875]">{course.level}</span>
            <span aria-hidden="true">·</span>
            <span>{course.category}</span>
            <span aria-hidden="true">·</span>
            <span>{course.duration}</span>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl text-[#F2EBDD]">
            {course.title}
          </h1>
          <p className="text-sm sm:text-base text-[#B8B0A3] leading-relaxed">
            {course.description}
          </p>
          <p className="text-xs text-[#B8B0A3]">
            Instructor: <span className="text-[#F2EBDD]">{course.instructorName}</span>
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={handleEnroll}
              disabled={enrolling}
              className="px-7 py-3 bg-[#C7A875] text-[#101010] text-sm font-semibold hover:bg-[#d7bc8e] transition-colors cursor-pointer"
            >
              {enrolling
                ? 'Enrolling...'
                : user
                ? 'Start or Resume Course'
                : 'Sign In to Enroll'}
            </button>
            <button
              type="button"
              onClick={handleBookmark}
              className="inline-flex items-center gap-2 px-4 py-3 border hairline-border text-sm text-[#F2EBDD] hover:border-[#C7A875] transition-colors cursor-pointer"
            >
              <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-[#C7A875] text-[#C7A875]' : ''}`} />
              <span>{bookmarked ? 'Saved' : 'Save Course'}</span>
            </button>
          </div>
          {feedback && <p className="text-xs text-[#C7A875]">{feedback}</p>}
        </div>

        <div className="lg:col-span-5 border hairline-border bg-[#191817] overflow-hidden min-h-[260px]">
          <SafeImage
            src={course.imageUrl}
            alt={course.title}
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Objectives & Prerequisites */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 border-t hairline-border pt-12">
        <div className="space-y-4">
          <h2 className="font-display text-2xl text-[#F2EBDD]">Learning Objectives</h2>
          <ul className="space-y-3 text-sm text-[#B8B0A3]">
            {course.objectives.map((obj) => (
              <li key={obj} className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#C7A875] shrink-0 mt-0.5" />
                <span>{obj}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-6">
          <div className="space-y-3">
            <h2 className="font-display text-2xl text-[#F2EBDD]">Prerequisites</h2>
            <ul className="space-y-2 text-sm text-[#B8B0A3]">
              {course.prerequisites.map((p) => (
                <li key={p}>· {p}</li>
              ))}
            </ul>
          </div>
          <div className="space-y-2 pt-4 border-t hairline-border">
            <h3 className="text-sm font-medium text-[#F2EBDD]">Completion Requirement</h3>
            <p className="text-xs text-[#B8B0A3] leading-relaxed">
              {course.completionRequirement}
            </p>
          </div>
        </div>
      </div>

      {/* Syllabus */}
      <div className="space-y-6 border-t hairline-border pt-12">
        <h2 className="font-display text-3xl text-[#F2EBDD]">Syllabus & Lessons</h2>
        <div className="space-y-4">
          {course.modules.map((mod) => {
            const isOpen = openModules.has(mod.id);
            return (
              <div key={mod.id} className="border hairline-border bg-[#141312] overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleModule(mod.id)}
                  className="w-full p-6 flex items-center justify-between gap-4 text-left hover:bg-[#191817]/60 transition-colors cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <div>
                    <h3 className="text-lg font-medium text-[#F2EBDD]">{mod.title}</h3>
                    <p className="text-xs text-[#B8B0A3] mt-1">
                      {mod.description} · {mod.lessons.length} lessons
                    </p>
                  </div>
                  <ChevronDown
                    className={`w-5 h-5 text-[#C7A875] shrink-0 transition-transform duration-300 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden border-t hairline-border"
                    >
                      <div className="divide-y divide-[#F2EBDD]/10">
                        {mod.lessons.map((les) => {
                          const hasVideo = VERIFIED_YOUTUBE_VIDEOS.some(
                            (v) => v.lessonId === les.id
                          );
                          return (
                            <Link
                              key={les.id}
                              to={`/courses/${course.id}/learn/${les.id}`}
                              className="flex items-center justify-between gap-4 px-6 py-4 hover:bg-[#191817] transition-colors"
                            >
                              <div>
                                <p className="text-sm text-[#F2EBDD]">{les.title}</p>
                                <p className="text-xs text-[#B8B0A3] mt-0.5">{les.summary}</p>
                              </div>
                              <div className="flex items-center gap-3 shrink-0">
                                {hasVideo && (
                                  <span className="text-[10px] uppercase tracking-[0.18em] text-[#B8B0A3]">
                                    Video
                                  </span>
                                )}
                                <span className="text-xs text-[#C7A875] tabular-nums whitespace-nowrap">
                                  {les.durationMinutes} min
                                </span>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function LessonPlayerPage() {
  const { courseId, lessonId } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const course = COURSES.find((c) => c.id === courseId);

  const flatLessons = useMemo(
    () => (course ? course.modules.flatMap((m) => m.lessons) : []),
    [course]
  );
  const currentIdx = flatLessons.findIndex((l) => l.id === lessonId);
  const lesson = flatLessons[currentIdx] || flatLessons[0];

  const [progressMap, setProgressMap] = useState<
    Record<string, { completed: boolean; notes: string }>
  >({});
  const [notesDraft, setNotesDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [coursePct, setCoursePct] = useState(0);
  const [allVideos, setAllVideos] = useState<YouTubeVideoItem[]>(VERIFIED_YOUTUBE_VIDEOS);
  const [watchedVideoIds, setWatchedVideoIds] = useState<Set<string>>(new Set());
  const [savedVideoIds, setSavedVideoIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    void fetchFirestoreYouTubeVideos().then((remote) => {
      if (remote.length === 0) return;
      const merged = new Map<string, YouTubeVideoItem>();
      VERIFIED_YOUTUBE_VIDEOS.forEach((v) => merged.set(v.id, v));
      remote.forEach((r) => merged.set(r.id, { ...merged.get(r.id), ...r }));
      setAllVideos(Array.from(merged.values()));
    });
  }, []);

  useEffect(() => {
    if (!user || !course) return;
    void fetchCourseLessonProgress(user.uid, course.id)
      .then((map) => {
        setProgressMap(map);
        const completedCount = Object.values(map).filter((v) => v.completed).length;
        setCoursePct(
          course.lessonCount > 0
            ? Math.min(100, Math.round((completedCount / course.lessonCount) * 100))
            : 0
        );
      })
      .catch(() => {});
    void fetchUserVideoProgress(user.uid)
      .then((list) =>
        setWatchedVideoIds(new Set(list.filter((p) => p.watched).map((p) => p.videoId)))
      )
      .catch(() => {});
    void fetchUserBookmarks(user.uid)
      .then((list) =>
        setSavedVideoIds(new Set(list.filter((b) => b.itemType === 'video').map((b) => b.itemId)))
      )
      .catch(() => {});
  }, [user, course]);

  useEffect(() => {
    if (!lesson) return;
    setNotesDraft(progressMap[lesson.id]?.notes || '');
    setStatusMsg('');
  }, [lesson, progressMap]);

  if (!course || !lesson) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-24 text-center">
        <p className="text-sm text-[#B8B0A3]">Lesson not found.</p>
        <Link to="/courses" className="text-sm text-[#C7A875] mt-3 inline-block">
          Browse Courses
        </Link>
      </div>
    );
  }

  const isCompleted = Boolean(progressMap[lesson.id]?.completed);
  const prevLesson = currentIdx > 0 ? flatLessons[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < flatLessons.length - 1
      ? flatLessons[currentIdx + 1]
      : null;

  const handleSave = async (completedValue: boolean) => {
    if (!user) {
      navigate('/login');
      return;
    }
    setSaving(true);
    setStatusMsg('');
    try {
      const pct = await saveLessonProgress(
        user.uid,
        course.id,
        course.title,
        lesson.id,
        completedValue,
        notesDraft,
        course.lessonCount
      );
      setProgressMap((prev) => ({
        ...prev,
        [lesson.id]: { completed: completedValue, notes: notesDraft },
      }));
      setCoursePct(pct);
      setStatusMsg(
        completedValue
          ? pct === 100
            ? 'Lesson completed — course 100% finished! You can now claim your certificate.'
            : 'Lesson marked complete and synced to Firestore.'
          : 'Notes saved.'
      );
    } catch {
      setStatusMsg('Could not save progress. Verify you are signed in.');
    } finally {
      setSaving(false);
    }
  };

  const handleClaimCertificate = async () => {
    if (!user) return;
    try {
      await issueCourseCertificate(
        user.uid,
        profile?.displayName || user.displayName || user.email || 'OBSIDIAN Learner',
        course.id,
        course.title
      );
      navigate('/dashboard/certificates');
    } catch {
      setStatusMsg('Unable to generate certificate right now.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
      {/* Sidebar Syllabus */}
      <aside className="lg:col-span-4 space-y-6 order-2 lg:order-1">
        <div className="border hairline-border bg-[#141312] p-5 space-y-3">
          <Link
            to={`/courses/${course.id}`}
            className="text-xs text-[#C7A875] hover:underline"
          >
            ← {course.title}
          </Link>
          <div className="flex items-center justify-between text-xs text-[#B8B0A3]">
            <span>Course Progress</span>
            <span className="tabular-nums text-[#F2EBDD]">{coursePct}%</span>
          </div>
          <div className="h-1 bg-[#292725] overflow-hidden">
            <motion.div
              className="h-full bg-[#C7A875]"
              initial={false}
              animate={{ width: `${coursePct}%` }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
            />
          </div>
          {coursePct === 100 && user && (
            <button
              type="button"
              onClick={handleClaimCertificate}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#C7A875] text-[#101010] text-xs font-semibold cursor-pointer"
            >
              <Award className="w-4 h-4" />
              <span>Claim Completion Certificate</span>
            </button>
          )}
        </div>

        <div className="border hairline-border bg-[#141312] divide-y divide-[#F2EBDD]/10">
          {course.modules.map((mod) => (
            <div key={mod.id} className="p-4 space-y-2">
              <p className="text-xs font-medium text-[#B8B0A3]">{mod.title}</p>
              <div className="space-y-1">
                {mod.lessons.map((l) => {
                  const active = l.id === lesson.id;
                  const done = Boolean(progressMap[l.id]?.completed);
                  return (
                    <Link
                      key={l.id}
                      to={`/courses/${course.id}/learn/${l.id}`}
                      className={`flex items-center justify-between gap-2 px-3 py-2 text-xs transition-colors ${
                        active
                          ? 'bg-[#C7A875]/15 text-[#C7A875]'
                          : 'text-[#F2EBDD]/85 hover:bg-[#191817]'
                      }`}
                    >
                      <span className="truncate">{l.title}</span>
                      {done && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#C7A875] shrink-0" />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* Main Lesson Content */}
      <article className="lg:col-span-8 space-y-8 order-1 lg:order-2">
        <div className="space-y-3 border-b hairline-border pb-6">
          <div className="flex items-center gap-2 text-xs text-[#B8B0A3]">
            <span className="text-[#C7A875]">{course.level}</span>
            <span aria-hidden="true">·</span>
            <span>{lesson.durationMinutes} min lesson</span>
            {isCompleted && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#C7A875]">Completed</span>
              </>
            )}
          </div>
          <h1 className="font-display text-4xl text-[#F2EBDD]">{lesson.title}</h1>
          <p className="text-sm text-[#B8B0A3]">{lesson.summary}</p>
        </div>

        {/* Integrated Video Lesson Player */}
        {(() => {
          const matchedVideo =
            allVideos.find((v) => v.lessonId === lesson.id) ||
            allVideos.find((v) => v.courseId === course.id);
          if (!matchedVideo) return null;
          return (
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#C7A875]">
                {matchedVideo.lessonId === lesson.id
                  ? 'Verified Video Lecture for This Lesson'
                  : 'Recommended Course Lecture'}
              </p>
              <VideoPlayer
                video={matchedVideo}
                watched={watchedVideoIds.has(matchedVideo.id)}
                bookmarked={savedVideoIds.has(matchedVideo.id)}
                onStartPlayback={(v) => {
                  if (!user) return;
                  void saveVideoProgress(user.uid, v, watchedVideoIds.has(v.id)).catch(() => {});
                }}
                onToggleWatched={(v) => {
                  if (!user) {
                    navigate('/login');
                    return;
                  }
                  const next = !watchedVideoIds.has(v.id);
                  void saveVideoProgress(user.uid, v, next)
                    .then(() => {
                      setWatchedVideoIds((prev) => {
                        const s = new Set(prev);
                        if (next) s.add(v.id);
                        else s.delete(v.id);
                        return s;
                      });
                    })
                    .catch(() => {});
                }}
                onToggleBookmark={(v) => {
                  if (!user) {
                    navigate('/login');
                    return;
                  }
                  void toggleBookmark(user.uid, {
                    itemId: v.id,
                    itemType: 'video',
                    title: v.title,
                    subtitle: `${v.channelName} · ${v.category}`,
                    url: `/youtube-hub?v=${encodeURIComponent(v.id)}`,
                  }).then((saved) => {
                    setSavedVideoIds((prev) => {
                      const s = new Set(prev);
                      if (saved) s.add(v.id);
                      else s.delete(v.id);
                      return s;
                    });
                  });
                }}
              />
            </div>
          );
        })()}

        <div className="space-y-5 text-[15px] text-[#F2EBDD]/90 leading-[1.75] max-w-3xl">
          {lesson.content.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>

        {lesson.codeExample && (
          <div className="border hairline-border bg-[#141312]">
            <div className="px-4 py-2 border-b hairline-border text-xs text-[#B8B0A3]">
              Technical Example
            </div>
            <pre className="p-5 overflow-x-auto font-mono text-xs text-[#F2EBDD]/90 leading-relaxed">
              <code>{lesson.codeExample}</code>
            </pre>
          </div>
        )}

        <div className="border hairline-border bg-[#141312] p-6 space-y-3">
          <h2 className="text-sm font-medium text-[#F2EBDD]">Key Takeaways</h2>
          <ul className="space-y-2 text-sm text-[#B8B0A3]">
            {lesson.keyTakeaways.map((kt) => (
              <li key={kt} className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[#C7A875] shrink-0 mt-0.5" />
                <span>{kt}</span>
              </li>
            ))}
          </ul>
          {lesson.externalRef && (
            <a
              href={lesson.externalRef.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-[#C7A875] hover:underline pt-2"
            >
              <span>{lesson.externalRef.label}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        {/* Private Study Notes */}
        <div className="space-y-3 border-t hairline-border pt-6">
          <label htmlFor="lesson-notes" className="block text-sm font-medium text-[#F2EBDD]">
            Personal Study Notes
          </label>
          <textarea
            id="lesson-notes"
            rows={4}
            value={notesDraft}
            onChange={(e) => setNotesDraft(e.target.value)}
            placeholder={
              user
                ? 'Capture key commands, observations, or questions (saved securely to your profile)...'
                : 'Sign in to save personal lesson notes.'
            }
            className="w-full p-4 bg-[#191817] border hairline-border text-sm text-[#F2EBDD] focus:border-[#C7A875] outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave(true)}
                className="px-5 py-2.5 bg-[#C7A875] text-[#101010] text-xs font-semibold hover:bg-[#d7bc8e] transition-colors cursor-pointer disabled:opacity-60"
              >
                {saving
                  ? 'Saving...'
                  : isCompleted
                  ? 'Update & Keep Completed'
                  : 'Mark Lesson Complete'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave(isCompleted)}
                className="px-4 py-2.5 border hairline-border text-xs text-[#F2EBDD] hover:border-[#C7A875] transition-colors cursor-pointer"
              >
                Save Notes
              </button>
            </div>
            {statusMsg && <span className="text-xs text-[#C7A875]">{statusMsg}</span>}
          </div>
        </div>

        {/* Previous / Next Navigation */}
        <div className="flex items-center justify-between border-t hairline-border pt-6">
          {prevLesson ? (
            <Link
              to={`/courses/${course.id}/learn/${prevLesson.id}`}
              className="inline-flex items-center gap-2 text-xs text-[#B8B0A3] hover:text-[#F2EBDD]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Previous Lesson</span>
            </Link>
          ) : (
            <span />
          )}
          {nextLesson && (
            <Link
              to={`/courses/${course.id}/learn/${nextLesson.id}`}
              className="inline-flex items-center gap-2 text-xs text-[#C7A875] hover:text-[#F2EBDD]"
            >
              <span>Next Lesson</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </article>
    </div>
  );
}
