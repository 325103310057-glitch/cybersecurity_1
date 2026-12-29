import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { COURSES, HERO_MEDIA, LEARNING_PATHS } from '../data/catalog';
import { DEFAULT_YOUTUBE_CHANNELS } from '../data/youtube';
import { VERIFIED_YOUTUBE_VIDEOS } from '../data/videos';
import { ObsidianScene } from '../components/ObsidianScene';
import { SafeImage } from '../components/SafeImage';

gsap.registerPlugin(ScrollTrigger);

export function HomePage() {
  const pageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !pageRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.reveal-section', {
        y: 28,
        opacity: 0,
        duration: 0.8,
        stagger: 0.12,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.reveal-trigger',
          start: 'top 85%',
          once: true,
        },
      });
    }, pageRef);

    return () => ctx.revert();
  }, []);

  const featuredCourses = COURSES.slice(0, 4);
  const featuredChannels = DEFAULT_YOUTUBE_CHANNELS.slice(0, 6);

  return (
    <div ref={pageRef} className="bg-[#101010]">
      {/* Cinematic Opening Hero */}
      <section className="relative min-h-[88vh] flex items-center overflow-hidden border-b hairline-border">
        <SafeImage
          src={HERO_MEDIA.citadel}
          alt="Monolithic dark obsidian sanctuary bathed in champagne gold light"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#101010] via-[#101010]/85 to-[#101010]/35"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#101010] via-transparent to-[#101010]/50"
          aria-hidden="true"
        />

        {/* Atmospheric 3D Obsidian Monolith on Desktop */}
        <div className="hidden lg:block absolute right-6 xl:right-16 top-1/2 -translate-y-1/2 w-[420px] h-[420px] xl:w-[500px] xl:h-[500px] opacity-90">
          <ObsidianScene className="w-full h-full" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-6 py-24 w-full">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-2xl space-y-7"
          >
            <p className="text-xs tracking-[0.26em] text-[#C7A875]">
              The Digital Intelligence Experience
            </p>
            <h1 className="font-display text-5xl sm:text-6xl lg:text-[4.6rem] leading-[1.03] font-normal text-[#F2EBDD]">
              Master Cybersecurity From First Principles
            </h1>
            <p className="text-base sm:text-lg text-[#B8B0A3] leading-relaxed max-w-xl">
              A disciplined learning ecosystem uniting structured curricula, embedded verified lectures, isolated practical labs, and server-graded examinations.
            </p>
            <div className="flex flex-wrap items-center gap-5 pt-2">
              <Link
                to="/courses"
                className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#C7A875] text-[#101010] text-sm font-semibold hover:bg-[#d7bc8e] transition-colors whitespace-nowrap"
              >
                <span>Explore Curriculum</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/youtube-hub"
                className="inline-flex items-center gap-2 px-2 py-3 text-sm text-[#F2EBDD] border-b border-[#C7A875]/60 hover:border-[#C7A875] transition-colors whitespace-nowrap"
              >
                <span>Watch Video Learning Centre</span>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Editorial Metrics Strip (Strictly Real Platform Scope) */}
      <section className="border-b hairline-border bg-[#141312]">
        <div className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <p className="font-display text-3xl text-[#C7A875] tabular-nums">04</p>
            <p className="text-sm text-[#F2EBDD] mt-1">Structured Levels</p>
            <p className="text-xs text-[#B8B0A3] mt-0.5">Foundations to Architecture</p>
          </div>
          <div>
            <p className="font-display text-3xl text-[#C7A875] tabular-nums">
              {COURSES.length.toString().padStart(2, '0')}
            </p>
            <p className="text-sm text-[#F2EBDD] mt-1">Core Courses</p>
            <p className="text-xs text-[#B8B0A3] mt-0.5">Self-paced &amp; progress-synced</p>
          </div>
          <div>
            <p className="font-display text-3xl text-[#C7A875] tabular-nums">
              {VERIFIED_YOUTUBE_VIDEOS.length}
            </p>
            <p className="text-sm text-[#F2EBDD] mt-1">Embedded Lectures</p>
            <p className="text-xs text-[#B8B0A3] mt-0.5">
              {DEFAULT_YOUTUBE_CHANNELS.length} verified official channels
            </p>
          </div>
          <div>
            <p className="font-display text-3xl text-[#C7A875] tabular-nums">03</p>
            <p className="text-sm text-[#F2EBDD] mt-1">Graded Exams</p>
            <p className="text-xs text-[#B8B0A3] mt-0.5">Server-side scoring engine</p>
          </div>
        </div>
      </section>

      {/* Structured Learning Paths */}
      <section className="reveal-trigger max-w-7xl mx-auto px-6 py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div className="max-w-xl space-y-3">
            <p className="text-xs tracking-[0.22em] text-[#C7A875]">Curriculum Architecture</p>
            <h2 className="font-display text-4xl sm:text-5xl text-[#F2EBDD]">
              Four Progressive Tiers
            </h2>
          </div>
          <Link
            to="/paths"
            className="text-sm text-[#C7A875] hover:text-[#F2EBDD] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <span>View Full Roadmap</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="reveal-section grid grid-cols-1 md:grid-cols-2 border-t border-l hairline-border">
          {LEARNING_PATHS.map((path) => (
            <Link
              key={path.id}
              to="/paths"
              className="group p-8 sm:p-10 border-r border-b hairline-border bg-[#101010] hover:bg-[#191817] transition-colors flex flex-col justify-between gap-8"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs text-[#B8B0A3]">
                  <span className="text-[#C7A875]">{path.levelNumber}</span>
                  <span aria-hidden="true">·</span>
                  <span>{path.estimatedDuration}</span>
                  <span aria-hidden="true">·</span>
                  <span>{path.outcomeRole}</span>
                </div>
                <h3 className="font-display text-2xl sm:text-3xl text-[#F2EBDD] group-hover:text-[#C7A875] transition-colors">
                  {path.title}
                </h3>
                <p className="text-sm text-[#B8B0A3] leading-relaxed">
                  {path.description}
                </p>
              </div>
              <div className="flex items-center justify-between text-xs text-[#B8B0A3] pt-4 border-t hairline-border">
                <span>{path.topics.slice(0, 3).join(' · ')}</span>
                <ArrowUpRight className="w-4 h-4 text-[#C7A875] shrink-0" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Courses */}
      <section className="border-y hairline-border bg-[#141312]">
        <div className="max-w-7xl mx-auto px-6 py-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div className="max-w-xl space-y-3">
              <p className="text-xs tracking-[0.22em] text-[#C7A875]">Core Library</p>
              <h2 className="font-display text-4xl sm:text-5xl text-[#F2EBDD]">
                Featured Courses
              </h2>
            </div>
            <Link
              to="/courses"
              className="text-sm text-[#C7A875] hover:text-[#F2EBDD] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Browse All Courses</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {featuredCourses.map((course) => (
              <Link
                key={course.id}
                to={`/courses/${course.id}`}
                className="group border hairline-border bg-[#101010] hover:border-[#C7A875]/50 transition-colors flex flex-col"
              >
                <div className="aspect-[16/10] overflow-hidden bg-[#191817]">
                  <SafeImage
                    src={course.imageUrl}
                    alt={course.title}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                </div>
                <div className="p-7 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-xs text-[#B8B0A3]">
                      <span className="text-[#C7A875]">{course.level}</span>
                      <span aria-hidden="true">·</span>
                      <span>{course.duration}</span>
                      <span aria-hidden="true">·</span>
                      <span>{course.lessonCount} lessons</span>
                    </div>
                    <h3 className="font-display text-2xl text-[#F2EBDD] group-hover:text-[#C7A875] transition-colors">
                      {course.title}
                    </h3>
                    <p className="text-sm text-[#B8B0A3] leading-relaxed">
                      {course.subtitle}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#B8B0A3] pt-4 border-t hairline-border">
                    <span>{course.instructorName}</span>
                    <span className="text-[#C7A875] inline-flex items-center gap-1">
                      Open Syllabus <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Mandatory YouTube Learning Hub Spotlight */}
      <section className="max-w-7xl mx-auto px-6 py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs tracking-[0.22em] text-[#C7A875]">
              Permanent Learning Hub
            </p>
            <h2 className="font-display text-4xl sm:text-5xl text-[#F2EBDD]">
              Curated Video Intelligence
            </h2>
            <p className="text-sm text-[#B8B0A3] leading-relaxed">
              Watch {VERIFIED_YOUTUBE_VIDEOS.length} verified embedded lectures directly inside OBSIDIAN—complete with bookmarking, watch history, and linked course lessons—alongside {DEFAULT_YOUTUBE_CHANNELS.length} official educator channels.
            </p>
            <Link
              to="/youtube-hub"
              className="inline-flex items-center gap-2 px-6 py-3 border hairline-gold text-[#C7A875] hover:bg-[#C7A875] hover:text-[#101010] text-sm font-medium transition-colors"
            >
              <span>Enter Video Learning Centre</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="lg:col-span-7 border-t hairline-border">
            {featuredChannels.map((ch) => (
              <a
                key={ch.id}
                href={ch.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-4 py-5 border-b hairline-border group hover:bg-[#191817]/60 px-3 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#B8B0A3] mb-1">
                    <span className="text-[#C7A875]">{ch.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ch.level}</span>
                  </div>
                  <h3 className="text-base text-[#F2EBDD] group-hover:text-[#C7A875] transition-colors truncate">
                    {ch.name}
                  </h3>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#B8B0A3] group-hover:text-[#C7A875] shrink-0" />
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Architectural Closing Banner */}
      <section className="relative border-t hairline-border overflow-hidden">
        <SafeImage
          src={HERO_MEDIA.atrium}
          alt="OBSIDIAN subterranean academy auditorium in charcoal stone and brass"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#101010] via-[#101010]/75 to-[#101010]/70"
          aria-hidden="true"
        />
        <div className="relative z-10 max-w-4xl mx-auto px-6 py-28 text-center space-y-6">
          <p className="text-xs tracking-[0.22em] text-[#C7A875]">Begin Your Discipline</p>
          <h2 className="font-display text-4xl sm:text-5xl text-[#F2EBDD]">
            Real Progress. Verified Assessments.
          </h2>
          <p className="text-sm sm:text-base text-[#B8B0A3] max-w-xl mx-auto leading-relaxed">
            Create an authenticated OBSIDIAN profile to synchronize lesson progress, take server-graded examinations, save educator channels, and earn verifiable completion certificates.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-3">
            <Link
              to="/register"
              className="px-7 py-3.5 bg-[#C7A875] text-[#101010] text-sm font-semibold hover:bg-[#d7bc8e] transition-colors"
            >
              Create Account
            </Link>
            <Link
              to="/verify"
              className="px-7 py-3.5 border border-[#F2EBDD]/20 text-[#F2EBDD] text-sm hover:border-[#C7A875] transition-colors"
            >
              Verify a Certificate
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
