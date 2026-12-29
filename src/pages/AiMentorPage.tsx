import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Brain, Send, Shield, Sparkles, Terminal, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getAuthBearerHeader } from '../lib/firebase';

type MentorMode =
  | 'beginner_tutor'
  | 'technical_mentor'
  | 'lab_assistant'
  | 'interview_coach'
  | 'research_assistant'
  | 'soc_analyst';

interface ModeOption {
  id: MentorMode;
  label: string;
  description: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  mode?: MentorMode;
  at: string;
}

const QUICK_PROMPTS: Record<MentorMode, string[]> = {
  beginner_tutor: [
    'Explain chmod 600 vs 755 in simple terms',
    'How does DNS resolution work step by step?',
  ],
  technical_mentor: [
    'How do parameterized SQL queries prevent SQL injection?',
    'Explain hardened OpenSSH directives for a Linux server',
  ],
  lab_assistant: [
    'Give me a hint for finding hidden dotfiles in Linux without giving the answer',
    'How do I rank unique IPs in a log file with grep, awk, sort, and uniq?',
  ],
  interview_coach: [
    'Ask me a realistic Tier-1 SOC analyst interview question',
    'How should I explain the incident response lifecycle in an interview?',
  ],
  research_assistant: [
    'Summarize how DNS tunneling maps to MITRE ATT&CK techniques',
    'Explain the OWASP Top 10 Broken Access Control risk clearly',
  ],
  soc_analyst: [
    'How do I triage repeated SSH password failures followed by an Accepted login?',
    'Outline the key sections of a concise incident containment report',
  ],
};

const DEFAULT_MODES: ModeOption[] = [
  { id: 'beginner_tutor', label: 'Beginner Tutor', description: 'Clear foundations for Linux, networking, and security.' },
  { id: 'technical_mentor', label: 'Technical Mentor', description: 'Deep explanations of code, scripts, and hardening.' },
  { id: 'lab_assistant', label: 'Lab Assistant', description: 'Progressive hints for Cyber Labs without spoiling answers.' },
  { id: 'interview_coach', label: 'Interview Coach', description: 'SOC, pentest, and cloud interview preparation.' },
  { id: 'research_assistant', label: 'Security Research Assistant', description: 'OWASP, NIST, and MITRE ATT&CK standards.' },
  { id: 'soc_analyst', label: 'SOC Analyst Mentor', description: 'Log triage, IOC extraction, and incident response.' },
];

export function AiMentorPage() {
  const { user } = useAuth();
  const [modes, setModes] = useState<ModeOption[]>(DEFAULT_MODES);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [mode, setMode] = useState<MentorMode>('technical_mentor');
  const [contextLabel, setContextLabel] = useState('');
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetch('/api/mentor/modes')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { configured?: boolean; modes?: ModeOption[] } | null) => {
        if (!d) return;
        if (typeof d.configured === 'boolean') setConfigured(d.configured);
        if (Array.isArray(d.modes) && d.modes.length > 0) setModes(d.modes);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending || !user) return;
    setError('');
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
      mode,
      at: new Date().toLocaleTimeString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const headers = await getAuthBearerHeader();
      const res = await fetch('/api/mentor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          mode,
          message: trimmed,
          contextLabel: contextLabel.trim() || undefined,
          history: messages.slice(-8).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        setError(data.error || 'Unable to generate response.');
        return;
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: data.reply!,
          mode,
          at: new Date().toLocaleTimeString(),
        },
      ]);
    } catch {
      setError('Network error while contacting the AI Mentor.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const activeModeObj = modes.find((m) => m.id === mode) || modes[0];

  return (
    <div className="bg-[#080C12] text-[#F2F6F9] min-h-[calc(100dvh-4rem-env(safe-area-inset-top,0px))]">
      <section className="border-b border-[#2A3946] glacial-sheen">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#8BC7D8]">
              Division E // AI Intelligence Mentor
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight">
              AI Intelligence Mentor
            </h1>
            <p className="text-sm text-[#A9B8C5] leading-relaxed">
              Context-aware cybersecurity tutoring, lab hints, code debugging, log analysis, and interview coaching — powered server-side with strict academic integrity guardrails.
            </p>
          </div>
          <div className="border border-[#2A3946] bg-[#121B25] px-4 py-3 text-xs space-y-1 w-full lg:w-auto lg:min-w-[240px]">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8BC7D8]">
              Service Status
            </p>
            <p className={configured === false ? 'text-[#D6A75D]' : 'text-[#64B99A]'}>
              {configured === null
                ? 'Checking server integration...'
                : configured
                ? 'Connected (Server-Side Model Ready)'
                : 'Awaiting server API key configuration'}
            </p>
            <p className="text-[11px] text-[#A9B8C5]">
              Never exposes flags or graded exam keys.
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sidebar: 6 Learning Modes & Context */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="border border-[#2A3946] bg-[#121B25] p-5 space-y-3">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#8BC7D8]">
              <Brain className="w-3.5 h-3.5" />
              <span>Learning Mode</span>
            </div>
            <div className="space-y-1.5">
              {modes.map((m) => {
                const active = m.id === mode;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`w-full text-left p-3 border transition-colors cursor-pointer ${
                      active
                        ? 'border-[#8BC7D8] bg-[#18212B]'
                        : 'border-[#2A3946] bg-[#080C12] hover:border-[#8BC7D8]/45'
                    }`}
                  >
                    <p className={`text-xs font-medium ${active ? 'text-[#8BC7D8]' : 'text-[#F2F6F9]'}`}>
                      {m.label}
                    </p>
                    <p className="text-[11px] text-[#A9B8C5] mt-0.5 leading-snug">
                      {m.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border border-[#2A3946] bg-[#121B25] p-5 space-y-3">
            <label
              htmlFor="mentor-context"
              className="block font-mono text-[10px] uppercase tracking-[0.18em] text-[#8BC7D8]"
            >
              Optional Study Context
            </label>
            <input
              id="mentor-context"
              type="text"
              value={contextLabel}
              onChange={(e) => setContextLabel(e.target.value)}
              placeholder="e.g. LNX-03 Permissions Lab"
              maxLength={120}
              className="w-full bg-[#080C12] border border-[#2A3946] px-3 py-2 text-xs text-[#F2F6F9] placeholder:text-[#586B79] focus:border-[#8BC7D8] focus:outline-none"
            />
            <p className="text-[11px] text-[#A9B8C5]">
              Conversations are stateless and never stored on the model server or shared with other students.
            </p>
          </div>

          <div className="border border-[#2A3946] bg-[#121B25] p-4 flex items-start gap-2.5 text-[11px] text-[#A9B8C5]">
            <Shield className="w-4 h-4 text-[#8BC7D8] shrink-0 mt-0.5" />
            <span>
              AI Mentor provides study guidance only. Official proficiency and certificates come strictly from server-verified labs and exams.
            </span>
          </div>
        </aside>

        {/* Main Chat Console */}
        <section className="lg:col-span-8 border border-[#2A3946] bg-[#121B25] flex flex-col min-h-[560px]">
          <div className="px-5 py-3 border-b border-[#2A3946] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs">
              <Sparkles className="w-4 h-4 text-[#8BC7D8]" />
              <span className="font-medium text-[#F2F6F9]">{activeModeObj?.label}</span>
              {contextLabel && (
                <span className="font-mono text-[10px] text-[#8BC7D8] border border-[#8BC7D8]/35 px-2 py-0.5">
                  {contextLabel}
                </span>
              )}
            </div>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setError('');
                }}
                className="inline-flex items-center gap-1 font-mono text-[10px] text-[#A9B8C5] hover:text-[#D97979] cursor-pointer"
              >
                <Trash2 className="w-3 h-3" /> Clear
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {!user ? (
              <div className="h-full flex flex-col items-center justify-center text-center gap-4 py-16">
                <Terminal className="w-7 h-7 text-[#8BC7D8]" />
                <div className="space-y-1 max-w-sm">
                  <p className="text-sm font-medium text-[#F2F6F9]">
                    Sign in to access your AI Intelligence Mentor
                  </p>
                  <p className="text-xs text-[#A9B8C5]">
                    Authentication protects API quotas and keeps your learning sessions isolated.
                  </p>
                </div>
                <Link
                  to="/login"
                  className="px-5 py-2.5 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold hover:bg-[#A6D7E5]"
                >
                  Sign In with Google
                </Link>
              </div>
            ) : messages.length === 0 ? (
              <div className="space-y-5 py-8">
                <div className="space-y-1">
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8BC7D8]">
                    Suggested Prompts
                  </p>
                  <p className="text-xs text-[#A9B8C5]">
                    Ask a question below or launch a quick prompt for {activeModeObj?.label}.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {QUICK_PROMPTS[mode].map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="text-left p-4 border border-[#2A3946] bg-[#080C12] hover:border-[#8BC7D8] text-xs text-[#C5D1DA] transition-colors cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`p-4 border text-xs leading-relaxed whitespace-pre-wrap break-words ${
                    m.role === 'user'
                      ? 'border-[#8BC7D8]/40 bg-[#18212B] ml-8 text-[#F2F6F9]'
                      : 'border-[#2A3946] bg-[#080C12] mr-4 text-[#C5D1DA] font-sans'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5 font-mono text-[10px] text-[#8BC7D8]">
                    <span>{m.role === 'user' ? 'YOU' : 'DRAQENOR MENTOR'}</span>
                    <span className="text-[#586B79]">{m.at}</span>
                  </div>
                  {m.text}
                </div>
              ))
            )}
            {sending && (
              <div className="p-4 border border-[#2A3946] bg-[#080C12] mr-4 font-mono text-xs text-[#8BC7D8]">
                Analyzing request...
              </div>
            )}
            {error && (
              <div className="p-3 border border-[#D97979]/50 bg-[#D97979]/10 text-xs text-[#D97979]">
                {error}
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form onSubmit={handleSubmit} className="p-4 border-t border-[#2A3946] bg-[#0C131C] flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={!user || sending}
              placeholder={
                user
                  ? 'Ask about Linux commands, logs, Python scripts, vulnerabilities, or interviews...'
                  : 'Sign in first to start mentoring...'
              }
              maxLength={2000}
              className="flex-1 bg-[#080C12] border border-[#2A3946] px-3.5 py-2.5 text-xs text-[#F2F6F9] placeholder:text-[#586B79] focus:border-[#8BC7D8] focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!user || sending || !input.trim()}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold hover:bg-[#A6D7E5] transition-colors cursor-pointer disabled:opacity-45"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
