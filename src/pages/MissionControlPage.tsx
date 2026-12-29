import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, Crosshair, Shield } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { fetchUserLabProgress } from '../services/firestoreService';

interface MissionSpec {
  code: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: string;
  labId: string;
  category: string;
  briefing: string;
  objectives: string[];
  skills: string[];
}

const MISSIONS: MissionSpec[] = [
  {
    code: 'MISSION 001',
    title: 'Linux Workstation Orientation',
    difficulty: 'Beginner',
    duration: '25 min',
    labId: 'linux-l1-fundamentals',
    category: 'Linux Operations',
    briefing: 'Deploy onto a fresh analyst host, map the filesystem, capture kernel details, and retrieve a hidden operational dotfile token.',
    objectives: ['Create recon workspace', 'Record kernel baseline', 'Uncover hidden briefing token'],
    skills: ['Linux CLI', 'Filesystem Recon', 'Redirection'],
  },
  {
    code: 'MISSION 002',
    title: 'Linux Server Security Audit',
    difficulty: 'Beginner',
    duration: '25 min',
    labId: 'linux-l3-permissions',
    category: 'System Hardening',
    briefing: 'An internal vault host exposes sensitive credentials and SSH keys to local users. Lock down every file and directory to least privilege.',
    objectives: ['Harden secrets to 0600', 'Restrict vault directory to 0700', 'Enable safe script execution'],
    skills: ['Permissions', 'Access Control', 'POSIX Hardening'],
  },
  {
    code: 'MISSION 003',
    title: 'Network Traffic Investigation',
    difficulty: 'Intermediate',
    duration: '35 min',
    labId: 'net-packet-topology',
    category: 'Network Defence',
    briefing: 'Analyze enterprise topology flows and DNS query logs to expose a compromised workstation performing periodic C2 exfiltration.',
    objectives: ['Trace anomalous egress flows', 'Identify tunneling domain', 'Publish IOC blocklist'],
    skills: ['DNS Analysis', 'Topology Mapping', 'Threat Hunting'],
  },
  {
    code: 'MISSION 004',
    title: 'Web Application Vulnerability Assessment',
    difficulty: 'Intermediate',
    duration: '35 min',
    labId: 'web-owasp-audit',
    category: 'AppSec',
    briefing: 'Audit a database helper flagged by WAF telemetry and replace vulnerable string-formatted SQL with parameterized query bindings.',
    objectives: ['Identify SQLi attack source', 'Patch query using placeholders', 'Eliminate string interpolation'],
    skills: ['OWASP Top 10', 'Secure Coding', 'Log Correlation'],
  },
  {
    code: 'MISSION 005',
    title: 'Suspicious Login & Log Automation',
    difficulty: 'Intermediate',
    duration: '40 min',
    labId: 'linux-l6-bash',
    category: 'Automation',
    briefing: 'Build an executable Bash triage utility capable of quantifying failed SSH logins and isolating unique attacker IPs automatically.',
    objectives: ['Author safe bash script', 'Set executable permissions', 'Verify live output against sample SSH log'],
    skills: ['Bash Scripting', 'Log Parsing', 'SOC Automation'],
  },
  {
    code: 'MISSION 006',
    title: 'Incident Response Operation',
    difficulty: 'Advanced',
    duration: '40 min',
    labId: 'soc-siem-triage',
    category: 'SOC Operations',
    briefing: 'Reconstruct a multi-stage intrusion across SSH auth logs and EDR records to pinpoint the compromised account and exfiltrated payroll archive.',
    objectives: ['Identify compromised user', 'Trace staged tar archive', 'Write containment report'],
    skills: ['SIEM Triage', 'Timeline Analysis', 'Incident Response'],
  },
  {
    code: 'MISSION 007',
    title: 'Cloud Configuration & IAM Audit',
    difficulty: 'Advanced',
    duration: '35 min',
    labId: 'cloud-devsecops-hardening',
    category: 'Cloud & DevSecOps',
    briefing: 'Eliminate wildcard IAM policies, root container execution, floating :latest tags, and hardcoded credentials before production release.',
    objectives: ['Harden Dockerfile to non-root', 'Pin runtime image version', 'Scope IAM policy to least privilege'],
    skills: ['IAM Hardening', 'Container Security', 'DevSecOps'],
  },
  {
    code: 'MISSION 008',
    title: 'Digital Forensics Artifact Recovery',
    difficulty: 'Intermediate',
    duration: '30 min',
    labId: 'forensics-evidence',
    category: 'Forensics',
    briefing: 'Sweep a nested compromised directory tree, recover a concealed staging marker, and seal its chain-of-custody SHA-256 digest.',
    objectives: ['Locate hidden evidence', 'Extract marker token', 'Generate SHA-256 custody manifest'],
    skills: ['Artifact Discovery', 'Hashing', 'Chain of Custody'],
  },
];

export function MissionControlPage() {
  const { user } = useAuth();
  const [progress, setProgress] = useState<
    Record<string, { completedTasks: number; totalTasks: number; completed: boolean }>
  >({});

  useEffect(() => {
    if (!user) {
      setProgress({});
      return;
    }
    fetchUserLabProgress(user.uid)
      .then((res) => setProgress(res || {}))
      .catch(() => {});
  }, [user]);

  const completedCount = MISSIONS.filter((m) => progress[m.labId]?.completed).length;

  return (
    <div className="bg-[#080C12] text-[#F2F6F9] min-h-screen">
      <section className="border-b border-[#2A3946] glacial-sheen">
        <div className="max-w-7xl mx-auto px-6 py-14 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#8BC7D8]">
              Division G // DRAQENOR Mission Control
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-medium tracking-tight">
              Mission Control
            </h1>
            <p className="text-sm text-[#A9B8C5] leading-relaxed">
              Operational intelligence missions wired directly to live, server-validated Cyber Labs workspaces. Every completion badge reflects real task verification saved in Cloud Firestore.
            </p>
          </div>
          <div className="border border-[#2A3946] bg-[#121B25] px-6 py-4 space-y-1">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8BC7D8]">
              Missions Completed
            </p>
            <p className="font-display text-3xl font-medium tabular-nums">
              {user ? `${completedCount} / ${MISSIONS.length}` : `— / ${MISSIONS.length}`}
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-2 border-t border-l border-[#2A3946]">
        {MISSIONS.map((mission) => {
          const prog = progress[mission.labId];
          const done = Boolean(prog?.completed);
          return (
            <article
              key={mission.code}
              className="p-6 border-r border-b border-[#2A3946] bg-[#121B25] hover:bg-[#18212B] transition-colors flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                  <span className="inline-flex items-center gap-1.5 text-[#8BC7D8]">
                    <Crosshair className="w-3.5 h-3.5" />
                    {mission.code} // {mission.category.toUpperCase()}
                  </span>
                  {done ? (
                    <span className="inline-flex items-center gap-1 text-[#64B99A]">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                    </span>
                  ) : (
                    <span className="text-[#A9B8C5]">{mission.difficulty}</span>
                  )}
                </div>

                <h2 className="font-display text-xl font-medium text-[#F2F6F9]">
                  {mission.title}
                </h2>
                <p className="text-xs text-[#A9B8C5] leading-relaxed">{mission.briefing}</p>

                <ul className="space-y-1 text-xs text-[#C5D1DA]">
                  {mission.objectives.map((obj) => (
                    <li key={obj} className="flex items-start gap-2">
                      <span className="text-[#8BC7D8]">›</span>
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {mission.skills.map((s) => (
                    <span
                      key={s}
                      className="px-2 py-0.5 font-mono text-[10px] border border-[#2A3946] bg-[#080C12] text-[#A9B8C5]"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-[#2A3946]/70 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 font-mono text-[10px] text-[#A9B8C5]">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-[#8BC7D8]" /> {mission.duration}
                  </span>
                  {prog && (
                    <span className="inline-flex items-center gap-1 text-[#8BC7D8]">
                      <Shield className="w-3 h-3" /> {prog.completedTasks}/{prog.totalTasks} tasks
                    </span>
                  )}
                </div>
                <Link
                  to={`/cyber-labs/${mission.labId}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold hover:bg-[#A6D7E5] transition-colors"
                >
                  <span>{done ? 'Review Mission' : 'Deploy Mission'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
