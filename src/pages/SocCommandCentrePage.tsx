import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  CheckCircle2,
  Pause,
  Play,
  Shield,
  SkipBack,
  SkipForward,
  Terminal,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getAuthBearerHeader } from '../lib/firebase';

interface ReplayStage {
  step: number;
  time: string;
  phase: string;
  mitreId: string;
  asset: string;
  summary: string;
  logSnippet: string;
  detectionOpportunity: string;
  defenceAction: string;
}

interface SocIncident {
  id: string;
  code: string;
  title: string;
  severity: 'Critical' | 'High' | 'Medium';
  scenarioType: string;
  affectedAsset: string;
  linkedLabId: string;
  summary: string;
  datasetLabel: string;
  evidenceLogs: Array<{ ts: string; source: string; level: string; message: string }>;
  replayStages: ReplayStage[];
  questions: Array<{ id: string; prompt: string; placeholder: string; points: number }>;
}

const SEV_CLASS: Record<SocIncident['severity'], string> = {
  Critical: 'border-[#D97979]/55 text-[#D97979]',
  High: 'border-[#D6A75D]/55 text-[#D6A75D]',
  Medium: 'border-[#8BC7D8]/50 text-[#8BC7D8]',
};

export function SocCommandCentrePage() {
  const { user } = useAuth();
  const [incidents, setIncidents] = useState<SocIncident[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [stageIdx, setStageIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [verdicts, setVerdicts] = useState<Record<string, { correct: boolean; message: string }>>({});
  const [checkingId, setCheckingId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/soc/incidents')
      .then((r) => (r.ok ? r.json() : { incidents: [] }))
      .then((d: { incidents?: SocIncident[] }) => {
        const list = d.incidents || [];
        setIncidents(list);
        if (list.length > 0) setSelectedId(list[0].id);
      })
      .catch(() => {});
  }, []);

  const incident = incidents.find((i) => i.id === selectedId) || null;

  useEffect(() => {
    setStageIdx(0);
    setPlaying(false);
  }, [selectedId]);

  useEffect(() => {
    if (!playing || !incident) return;
    const t = setInterval(() => {
      setStageIdx((prev) => {
        if (prev + 1 >= incident.replayStages.length) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 2800);
    return () => clearInterval(t);
  }, [playing, incident]);

  const handleVerify = async (questionId: string) => {
    if (!incident || !user) return;
    const answer = (answers[questionId] || '').trim();
    if (!answer) return;
    setCheckingId(questionId);
    try {
      const headers = await getAuthBearerHeader();
      const res = await fetch(`/api/soc/incidents/${encodeURIComponent(incident.id)}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ questionId, answer }),
      });
      const data = (await res.json()) as { correct?: boolean; points?: number; error?: string };
      if (!res.ok) {
        setVerdicts((prev) => ({
          ...prev,
          [questionId]: { correct: false, message: data.error || 'Verification failed.' },
        }));
        return;
      }
      setVerdicts((prev) => ({
        ...prev,
        [questionId]: data.correct
          ? { correct: true, message: `Confirmed (+${data.points || 0} pts).` }
          : { correct: false, message: 'Evidence mismatch. Review the logs and timeline above.' },
      }));
    } catch {
      setVerdicts((prev) => ({
        ...prev,
        [questionId]: { correct: false, message: 'Network error during verification.' },
      }));
    } finally {
      setCheckingId(null);
    }
  };

  const stage = incident?.replayStages[stageIdx] || null;

  return (
    <div className="bg-[#080C12] text-[#F2F6F9] min-h-screen">
      <section className="border-b border-[#2A3946] glacial-sheen">
        <div className="max-w-7xl mx-auto px-6 py-14 space-y-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#8BC7D8]">
            Divisions C &amp; D // Cyber Range &amp; SOC Command Centre
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium tracking-tight">
            SOC Command Centre &amp; Attack Replay
          </h1>
          <p className="text-sm text-[#A9B8C5] max-w-3xl leading-relaxed">
            Investigate synthetic enterprise incidents using structured multi-source telemetry, step through MITRE ATT&amp;CK-mapped attack stages in the Replay Studio, record analyst notes, and submit evidence verdicts verified on the server.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Alert Queue */}
        <aside className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em] text-[#8BC7D8]">
            <span>Active Training Queue</span>
            <span>{incidents.length} Cases</span>
          </div>
          {incidents.map((inc) => {
            const active = inc.id === selectedId;
            return (
              <button
                key={inc.id}
                type="button"
                onClick={() => setSelectedId(inc.id)}
                className={`w-full text-left border p-4 space-y-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#8BC7D8] bg-[#18212B]'
                    : 'border-[#2A3946] bg-[#121B25] hover:border-[#8BC7D8]/45'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-[#8BC7D8]">{inc.code}</span>
                  <span className={`px-2 py-0.5 text-[10px] font-mono border ${SEV_CLASS[inc.severity]}`}>
                    {inc.severity}
                  </span>
                </div>
                <p className="text-sm font-medium text-[#F2F6F9] leading-snug">{inc.title}</p>
                <p className="font-mono text-[10px] text-[#A9B8C5]">{inc.affectedAsset}</p>
              </button>
            );
          })}
          <p className="text-[11px] text-[#586B79] pt-2 leading-relaxed">
            All alerts and packet/log excerpts in this training range are synthetic datasets created strictly for authorized defensive education.
          </p>
        </aside>

        {/* Investigation Workspace */}
        {incident && (
          <main className="lg:col-span-8 space-y-6">
            <div className="border border-[#2A3946] bg-[#121B25] p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8BC7D8]">
                    {incident.code} • {incident.scenarioType} • {incident.datasetLabel}
                  </span>
                  <h2 className="font-display text-2xl font-medium">{incident.title}</h2>
                </div>
                <Link
                  to={`/cyber-labs/${incident.linkedLabId}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold hover:bg-[#A6D7E5] whitespace-nowrap"
                >
                  <Terminal className="w-3.5 h-3.5" />
                  <span>Open Linked Linux Lab</span>
                </Link>
              </div>
              <p className="text-xs text-[#C5D1DA] leading-relaxed">{incident.summary}</p>
            </div>

            {/* Attack Replay Studio */}
            <section className="border border-[#2A3946] bg-[#121B25] p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#8BC7D8]">
                  <Activity className="w-3.5 h-3.5" />
                  <span>Attack Replay Studio (MITRE ATT&amp;CK Mapped)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setStageIdx((s) => Math.max(0, s - 1))}
                    className="p-1.5 border border-[#2A3946] text-[#A9B8C5] hover:text-[#F2F6F9] cursor-pointer"
                    aria-label="Previous stage"
                  >
                    <SkipBack className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#8BC7D8]/50 text-[#8BC7D8] text-[11px] font-mono cursor-pointer hover:bg-[#8BC7D8]/10"
                  >
                    {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{playing ? 'Pause' : 'Play'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setStageIdx((s) => Math.min(incident.replayStages.length - 1, s + 1))
                    }
                    className="p-1.5 border border-[#2A3946] text-[#A9B8C5] hover:text-[#F2F6F9] cursor-pointer"
                    aria-label="Next stage"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Stage Progress Tabs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {incident.replayStages.map((st, idx) => (
                  <button
                    key={st.step}
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setStageIdx(idx);
                    }}
                    className={`p-2.5 border text-left transition-colors cursor-pointer ${
                      idx === stageIdx
                        ? 'border-[#8BC7D8] bg-[#18212B]'
                        : idx < stageIdx
                        ? 'border-[#64B99A]/40 bg-[#080C12]'
                        : 'border-[#2A3946] bg-[#080C12]'
                    }`}
                  >
                    <p className="font-mono text-[9px] text-[#8BC7D8]">
                      0{st.step} • {st.mitreId}
                    </p>
                    <p className="text-[11px] font-medium text-[#F2F6F9] truncate mt-0.5">
                      {st.phase}
                    </p>
                  </button>
                ))}
              </div>

              {stage && (
                <div className="border border-[#2A3946] bg-[#080C12] p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                    <span className="text-[#8BC7D8]">
                      STAGE 0{stage.step}: {stage.phase} ({stage.mitreId})
                    </span>
                    <span className="text-[#A9B8C5]">
                      {stage.time} • Asset: {stage.asset}
                    </span>
                  </div>
                  <p className="text-xs text-[#F2F6F9] leading-relaxed">{stage.summary}</p>
                  <pre className="p-3 bg-[#0C131C] border border-[#2A3946] font-mono text-[11px] text-[#D6A75D] overflow-x-auto">
                    {stage.logSnippet}
                  </pre>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
                    <div className="border border-[#2A3946] bg-[#121B25] p-3">
                      <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#8BC7D8] mb-1">
                        Detection Opportunity
                      </p>
                      <p className="text-[#C5D1DA]">{stage.detectionOpportunity}</p>
                    </div>
                    <div className="border border-[#2A3946] bg-[#121B25] p-3">
                      <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#64B99A] mb-1">
                        Recommended Defence
                      </p>
                      <p className="text-[#C5D1DA]">{stage.defenceAction}</p>
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Evidence Log Table */}
            <section className="border border-[#2A3946] bg-[#121B25] p-6 space-y-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8BC7D8]">
                Correlated Telemetry Evidence
              </p>
              <div className="bg-[#080C12] border border-[#2A3946] divide-y divide-[#2A3946]/60 font-mono text-[11px] overflow-x-auto">
                {incident.evidenceLogs.map((log, i) => (
                  <div key={i} className="px-3.5 py-2 flex flex-wrap gap-3 items-baseline">
                    <span className="text-[#586B79] shrink-0">{log.ts}</span>
                    <span className="text-[#8BC7D8] shrink-0 w-16">{log.source}</span>
                    <span
                      className={`shrink-0 w-12 ${
                        log.level === 'CRIT'
                          ? 'text-[#D97979]'
                          : log.level === 'HIGH' || log.level === 'WARN'
                          ? 'text-[#D6A75D]'
                          : 'text-[#64B99A]'
                      }`}
                    >
                      {log.level}
                    </span>
                    <span className="text-[#C5D1DA] break-all">{log.message}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Analyst Notes & Verdict Submission */}
            <section className="border border-[#2A3946] bg-[#121B25] p-6 space-y-4">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#8BC7D8]">
                <Shield className="w-3.5 h-3.5" />
                <span>Investigation Verdict Checks</span>
              </div>

              {incident.questions.map((q) => {
                const v = verdicts[q.id];
                return (
                  <div key={q.id} className="border border-[#2A3946] bg-[#080C12] p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#F2F6F9] font-medium">{q.prompt}</span>
                      <span className="font-mono text-[10px] text-[#8BC7D8] shrink-0">
                        +{q.points} pts
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={answers[q.id] || ''}
                        onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        placeholder={q.placeholder}
                        className="flex-1 bg-[#121B25] border border-[#2A3946] px-3 py-2 text-xs font-mono text-[#F2F6F9] placeholder:text-[#586B79] focus:border-[#8BC7D8] focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={!user || checkingId === q.id}
                        onClick={() => void handleVerify(q.id)}
                        className="px-4 py-2 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold hover:bg-[#A6D7E5] cursor-pointer disabled:opacity-45"
                      >
                        {checkingId === q.id ? 'Checking...' : 'Verify'}
                      </button>
                    </div>
                    {v && (
                      <div
                        className={`flex items-center gap-1.5 text-[11px] ${
                          v.correct ? 'text-[#64B99A]' : 'text-[#D97979]'
                        }`}
                      >
                        {v.correct ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        <span>{v.message}</span>
                      </div>
                    )}
                  </div>
                );
              })}

              {!user && (
                <p className="text-xs text-[#D6A75D]">
                  Sign in with Google to submit server-verified SOC verdicts.
                </p>
              )}

              <div className="space-y-1.5 pt-2">
                <label
                  htmlFor="soc-notes"
                  className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#A9B8C5]"
                >
                  Analyst Case Notes (Local Scratchpad)
                </label>
                <textarea
                  id="soc-notes"
                  rows={3}
                  value={notes[incident.id] || ''}
                  onChange={(e) => setNotes((prev) => ({ ...prev, [incident.id]: e.target.value }))}
                  placeholder="Document IOCs, scope, and containment steps..."
                  className="w-full bg-[#080C12] border border-[#2A3946] p-3 text-xs text-[#F2F6F9] placeholder:text-[#586B79] focus:border-[#8BC7D8] focus:outline-none"
                />
              </div>
            </section>
          </main>
        )}
      </div>
    </div>
  );
}
