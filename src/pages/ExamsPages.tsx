import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, Clock, Flag, XCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getAuthBearerHeader } from '../lib/firebase';
import { saveExamResult } from '../services/firestoreService';
import type { ExamScoreResponse, PublicExam } from '../../shared/types';

export function ExamCentrePage() {
  const { user } = useAuth();
  const [exams, setExams] = useState<PublicExam[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void fetch('/api/exams')
      .then((r) => r.json())
      .then((d) => setExams(Array.isArray(d.exams) ? d.exams : []))
      .catch(() => setExams([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-[#080C12] min-h-screen">
      <div className="max-w-7xl mx-auto px-6 py-16 space-y-12">
        <div className="space-y-4 max-w-2xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#8BC7D8]">
            Assessment Centre
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium tracking-tight text-[#F2F6F9]">
            Examinations
          </h1>
          <p className="text-sm sm:text-base text-[#A9B8C5] leading-relaxed">
            Timed assessments featuring single-choice, multiple-select, true/false, and scenario-based questions. Grading runs exclusively on the backend with full topic breakdown and explanations unlocked post-submission.
          </p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 border hairline-dark bg-[#121B25] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {exams.map((exam) => (
              <div
                key={exam.id}
                className="border hairline-dark bg-[#121B25] p-8 flex flex-col justify-between gap-8"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.14em] text-[#A9B8C5]">
                    <span className="text-[#8BC7D8]">{exam.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{exam.durationMinutes} min</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{exam.questionCount} questions</span>
                  </div>
                  <h2 className="font-display text-2xl font-medium text-[#F2F6F9]">
                    {exam.title}
                  </h2>
                  <p className="text-xs text-[#A9B8C5] leading-relaxed">
                    {exam.description}
                  </p>
                </div>

                <div className="space-y-4 pt-5 border-t hairline-dark text-xs text-[#A9B8C5]">
                  <div className="flex justify-between font-mono tabular-nums">
                    <span>Total Marks</span>
                    <span className="text-[#F2F6F9]">{exam.totalMarks}</span>
                  </div>
                  <div className="flex justify-between font-mono tabular-nums">
                    <span>Pass Threshold</span>
                    <span className="text-[#F2F6F9]">{exam.passPercentage}%</span>
                  </div>
                  <div className="flex justify-between font-mono tabular-nums">
                    <span>Negative Marking</span>
                    <span className="text-[#F2F6F9]">-{exam.negativeMark}</span>
                  </div>

                  <Link
                    to={user ? `/exams/${exam.id}/attempt` : '/login'}
                    className="block text-center mt-2 px-5 py-3 bg-[#8BC7D8] text-[#080C12] font-semibold hover:bg-[#A6D7E5] transition-colors"
                  >
                    {user ? 'Begin Examination' : 'Sign In to Attempt'}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function ExamAttemptPage() {
  const { examId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [exam, setExam] = useState<PublicExam | null>(null);
  const [started, setStarted] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<ExamScoreResponse | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    void fetch('/api/exams')
      .then((r) => r.json())
      .then((d) => {
        const list = (d.exams || []) as PublicExam[];
        const found = list.find((e) => e.id === examId) || null;
        setExam(found);
        if (found) setSecondsLeft(found.durationMinutes * 60);
      })
      .catch(() => setError('Unable to load examination.'));
  }, [examId]);

  const submitExam = useCallback(async () => {
    if (!exam || !user || submitting || result) return;
    setSubmitting(true);
    setError('');
    try {
      const headers = await getAuthBearerHeader();
      const res = await fetch(`/api/exams/${exam.id}/score`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ answers }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not grade examination.');
        setSubmitting(false);
        return;
      }
      const scored = data.result as ExamScoreResponse;
      setResult(scored);
      await saveExamResult(user.uid, scored).catch(() => {});
    } catch {
      setError('Submission failed. Please verify your connection and retry.');
    } finally {
      setSubmitting(false);
    }
  }, [exam, user, submitting, result, answers]);

  useEffect(() => {
    if (!started || result) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void submitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [started, result, submitExam]);

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-6 py-24 text-center space-y-5">
        <h1 className="font-display text-3xl text-[#F2F6F9]">Sign In Required</h1>
        <p className="text-sm text-[#A9B8C5]">
          Authenticate to start a server-graded examination attempt.
        </p>
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="px-6 py-3 bg-[#8BC7D8] text-[#080C12] text-sm font-semibold cursor-pointer hover:bg-[#A6D7E5] transition-colors"
        >
          Sign In
        </button>
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="max-w-xl mx-auto px-6 py-24 text-center text-sm text-[#A9B8C5]">
        {error || 'Loading examination...'}
      </div>
    );
  }

  // Results View
  if (result) {
    return (
      <div className="bg-[#080C12] min-h-screen">
        <div className="max-w-4xl mx-auto px-6 py-16 space-y-10">
          <div className="border hairline-glacial bg-[#121B25] p-8 sm:p-10 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <p
                  className={`font-mono text-[11px] uppercase tracking-[0.22em] ${
                    result.passed ? 'text-[#64B99A]' : 'text-[#D97979]'
                  }`}
                >
                  {result.passed ? 'Passed' : 'Below Pass Threshold'}
                </p>
                <h1 className="font-display text-4xl font-medium text-[#F2F6F9]">
                  {result.examTitle}
                </h1>
              </div>
              <div className="text-right">
                <p
                  className={`font-display text-5xl font-medium tabular-nums ${
                    result.passed ? 'text-[#8BC7D8]' : 'text-[#D97979]'
                  }`}
                >
                  {result.percentage}%
                </p>
                <p className="font-mono text-xs text-[#A9B8C5] tabular-nums">
                  {result.score} / {result.totalMarks} marks
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t hairline-dark pt-6 text-xs">
              <div>
                <p className="text-[#A9B8C5]">Correct</p>
                <p className="font-mono text-lg text-[#64B99A] tabular-nums mt-0.5">
                  {result.correctCount}
                </p>
              </div>
              <div>
                <p className="text-[#A9B8C5]">Incorrect</p>
                <p className="font-mono text-lg text-[#D97979] tabular-nums mt-0.5">
                  {result.incorrectCount}
                </p>
              </div>
              <div>
                <p className="text-[#A9B8C5]">Unanswered</p>
                <p className="font-mono text-lg text-[#F2F6F9] tabular-nums mt-0.5">
                  {result.unansweredCount}
                </p>
              </div>
            </div>
          </div>

          {/* Topic Breakdown */}
          <div className="border hairline-dark bg-[#121B25] p-6 space-y-4">
            <h2 className="font-display text-2xl font-medium text-[#F2F6F9]">Topic Breakdown</h2>
            <div className="divide-y divide-[#2A3946]">
              {Object.entries(result.topicBreakdown).map(([topic, stats]) => (
                <div key={topic} className="py-3 flex items-center justify-between text-sm">
                  <span className="text-[#F2F6F9]">{topic}</span>
                  <span className="font-mono text-[#8BC7D8] tabular-nums">
                    {stats.correct} / {stats.total} correct
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Question Explanations */}
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-medium text-[#F2F6F9]">
              Review &amp; Explanations
            </h2>
            {exam.questions.map((q, idx) => {
              const detail = result.details.find((d) => d.questionId === q.id);
              return (
                <div key={q.id} className="border hairline-dark bg-[#121B25] p-6 space-y-3">
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="text-[#A9B8C5]">
                      Question {idx + 1} · {q.topic}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 ${
                        detail?.isCorrect
                          ? 'text-[#64B99A]'
                          : detail?.isUnanswered
                          ? 'text-[#A9B8C5]'
                          : 'text-[#D97979]'
                      }`}
                    >
                      {detail?.isCorrect ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" />
                      )}
                      <span className="tabular-nums">
                        {detail?.marksAwarded ?? 0} marks
                      </span>
                    </span>
                  </div>
                  <p className="text-sm text-[#F2F6F9]">{q.prompt}</p>
                  <p className="text-xs text-[#8BC7D8]">
                    Correct:{' '}
                    {detail?.correctOptions
                      .map((id) => q.options.find((o) => o.id === id)?.label || id)
                      .join(', ')}
                  </p>
                  <p className="text-xs text-[#A9B8C5] leading-relaxed">
                    {detail?.explanation}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex gap-4">
            <Link
              to="/dashboard/exams"
              className="px-6 py-3 bg-[#8BC7D8] text-[#080C12] text-sm font-semibold hover:bg-[#A6D7E5] transition-colors"
            >
              View Exam History
            </Link>
            <Link
              to="/exams"
              className="px-6 py-3 border hairline-dark text-sm text-[#F2F6F9] hover:border-[#8BC7D8] transition-colors"
            >
              Return to Examinations
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Instructions Screen
  if (!started) {
    return (
      <div className="bg-[#080C12] min-h-screen">
        <div className="max-w-3xl mx-auto px-6 py-16 space-y-8">
          <div className="space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#8BC7D8]">
              {exam.category} · {exam.difficulty}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-medium text-[#F2F6F9]">
              {exam.title}
            </h1>
            <p className="text-sm text-[#A9B8C5] leading-relaxed">{exam.description}</p>
          </div>

          <div className="border hairline-dark bg-[#121B25] p-8 space-y-5">
            <h2 className="text-sm font-medium text-[#F2F6F9]">Instructions</h2>
            <ul className="space-y-2.5 text-sm text-[#A9B8C5]">
              {exam.instructions.map((ins) => (
                <li key={ins}>· {ins}</li>
              ))}
            </ul>
            <div className="grid grid-cols-3 gap-4 border-t hairline-dark pt-5 text-xs font-mono tabular-nums">
              <div>
                <p className="text-[#A9B8C5]">Duration</p>
                <p className="text-[#F2F6F9] text-base mt-0.5">{exam.durationMinutes} min</p>
              </div>
              <div>
                <p className="text-[#A9B8C5]">Questions</p>
                <p className="text-[#F2F6F9] text-base mt-0.5">{exam.questionCount}</p>
              </div>
              <div>
                <p className="text-[#A9B8C5]">Pass Score</p>
                <p className="text-[#F2F6F9] text-base mt-0.5">{exam.passPercentage}%</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStarted(true)}
              className="w-full py-3.5 bg-[#8BC7D8] text-[#080C12] text-sm font-semibold hover:bg-[#A6D7E5] transition-colors cursor-pointer"
            >
              Start Timed Attempt
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Active Exam Interface
  const q = exam.questions[currentIdx];
  const selected = answers[q.id] || [];
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  const selectOption = (optId: string) => {
    if (q.type === 'multiple') {
      const next = selected.includes(optId)
        ? selected.filter((id) => id !== optId)
        : [...selected, optId];
      setAnswers((prev) => ({ ...prev, [q.id]: next }));
    } else {
      setAnswers((prev) => ({ ...prev, [q.id]: [optId] }));
    }
  };

  const toggleFlag = () => {
    setFlagged((prev) => {
      const next = new Set(prev);
      if (next.has(q.id)) next.delete(q.id);
      else next.add(q.id);
      return next;
    });
  };

  return (
    <div className="bg-[#080C12] min-h-screen">
      <div className="max-w-6xl mx-auto px-6 py-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b hairline-dark pb-4">
          <div>
            <p className="font-mono text-xs text-[#8BC7D8]">{exam.title}</p>
            <p className="font-mono text-xs text-[#A9B8C5] tabular-nums">
              Question {currentIdx + 1} of {exam.questionCount}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-[#F2F6F9] tabular-nums font-mono">
              <Clock className="w-4 h-4 text-[#8BC7D8]" />
              <span>
                {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
              </span>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void submitExam()}
              className="px-5 py-2 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold hover:bg-[#A6D7E5] transition-colors cursor-pointer"
            >
              {submitting ? 'Grading...' : 'Submit Exam'}
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 border border-[#D97979]/40 bg-[#D97979]/10 text-xs text-[#F2F6F9]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 border hairline-dark bg-[#121B25] p-8 space-y-6">
            <div className="flex items-center justify-between font-mono text-[11px] text-[#A9B8C5]">
              <span>
                {q.topic} · {q.marks} marks ·{' '}
                {q.type === 'multiple' ? 'Select all that apply' : 'Single selection'}
              </span>
              <button
                type="button"
                onClick={toggleFlag}
                className={`inline-flex items-center gap-1.5 cursor-pointer ${
                  flagged.has(q.id) ? 'text-[#D6A75D]' : 'hover:text-[#F2F6F9]'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{flagged.has(q.id) ? 'Flagged' : 'Review Later'}</span>
              </button>
            </div>

            {q.scenario && (
              <div className="p-4 bg-[#080C12] border hairline-dark text-xs text-[#A9B8C5] leading-relaxed">
                <p className="font-mono text-[#8BC7D8] uppercase tracking-[0.14em] mb-1">
                  Scenario
                </p>
                <p>{q.scenario}</p>
              </div>
            )}

            <h2 className="text-lg text-[#F2F6F9] leading-relaxed">{q.prompt}</h2>

            <div className="space-y-3">
              {q.options.map((opt) => {
                const active = selected.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => selectOption(opt.id)}
                    className={`w-full text-left px-5 py-4 border text-sm transition-colors cursor-pointer ${
                      active
                        ? 'border-[#8BC7D8] bg-[#8BC7D8]/12 text-[#F2F6F9]'
                        : 'hairline-dark bg-[#080C12] text-[#A9B8C5] hover:text-[#F2F6F9] hover:border-[#8BC7D8]/40'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-4 border-t hairline-dark">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="px-4 py-2 border hairline-dark text-xs text-[#F2F6F9] disabled:opacity-40 cursor-pointer hover:border-[#8BC7D8] transition-colors"
              >
                Previous
              </button>
              {currentIdx < exam.questionCount - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(exam.questionCount - 1, i + 1))}
                  className="px-5 py-2 bg-[#202D39] text-xs text-[#F2F6F9] hover:bg-[#2A3946] cursor-pointer transition-colors"
                >
                  Next Question
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void submitExam()}
                  className="px-5 py-2 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold hover:bg-[#A6D7E5] cursor-pointer transition-colors"
                >
                  Finish &amp; Grade
                </button>
              )}
            </div>
          </div>

          {/* Question Palette */}
          <aside className="lg:col-span-4 border hairline-dark bg-[#121B25] p-6 space-y-4 h-fit">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#F2F6F9]">
              Question Navigator
            </h3>
            <div className="grid grid-cols-5 gap-2">
              {exam.questions.map((item, idx) => {
                const answered = (answers[item.id] || []).length > 0;
                const isFlagged = flagged.has(item.id);
                const isCurrent = idx === currentIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-10 font-mono text-xs tabular-nums border cursor-pointer transition-colors ${
                      isCurrent
                        ? 'border-[#8BC7D8] text-[#8BC7D8] bg-[#8BC7D8]/10'
                        : isFlagged
                        ? 'border-[#D6A75D]/60 bg-[#D6A75D]/15 text-[#D6A75D]'
                        : answered
                        ? 'border-[#8BC7D8]/40 bg-[#202D39] text-[#F2F6F9]'
                        : 'hairline-dark text-[#A9B8C5]'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <p className="font-mono text-[11px] text-[#A9B8C5] pt-2 border-t hairline-dark">
              Answered: {Object.values(answers).filter((a) => a.length > 0).length} /{' '}
              {exam.questionCount}
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}
