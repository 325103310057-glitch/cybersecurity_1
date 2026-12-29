import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';

interface EcosystemDivision {
  code: string;
  name: string;
  route: string;
  category: 'Training' | 'Operations' | 'Intelligence' | 'Career & Community' | 'Governance';
  status: 'Live' | 'Integrated' | 'Admin-Only';
  description: string;
}

const DIVISIONS: EcosystemDivision[] = [
  { code: 'A', name: 'DRAQENOR Academy', route: '/courses', category: 'Training', status: 'Live', description: 'Structured cybersecurity courses, learning paths, domains, and Video Learning Centre.' },
  { code: 'B', name: 'DRAQENOR Cyber Labs', route: '/cyber-labs', category: 'Operations', status: 'Live', description: 'Real isolated Linux PTY terminals (L1–L7), networking, Python, Bash, Web, SOC, Forensics, and Cloud labs.' },
  { code: 'C', name: 'DRAQENOR Cyber Range', route: '/soc-centre', category: 'Operations', status: 'Live', description: 'Enterprise compromise scenarios, MITRE ATT&CK replay studio, and linked defensive lab workstations.' },
  { code: 'D', name: 'SOC Command Centre', route: '/soc-centre', category: 'Operations', status: 'Live', description: 'Alert queue triage, correlated synthetic logs, analyst scratchpad, and server-verified verdict checks.' },
  { code: 'E', name: 'AI Intelligence Mentor', route: '/ai-mentor', category: 'Training', status: 'Integrated', description: 'Six-mode server-side Gemini cybersecurity mentor with progressive lab hints and integrity rules.' },
  { code: 'F', name: 'CTF Arena', route: '/challenges', category: 'Operations', status: 'Live', description: 'Server-verified defensive challenges with timing-safe flag validation and scoring.' },
  { code: 'G', name: 'Mission Control', route: '/missions', category: 'Operations', status: 'Live', description: 'Eight operational intelligence missions wired directly to validated Cyber Labs workspaces.' },
  { code: 'H', name: 'Threat Intelligence Observatory', route: '/threat-intel', category: 'Intelligence', status: 'Live', description: 'Official CISA Known Exploited Vulnerabilities feed proxy plus NIST, MITRE, OWASP, and CERT-In references.' },
  { code: 'I', name: 'Digital Forensics Workbench', route: '/cyber-labs/forensics-evidence', category: 'Operations', status: 'Live', description: 'Artifact discovery, hidden staging note recovery, and SHA-256 chain-of-custody verification.' },
  { code: 'J', name: 'Cloud & DevSecOps Security', route: '/cyber-labs/cloud-devsecops-hardening', category: 'Operations', status: 'Live', description: 'Non-root container hardening, image pinning, secrets removal, and least-privilege IAM policy labs.' },
  { code: 'K', name: 'Research Centre', route: '/resources', category: 'Intelligence', status: 'Live', description: 'Curated technical standards, authoritative documentation, frameworks, and reference library.' },
  { code: 'L', name: 'Career Launchpad', route: '/careers', category: 'Career & Community', status: 'Live', description: 'Cybersecurity career pathways, required competencies, certifications, and long-term progression.' },
  { code: 'M', name: 'DRAQENOR Community', route: '/community', category: 'Career & Community', status: 'Live', description: 'Authenticated technical discussions, study Q&A, replies, and moderation controls.' },
  { code: 'N', name: 'Skill Passport', route: '/skill-passport', category: 'Career & Community', status: 'Live', description: 'Evidence-based competency profile computed directly from verified Firestore records and labs.' },
  { code: 'O', name: 'Certification & Exam Centre', route: '/exams', category: 'Training', status: 'Live', description: 'Server-graded examinations, certificate issuance, PDF export, and public verification.' },
  { code: 'P', name: 'Instructor Console', route: '/admin/instructor', category: 'Governance', status: 'Admin-Only', description: 'Educator overview of enrollments, lab health, community activity, and assessment oversight.' },
  { code: 'Q', name: 'Admin Command Centre', route: '/admin', category: 'Governance', status: 'Admin-Only', description: 'Restricted two-account command centre for users, Cyber Labs monitoring, video hub, announcements, and audit logs.' },
];

const CATEGORIES = ['All', 'Training', 'Operations', 'Intelligence', 'Career & Community', 'Governance'] as const;

const STATUS_STYLE: Record<EcosystemDivision['status'], string> = {
  Live: 'border-[#64B99A]/45 text-[#64B99A]',
  Integrated: 'border-[#8BC7D8]/45 text-[#8BC7D8]',
  'Admin-Only': 'border-[#D6A75D]/45 text-[#D6A75D]',
};

export function EcosystemHubPage() {
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>('All');
  const [q, setQ] = useState('');

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return DIVISIONS.filter((d) => {
      if (cat !== 'All' && d.category !== cat) return false;
      if (query) {
        return `${d.code} ${d.name} ${d.category} ${d.description}`.toLowerCase().includes(query);
      }
      return true;
    });
  }, [cat, q]);

  return (
    <div className="bg-[#080C12] text-[#F2F6F9] min-h-screen">
      <section className="border-b border-[#2A3946] glacial-sheen">
        <div className="max-w-7xl mx-auto px-6 py-16 space-y-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#8BC7D8]">
            Unified Platform Directory // Divisions A–Q
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium tracking-tight">
            DRAQENOR Ecosystem
          </h1>
          <p className="text-sm text-[#A9B8C5] max-w-3xl leading-relaxed">
            Every active division of the Cyber Intelligence Academy organized in one searchable operational directory — zero dead routes, zero external training redirects required.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-12 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={`px-3 py-1.5 text-[11px] font-mono border cursor-pointer transition-colors ${
                  cat === c
                    ? 'bg-[#8BC7D8] text-[#080C12] border-[#8BC7D8] font-semibold'
                    : 'bg-[#121B25] text-[#A9B8C5] border-[#2A3946] hover:border-[#8BC7D8]/50 hover:text-[#F2F6F9]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#A9B8C5] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search divisions..."
              className="bg-[#121B25] border border-[#2A3946] pl-8 pr-3 py-1.5 text-xs text-[#F2F6F9] placeholder:text-[#586B79] focus:border-[#8BC7D8] focus:outline-none w-56"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#2A3946]">
          {filtered.map((div) => (
            <Link
              key={div.code}
              to={div.route}
              className="group p-6 border-r border-b border-[#2A3946] bg-[#121B25] hover:bg-[#18212B] transition-colors flex flex-col justify-between gap-5"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                  <span className="text-[#8BC7D8]">DIVISION {div.code}</span>
                  <span className={`px-2 py-0.5 border ${STATUS_STYLE[div.status]}`}>
                    {div.status}
                  </span>
                </div>
                <h2 className="font-display text-xl font-medium text-[#F2F6F9] group-hover:text-[#8BC7D8] transition-colors">
                  {div.name}
                </h2>
                <p className="text-xs text-[#A9B8C5] leading-relaxed">{div.description}</p>
              </div>
              <div className="flex items-center justify-between text-xs pt-3 border-t border-[#2A3946]/70">
                <span className="font-mono text-[10px] text-[#586B79]">{div.category}</span>
                <span className="inline-flex items-center gap-1 text-[#8BC7D8] font-medium">
                  <span>Enter</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
