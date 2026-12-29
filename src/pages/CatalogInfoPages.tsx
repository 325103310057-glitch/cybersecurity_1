import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, CheckCircle2, Search } from 'lucide-react';
import {
  CAREER_PATHWAYS,
  COURSES,
  CYBER_DOMAINS,
  HERO_MEDIA,
  LEARNING_PATHS,
  REFERENCE_RESOURCES,
} from '../data/catalog';
import { SafeImage } from '../components/SafeImage';
import { verifyCertificateByCode } from '../services/firestoreService';
import type { CertificateRecord } from '../../shared/types';

export function LearningPathsPage() {
  return (
    <div className="max-w-7xl mx-auto px-6 py-16 space-y-14">
      <div className="space-y-4 max-w-2xl">
        <p className="text-xs tracking-[0.22em] text-[#C7A875]">Progression Architecture</p>
        <h1 className="font-display text-5xl text-[#F2EBDD]">Learning Paths</h1>
        <p className="text-sm sm:text-base text-[#B8B0A3] leading-relaxed">
          Four sequential tiers taking learners cleanly from operating system literacy to senior security architecture.
        </p>
      </div>

      <div className="space-y-8">
        {LEARNING_PATHS.map((path) => {
          const linkedCourses = COURSES.filter((c) => path.courseIds.includes(c.id));
          return (
            <section
              key={path.id}
              className="border hairline-border bg-[#141312] p-8 sm:p-10 space-y-6"
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b hairline-border pb-6">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-[#B8B0A3]">
                    <span className="text-[#C7A875]">{path.levelNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span>{path.estimatedDuration}</span>
                    <span aria-hidden="true">·</span>
                    <span>Target Role: {path.outcomeRole}</span>
                  </div>
                  <h2 className="font-display text-3xl text-[#F2EBDD]">{path.title}</h2>
                </div>
              </div>

              <p className="text-sm text-[#B8B0A3] leading-relaxed max-w-3xl">
                {path.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs text-[#F2EBDD]/85">
                {path.topics.map((t) => (
                  <div key={t} className="py-2 border-b hairline-border">
                    {t}
                  </div>
                ))}
              </div>

              {linkedCourses.length > 0 && (
                <div className="pt-2 flex flex-wrap gap-4">
                  {linkedCourses.map((c) => (
                    <Link
                      key={c.id}
                      to={`/courses/${c.id}`}
                      className="inline-flex items-center gap-2 px-4 py-2.5 border hairline-gold text-xs text-[#C7A875] hover:bg-[#C7A875] hover:text-[#101010] transition-colors"
                    >
                      <span>{c.title}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

export function DomainsPage() {
  return (
    <div className="max-w-7xl mx-auto px-6 py-16 space-y-12">
      <div className="space-y-4 max-w-2xl">
        <p className="text-xs tracking-[0.22em] text-[#C7A875]">Disciplines</p>
        <h1 className="font-display text-5xl text-[#F2EBDD]">Cybersecurity Domains</h1>
        <p className="text-sm text-[#B8B0A3]">
          Core defensive, analytical, and architectural specializations covered inside OBSIDIAN.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l hairline-border">
        {CYBER_DOMAINS.map((d) => (
          <div
            key={d.title}
            className="p-8 border-r border-b hairline-border bg-[#101010] space-y-3"
          >
            <p className="text-xs text-[#C7A875]">{d.level}</p>
            <h2 className="font-display text-2xl text-[#F2EBDD]">{d.title}</h2>
            <p className="text-sm text-[#B8B0A3] leading-relaxed">{d.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CareersPage() {
  return (
    <div className="max-w-7xl mx-auto px-6 py-16 space-y-12">
      <div className="space-y-4 max-w-2xl">
        <p className="text-xs tracking-[0.22em] text-[#C7A875]">Professional Growth</p>
        <h1 className="font-display text-5xl text-[#F2EBDD]">Career Pathways</h1>
        <p className="text-sm text-[#B8B0A3]">
          Structured role progressions connecting foundational fluency to enterprise security responsibility.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {CAREER_PATHWAYS.map((c) => (
          <div key={c.role} className="border hairline-border bg-[#141312] p-8 space-y-4">
            <p className="text-xs text-[#C7A875]">{c.recommendedPath}</p>
            <h2 className="font-display text-3xl text-[#F2EBDD]">{c.role}</h2>
            <p className="text-sm text-[#B8B0A3] leading-relaxed">{c.focus}</p>
            <div className="pt-4 border-t hairline-border text-xs text-[#F2EBDD]/85">
              Core competencies: {c.coreSkills.join(' · ')}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ResourcesPage() {
  return (
    <div className="max-w-7xl mx-auto px-6 py-16 space-y-12">
      <div className="space-y-4 max-w-2xl">
        <p className="text-xs tracking-[0.22em] text-[#C7A875]">External Standards</p>
        <h1 className="font-display text-5xl text-[#F2EBDD]">Reference Library</h1>
        <p className="text-sm text-[#B8B0A3]">
          Authoritative frameworks, advisories, and open defensive specifications.
        </p>
      </div>
      <div className="border-t hairline-border">
        {REFERENCE_RESOURCES.map((res) => (
          <a
            key={res.id}
            href={res.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-start justify-between gap-6 py-6 border-b hairline-border group hover:bg-[#191817]/50 px-4 transition-colors"
          >
            <div className="space-y-1.5">
              <p className="text-xs text-[#C7A875]">{res.category}</p>
              <h2 className="font-display text-2xl text-[#F2EBDD] group-hover:text-[#C7A875] transition-colors">
                {res.title}
              </h2>
              <p className="text-xs text-[#B8B0A3]">{res.description}</p>
            </div>
            <ArrowUpRight className="w-5 h-5 text-[#B8B0A3] group-hover:text-[#C7A875] shrink-0 mt-1" />
          </a>
        ))}
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="max-w-6xl mx-auto px-6 py-16 space-y-12">
      <div className="space-y-4 max-w-2xl">
        <p className="text-xs tracking-[0.22em] text-[#C7A875]">Academy Philosophy</p>
        <h1 className="font-display text-5xl text-[#F2EBDD]">About OBSIDIAN</h1>
        <p className="text-base text-[#B8B0A3] leading-relaxed">
          OBSIDIAN replaces fragmented tutorials with a calm, rigorous environment where networking theory, defensive engineering, authorized practice, and verified assessments reinforce one another.
        </p>
      </div>
      <div className="aspect-[21/9] overflow-hidden border hairline-border bg-[#191817]">
        <SafeImage
          src={HERO_MEDIA.atrium}
          alt="OBSIDIAN Academy Atrium"
          className="w-full h-full object-cover"
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-t hairline-border pt-10">
        <div className="space-y-2">
          <h2 className="font-display text-2xl text-[#F2EBDD]">First Principles</h2>
          <p className="text-sm text-[#B8B0A3] leading-relaxed">
            Operating systems, TCP/IP, identity, and cryptography precede every specialized security tool.
          </p>
        </div>
        <div className="space-y-2">
          <h2 className="font-display text-2xl text-[#F2EBDD]">Authorized Practice</h2>
          <p className="text-sm text-[#B8B0A3] leading-relaxed">
            All hands-on labs strictly restrict testing to owned systems, isolated environments, and defensive workflows.
          </p>
        </div>
        <div className="space-y-2">
          <h2 className="font-display text-2xl text-[#F2EBDD]">Server Integrity</h2>
          <p className="text-sm text-[#B8B0A3] leading-relaxed">
            Examinations and challenges are evaluated exclusively on the backend with answer keys never shipped to browsers.
          </p>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <div className="max-w-3xl mx-auto px-6 py-16 space-y-10">
      <div className="space-y-3">
        <p className="text-xs tracking-[0.22em] text-[#C7A875]">Inquiries</p>
        <h1 className="font-display text-5xl text-[#F2EBDD]">Contact Academy</h1>
        <p className="text-sm text-[#B8B0A3]">
          Reach out for curriculum inquiries, institutional cohorts, or educator channel verification.
        </p>
      </div>

      {sent ? (
        <div className="p-6 border hairline-gold bg-[#141312] space-y-3">
          <p className="text-sm text-[#F2EBDD]">
            Thank you, {name}. Your inquiry has been noted for our academy coordinators.
          </p>
          <button
            type="button"
            onClick={() => {
              setSent(false);
              setName('');
              setEmail('');
              setMessage('');
            }}
            className="text-xs text-[#C7A875] hover:underline cursor-pointer"
          >
            Send another message
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5 border hairline-border bg-[#141312] p-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs text-[#B8B0A3]">Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 bg-[#191817] border hairline-border text-sm text-[#F2EBDD] outline-none focus:border-[#C7A875]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-[#B8B0A3]">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 bg-[#191817] border hairline-border text-sm text-[#F2EBDD] outline-none focus:border-[#C7A875]"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-[#B8B0A3]">Message</label>
            <textarea
              rows={5}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full p-4 bg-[#191817] border hairline-border text-sm text-[#F2EBDD] outline-none focus:border-[#C7A875]"
            />
          </div>
          <button
            type="submit"
            className="px-7 py-3 bg-[#C7A875] text-[#101010] text-sm font-semibold hover:bg-[#d7bc8e] transition-colors cursor-pointer"
          >
            Submit Inquiry
          </button>
        </form>
      )}
    </div>
  );
}

export function VerifyCertificatePage() {
  const [code, setCode] = useState('');
  const [result, setResult] = useState<CertificateRecord | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    const found = await verifyCertificateByCode(code);
    setResult(found);
    setBusy(false);
  };

  return (
    <div className="max-w-2xl mx-auto px-6 py-20 space-y-10">
      <div className="space-y-3 text-center">
        <p className="text-xs tracking-[0.22em] text-[#C7A875]">Public Verification</p>
        <h1 className="font-display text-5xl text-[#F2EBDD]">Verify Certificate</h1>
        <p className="text-sm text-[#B8B0A3]">
          Enter a certificate verification code (for example, OBS-LINUXN-XXXXXX) to confirm authenticity against Cloud Firestore.
        </p>
      </div>

      <form onSubmit={handleVerify} className="flex gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#B8B0A3] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Enter Certificate ID"
            className="w-full pl-10 pr-4 py-3 bg-[#191817] border hairline-border text-sm text-[#F2EBDD] font-mono uppercase outline-none focus:border-[#C7A875]"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="px-6 py-3 bg-[#C7A875] text-[#101010] text-sm font-semibold hover:bg-[#d7bc8e] transition-colors cursor-pointer"
        >
          {busy ? 'Checking...' : 'Verify'}
        </button>
      </form>

      {result === null && (
        <div className="p-6 border border-red-400/35 bg-red-950/20 text-sm text-red-200 text-center">
          No valid certificate record was found for that identifier.
        </div>
      )}

      {result && (
        <div className="p-8 border hairline-gold bg-[#141312] space-y-4">
          <div className="flex items-center gap-2 text-xs text-[#C7A875]">
            <CheckCircle2 className="w-4 h-4" />
            <span>Status: {result.status === 'valid' ? 'Verified Valid' : 'Revoked'}</span>
          </div>
          <h2 className="font-display text-3xl text-[#F2EBDD]">{result.studentName}</h2>
          <p className="text-sm text-[#B8B0A3]">
            Completed <span className="text-[#F2EBDD]">{result.courseTitle}</span>
          </p>
          <p className="text-xs font-mono text-[#B8B0A3]">ID: {result.certificateCode}</p>
        </div>
      )}
    </div>
  );
}
