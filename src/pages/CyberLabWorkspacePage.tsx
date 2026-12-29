import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Lightbulb,
  Play,
  Shield,
  Terminal,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { CyberTerminal } from '../components/CyberTerminal';
import { NetworkTopologyMap } from '../components/NetworkTopologyMap';
import {
  fetchCyberLabsCatalog,
  fetchCyberLabsStatus,
  launchLabSession,
  resetLabSessionApi,
  restartLabShellApi,
  terminateLabSessionApi,
  validateLabTaskApi,
} from '../services/cyberLabsApi';
import { saveLabProgress } from '../services/firestoreService';
import type {
  LabBackendStatus,
  LabSessionSummary,
  PublicCyberLab,
} from '../../shared/cyberLabTypes';

interface TaskFeedback {
  passed: boolean;
  message: string;
}

export function CyberLabWorkspacePage() {
  const { labId } = useParams<{ labId: string }>();
  const { user } = useAuth();

  const [lab, setLab] = useState<PublicCyberLab | null>(null);
  const [status, setStatus] = useState<LabBackendStatus | null>(null);
  const [session, setSession] = useState<LabSessionSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [launching, setLaunching] = useState(false);
  const [error, setError] = useState('');
  const [mobilePane, setMobilePane] = useState<'guide' | 'terminal'>('guide');
  const [splitPercent, setSplitPercent] = useState(44);
  const [expandedHints, setExpandedHints] = useState<Record<string, boolean>>({});
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [validatingTask, setValidatingTask] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, TaskFeedback>>({});
  const [cmdCounter, setCmdCounter] = useState(0);
  const [commandToSend, setCommandToSend] = useState<{ seq: number; text: string } | null>(null);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const draggingRef = useRef(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.all([
      fetchCyberLabsCatalog().catch(() => [] as PublicCyberLab[]),
      fetchCyberLabsStatus().catch(() => null),
    ]).then(([catalog, runtime]) => {
      if (!active) return;
      const found = catalog.find((l) => l.id === labId) || null;
      setLab(found);
      setStatus(runtime);
      if (!found) setError('Laboratory module not found.');
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [labId]);

  const handleLaunch = useCallback(async () => {
    if (!lab || !user) return;
    setLaunching(true);
    setError('');
    try {
      const created = await launchLabSession(lab.id, 'persistent');
      setSession(created);
      setMobilePane('terminal');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLaunching(false);
    }
  }, [lab, user]);

  // Drag handle resizing for desktop split-screen workstation
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!draggingRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPercent(Math.max(30, Math.min(64, pct)));
    };
    const onUp = () => {
      draggingRef.current = false;
      document.body.style.cursor = '';
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, []);

  const handleValidateTask = async (taskId: string) => {
    if (!session || !lab || !user) return;
    setValidatingTask(taskId);
    setFeedback((prev) => {
      const next = { ...prev };
      delete next[taskId];
      return next;
    });
    try {
      const res = await validateLabTaskApi(session.sessionId, taskId, answers[taskId]);
      setFeedback((prev) => ({
        ...prev,
        [taskId]: { passed: res.passed, message: res.message },
      }));
      setSession((prev) =>
        prev
          ? {
              ...prev,
              completedTaskIds: res.completedTaskIds,
              pointsEarned: res.pointsEarned,
            }
          : prev
      );
      // Sync verified completion counts to Cloud Firestore
      await saveLabProgress(
        user.uid,
        lab.id,
        res.completedTaskIds.length,
        res.totalTasks
      ).catch(() => {});
    } catch (err) {
      setFeedback((prev) => ({
        ...prev,
        [taskId]: { passed: false, message: (err as Error).message },
      }));
    } finally {
      setValidatingTask(null);
    }
  };

  const handleRestartShell = async () => {
    if (!session) return;
    const updated = await restartLabShellApi(session.sessionId);
    setSession(updated);
  };

  const handleResetWorkspace = async () => {
    if (!session || !lab || !user) return;
    const updated = await resetLabSessionApi(session.sessionId);
    setSession(updated);
    setFeedback({});
    await saveLabProgress(user.uid, lab.id, 0, lab.tasks.length).catch(() => {});
  };

  const handleTerminate = async () => {
    if (!session) return;
    await terminateLabSessionApi(session.sessionId).catch(() => {});
    setSession(null);
    setFeedback({});
  };

  const sendSnippetToTerminal = (cmd: string) => {
    if (!session) return;
    const nextSeq = cmdCounter + 1;
    setCmdCounter(nextSeq);
    setCommandToSend({ seq: nextSeq, text: cmd });
    setMobilePane('terminal');
  };

  const copySnippet = (cmd: string) => {
    void navigator.clipboard.writeText(cmd);
    setCopiedCmd(cmd);
    setTimeout(() => setCopiedCmd(null), 1500);
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] bg-[#080C12] flex items-center justify-center font-mono text-xs uppercase tracking-[0.22em] text-[#8BC7D8]">
        Loading laboratory specification...
      </div>
    );
  }

  if (!lab) {
    return (
      <div className="min-h-[70vh] bg-[#080C12] flex flex-col items-center justify-center gap-4 px-6">
        <p className="text-sm text-[#D97979]">{error || 'Laboratory not found.'}</p>
        <Link
          to="/cyber-labs"
          className="px-4 py-2 border border-[#2A3946] text-xs text-[#F2F6F9] hover:border-[#8BC7D8]"
        >
          Back to Cyber Labs
        </Link>
      </div>
    );
  }

  const completedSet = new Set(session?.completedTaskIds || []);
  const totalPoints = lab.tasks.reduce((sum, t) => sum + t.points, 0);
  const earnedPoints = session?.pointsEarned || 0;
  const allCompleted = session ? completedSet.size >= lab.tasks.length : false;

  return (
    <div className="bg-[#080C12] text-[#F2F6F9] flex flex-col min-h-[calc(100dvh-4rem-env(safe-area-inset-top,0px))] lg:h-[calc(100dvh-4rem-env(safe-area-inset-top,0px))] pb-safe lg:pb-0">
      {/* Workstation Top Bar */}
      <header className="shrink-0 border-b border-[#2A3946] bg-[#121B25] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/cyber-labs"
            className="p-1.5 border border-[#2A3946] text-[#A9B8C5] hover:text-[#F2F6F9] hover:border-[#8BC7D8] shrink-0"
            aria-label="Back to Cyber Labs"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.16em] text-[#8BC7D8]">
              <span>{lab.code}</span>
              <span>•</span>
              <span>{lab.difficulty}</span>
              {status && (
                <>
                  <span className="hidden sm:inline">•</span>
                  <span className="hidden sm:inline text-[#A9B8C5]">
                    {status.mode === 'docker_runner' ? 'Docker Runner' : 'Real Linux Sandbox'}
                  </span>
                </>
              )}
            </div>
            <h1 className="font-display text-base sm:text-lg font-medium text-[#F2F6F9] truncate">
              {lab.title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="font-mono text-xs tabular-nums text-[#C5D1DA]">
            <span className="text-[#8BC7D8]">{earnedPoints}</span> / {totalPoints} pts
            <span className="hidden sm:inline text-[#A9B8C5] ml-2">
              ({completedSet.size}/{lab.tasks.length} verified)
            </span>
          </div>
          {session && (
            <button
              type="button"
              onClick={() => void handleTerminate()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#D97979]/40 text-[#D97979] text-xs hover:bg-[#D97979]/10 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">End Session</span>
            </button>
          )}
        </div>
      </header>

      {/* Mobile Pane Toggle */}
      <div className="lg:hidden flex border-b border-[#2A3946] bg-[#0C131C]">
        <button
          type="button"
          onClick={() => setMobilePane('guide')}
          className={`flex-1 py-2.5 text-xs font-mono uppercase tracking-[0.14em] flex items-center justify-center gap-2 cursor-pointer ${
            mobilePane === 'guide'
              ? 'text-[#8BC7D8] border-b-2 border-[#8BC7D8]'
              : 'text-[#A9B8C5]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" /> Lab Guide
        </button>
        <button
          type="button"
          onClick={() => setMobilePane('terminal')}
          className={`flex-1 py-2.5 text-xs font-mono uppercase tracking-[0.14em] flex items-center justify-center gap-2 cursor-pointer ${
            mobilePane === 'terminal'
              ? 'text-[#8BC7D8] border-b-2 border-[#8BC7D8]'
              : 'text-[#A9B8C5]'
          }`}
        >
          <Terminal className="w-3.5 h-3.5" /> Terminal
        </button>
      </div>

      {/* Main Split Workstation */}
      <div ref={containerRef} className="flex-1 flex min-h-0 relative overflow-hidden">
        {/* LEFT PANE: Instructions, Concept Notes, Topology, Tasks */}
        <section
          className={`${
            mobilePane === 'guide' ? 'flex' : 'hidden'
          } lg:flex flex-col min-h-0 overflow-y-auto bg-[#0C131C] border-r border-[#2A3946] p-5 sm:p-6 space-y-6 w-full lg:w-[var(--split-w)]`}
          style={{ ['--split-w' as string]: `${splitPercent}%` }}
        >
          {error && (
            <div className="p-3 border border-[#D97979]/50 bg-[#121B25] text-xs text-[#D97979]">
              {error}
            </div>
          )}

          {allCompleted && (
            <div className="p-4 border border-[#64B99A]/50 bg-[#64B99A]/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-[#64B99A] shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-[#64B99A]">Laboratory Completed</p>
                  <p className="text-[11px] text-[#C5D1DA]">
                    All {lab.tasks.length} tasks verified and synced to your DRAQENOR profile.
                  </p>
                </div>
              </div>
              <Link
                to="/cyber-labs"
                className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8BC7D8] hover:underline shrink-0"
              >
                Next Lab →
              </Link>
            </div>
          )}

          {/* Description & Objectives */}
          <div className="space-y-3">
            <p className="text-sm text-[#C5D1DA] leading-relaxed">{lab.description}</p>
            <div className="border border-[#2A3946] bg-[#121B25] p-4 space-y-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8BC7D8]">
                Learning Objectives
              </p>
              <ul className="space-y-1.5 text-xs text-[#A9B8C5]">
                {lab.learningObjectives.map((obj) => (
                  <li key={obj} className="flex items-start gap-2">
                    <span className="text-[#8BC7D8] mt-0.5">›</span>
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Interactive Topology Map (Networking Labs) */}
          {lab.topology && (
            <NetworkTopologyMap nodes={lab.topology.nodes} edges={lab.topology.edges} />
          )}

          {/* Concept Notes & Demo Commands */}
          <div className="space-y-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8BC7D8]">
              Technical Brief &amp; Demo Commands
            </p>
            {lab.conceptNotes.map((note) => (
              <div key={note.heading} className="border border-[#2A3946] bg-[#121B25] p-4 space-y-2.5">
                <h3 className="text-xs font-semibold text-[#F2F6F9]">{note.heading}</h3>
                <p className="text-xs text-[#A9B8C5] leading-relaxed">{note.body}</p>
                {note.command && (
                  <div className="bg-[#080C12] border border-[#2A3946] p-2.5 flex items-start justify-between gap-2">
                    <code className="font-mono text-[11px] text-[#8BC7D8] break-all whitespace-pre-wrap">
                      {note.command}
                    </code>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => copySnippet(note.command!)}
                        title="Copy command"
                        className="p-1 text-[#A9B8C5] hover:text-[#F2F6F9] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      {session && (
                        <button
                          type="button"
                          onClick={() => sendSnippetToTerminal(note.command!)}
                          title="Run in active terminal"
                          className="p-1 text-[#8BC7D8] hover:text-[#A6D7E5] cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Seeded Files Preview */}
          <div className="space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A9B8C5]">
              Pre-Seeded Workspace Artifacts
            </p>
            <div className="flex flex-wrap gap-1.5">
              {lab.seededFilesPreview.map((filePath) => (
                <span
                  key={filePath}
                  className="px-2 py-1 font-mono text-[10px] border border-[#2A3946] bg-[#121B25] text-[#C5D1DA]"
                >
                  ~/{filePath}
                </span>
              ))}
            </div>
          </div>

          {/* Practical Validation Tasks */}
          <div className="space-y-3 pb-6">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8BC7D8]">
                Practical Tasks ({completedSet.size}/{lab.tasks.length} verified)
              </p>
              <span className="font-mono text-[10px] text-[#A9B8C5]">
                Server-side state verification
              </span>
            </div>

            {lab.tasks.map((task, idx) => {
              const done = completedSet.has(task.id);
              const fb = feedback[task.id];
              const hintOpen = Boolean(expandedHints[task.id]);
              return (
                <div
                  key={task.id}
                  className={`border p-4 space-y-3 transition-colors ${
                    done
                      ? 'border-[#64B99A]/50 bg-[#64B99A]/[0.05]'
                      : 'border-[#2A3946] bg-[#121B25]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="font-mono text-[10px] text-[#8BC7D8] mt-0.5 shrink-0">
                        0{idx + 1}
                      </span>
                      <div className="space-y-1">
                        <h3 className="text-xs font-semibold text-[#F2F6F9]">{task.title}</h3>
                        <p className="text-xs text-[#A9B8C5] leading-relaxed">{task.instruction}</p>
                      </div>
                    </div>
                    <span className="font-mono text-[10px] text-[#8BC7D8] shrink-0 tabular-nums">
                      +{task.points} pts
                    </span>
                  </div>

                  {task.demoCommand && (
                    <div className="bg-[#080C12] border border-[#2A3946] p-2.5 flex items-start justify-between gap-2">
                      <code className="font-mono text-[11px] text-[#C5D1DA] break-all whitespace-pre-wrap">
                        {task.demoCommand}
                      </code>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => copySnippet(task.demoCommand!)}
                          title={copiedCmd === task.demoCommand ? 'Copied' : 'Copy snippet'}
                          className="p-1 text-[#A9B8C5] hover:text-[#F2F6F9] cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        {session && (
                          <button
                            type="button"
                            onClick={() => sendSnippetToTerminal(task.demoCommand!)}
                            title="Send to terminal"
                            className="p-1 text-[#8BC7D8] hover:text-[#A6D7E5] cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {task.requiresAnswer && (
                    <input
                      type="text"
                      value={answers[task.id] || ''}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [task.id]: e.target.value }))
                      }
                      placeholder={task.answerPlaceholder || 'Enter observed value...'}
                      className="w-full bg-[#080C12] border border-[#2A3946] px-3 py-2 text-xs font-mono text-[#F2F6F9] placeholder:text-[#586B79] focus:border-[#8BC7D8] focus:outline-none"
                    />
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedHints((prev) => ({ ...prev, [task.id]: !prev[task.id] }))
                      }
                      className="inline-flex items-center gap-1 font-mono text-[10px] text-[#A9B8C5] hover:text-[#8BC7D8] cursor-pointer"
                    >
                      <Lightbulb className="w-3 h-3" />
                      <span>{hintOpen ? 'Hide Hint' : 'Show Hint'}</span>
                      {hintOpen ? (
                        <ChevronUp className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3 h-3" />
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={!session || validatingTask === task.id}
                      onClick={() => void handleValidateTask(task.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        done
                          ? 'bg-[#64B99A]/20 border border-[#64B99A]/50 text-[#64B99A]'
                          : 'bg-[#8BC7D8] text-[#080C12] hover:bg-[#A6D7E5]'
                      }`}
                    >
                      {validatingTask === task.id ? (
                        <span>Checking workspace...</span>
                      ) : done ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Verified</span>
                        </>
                      ) : (
                        <>
                          <Shield className="w-3.5 h-3.5" />
                          <span>Validate Task</span>
                        </>
                      )}
                    </button>
                  </div>

                  {hintOpen && (
                    <div className="p-2.5 border border-[#8BC7D8]/25 bg-[#080C12] text-[11px] text-[#C5D1DA]">
                      {task.hint}
                    </div>
                  )}

                  {fb && (
                    <div
                      className={`flex items-start gap-2 text-[11px] p-2.5 border ${
                        fb.passed
                          ? 'border-[#64B99A]/40 bg-[#64B99A]/10 text-[#64B99A]'
                          : 'border-[#D97979]/40 bg-[#D97979]/10 text-[#D97979]'
                      }`}
                    >
                      {fb.passed ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      )}
                      <span>{fb.message}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Desktop Resizable Splitter Handle */}
        <div
          onPointerDown={() => {
            draggingRef.current = true;
            document.body.style.cursor = 'col-resize';
          }}
          className="hidden lg:block w-1.5 bg-[#121B25] hover:bg-[#8BC7D8]/60 transition-colors cursor-col-resize shrink-0"
          title="Drag to resize panels"
          aria-hidden="true"
        />

        {/* RIGHT PANE: Real Linux Terminal or Honest Launch Gate */}
        <section
          className={`${
            mobilePane === 'terminal' ? 'flex' : 'hidden'
          } lg:flex flex-col flex-1 min-w-0 min-h-0 bg-[#080C12]`}
        >
          {session ? (
            <CyberTerminal
              sessionId={session.sessionId}
              mode={session.mode}
              modeLabel={session.modeLabel}
              expiresAt={session.expiresAt}
              commandToSend={commandToSend}
              onRestartShell={handleRestartShell}
              onResetWorkspace={handleResetWorkspace}
            />
          ) : (
            <div className="flex-1 flex items-center justify-center p-8">
              <div className="max-w-lg w-full border border-[#2A3946] bg-[#121B25] p-8 space-y-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 border border-[#8BC7D8]/45 bg-[#080C12] flex items-center justify-center">
                    <Terminal className="w-5 h-5 text-[#8BC7D8]" />
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8BC7D8]">
                      Isolated Sandbox Provisioning
                    </p>
                    <h2 className="font-display text-xl font-medium text-[#F2F6F9]">
                      Launch Real Linux Shell
                    </h2>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-[#A9B8C5] leading-relaxed">
                  <p>
                    Clicking launch provisions a private workspace directory seeded with{' '}
                    <span className="font-mono text-[#F2F6F9]">
                      {lab.seededFilesPreview.length} lab artifacts
                    </span>{' '}
                    and attaches an interactive real Linux bash PTY stream.
                  </p>
                  <p className="border-l-2 border-[#8BC7D8]/50 pl-3 text-[#C5D1DA]">
                    Active engine:{' '}
                    <span className="font-mono text-[#8BC7D8]">
                      {status?.modeLabel || 'Local Isolated Sandbox (Real Linux)'}
                    </span>
                    . Host secrets are stripped before spawning every shell.
                  </p>
                </div>

                {user ? (
                  <button
                    type="button"
                    disabled={launching}
                    onClick={() => void handleLaunch()}
                    className="w-full py-3 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold tracking-wide uppercase hover:bg-[#A6D7E5] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {launching ? 'Provisioning Isolated Workspace...' : 'Start Isolated Lab Session'}
                  </button>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs text-[#D6A75D]">
                      Sign in with your Google account to launch a private Linux lab workspace and save validated progress.
                    </p>
                    <Link
                      to="/login"
                      className="block text-center w-full py-3 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold tracking-wide uppercase hover:bg-[#A6D7E5] transition-colors"
                    >
                      Sign In to Launch Lab
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
