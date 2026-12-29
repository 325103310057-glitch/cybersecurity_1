import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, ChevronDown, ChevronUp, ShieldAlert } from 'lucide-react';
import { PRACTICAL_LABS } from '../data/labs';
import { useAuth } from '../contexts/AuthContext';
import { getAuthBearerHeader } from '../lib/firebase';
import {
  fetchUserChallengeSubmissions,
  fetchUserLabProgress,
  saveChallengeSubmission,
  saveLabProgress,
} from '../services/firestoreService';
import type { PublicChallengeItem } from '../../shared/types';

export function LabsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeLabId, setActiveLabId] = useState<string>(PRACTICAL_LABS[0].id);
  const [checkedTasks, setCheckedTasks] = useState<Record<string, Set<string>>>({});
  const [showHint, setShowHint] = useState<Record<string, boolean>>({});
  const [remoteProgress, setRemoteProgress] = useState<
    Record<string, { completedTasks: number; totalTasks: number; completed: boolean }>
  >({});
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (!user) return;
    void fetchUserLabProgress(user.uid)
      .then((map) => setRemoteProgress(map))
      .catch(() => {});
  }, [user]);

  const activeLab =
    PRACTICAL_LABS.find((l) => l.id === activeLabId) || PRACTICAL_LABS[0];
  const currentSet = checkedTasks[activeLab.id] || new Set<string>();

  const toggleTask = async (taskId: string) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const next = new Set(currentSet);
    if (next.has(taskId)) next.delete(taskId);
    else next.add(taskId);

    setCheckedTasks((prev) => ({ ...prev, [activeLab.id]: next }));
    try {
      await saveLabProgress(
        user.uid,
        activeLab.id,
        next.size,
        activeLab.tasks.length
      );
      setRemoteProgress((prev) => ({
        ...prev,
        [activeLab.id]: {
          completedTasks: next.size,
          totalTasks: activeLab.tasks.length,
          completed: next.size >= activeLab.tasks.length,
        },
      }));
      setStatus(
        next.size >= activeLab.tasks.length
          ? 'Lab completed and saved to your profile.'
          : 'Task progress synchronized.'
      );
    } catch {
      setStatus('Unable to save lab progress.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-16 space-y-12">
      <div className="space-y-4 max-w-2xl">
        <p className="text-xs tracking-[0.22em] text-[#C7A875]">Hands-On Practice</p>
        <h1 className="font-display text-5xl text-[#F2EBDD]">Practical Labs</h1>
        <p className="text-sm text-[#B8B0A3] leading-relaxed">
          Structured, isolated defensive workbooks designed strictly for owned virtual machines and authorized educational environments.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 border-t hairline-border divide-y divide-[#F2EBDD]/10">
          {PRACTICAL_LABS.map((lab) => {
            const p = remoteProgress[lab.id];
            const active = lab.id === activeLab.id;
            return (
              <button
                key={lab.id}
                type="button"
                onClick={() => {
                  setActiveLabId(lab.id);
                  setStatus('');
                }}
                className={`w-full text-left p-5 transition-colors cursor-pointer space-y-1.5 ${
                  active ? 'bg-[#191817]' : 'hover:bg-[#141312]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-[#B8B0A3]">
                  <span className="text-[#C7A875]">{lab.difficulty}</span>
                  <span className="tabular-nums">{lab.duration}</span>
                </div>
                <p className="font-display text-xl text-[#F2EBDD]">{lab.title}</p>
                {p && (
                  <p className="text-[11px] text-[#C7A875] tabular-nums">
                    {p.completed
                      ? 'Completed'
                      : `${p.completedTasks}/${p.totalTasks} tasks recorded`}
                  </p>
                )}
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-8 border hairline-border bg-[#141312] p-8 space-y-8">
          <div className="space-y-3 border-b hairline-border pb-6">
            <div className="flex items-center gap-2 text-xs text-[#B8B0A3]">
              <span className="text-[#C7A875]">{activeLab.category}</span>
              <span aria-hidden="true">·</span>
              <span>{activeLab.environmentType}</span>
            </div>
            <h2 className="font-display text-3xl text-[#F2EBDD]">{activeLab.title}</h2>
            <p className="text-sm text-[#B8B0A3] leading-relaxed">
              {activeLab.description}
            </p>
          </div>

          <div className="p-4 border border-[#C7A875]/30 bg-[#191817] flex items-start gap-3 text-xs text-[#F2EBDD]/85 leading-relaxed">
            <ShieldAlert className="w-4 h-4 text-[#C7A875] shrink-0 mt-0.5" />
            <span>{activeLab.safetyNotice}</span>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-medium text-[#F2EBDD]">Guided Tasks</h3>
            {activeLab.tasks.map((task, idx) => {
              const checked = currentSet.has(task.id);
              const hintOpen = Boolean(showHint[task.id]);
              return (
                <div
                  key={task.id}
                  className="p-5 border hairline-border bg-[#101010] space-y-3"
                >
                  <div className="flex items-start justify-between gap-4">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => void toggleTask(task.id)}
                        className="mt-1 accent-[#C7A875]"
                      />
                      <div>
                        <p className="text-sm text-[#F2EBDD] font-medium">
                          {idx + 1}. {task.title}
                        </p>
                        <p className="text-xs text-[#B8B0A3] mt-1 leading-relaxed">
                          {task.instruction}
                        </p>
                      </div>
                    </label>
                    {checked && (
                      <CheckCircle2 className="w-4 h-4 text-[#C7A875] shrink-0 mt-0.5" />
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setShowHint((prev) => ({ ...prev, [task.id]: !prev[task.id] }))
                    }
                    className="inline-flex items-center gap-1 text-xs text-[#C7A875] hover:underline cursor-pointer"
                  >
                    <span>{hintOpen ? 'Hide Hint' : 'Show Hint'}</span>
                    {hintOpen ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {hintOpen && (
                    <p className="text-xs text-[#B8B0A3] bg-[#191817] p-3 border hairline-border">
                      {task.hint} — <span className="text-[#F2EBDD]/80">{task.verificationNote}</span>
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-4 border-t hairline-border text-xs">
            <Link
              to={`/courses/${activeLab.relatedCourseId}`}
              className="text-[#C7A875] hover:underline"
            >
              Open Related Course →
            </Link>
            {status && <span className="text-[#C7A875]">{status}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ChallengesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [challenges, setChallenges] = useState<PublicChallengeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<
    Record<string, { ok: boolean; msg: string }>
  >({});
  const [solvedIds, setSolvedIds] = useState<Set<string>>(new Set());
  const [hintOpen, setHintOpen] = useState<Record<string, boolean>>({});
  const [category, setCategory] = useState('All');

  useEffect(() => {
    void fetch('/api/challenges')
      .then((r) => r.json())
      .then((d) => setChallenges(Array.isArray(d.challenges) ? d.challenges : []))
      .catch(() => setChallenges([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!user) return;
    void fetchUserChallengeSubmissions(user.uid)
      .then((subs) => {
        const s = new Set(subs.filter((x) => x.solved).map((x) => x.challengeId));
        setSolvedIds(s);
      })
      .catch(() => {});
  }, [user]);

  const categories = [
    'All',
    ...Array.from(new Set(challenges.map((c) => c.category))),
  ];
  const visible =
    category === 'All'
      ? challenges
      : challenges.filter((c) => c.category === category);

  const handleSubmit = async (e: FormEvent, ch: PublicChallengeItem) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    const candidate = (answers[ch.id] || '').trim();
    if (!candidate) return;

    try {
      const headers = await getAuthBearerHeader();
      const res = await fetch(`/api/challenges/${ch.id}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ answer: candidate }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback((prev) => ({
          ...prev,
          [ch.id]: { ok: false, msg: data.error || 'Verification failed.' },
        }));
        return;
      }

      if (data.correct) {
        setSolvedIds((prev) => new Set(prev).add(ch.id));
        setFeedback((prev) => ({
          ...prev,
          [ch.id]: {
            ok: true,
            msg: `Correct answer verified on server (+${data.points} pts).`,
          },
        }));
        await saveChallengeSubmission(user.uid, ch.id, ch.title, true, data.points);
      } else {
        setFeedback((prev) => ({
          ...prev,
          [ch.id]: {
            ok: false,
            msg: 'Incorrect flag or answer. Review the artifact and hint.',
          },
        }));
        await saveChallengeSubmission(user.uid, ch.id, ch.title, false, 0);
      }
    } catch {
      setFeedback((prev) => ({
        ...prev,
        [ch.id]: { ok: false, msg: 'Network error while verifying submission.' },
      }));
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-16 space-y-12">
      <div className="space-y-4 max-w-2xl">
        <p className="text-xs tracking-[0.22em] text-[#C7A875]">Server-Verified Practice</p>
        <h1 className="font-display text-5xl text-[#F2EBDD]">Challenges</h1>
        <p className="text-sm text-[#B8B0A3] leading-relaxed">
          Analytical cybersecurity challenges evaluated strictly on the backend using timing-safe hash verification. No answer keys are ever sent to your browser.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 border-y hairline-border py-4">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-1.5 text-xs transition-colors cursor-pointer ${
              category === cat
                ? 'bg-[#C7A875] text-[#101010] font-semibold'
                : 'text-[#B8B0A3] hover:text-[#F2EBDD]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-64 border hairline-border bg-[#141312] animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {visible.map((ch) => {
            const solved = solvedIds.has(ch.id);
            const fb = feedback[ch.id];
            return (
              <div
                key={ch.id}
                className="border hairline-border bg-[#141312] p-7 space-y-5 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#B8B0A3]">
                    <span>
                      <span className="text-[#C7A875]">{ch.category}</span> · {ch.difficulty}
                    </span>
                    <span className="tabular-nums text-[#F2EBDD]">
                      {ch.points} pts {solved ? '· Solved' : ''}
                    </span>
                  </div>
                  <h2 className="font-display text-2xl text-[#F2EBDD]">{ch.title}</h2>
                  <p className="text-xs text-[#B8B0A3] leading-relaxed">{ch.description}</p>
                  <p className="text-xs text-[#F2EBDD]/90">{ch.objective}</p>
                  <pre className="p-3 bg-[#101010] border hairline-border font-mono text-[11px] text-[#C7A875] overflow-x-auto">
                    {ch.artifact}
                  </pre>

                  <button
                    type="button"
                    onClick={() =>
                      setHintOpen((p) => ({ ...p, [ch.id]: !p[ch.id] }))
                    }
                    className="text-xs text-[#B8B0A3] hover:text-[#C7A875] cursor-pointer"
                  >
                    {hintOpen[ch.id] ? 'Hide hint' : 'Reveal hint'}
                  </button>
                  {hintOpen[ch.id] && (
                    <p className="text-xs text-[#B8B0A3] italic">{ch.hint}</p>
                  )}
                </div>

                <form
                  onSubmit={(e) => void handleSubmit(e, ch)}
                  className="space-y-3 pt-4 border-t hairline-border"
                >
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={answers[ch.id] || ''}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [ch.id]: e.target.value }))
                      }
                      placeholder={ch.answerFormat}
                      className="flex-1 min-w-0 px-3.5 py-2 bg-[#191817] border hairline-border text-xs font-mono text-[#F2EBDD] outline-none focus:border-[#C7A875]"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#C7A875] text-[#101010] text-xs font-semibold hover:bg-[#d7bc8e] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Verify
                    </button>
                  </div>
                  {fb && (
                    <p
                      className={`text-xs ${
                        fb.ok ? 'text-[#C7A875]' : 'text-red-300'
                      }`}
                    >
                      {fb.msg}
                    </p>
                  )}
                </form>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
