import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Cpu,
  HardDrive,
  Network,
  Search,
  Shield,
  Terminal,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  CYBER_LAB_CATEGORIES,
  type CyberLabCategory,
  type CyberLabDifficulty,
  type LabBackendStatus,
  type LabSessionSummary,
  type PublicCyberLab,
} from '../../shared/cyberLabTypes';
import {
  fetchCyberLabsCatalog,
  fetchCyberLabsStatus,
  fetchMyLabSessions,
  terminateLabSessionApi,
} from '../services/cyberLabsApi';
import { fetchUserLabProgress } from '../services/firestoreService';

const DIFFICULTY_STYLES: Record<CyberLabDifficulty, string> = {
  Beginner: 'border-[#64B99A]/45 text-[#64B99A]',
  Intermediate: 'border-[#8BC7D8]/45 text-[#8BC7D8]',
  Advanced: 'border-[#D6A75D]/45 text-[#D6A75D]',
};

export function CyberLabsPage() {
  const { user } = useAuth();
  const [labs, setLabs] = useState<PublicCyberLab[]>([]);
  const [status, setStatus] = useState<LabBackendStatus | null>(null);
  const [activeSessions, setActiveSessions] = useState<LabSessionSummary[]>([]);
  const [progress, setProgress] = useState<
    Record<string, { completedTasks: number; totalTasks: number; completed: boolean }>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CyberLabCategory | 'all'>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<CyberLabDifficulty | 'All'>('All');
  const [queryText, setQueryText] = useState('');

  useEffect(() => {
    let active = true;
    void Promise.all([
      fetchCyberLabsCatalog().catch((e) => {
        if (active) setError((e as Error).message);
        return [] as PublicCyberLab[];
      }),
      fetchCyberLabsStatus().catch(() => null),
    ]).then(([catalog, runtime]) => {
      if (!active) return;
      setLabs(catalog);
      setStatus(runtime);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setActiveSessions([]);
      setProgress({});
      return;
    }
    void Promise.all([
      fetchMyLabSessions().catch(() => []),
      fetchUserLabProgress(user.uid).catch(() => ({})),
    ]).then(([sessions, prog]) => {
      setActiveSessions(sessions);
      setProgress(prog || {});
    });
  }, [user]);

  const linuxLevels = useMemo(
    () =>
      labs
        .filter((l) => l.linuxLevel !== undefined)
        .sort((a, b) => (a.linuxLevel || 0) - (b.linuxLevel || 0)),
    [labs]
  );

  const filteredLabs = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return labs.filter((lab) => {
      if (selectedCategory !== 'all') {
        if (selectedCategory === 'linux') {
          if (lab.category !== 'linux' && lab.linuxLevel === undefined) return false;
        } else if (lab.category !== selectedCategory) {
          return false;
        }
      }
      if (selectedDifficulty !== 'All' && lab.difficulty !== selectedDifficulty) {
        return false;
      }
      if (q) {
        const hay = `${lab.code} ${lab.title} ${lab.subtitle} ${lab.categoryLabel} ${lab.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [labs, selectedCategory, selectedDifficulty, queryText]);

  const completedLabsCount = useMemo(
    () => labs.filter((l) => progress[l.id]?.completed).length,
    [labs, progress]
  );

  const totalTasksCount = useMemo(
    () => labs.reduce((sum, l) => sum + l.tasks.length, 0),
    [labs]
  );

  const completedTasksCount = useMemo(
    () => labs.reduce((sum, l) => sum + (progress[l.id]?.completedTasks || 0), 0),
    [labs, progress]
  );

  const handleTerminateSession = async (sessionId: string) => {
    try {
      await terminateLabSessionApi(sessionId);
      setActiveSessions((prev) => prev.filter((s) => s.sessionId !== sessionId));
    } catch {
      // ignore transient error
    }
  };

  return (
    <div className="bg-[#080C12] text-[#F2F6F9] min-h-dvh">
      {/* Architectural Header */}
      <section className="relative border-b border-[#2A3946] overflow-hidden glacial-sheen">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 md:py-20 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="space-y-4 max-w-3xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#8BC7D8]">
                DRAQENOR Operations // Interactive Laboratory
              </p>
              <h1 className="font-display text-3xl sm:text-5xl md:text-6xl font-medium tracking-tight text-[#F2F6F9]">
                DRAQENOR Cyber Labs
              </h1>
              <p className="font-mono text-xs tracking-[0.16em] uppercase text-[#C5D1DA]">
                REAL-WORLD PRACTICE. CONTROLLED ENVIRONMENTS. PROFESSIONAL SKILLS.
              </p>
              <p className="text-sm text-[#A9B8C5] leading-relaxed max-w-2xl">
                Execute genuine Linux commands, inspect security logs, write Python and Bash automation, harden containers, and validate every objective directly against your own isolated workspace filesystem.
              </p>
            </div>

            {/* Honest Runtime Backend Strip */}
            <div className="border border-[#2A3946] bg-[#121B25] p-5 space-y-3 w-full lg:w-auto lg:min-w-[290px] max-w-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8BC7D8]">
                  Active Execution Engine
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-[#64B99A]">
                  <span className="w-1.5 h-1.5 bg-[#64B99A]" />
                  ONLINE
                </span>
              </div>
              <div className="flex items-start gap-3">
                <Cpu className="w-4 h-4 text-[#8BC7D8] mt-0.5 shrink-0" />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-[#F2F6F9]">
                    {status?.modeLabel || 'Detecting Linux sandbox...'}
                  </p>
                  <p className="font-mono text-[10px] text-[#A9B8C5]">
                    {status
                      ? `${status.activeSessions} / ${status.maxSessions} sessions • ${status.sessionTtlMinutes}m TTL • ${status.osInfo}`
                      : 'Checking host capabilities...'}
                  </p>
                </div>
              </div>
              {status && (
                <p className="text-[11px] text-[#A9B8C5] leading-relaxed border-t border-[#2A3946] pt-2.5">
                  {status.transparencyNotice}
                </p>
              )}
            </div>
          </div>

          {/* Metrics Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-l border-[#2A3946] bg-[#121B25]/80">
            <div className="p-5 border-r border-b border-[#2A3946]">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A9B8C5]">
                Active Labs
              </p>
              <p className="font-display text-3xl font-medium text-[#F2F6F9] tabular-nums mt-1">
                {labs.length}
              </p>
            </div>
            <div className="p-5 border-r border-b border-[#2A3946]">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A9B8C5]">
                Linux Levels
              </p>
              <p className="font-display text-3xl font-medium text-[#8BC7D8] tabular-nums mt-1">
                {linuxLevels.length}
              </p>
            </div>
            <div className="p-5 border-r border-b border-[#2A3946]">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A9B8C5]">
                Labs Completed
              </p>
              <p className="font-display text-3xl font-medium text-[#64B99A] tabular-nums mt-1">
                {user ? `${completedLabsCount}/${labs.length}` : '—'}
              </p>
            </div>
            <div className="p-5 border-r border-b border-[#2A3946]">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A9B8C5]">
                Tasks Validated
              </p>
              <p className="font-display text-3xl font-medium text-[#F2F6F9] tabular-nums mt-1">
                {user ? `${completedTasksCount}/${totalTasksCount}` : `${totalTasksCount}`}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-12 space-y-14">
        {/* Featured Cisco Packet Tracer Networking Lab Banner */}
        <section className="border border-[#8BC7D8]/45 bg-[#121B25] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-[#8BC7D8]">
              <Network className="w-3.5 h-3.5" />
              <span>Dedicated Networking Module</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#F2F6F9]">
              DRAQENOR Networking Lab — Powered by Cisco Packet Tracer
            </h2>
            <p className="text-xs sm:text-sm text-[#A9B8C5] leading-relaxed">
              8-level Cisco networking roadmap, 15 practical labs (VLANs, trunks, inter-VLAN routing, static/OSPF routing, DHCP, ACLs, NAT/PAT, SSHv2), interactive instructional topologies, downloadable IOS starter kits, file submission review, timed assessments, and completion certificate tracking.
            </p>
          </div>
          <Link
            to="/cyber-labs/packet-tracer"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold hover:bg-[#A6D7E5] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Open Networking Lab</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </section>

        {/* Active Resume Sessions Banner */}
        {activeSessions.length > 0 && (
          <section className="border border-[#8BC7D8]/40 bg-[#121B25] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8BC7D8]">
                Active Isolated Sessions ({activeSessions.length})
              </span>
              <span className="text-[11px] text-[#A9B8C5]">
                Workspaces remain active until terminated or idle TTL expires
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {activeSessions.map((sess) => (
                <div
                  key={sess.sessionId}
                  className="border border-[#2A3946] bg-[#080C12] p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#F2F6F9] truncate">{sess.labTitle}</p>
                    <p className="font-mono text-[10px] text-[#8BC7D8] mt-0.5 tabular-nums">
                      {sess.pointsEarned} pts • {sess.completedTaskIds.length} verified
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Link
                      to={`/cyber-labs/${sess.labId}`}
                      className="px-3 py-1.5 bg-[#8BC7D8] text-[#080C12] text-[11px] font-semibold hover:bg-[#A6D7E5] transition-colors"
                    >
                      Resume
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleTerminateSession(sess.sessionId)}
                      title="Terminate workspace"
                      className="p-1.5 border border-[#2A3946] text-[#A9B8C5] hover:text-[#D97979] hover:border-[#D97979]/50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 7-Level Linux Academy Progression */}
        {linuxLevels.length > 0 && (
          <section className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#2A3946] pb-4">
              <div className="space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#8BC7D8]">
                  Structured Progression
                </p>
                <h2 className="font-display text-2xl font-medium text-[#F2F6F9]">
                  Linux Academy — Levels 1 to 7
                </h2>
              </div>
              <p className="text-xs text-[#A9B8C5]">
                From shell orientation to cryptographic file integrity monitoring
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 border-t border-l border-[#2A3946]">
              {linuxLevels.map((lvl) => {
                const prog = progress[lvl.id];
                const done = Boolean(prog?.completed);
                return (
                  <Link
                    key={lvl.id}
                    to={`/cyber-labs/${lvl.id}`}
                    className="group p-4 border-r border-b border-[#2A3946] bg-[#121B25] hover:bg-[#18212B] transition-colors flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8BC7D8]">
                          LVL 0{lvl.linuxLevel}
                        </span>
                        {done && <CheckCircle2 className="w-3.5 h-3.5 text-[#64B99A]" />}
                      </div>
                      <p className="text-xs font-medium text-[#F2F6F9] leading-snug group-hover:text-[#8BC7D8] transition-colors">
                        {lvl.title.replace(/^Linux\s+/, '').replace(/^Advanced Linux\s+/, '')}
                      </p>
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono text-[#A9B8C5] tabular-nums">
                      <span>{lvl.tasks.length} tasks</span>
                      <span>{lvl.pointsTotal} pts</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Filter & Search Bar */}
        <section className="space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-1.5">
              {CYBER_LAB_CATEGORIES.map((cat) => {
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1.5 text-[11px] font-mono border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#8BC7D8] text-[#080C12] border-[#8BC7D8] font-semibold'
                        : 'bg-[#121B25] text-[#A9B8C5] border-[#2A3946] hover:border-[#8BC7D8]/50 hover:text-[#F2F6F9]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#A9B8C5] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  placeholder="Search labs..."
                  className="bg-[#121B25] border border-[#2A3946] pl-8 pr-3 py-1.5 text-xs text-[#F2F6F9] placeholder:text-[#586B79] focus:border-[#8BC7D8] focus:outline-none w-48"
                />
              </div>
              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value as CyberLabDifficulty | 'All')}
                aria-label="Filter by difficulty"
                className="bg-[#121B25] border border-[#2A3946] px-3 py-1.5 text-xs text-[#F2F6F9] focus:border-[#8BC7D8] focus:outline-none"
              >
                <option value="All">All Difficulties</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="p-4 border border-[#D97979]/50 bg-[#121B25] text-xs text-[#D97979]">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-16 text-center font-mono text-xs text-[#8BC7D8] uppercase tracking-[0.2em]">
              Loading isolated laboratories...
            </div>
          ) : filteredLabs.length === 0 ? (
            <div className="p-12 border border-[#2A3946] bg-[#121B25] text-center space-y-2">
              <p className="text-sm text-[#F2F6F9]">No labs match your current filter criteria.</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSelectedDifficulty('All');
                  setQueryText('');
                }}
                className="font-mono text-xs text-[#8BC7D8] hover:underline cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#2A3946]">
              {filteredLabs.map((lab, idx) => {
                const prog = progress[lab.id];
                const pct =
                  prog && lab.tasks.length > 0
                    ? Math.round((prog.completedTasks / lab.tasks.length) * 100)
                    : 0;
                const isActive = activeSessions.some((s) => s.labId === lab.id);
                return (
                  <motion.article
                    key={lab.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: Math.min(idx * 0.03, 0.24) }}
                    className="group border-r border-b border-[#2A3946] bg-[#121B25] hover:bg-[#18212B] transition-colors flex flex-col justify-between p-6 gap-5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] tracking-[0.18em] text-[#8BC7D8]">
                          {lab.code} // {lab.categoryLabel.toUpperCase()}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-mono border ${DIFFICULTY_STYLES[lab.difficulty]}`}
                        >
                          {lab.difficulty}
                        </span>
                      </div>

                      <h3 className="font-display text-xl font-medium text-[#F2F6F9] leading-snug group-hover:text-[#8BC7D8] transition-colors">
                        {lab.title}
                      </h3>

                      <p className="text-xs text-[#A9B8C5] leading-relaxed">{lab.subtitle}</p>

                      <div className="flex flex-wrap items-center gap-3 pt-1 font-mono text-[10px] text-[#A9B8C5] tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#8BC7D8]" /> {lab.durationMinutes} min
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Terminal className="w-3 h-3 text-[#8BC7D8]" /> {lab.tasks.length} tasks
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Shield className="w-3 h-3 text-[#8BC7D8]" /> {lab.pointsTotal} pts
                        </span>
                      </div>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-[#2A3946]/70">
                      {prog && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between font-mono text-[10px]">
                            <span className={prog.completed ? 'text-[#64B99A]' : 'text-[#A9B8C5]'}>
                              {prog.completed ? 'Completed' : `${prog.completedTasks}/${lab.tasks.length} tasks`}
                            </span>
                            <span className="text-[#8BC7D8] tabular-nums">{pct}%</span>
                          </div>
                          <div className="h-1 bg-[#080C12]">
                            <div
                              className={`h-full ${prog.completed ? 'bg-[#64B99A]' : 'bg-[#8BC7D8]'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      )}

                      <Link
                        to={`/cyber-labs/${lab.id}`}
                        className="w-full inline-flex items-center justify-between px-4 py-2.5 border border-[#8BC7D8]/45 text-xs font-medium text-[#F2F6F9] hover:bg-[#8BC7D8] hover:text-[#080C12] transition-colors"
                      >
                        <span>{isActive ? 'Resume Live Terminal' : 'Launch Laboratory'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>

        {/* Cross-link to Classic Workbooks */}
        <section className="border border-[#2A3946] bg-[#121B25] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <HardDrive className="w-5 h-5 text-[#8BC7D8] mt-0.5 shrink-0" />
            <div className="space-y-1">
              <h3 className="text-sm font-medium text-[#F2F6F9]">
                Looking for step-by-step guided checklists &amp; classic lab sheets?
              </h3>
              <p className="text-xs text-[#A9B8C5]">
                Your original DRAQENOR practical workbooks remain fully preserved and synced to your student profile.
              </p>
            </div>
          </div>
          <Link
            to="/labs"
            className="px-4 py-2 border border-[#2A3946] text-xs text-[#F2F6F9] hover:border-[#8BC7D8] whitespace-nowrap transition-colors"
          >
            Open Classic Labs →
          </Link>
        </section>
      </div>
    </div>
  );
}
