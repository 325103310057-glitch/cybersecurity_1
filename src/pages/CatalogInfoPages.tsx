import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, CheckCircle2, Search, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  CAREER_PATHWAYS,
  COURSES,
  CYBER_DOMAINS,
  HERO_MEDIA,
  LEARNING_PATHS,
  REFERENCE_RESOURCES,
} from '../data/catalog';
import { SafeImage } from '../components/SafeImage';
import { DraqenorLogo } from '../components/DraqenorLogo';
import { BRAND_DIVISIONS, DRAQENOR_BRAND } from '../data/brand';
import { verifyCertificateByCode } from '../services/firestoreService';
import { verifyCertificateApi } from '../services/platformExtensionsApi';
import type { CertificateRecord } from '../../shared/types';
import type { PublicVerificationResult } from '../../shared/certificationTypes';

export function LearningPathsPage() {
  return (
    <div className="bg-[#080C12] min-h-screen">
      <div className="max-w-7xl mx-auto px-6 py-16 space-y-14">
        <div className="space-y-4 max-w-2xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#8BC7D8]">
            Progression Architecture
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium tracking-tight text-[#F2F6F9]">
            Learning Paths
          </h1>
          <p className="text-sm sm:text-base text-[#A9B8C5] leading-relaxed">
            Four sequential tiers taking learners cleanly from operating system literacy to senior security architecture.
          </p>
        </div>

        <div className="space-y-8">
          {LEARNING_PATHS.map((path, idx) => {
            const linkedCourses = COURSES.filter((c) => path.courseIds.includes(c.id));
            const isPorcelain = idx % 2 === 1;
            return (
              <section
                key={path.id}
                className={`border p-8 sm:p-10 space-y-6 transition-colors ${
                  isPorcelain
                    ? 'bg-[#F1F5F7] border-[#D3DEE5] text-[#15232D]'
                    : 'bg-[#121B25] hairline-dark text-[#F2F6F9]'
                }`}
              >
                <div
                  className={`flex flex-col md:flex-row md:items-end justify-between gap-4 border-b pb-6 ${
                    isPorcelain ? 'border-[#D3DEE5]' : 'hairline-dark'
                  }`}
                >
                  <div className="space-y-2">
                    <div
                      className={`flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] ${
                        isPorcelain ? 'text-[#586B79]' : 'text-[#A9B8C5]'
                      }`}
                    >
                      <span className={isPorcelain ? 'text-[#477F9B] font-medium' : 'text-[#8BC7D8]'}>
                        {path.levelNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{path.estimatedDuration}</span>
                      <span aria-hidden="true">·</span>
                      <span>Target Role: {path.outcomeRole}</span>
                    </div>
                    <h2 className="font-display text-3xl font-medium">{path.title}</h2>
                  </div>
                </div>

                <p
                  className={`text-sm leading-relaxed max-w-3xl ${
                    isPorcelain ? 'text-[#586B79]' : 'text-[#A9B8C5]'
                  }`}
                >
                  {path.description}
                </p>

                <div
                  className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs ${
                    isPorcelain ? 'text-[#15232D]/90' : 'text-[#F2F6F9]/85'
                  }`}
                >
                  {path.topics.map((t) => (
                    <div
                      key={t}
                      className={`py-2.5 border-b ${
                        isPorcelain ? 'border-[#D3DEE5]' : 'hairline-dark'
                      }`}
                    >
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
                        className={`inline-flex items-center gap-2 px-4 py-2.5 border text-xs font-medium transition-colors ${
                          isPorcelain
                            ? 'border-[#15232D] text-[#15232D] hover:bg-[#15232D] hover:text-[#FAFCFD]'
                            : 'hairline-glacial text-[#8BC7D8] hover:bg-[#8BC7D8] hover:text-[#080C12]'
                        }`}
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
    </div>
  );
}

export function DomainsPage() {
  return (
    <div className="bg-[#080C12] min-h-screen">
      <div className="max-w-7xl mx-auto px-6 py-16 space-y-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#8BC7D8]">
              Disciplines
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-medium tracking-tight text-[#F2F6F9]">
              Cybersecurity Domains
            </h1>
            <p className="text-sm sm:text-base text-[#A9B8C5] max-w-xl leading-relaxed">
              Core defensive, analytical, and architectural specializations structured across DRAQENOR&apos;s research curriculum.
            </p>
          </div>
          <div className="lg:col-span-5 border hairline-dark bg-[#121B25] overflow-hidden aspect-[4/3]">
            <SafeImage
              src={HERO_MEDIA.sculpture}
              alt="Precision titanium and glass domain architecture sculpture"
              className="w-full h-full object-cover media-arctic-grade"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l hairline-dark">
          {CYBER_DOMAINS.map((d) => (
            <div
              key={d.title}
              className="p-8 border-r border-b hairline-dark bg-[#121B25] hover:bg-[#18212B] transition-colors space-y-3"
            >
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8BC7D8]">
                {d.level}
              </p>
              <h2 className="font-display text-2xl font-medium text-[#F2F6F9]">{d.title}</h2>
              <p className="text-sm text-[#A9B8C5] leading-relaxed">{d.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CareersPage() {
  return (
    <div className="bg-[#080C12] min-h-screen">
      <div className="max-w-7xl mx-auto px-6 py-16 space-y-12">
        <div className="space-y-4 max-w-2xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#8BC7D8]">
            Professional Growth
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium tracking-tight text-[#F2F6F9]">
            Career Pathways
          </h1>
          <p className="text-sm sm:text-base text-[#A9B8C5]">
            Structured role progressions connecting foundational fluency to enterprise security responsibility.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {CAREER_PATHWAYS.map((c) => (
            <div key={c.role} className="border hairline-dark bg-[#121B25] p-8 space-y-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8BC7D8]">
                {c.recommendedPath}
              </p>
              <h2 className="font-display text-3xl font-medium text-[#F2F6F9]">{c.role}</h2>
              <p className="text-sm text-[#A9B8C5] leading-relaxed">{c.focus}</p>
              <div className="pt-4 border-t hairline-dark text-xs text-[#C5D1DA]">
                Core competencies: {c.coreSkills.join(' · ')}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ResourcesPage() {
  return (
    <div className="bg-[#080C12] min-h-screen">
      <div className="max-w-7xl mx-auto px-6 py-16 space-y-12">
        <div className="space-y-4 max-w-2xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#8BC7D8]">
            External Standards
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium tracking-tight text-[#F2F6F9]">
            Reference Library
          </h1>
          <p className="text-sm sm:text-base text-[#A9B8C5]">
            Authoritative frameworks, advisories, and open defensive specifications.
          </p>
        </div>
        <div className="border-t hairline-dark">
          {REFERENCE_RESOURCES.map((res) => (
            <a
              key={res.id}
              href={res.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start justify-between gap-6 py-6 border-b hairline-dark group hover:bg-[#121B25] px-4 transition-colors"
            >
              <div className="space-y-1.5">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#8BC7D8]">
                  {res.category}
                </p>
                <h2 className="font-display text-2xl font-medium text-[#F2F6F9] group-hover:text-[#8BC7D8] transition-colors">
                  {res.title}
                </h2>
                <p className="text-xs text-[#A9B8C5]">{res.description}</p>
              </div>
              <ArrowUpRight className="w-5 h-5 text-[#A9B8C5] group-hover:text-[#8BC7D8] shrink-0 mt-1 transition-colors" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="bg-[#080C12] min-h-screen">
      <div className="max-w-6xl mx-auto px-6 py-16 space-y-14">
        <div className="space-y-4 max-w-2xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#8BC7D8]">
            {DRAQENOR_BRAND.descriptor}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium tracking-tight text-[#F2F6F9]">
            About DRAQENOR
          </h1>
          <p className="text-base text-[#A9B8C5] leading-relaxed">
            {DRAQENOR_BRAND.tagline} DRAQENOR replaces fragmented tutorials with a calm, rigorous research environment where networking theory, defensive engineering, authorized practice, and verified assessments reinforce one another.
          </p>
        </div>

        <div className="aspect-[21/9] overflow-hidden border hairline-dark bg-[#121B25]">
          <SafeImage
            src={HERO_MEDIA.atrium}
            alt="DRAQENOR Frozen Porcelain Research Atrium"
            className="w-full h-full object-cover"
          />
        </div>

        {/* Light-background DRAQENOR insignia showcase inside Frozen Porcelain panel */}
        <div className="bg-[#FAFCFD] border border-[#D3DEE5] px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <DraqenorLogo variant="horizontal" theme="light" showDescriptor size="md" />
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#477F9B]">
            {DRAQENOR_BRAND.supportingStatements[1]}
          </p>
        </div>

        {/* Six Divisions Reference Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l hairline-dark">
          {BRAND_DIVISIONS.map((div) => (
            <Link
              key={div.id}
              to={div.route}
              className="p-6 border-r border-b hairline-dark bg-[#121B25] hover:bg-[#18212B] transition-colors space-y-2 group"
            >
              <span className="font-mono text-[10px] text-[#8BC7D8]">{div.code}</span>
              <h3 className="font-display text-base font-medium text-[#F2F6F9] group-hover:text-[#8BC7D8] transition-colors">
                {div.name}
              </h3>
              <p className="text-xs text-[#A9B8C5] leading-relaxed">{div.description}</p>
            </Link>
          ))}
        </div>

        {/* Frozen Porcelain Principles Panel */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 bg-[#F1F5F7] text-[#15232D] border border-[#D3DEE5] p-8 sm:p-10">
          <div className="space-y-2.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#477F9B]">01</p>
            <h2 className="font-display text-2xl font-medium">First Principles</h2>
            <p className="text-sm text-[#586B79] leading-relaxed">
              Operating systems, TCP/IP, identity, and cryptography precede every specialized security tool.
            </p>
          </div>
          <div className="space-y-2.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#477F9B]">02</p>
            <h2 className="font-display text-2xl font-medium">Authorized Practice</h2>
            <p className="text-sm text-[#586B79] leading-relaxed">
              All hands-on labs strictly restrict testing to owned systems, isolated environments, and defensive workflows.
            </p>
          </div>
          <div className="space-y-2.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#477F9B]">03</p>
            <h2 className="font-display text-2xl font-medium">Server Integrity</h2>
            <p className="text-sm text-[#586B79] leading-relaxed">
              Examinations and challenges are evaluated exclusively on the backend with answer keys never shipped to browsers.
            </p>
          </div>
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
    <div className="bg-[#080C12] min-h-screen">
      <div className="max-w-3xl mx-auto px-6 py-16 space-y-10">
        <div className="space-y-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#8BC7D8]">
            Inquiries
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium tracking-tight text-[#F2F6F9]">
            Contact Institute
          </h1>
          <p className="text-sm text-[#A9B8C5]">
            Reach out for curriculum inquiries, institutional cohorts, or educator channel verification.
          </p>
        </div>

        {sent ? (
          <div className="p-6 border hairline-glacial bg-[#121B25] space-y-3">
            <p className="text-sm text-[#F2F6F9]">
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
              className="font-mono text-xs text-[#8BC7D8] hover:underline cursor-pointer"
            >
              Send another message
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5 border hairline-dark bg-[#121B25] p-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#A9B8C5]">
                  Name
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#080C12] border hairline-dark text-sm text-[#F2F6F9] outline-none focus:border-[#8BC7D8] transition-colors"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#A9B8C5]">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#080C12] border hairline-dark text-sm text-[#F2F6F9] outline-none focus:border-[#8BC7D8] transition-colors"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#A9B8C5]">
                Message
              </label>
              <textarea
                rows={5}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full p-4 bg-[#080C12] border hairline-dark text-sm text-[#F2F6F9] outline-none focus:border-[#8BC7D8] transition-colors"
              />
            </div>
            <button
              type="submit"
              className="px-7 py-3 bg-[#8BC7D8] text-[#080C12] text-sm font-semibold hover:bg-[#A6D7E5] transition-colors cursor-pointer"
            >
              Submit Inquiry
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function VerifyCertificatePage() {
  const [searchParams] = useSearchParams();
  const initialCode = searchParams.get('code') || searchParams.get('id') || '';
  const [code, setCode] = useState(initialCode);
  const [apiResult, setApiResult] = useState<PublicVerificationResult | null>(null);
  const [legacyResult, setLegacyResult] = useState<CertificateRecord | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);

  const runVerification = async (target: string) => {
    const clean = target.trim().toUpperCase();
    if (!clean) return;
    setBusy(true);
    setNotFound(false);
    setApiResult(null);
    setLegacyResult(null);
    try {
      const serverCheck = await verifyCertificateApi(clean);
      if (serverCheck.found) {
        setApiResult(serverCheck);
        setBusy(false);
        return;
      }
    } catch {
      // fall through to Firestore lookup for legacy records
    }
    const found = await verifyCertificateByCode(clean);
    if (found) {
      setLegacyResult(found);
    } else {
      setNotFound(true);
    }
    setBusy(false);
  };

  useEffect(() => {
    if (initialCode) {
      void runVerification(initialCode);
    }
  }, [initialCode]);

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    await runVerification(code);
  };

  return (
    <div className="bg-[#080C12] min-h-screen">
      <div className="max-w-2xl mx-auto px-6 py-24 space-y-10">
        <div className="space-y-3 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#8BC7D8]">
            Public Credential Verification
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium tracking-tight text-[#F2F6F9]">
            Verify Certificate
          </h1>
          <p className="text-sm text-[#A9B8C5]">
            Enter a unique DRAQENOR certificate ID (for example, DRQ-LINUXN-XXXXXX-XXXXXX) or scan its embedded QR code to confirm authenticity, status, and issuer signature.
          </p>
        </div>

        <form onSubmit={handleVerify} className="flex gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#A9B8C5] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Enter Certificate ID"
              className="w-full pl-10 pr-4 py-3 bg-[#121B25] border hairline-dark text-sm text-[#F2F6F9] placeholder-[#A9B8C5]/50 font-mono uppercase outline-none focus:border-[#8BC7D8] transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="px-6 py-3 bg-[#8BC7D8] text-[#080C12] text-sm font-semibold hover:bg-[#A6D7E5] transition-colors cursor-pointer"
          >
            {busy ? 'Checking...' : 'Verify'}
          </button>
        </form>

        {notFound && (
          <div className="p-6 border border-[#D97979]/40 bg-[#D97979]/10 text-sm text-[#F2F6F9] text-center space-y-1">
            <p className="font-medium">No matching certificate record was found.</p>
            <p className="text-xs text-[#A9B8C5]">Confirm the identifier printed below the QR code and try again.</p>
          </div>
        )}

        {apiResult && apiResult.found && (
          <div className="p-8 border border-[#8BC7D8]/50 bg-[#121B25] space-y-5">
            <div
              className={`inline-flex items-center gap-2 px-3 py-1 border font-mono text-xs uppercase ${
                apiResult.valid
                  ? 'border-[#64B99A]/45 bg-[#64B99A]/10 text-[#64B99A]'
                  : apiResult.status === 'revoked'
                    ? 'border-[#D97979]/45 bg-[#D97979]/10 text-[#D97979]'
                    : 'border-[#D6A75D]/45 bg-[#D6A75D]/10 text-[#D6A75D]'
              }`}
            >
              {apiResult.valid ? (
                <ShieldCheck className="w-4 h-4" />
              ) : (
                <ShieldAlert className="w-4 h-4" />
              )}
              <span>
                Status: {apiResult.status?.toUpperCase()}
                {apiResult.signatureValid ? ' · SIGNATURE VERIFIED' : ''}
              </span>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-mono text-[#A9B8C5] uppercase">Recipient</p>
              <h2 className="font-display text-3xl font-medium text-[#F2F6F9]">
                {apiResult.studentName}
              </h2>
            </div>
            <p className="text-sm text-[#A9B8C5]">
              Completed <span className="text-[#F2F6F9] font-medium">{apiResult.courseTitle}</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#2A3946] text-xs font-mono">
              <div>
                <p className="text-[#7E92A2] text-[10px] uppercase">Certificate ID</p>
                <p className="text-[#8BC7D8]">{apiResult.certificateCode}</p>
              </div>
              <div>
                <p className="text-[#7E92A2] text-[10px] uppercase">Issuing Organisation</p>
                <p className="text-[#F2F6F9]">{apiResult.issuerName}</p>
              </div>
              <div>
                <p className="text-[#7E92A2] text-[10px] uppercase">Issued Date</p>
                <p className="text-[#F2F6F9]">
                  {apiResult.issuedAt ? new Date(apiResult.issuedAt).toLocaleDateString() : '—'}
                </p>
              </div>
              <div>
                <p className="text-[#7E92A2] text-[10px] uppercase">Signature Fingerprint</p>
                <p className="text-[#64B99A]">{apiResult.signatureFingerprint}</p>
              </div>
            </div>
            {apiResult.revocationReason && (
              <p className="text-xs text-[#D97979] border border-[#D97979]/35 bg-[#D97979]/10 p-3">
                Revocation Audit Reason: {apiResult.revocationReason}
              </p>
            )}
            <p className="text-[11px] text-[#7E92A2] pt-2 border-t border-[#2A3946]">
              {apiResult.disclaimer}
            </p>
          </div>
        )}

        {legacyResult && (
          <div className="p-8 border hairline-glacial bg-[#121B25] space-y-4">
            <div className="flex items-center gap-2 font-mono text-xs text-[#64B99A]">
              <CheckCircle2 className="w-4 h-4" />
              <span>Status: {legacyResult.status === 'valid' ? 'Verified Valid' : 'Revoked'}</span>
            </div>
            <h2 className="font-display text-3xl font-medium text-[#F2F6F9]">
              {legacyResult.studentName}
            </h2>
            <p className="text-sm text-[#A9B8C5]">
              Completed <span className="text-[#F2F6F9]">{legacyResult.courseTitle}</span>
            </p>
            <p className="text-xs font-mono text-[#8BC7D8]">ID: {legacyResult.certificateCode}</p>
            <p className="text-[11px] text-[#7E92A2] pt-2 border-t border-[#2A3946]">
              Issued by DRAQENOR — Cyber Intelligence Academy. Not a Cisco, government, university, or externally accredited qualification.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
