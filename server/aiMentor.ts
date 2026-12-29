import { GoogleGenAI } from '@google/genai';

export type MentorMode =
  | 'beginner_tutor'
  | 'technical_mentor'
  | 'lab_assistant'
  | 'interview_coach'
  | 'research_assistant'
  | 'soc_analyst';

export const MENTOR_MODE_DEFINITIONS: Record<
  MentorMode,
  { label: string; description: string; guidance: string }
> = {
  beginner_tutor: {
    label: 'Beginner Tutor',
    description: 'Clear foundations for Linux, networking, and security concepts.',
    guidance:
      'Explain concepts step by step using plain language, concise examples, and quick comprehension checks. Avoid overwhelming jargon.',
  },
  technical_mentor: {
    label: 'Technical Mentor',
    description: 'Deep explanations of code, scripts, protocols, and hardening.',
    guidance:
      'Deliver precise, senior-engineer-level technical reasoning with clean code snippets, command explanations, and defensive trade-offs.',
  },
  lab_assistant: {
    label: 'Lab Assistant',
    description: 'Progressive hints for active DRAQENOR Cyber Labs exercises.',
    guidance:
      'Guide learners with progressive Socratic hints and command usage examples. NEVER give away exact final mission tokens, CTF flags, or graded exam answer keys directly.',
  },
  interview_coach: {
    label: 'Interview Coach',
    description: 'Realistic SOC, pentest, and cloud security interview practice.',
    guidance:
      'Act as a disciplined hiring manager. Ask one targeted technical question at a time or critique the student answer with strengths, gaps, and a stronger framing.',
  },
  research_assistant: {
    label: 'Security Research Assistant',
    description: 'Standards, threat reports, OWASP, NIST, and MITRE ATT&CK analysis.',
    guidance:
      'Reference recognized standards (OWASP, NIST, MITRE ATT&CK, CISA, CIS Benchmarks) carefully. Never fabricate CVEs, publication dates, or live threat telemetry.',
  },
  soc_analyst: {
    label: 'SOC Analyst Mentor',
    description: 'Log triage, IOC extraction, timeline analysis, and incident response.',
    guidance:
      'Help structure investigations using detection, scoping, containment, eradication, and recovery phases. Teach evidence-backed hypothesis testing.',
  },
};

export interface MentorMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface MentorRequestPayload {
  mode: MentorMode;
  message: string;
  history?: MentorMessage[];
  contextLabel?: string;
}

export function isAiMentorConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
}

let cachedClient: GoogleGenAI | null = null;
let cachedKey = '';

function getGeminiClient(): GoogleGenAI | null {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  if (!key) return null;
  if (!cachedClient || cachedKey !== key) {
    cachedClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedKey = key;
  }
  return cachedClient;
}

function buildSystemInstruction(mode: MentorMode, contextLabel?: string): string {
  const def = MENTOR_MODE_DEFINITIONS[mode];
  const ctx = contextLabel
    ? `\nCurrent Student Context: ${contextLabel.slice(0, 140)}.`
    : '';
  return [
    'You are the DRAQENOR AI Intelligence Mentor inside DRAQENOR — Cyber Intelligence Academy.',
    `Active Learning Mode: ${def.label}.`,
    def.guidance,
    'Formatting rules: Keep answers crisp, structured, and easy to scan with short headings or bullet points and fenced code blocks for commands.',
    'Safety & Academic Integrity Rules:',
    '1. Strictly defensive, educational, and authorized-lab cybersecurity guidance only.',
    '2. Never provide exploit instructions targeting real third-party systems or malicious payloads.',
    '3. Never reveal exact CTF flags, graded exam answer keys, or hidden DRAQENOR mission tokens — provide progressive hints instead.',
    '4. Never claim that an unreviewed assessment is officially certified or verified.',
    '5. Never fabricate live CVEs, IP intelligence, or breach claims; clearly state when knowledge is conceptual.',
    ctx,
  ].join('\n');
}

export async function runAiMentorTurn(
  payload: MentorRequestPayload
): Promise<
  | { ok: true; reply: string; mode: MentorMode; model: string }
  | { ok: false; status: number; error: string }
> {
  const client = getGeminiClient();
  if (!client) {
    return {
      ok: false,
      status: 503,
      error:
        'DRAQENOR AI Mentor requires GEMINI_API_KEY to be configured on the server. Add it in Settings > Secrets to enable live responses.',
    };
  }

  const trimmedHistory = (payload.history || []).slice(-8);
  const inputTranscript =
    trimmedHistory.length > 0
      ? [
          ...trimmedHistory.map(
            (m) => `${m.role === 'user' ? 'Student' : 'Mentor'}: ${m.text.slice(0, 1200)}`
          ),
          `Student: ${payload.message.slice(0, 2000)}`,
        ].join('\n\n')
      : payload.message.slice(0, 2000);

  const model = 'gemini-helium';
  try {
    const interaction = await client.interactions.create({
      model,
      input: inputTranscript,
      system_instruction: buildSystemInstruction(payload.mode, payload.contextLabel),
      store: false,
    });
    const reply = (interaction.output_text || '').trim();
    if (!reply) {
      return {
        ok: false,
        status: 502,
        error: 'The AI Mentor returned an empty response. Please try rephrasing your question.',
      };
    }
    return {
      ok: true,
      reply,
      mode: payload.mode,
      model,
    };
  } catch (err) {
    const msg = (err as Error)?.message || 'Upstream AI service error.';
    if (/API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(msg)) {
      return {
        ok: false,
        status: 502,
        error:
          'The attached Gemini API key was rejected. Check or update it in Settings > Secrets.',
      };
    }
    if (/RESOURCE_EXHAUSTED|429/i.test(msg)) {
      return {
        ok: false,
        status: 429,
        error:
          'AI Mentor quota is temporarily exhausted. Wait a moment before retrying.',
      };
    }
    return {
      ok: false,
      status: 502,
      error: 'Unable to reach the AI Mentor right now. Please try again shortly.',
    };
  }
}
