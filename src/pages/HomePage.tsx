import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, ArrowUpRight, Play } from 'lucide-react';
import {
  CAREER_PATHWAYS,
  COURSES,
  CYBER_DOMAINS,
  HERO_MEDIA,
  LEARNING_PATHS,
} from '../data/catalog';
import { DEFAULT_YOUTUBE_CHANNELS } from '../data/youtube';
import { VERIFIED_YOUTUBE_VIDEOS, getYouTubeThumbnailUrl } from '../data/videos';
import { PRACTICAL_LABS } from '../data/labs';
import { ObsidianScene } from '../components/ObsidianScene';
import { SafeImage } from '../components/SafeImage';
import { DraqenorLogo } from '../components/DraqenorLogo';
import { BRAND_DIVISIONS, DRAQENOR_BRAND } from '../data/brand';

gsap.registerPlugin(ScrollTrigger);

export function HomePage() {
  const pageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !pageRef.current) return;

    const ctx = gsap.context(() => {
      gsap.to('.hero-parallax-img', {
        yPercent: 10,
        ease: 'none',
        scrollTrigger: {
          trigger: '.hero-section',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        },
      });

      gsap.utils.toArray<HTMLElement>('.arctic-reveal').forEach((el) => {
        gsap.from(el, {
          y: 26,
          opacity: 0,
          duration: 0.78,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true,
          },
        });
      });
    }, pageRef);

    return () => ctx.revert();
  }, []);

  const featuredCourses = COURSES.slice(0, 4);
  const featuredChannels = DEFAULT_YOUTUBE_CHANNELS.slice(0, 6);
  const spotlightVideos = VERIFIED_YOUTUBE_VIDEOS.slice(0, 3);
  const featuredLabs = PRACTICAL_LABS.slice(0, 3);

  return (
    <div ref={pageRef} className="bg-[#080C12] text-[#F2F6F9]">
      {/* 1. MONUMENTAL CINEMATIC HERO — Obsidian Core */}
      <section className="hero-section relative min-h-[90vh] flex items-center overflow-hidden border-b border-[#2A3946]">
        <SafeImage
          src={HERO_MEDIA.citadel}
          alt="Monumental black titanium research institute resting beside a frozen obsidian lake"
          className="hero-parallax-img absolute inset-0 w-full h-[112%] -top-[6%] object-cover object-center opacity-80"
        />
        {/* Measured architectural contrast scrims */}
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#080C12]/95 via-[#080C12]/65 to-[#080C12]/25"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#080C12] via-transparent to-[#080C12]/45"
          aria-hidden="true"
        />
        {/* Restrained ambient scanning reflection */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#8BC7D8]/45 to-transparent arctic-scan-beam"
          aria-hidden="true"
        />

        {/* Atmospheric 3D Brushed Titanium & Obsidian Monolith */}
        <div className="hidden lg:block absolute right-4 xl:right-14 top-1/2 -translate-y-1/2 w-[400px] h-[400px] xl:w-[490px] xl:h-[490px] opacity-80">
          <ObsidianScene className="w-full h-full" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-6 py-24 w-full">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-2xl space-y-7"
          >
            <div className="flex items-center gap-3">
              <DraqenorLogo variant="symbol" theme="dark" size="sm" animated />
              <p className="font-mono text-[11px] tracking-[0.22em] uppercase text-[#8BC7D8]">
                {DRAQENOR_BRAND.name} · {DRAQENOR_BRAND.descriptor}
              </p>
            </div>
            <h1 className="font-display text-4xl sm:text-6xl lg:text-[4.1rem] font-medium leading-[1.04] tracking-[-0.02em] text-[#F2F6F9]">
              Intelligence is the first line of defence.
            </h1>
            <p className="text-base sm:text-lg text-[#C5D1DA] leading-relaxed max-w-xl">
              Know the threat. Control the future. Master cybersecurity through structured education, practical operations, threat intelligence, and verified defence assessments.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/paths"
                className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#8BC7D8] text-[#080C12] text-sm font-semibold hover:bg-[#A6D7E5] transition-colors whitespace-nowrap"
              >
                <span>Explore Learning Paths</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/youtube-hub"
                className="inline-flex items-center gap-2 px-6 py-3.5 surface-glass-dark border border-[#2A3946] text-sm text-[#F2F6F9] hover:border-[#8BC7D8]/70 hover:text-[#8BC7D8] transition-colors whitespace-nowrap"
              >
                <span>Enter the Intelligence Hub</span>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. PLATFORM INTRODUCTION & REAL METRICS — Polar Carbon */}
      <section className="border-b border-[#2A3946] bg-[#121B25]">
        <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <p className="font-display text-3xl text-[#8BC7D8] tabular-nums">04</p>
            <p className="text-sm text-[#F2F6F9] font-medium mt-1">Structured Tiers</p>
            <p className="text-xs text-[#A9B8C5] mt-0.5">Foundations to Architecture</p>
          </div>
          <div>
            <p className="font-display text-3xl text-[#F2F6F9] tabular-nums">
              {COURSES.length.toString().padStart(2, '0')}
            </p>
            <p className="text-sm text-[#F2F6F9] font-medium mt-1">Core Courses</p>
            <p className="text-xs text-[#A9B8C5] mt-0.5">Progress-synced to Firestore</p>
          </div>
          <div>
            <p className="font-display text-3xl text-[#8BC7D8] tabular-nums">
              {VERIFIED_YOUTUBE_VIDEOS.length}
            </p>
            <p className="text-sm text-[#F2F6F9] font-medium mt-1">Verified Lectures</p>
            <p className="text-xs text-[#A9B8C5] mt-0.5">
              {DEFAULT_YOUTUBE_CHANNELS.length} official educator channels
            </p>
          </div>
          <div>
            <p className="font-display text-3xl text-[#F2F6F9] tabular-nums">
              {CYBER_DOMAINS.length.toString().padStart(2, '0')}
            </p>
            <p className="text-sm text-[#F2F6F9] font-medium mt-1">Security Domains</p>
            <p className="text-xs text-[#A9B8C5] mt-0.5">Defensive &amp; architectural depth</p>
          </div>
        </div>
      </section>

      {/* 2B. BRAND ARCHITECTURE — Six DRAQENOR Divisions (Obsidian Core) */}
      <section className="bg-[#080C12] border-b border-[#2A3946]">
        <div className="max-w-7xl mx-auto px-6 py-20 space-y-12 arctic-reveal">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <p className="font-mono text-[11px] tracking-[0.22em] uppercase text-[#8BC7D8]">
                Brand Architecture
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-[#F2F6F9]">
                Six Operational Divisions
              </h2>
              <p className="text-sm text-[#A9B8C5] leading-relaxed">
                Precision in knowledge. Power in defence. Each division connects directly to live curriculum, intelligence briefings, operational labs, research, and career progression.
              </p>
            </div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#A9BAC7] shrink-0">
              Think Beyond · Defend Ahead
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#2A3946]">
            {BRAND_DIVISIONS.map((division) => (
              <Link
                key={division.id}
                to={division.route}
                className="group p-7 border-r border-b border-[#2A3946] bg-[#121B25]/70 hover:bg-[#18212B] transition-colors flex flex-col justify-between gap-6"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-[#8BC7D8]">
                      {division.code}
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-[#A9BAC7] group-hover:text-[#8BC7D8] transition-colors" />
                  </div>
                  <h3 className="font-display text-lg font-medium tracking-[0.04em] text-[#F2F6F9] group-hover:text-[#8BC7D8] transition-colors">
                    {division.name}
                  </h3>
                  <p className="text-xs text-[#A9B8C5] leading-relaxed">
                    {division.description}
                  </p>
                </div>
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#C5D1DA] group-hover:text-[#8BC7D8] transition-colors">
                  {division.ctaLabel} →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. CYBERSECURITY DOMAINS — Bright Frozen Porcelain Architectural Environment */}
      <section className="relative bg-[#F1F5F7] text-[#15232D] border-b border-[#D3DEE5] overflow-hidden">
        <img
          src={HERO_MEDIA.atrium}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-[0.14]"
        />
        <div className="relative z-10 max-w-7xl mx-auto px-6 py-24 arctic-reveal">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between gap-8">
              <div className="space-y-4">
                <p className="font-mono text-xs tracking-[0.2em] uppercase text-[#477F9B]">
                  Research Disciplines
                </p>
                <h2 className="font-display text-4xl sm:text-5xl font-medium tracking-[-0.02em] text-[#15232D]">
                  Cybersecurity Domains
                </h2>
                <p className="text-sm sm:text-base text-[#586B79] leading-relaxed">
                  Clarity emerges from discipline. Navigate core defensive, analytical, and architectural domains built from first principles—zero fragmented guesswork.
                </p>
              </div>
              <div className="border border-[#D3DEE5] bg-[#FAFCFD] overflow-hidden">
                <SafeImage
                  src={HERO_MEDIA.sculpture}
                  alt="Precision geometric titanium and frosted glass prism"
                  className="w-full aspect-[4/3] object-cover"
                />
              </div>
              <Link
                to="/domains"
                className="inline-flex items-center gap-2 text-sm font-medium text-[#477F9B] hover:text-[#15232D] transition-colors w-fit"
              >
                <span>Explore All Domains</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 border-t border-l border-[#D3DEE5] bg-[#FAFCFD]/90">
              {CYBER_DOMAINS.slice(0, 6).map((domain, idx) => (
                <Link
                  key={domain.title}
                  to="/domains"
                  className="group p-7 border-r border-b border-[#D3DEE5] hover:bg-[#DCE5EB]/45 transition-colors flex flex-col justify-between gap-5"
                >
                  <div className="space-y-2.5">
                    <span className="font-mono text-[11px] text-[#477F9B]">
                      {String(idx + 1).padStart(2, '0')} · {domain.level}
                    </span>
                    <h3 className="font-display text-xl font-medium text-[#15232D] group-hover:text-[#477F9B] transition-colors">
                      {domain.title}
                    </h3>
                    <p className="text-xs text-[#586B79] leading-relaxed">
                      {domain.description}
                    </p>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#A9BAC7] group-hover:text-[#477F9B] transition-colors" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. FEATURED LEARNING PATHS — Frozen Porcelain -> Arctic White Precision Grid */}
      <section className="bg-[#FAFCFD] text-[#15232D] border-b border-[#D3DEE5]">
        <div className="max-w-7xl mx-auto px-6 py-24 arctic-reveal">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div className="max-w-xl space-y-3">
              <p className="font-mono text-xs tracking-[0.2em] uppercase text-[#477F9B]">
                Curriculum Architecture
              </p>
              <h2 className="font-display text-4xl sm:text-5xl font-medium tracking-[-0.02em] text-[#15232D]">
                Four Progressive Tiers
              </h2>
            </div>
            <Link
              to="/paths"
              className="text-sm font-medium text-[#477F9B] hover:text-[#15232D] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>View Full Roadmap</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 border-t border-l border-[#D3DEE5]">
            {LEARNING_PATHS.map((path) => (
              <Link
                key={path.id}
                to="/paths"
                className="group p-8 sm:p-10 border-r border-b border-[#D3DEE5] bg-[#F1F5F7]/65 hover:bg-[#FFFFFF] transition-colors flex flex-col justify-between gap-8"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#586B79]">
                    <span className="text-[#477F9B] font-medium">{path.levelNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span>{path.estimatedDuration}</span>
                    <span aria-hidden="true">·</span>
                    <span>{path.outcomeRole}</span>
                  </div>
                  <h3 className="font-display text-2xl sm:text-3xl font-medium text-[#15232D] group-hover:text-[#477F9B] transition-colors">
                    {path.title}
                  </h3>
                  <p className="text-sm text-[#586B79] leading-relaxed">
                    {path.description}
                  </p>
                </div>
                <div className="flex items-center justify-between text-xs text-[#586B79] pt-4 border-t border-[#D3DEE5]">
                  <span className="truncate pr-4">{path.topics.slice(0, 3).join(' · ')}</span>
                  <ArrowUpRight className="w-4 h-4 text-[#477F9B] shrink-0" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. FEATURED COURSES — Obsidian Core Dark Gallery */}
      <section className="bg-[#080C12] border-b border-[#2A3946]">
        <div className="max-w-7xl mx-auto px-6 py-24 arctic-reveal">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div className="max-w-xl space-y-3">
              <p className="font-mono text-xs tracking-[0.2em] uppercase text-[#8BC7D8]">
                Core Library
              </p>
              <h2 className="font-display text-4xl sm:text-5xl font-medium tracking-[-0.02em] text-[#F2F6F9]">
                Featured Courses
              </h2>
            </div>
            <Link
              to="/courses"
              className="text-sm text-[#8BC7D8] hover:text-[#F2F6F9] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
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
                className="group border border-[#2A3946] surface-graphite hover:border-[#8BC7D8]/55 transition-colors flex flex-col overflow-hidden"
              >
                <div className="aspect-[16/9] overflow-hidden bg-[#121B25]">
                  <SafeImage
                    src={course.imageUrl}
                    alt={course.title}
                    className="w-full h-full object-cover media-arctic-grade group-hover:scale-[1.03] transition-transform duration-700"
                  />
                </div>
                <div className="p-7 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 font-mono text-[11px] text-[#A9B8C5]">
                      <span className="text-[#8BC7D8]">{course.level}</span>
                      <span aria-hidden="true">·</span>
                      <span>{course.duration}</span>
                      <span aria-hidden="true">·</span>
                      <span>{course.lessonCount} lessons</span>
                    </div>
                    <h3 className="font-display text-2xl font-medium text-[#F2F6F9] group-hover:text-[#8BC7D8] transition-colors">
                      {course.title}
                    </h3>
                    <p className="text-sm text-[#A9B8C5] leading-relaxed">
                      {course.subtitle}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#A9B8C5] pt-4 border-t border-[#2A3946]">
                    <span>{course.instructorName}</span>
                    <span className="text-[#8BC7D8] inline-flex items-center gap-1 font-medium">
                      Open Syllabus <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6. VIDEO LEARNING CENTRE — Polar Carbon */}
      <section className="bg-[#121B25] border-b border-[#2A3946]">
        <div className="max-w-7xl mx-auto px-6 py-24 space-y-14 arctic-reveal">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5 space-y-5">
              <p className="font-mono text-xs tracking-[0.2em] uppercase text-[#8BC7D8]">
                Video Learning Centre
              </p>
              <h2 className="font-display text-4xl sm:text-5xl font-medium tracking-[-0.02em] text-[#F2F6F9]">
                Curated Video Intelligence
              </h2>
              <p className="text-sm text-[#A9B8C5] leading-relaxed">
                Stream {VERIFIED_YOUTUBE_VIDEOS.length} verified embedded lectures inside DRAQENOR—complete with bookmarks, watch history, and linked course lessons—alongside {DEFAULT_YOUTUBE_CHANNELS.length} official educator channels.
              </p>
              <Link
                to="/youtube-hub"
                className="inline-flex items-center gap-2 px-6 py-3 border border-[#8BC7D8]/50 text-[#8BC7D8] hover:bg-[#8BC7D8] hover:text-[#080C12] text-sm font-medium transition-colors"
              >
                <span>Open Video Learning Centre</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="lg:col-span-7 border-t border-[#2A3946]">
              {featuredChannels.map((ch) => (
                <a
                  key={ch.id}
                  href={ch.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-4 py-4 border-b border-[#2A3946] group hover:bg-[#18212B] px-3 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 font-mono text-[11px] text-[#A9B8C5] mb-0.5">
                      <span className="text-[#8BC7D8]">{ch.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ch.level}</span>
                    </div>
                    <h3 className="text-base text-[#F2F6F9] group-hover:text-[#8BC7D8] transition-colors truncate">
                      {ch.name}
                    </h3>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-[#A9B8C5] group-hover:text-[#8BC7D8] shrink-0" />
                </a>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {spotlightVideos.map((vid) => (
              <Link
                key={vid.id}
                to={`/youtube-hub?v=${encodeURIComponent(vid.id)}`}
                className="group border border-[#2A3946] bg-[#080C12] hover:border-[#8BC7D8]/55 transition-colors overflow-hidden"
              >
                <div className="relative aspect-video overflow-hidden bg-[#121B25]">
                  <img
                    src={getYouTubeThumbnailUrl(vid.youtubeId)}
                    alt={vid.title}
                    className="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-[1.03] transition-all duration-500"
                    loading="lazy"
                  />
                  <span className="absolute inset-0 flex items-center justify-center bg-[#080C12]/30">
                    <span className="w-11 h-11 rounded-full border border-[#8BC7D8]/80 bg-[#080C12]/70 backdrop-blur-sm text-[#8BC7D8] flex items-center justify-center group-hover:bg-[#8BC7D8] group-hover:text-[#080C12] transition-colors">
                      <Play className="w-4 h-4 ml-0.5 fill-current" />
                    </span>
                  </span>
                </div>
                <div className="p-5 space-y-1.5">
                  <p className="font-mono text-[11px] text-[#8BC7D8] truncate">{vid.channelName}</p>
                  <h3 className="text-sm font-medium text-[#F2F6F9] line-clamp-2 leading-snug group-hover:text-[#8BC7D8] transition-colors">
                    {vid.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7. PRACTICAL LABS & CHALLENGES — Frozen Porcelain */}
      <section className="bg-[#F1F5F7] text-[#15232D] border-b border-[#D3DEE5]">
        <div className="max-w-7xl mx-auto px-6 py-24 space-y-12 arctic-reveal">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-xl space-y-3">
              <p className="font-mono text-xs tracking-[0.2em] uppercase text-[#477F9B]">
                Applied Defence
              </p>
              <h2 className="font-display text-4xl sm:text-5xl font-medium tracking-[-0.02em] text-[#15232D]">
                Labs &amp; Analytical Challenges
              </h2>
            </div>
            <div className="flex items-center gap-6 text-sm font-medium">
              <Link to="/labs" className="text-[#477F9B] hover:text-[#15232D] transition-colors">
                Open Labs →
              </Link>
              <Link to="/challenges" className="text-[#477F9B] hover:text-[#15232D] transition-colors">
                Challenges →
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredLabs.map((lab) => (
              <Link
                key={lab.id}
                to="/labs"
                className="group border border-[#D3DEE5] bg-[#FAFCFD] p-7 hover:border-[#477F9B] transition-colors flex flex-col justify-between gap-6"
              >
                <div className="space-y-2.5">
                  <p className="font-mono text-[11px] text-[#477F9B]">
                    {lab.difficulty} · {lab.duration}
                  </p>
                  <h3 className="font-display text-xl font-medium text-[#15232D] group-hover:text-[#477F9B] transition-colors">
                    {lab.title}
                  </h3>
                  <p className="text-xs text-[#586B79] leading-relaxed line-clamp-3">
                    {lab.description}
                  </p>
                </div>
                <span className="text-xs font-medium text-[#477F9B]">
                  {lab.tasks.length} guided tasks →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 8. CAREER PATHWAYS — Obsidian Core */}
      <section className="bg-[#080C12] border-b border-[#2A3946]">
        <div className="max-w-7xl mx-auto px-6 py-24 space-y-12 arctic-reveal">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-xl space-y-3">
              <p className="font-mono text-xs tracking-[0.2em] uppercase text-[#8BC7D8]">
                Professional Trajectory
              </p>
              <h2 className="font-display text-4xl sm:text-5xl font-medium tracking-[-0.02em] text-[#F2F6F9]">
                Career Pathways
              </h2>
            </div>
            <Link to="/careers" className="text-sm text-[#8BC7D8] hover:text-[#F2F6F9] transition-colors">
              Explore Pathways →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#2A3946]">
            {CAREER_PATHWAYS.slice(0, 4).map((career) => (
              <Link
                key={career.role}
                to="/careers"
                className="group p-7 border-r border-b border-[#2A3946] bg-[#121B25]/55 hover:bg-[#18212B] transition-colors flex flex-col justify-between gap-5"
              >
                <div className="space-y-2.5">
                  <p className="font-mono text-[11px] text-[#8BC7D8]">{career.recommendedPath}</p>
                  <h3 className="font-display text-xl font-medium text-[#F2F6F9] group-hover:text-[#8BC7D8] transition-colors">
                    {career.role}
                  </h3>
                  <p className="text-xs text-[#A9B8C5] leading-relaxed">{career.focus}</p>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#A9B8C5] group-hover:text-[#8BC7D8]" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 9. FINAL ARCHITECTURAL CTA — Command Gallery */}
      <section className="relative overflow-hidden bg-[#080C12]">
        <SafeImage
          src={HERO_MEDIA.command}
          alt="Dark graphite intelligence command gallery"
          className="absolute inset-0 w-full h-full object-cover opacity-45"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#080C12] via-[#080C12]/75 to-[#080C12]/65"
          aria-hidden="true"
        />
        <div className="relative z-10 max-w-4xl mx-auto px-6 py-28 text-center space-y-6 arctic-reveal">
          <p className="font-mono text-xs tracking-[0.22em] uppercase text-[#8BC7D8]">
            Precision in Darkness · Clarity in Light
          </p>
          <h2 className="font-display text-4xl sm:text-5xl font-medium tracking-[-0.02em] text-[#F2F6F9]">
            Real Progress. Verified Assessments.
          </h2>
          <p className="text-sm sm:text-base text-[#C5D1DA] max-w-xl mx-auto leading-relaxed">
            Create an authenticated DRAQENOR account to synchronize lesson progress, complete server-graded examinations, track video intelligence, and earn verifiable completion certificates.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-3">
            <Link
              to="/register"
              className="px-7 py-3.5 bg-[#8BC7D8] text-[#080C12] text-sm font-semibold hover:bg-[#A6D7E5] transition-colors"
            >
              Create Account
            </Link>
            <Link
              to="/verify"
              className="px-7 py-3.5 surface-glass-dark border border-[#2A3946] text-[#F2F6F9] text-sm hover:border-[#8BC7D8]/70 transition-colors"
            >
              Verify a Certificate
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
