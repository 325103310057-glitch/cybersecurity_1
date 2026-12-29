import crypto from 'crypto';
import type {
  ExamScoreBreakdown,
  ExamScoreResponse,
  PublicChallengeItem,
  PublicExam,
} from '../shared/types.ts';

interface ServerExamQuestion {
  id: string;
  type: 'single' | 'multiple' | 'boolean' | 'scenario';
  topic: string;
  prompt: string;
  scenario?: string;
  options: { id: string; label: string }[];
  marks: number;
  correctOptions: string[];
  explanation: string;
}

interface ServerExam {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: 'Foundations' | 'Intermediate' | 'Advanced';
  durationMinutes: number;
  negativeMark: number;
  passPercentage: number;
  instructions: string[];
  questions: ServerExamQuestion[];
}

export const SERVER_EXAMS: ServerExam[] = [
  {
    id: 'exam-cyber-foundations',
    title: 'Cybersecurity Foundations Assessment',
    description:
      'Evaluate core proficiency across CIA triad principles, OSI & TCP/IP networking, DNS, HTTP security, Linux permissions, and baseline cryptography.',
    category: 'Foundations',
    difficulty: 'Foundations',
    durationMinutes: 20,
    negativeMark: 0.25,
    passPercentage: 70,
    instructions: [
      'Each question carries specified marks with a 0.25 deduction for incorrect selections.',
      'Unanswered questions receive zero deduction.',
      'Answers are graded strictly on the server upon submission; explanations unlock immediately afterward.',
      'The assessment auto-submits when the timer reaches zero.',
    ],
    questions: [
      {
        id: 'cf-1',
        type: 'single',
        topic: 'Security Principles',
        prompt:
          'A cryptographic SHA-256 hash stored alongside a firmware archive primarily enforces which pillar of the CIA triad?',
        options: [
          { id: 'a', label: 'Confidentiality' },
          { id: 'b', label: 'Integrity' },
          { id: 'c', label: 'Availability' },
          { id: 'd', label: 'Non-repudiation exclusively' },
        ],
        marks: 2,
        correctOptions: ['b'],
        explanation:
          'Hashes verify that content has not been altered in transit or at rest, directly enforcing integrity.',
      },
      {
        id: 'cf-2',
        type: 'single',
        topic: 'Networking',
        prompt:
          'Which port and transport protocol are standard for DNS recursive queries before DNSSEC or DoH encapsulation?',
        options: [
          { id: 'a', label: 'TCP Port 22' },
          { id: 'b', label: 'UDP Port 53' },
          { id: 'c', label: 'TCP Port 443' },
          { id: 'd', label: 'UDP Port 161' },
        ],
        marks: 2,
        correctOptions: ['b'],
        explanation:
          'Standard DNS lookups use UDP port 53 for low-latency queries, falling back to TCP 53 for zone transfers or oversized responses.',
      },
      {
        id: 'cf-3',
        type: 'boolean',
        topic: 'HTTP & TLS',
        prompt:
          'TLS encrypts the HTTP payload, headers, and request path while leaving the destination IP address and SNI hostname observable in standard TLS 1.2 handshakes.',
        options: [
          { id: 'true', label: 'True' },
          { id: 'false', label: 'False' },
        ],
        marks: 2,
        correctOptions: ['true'],
        explanation:
          'Without Encrypted Client Hello (ECH), standard TLS exposes the target IP and Server Name Indication (SNI) during handshake setup.',
      },
      {
        id: 'cf-4',
        type: 'multiple',
        topic: 'Linux Security',
        prompt:
          'Select ALL file permission configurations that represent an unnecessary risk on a production SSH private key file (`id_ed25519`).',
        options: [
          { id: 'a', label: '0600 (rw-------)' },
          { id: 'b', label: '0644 (rw-r--r--)' },
          { id: 'c', label: '0777 (rwxrwxrwx)' },
          { id: 'd', label: '0400 (r--------)' },
        ],
        marks: 3,
        correctOptions: ['b', 'c'],
        explanation:
          'SSH refuses keys readable by group or world users; 0644 and 0777 expose private key material to local accounts.',
      },
      {
        id: 'cf-5',
        type: 'scenario',
        topic: 'Authentication',
        scenario:
          'An internal web portal hashes user passwords with unsalted SHA-256 and logs failed login usernames and source IPs to a central SIEM.',
        prompt:
          'What is the most critical cryptographic weakness in this design?',
        options: [
          { id: 'a', label: 'Logging failed usernames violates TLS standards' },
          { id: 'b', label: 'Fast unsalted SHA-256 enables rapid GPU brute-force and rainbow-table lookups' },
          { id: 'c', label: 'Source IPs cannot be correlated in a SIEM' },
          { id: 'd', label: 'SHA-256 outputs are incompatible with JSON APIs' },
        ],
        marks: 3,
        correctOptions: ['b'],
        explanation:
          'Passwords must use slow, salted, memory-hard KDFs such as Argon2id or bcrypt/scrypt rather than fast general-purpose hashes.',
      },
      {
        id: 'cf-6',
        type: 'single',
        topic: 'TCP/IP',
        prompt:
          'In the standard TCP three-way handshake, which sequence of control flags completes session establishment?',
        options: [
          { id: 'a', label: 'ACK -> SYN -> FIN' },
          { id: 'b', label: 'SYN -> SYN-ACK -> ACK' },
          { id: 'c', label: 'SYN -> RST -> ACK' },
          { id: 'd', label: 'PSH -> ACK -> SYN' },
        ],
        marks: 2,
        correctOptions: ['b'],
        explanation:
          'The client sends SYN, the server responds with SYN-ACK, and the client confirms with ACK.',
      },
    ],
  },
  {
    id: 'exam-web-owasp',
    title: 'Web Application & OWASP Top 10 Exam',
    description:
      'Scenario-driven assessment covering broken access control, injection prevention, SSRF hardening, CSRF, and secure session architecture.',
    category: 'Web Security',
    difficulty: 'Intermediate',
    durationMinutes: 25,
    negativeMark: 0.5,
    passPercentage: 75,
    instructions: [
      'Carefully review code scenarios before submitting.',
      'Multiple-answer items require an exact match of all correct options.',
      'Negative marking of 0.5 applies to incorrect responses.',
    ],
    questions: [
      {
        id: 'wo-1',
        type: 'scenario',
        topic: 'Broken Access Control',
        scenario:
          'A REST endpoint `GET /api/invoices/:invoiceId` checks that the caller holds a valid JWT, then returns the invoice record fetched strictly by `:invoiceId`.',
        prompt: 'Which vulnerability is present?',
        options: [
          { id: 'a', label: 'Cross-Site Request Forgery (CSRF)' },
          { id: 'b', label: 'Insecure Direct Object Reference (IDOR / BOLA)' },
          { id: 'c', label: 'DNS Cache Poisoning' },
          { id: 'd', label: 'Clickjacking' },
        ],
        marks: 3,
        correctOptions: ['b'],
        explanation:
          'Authentication alone is insufficient; the server must authorize that the authenticated user owns or is permitted to access `:invoiceId`.',
      },
      {
        id: 'wo-2',
        type: 'single',
        topic: 'Injection',
        prompt:
          'What is the primary defense against SQL injection across relational queries?',
        options: [
          { id: 'a', label: 'Base64-encoding user parameters in the frontend' },
          { id: 'b', label: 'Parameterized queries / prepared statements' },
          { id: 'c', label: 'Hiding database table names in comments' },
          { id: 'd', label: 'Using HTTP POST instead of GET' },
        ],
        marks: 2,
        correctOptions: ['b'],
        explanation:
          'Prepared statements strictly separate executable SQL syntax from user-supplied data values.',
      },
      {
        id: 'wo-3',
        type: 'multiple',
        topic: 'SSRF Defense',
        prompt:
          'Which controls together effectively mitigate Server-Side Request Forgery (SSRF) when a backend fetches user-provided URLs?',
        options: [
          { id: 'a', label: 'Restrict URL schemes strictly to https/http' },
          { id: 'b', label: 'Enforce a strict hostname allowlist' },
          { id: 'c', label: 'Block loopback, private RFC1918, and link-local metadata IP ranges' },
          { id: 'd', label: 'Disable TLS certificate verification' },
        ],
        marks: 3,
        correctOptions: ['a', 'b', 'c'],
        explanation:
          'Scheme restriction, allowlisting, and egress blocking of internal/metadata IPs protect against SSRF; disabling TLS verification weakens transport security.',
      },
      {
        id: 'wo-4',
        type: 'boolean',
        topic: 'XSS',
        prompt:
          'Sanitizing input only on the frontend client prevents DOM and stored Cross-Site Scripting attacks from API callers.',
        options: [
          { id: 'true', label: 'True' },
          { id: 'false', label: 'False' },
        ],
        marks: 2,
        correctOptions: ['false'],
        explanation:
          'Attackers bypass client-side validation trivially by sending requests directly to the API. Safe output encoding and server validation are mandatory.',
      },
    ],
  },
  {
    id: 'exam-soc-incident',
    title: 'SOC Operations & Incident Response Readiness',
    description:
      'Assess triage judgment, SIEM correlation, containment sequencing, forensic preservation, and detection engineering fundamentals.',
    category: 'SOC & Defensive Security',
    difficulty: 'Advanced',
    durationMinutes: 25,
    negativeMark: 0.5,
    passPercentage: 75,
    instructions: [
      'Prioritize forensic soundness and minimal operational disruption.',
      'Results persist to your authenticated OBSIDIAN profile upon submission.',
    ],
    questions: [
      {
        id: 'si-1',
        type: 'single',
        topic: 'Incident Response',
        prompt:
          'According to the NIST SP 800-61 lifecycle, which phase immediately follows "Detection and Analysis"?',
        options: [
          { id: 'a', label: 'Preparation' },
          { id: 'b', label: 'Containment, Eradication, and Recovery' },
          { id: 'c', label: 'Post-Incident Activity' },
          { id: 'd', label: 'Penetration Testing' },
        ],
        marks: 3,
        correctOptions: ['b'],
        explanation:
          'Once confirmed through analysis, responders move to Containment, Eradication, and Recovery before conducting Post-Incident Activity.',
      },
      {
        id: 'si-2',
        type: 'single',
        topic: 'Digital Forensics',
        prompt:
          'According to RFC 3227 order of volatility, which artifact should be collected FIRST from a live compromised server?',
        options: [
          { id: 'a', label: 'Offsite archival backups' },
          { id: 'b', label: 'CPU registers, cache, and volatile RAM' },
          { id: 'c', label: 'Printed network diagrams' },
          { id: 'd', label: 'Cold storage disk image' },
        ],
        marks: 3,
        correctOptions: ['b'],
        explanation:
          'Volatile data in registers, cache, active sockets, and memory disappears immediately on power loss and must be acquired first.',
      },
      {
        id: 'si-3',
        type: 'multiple',
        topic: 'Detection Engineering',
        prompt:
          'Select ALL high-signal indicators of a potential Kerberoasting attempt in Windows Active Directory logs.',
        options: [
          { id: 'a', label: 'Spike in Event ID 4769 requesting RC4 encryption (0x17)' },
          { id: 'b', label: 'Requests targeting numerous service principal names (SPNs) from a single host' },
          { id: 'c', label: 'Normal scheduled NTP clock synchronization' },
          { id: 'd', label: 'Non-machine accounts requesting service tickets with legacy encryption types' },
        ],
        marks: 4,
        correctOptions: ['a', 'b', 'd'],
        explanation:
          'Anomalous bursts of Event ID 4769 using RC4 across multiple SPNs from one source are classic Kerberoasting telemetry.',
      },
    ],
  },
];

interface ServerChallenge extends PublicChallengeItem {
  answerHash: string;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value.trim().toLowerCase()).digest('hex');
}

export const SERVER_CHALLENGES: ServerChallenge[] = [
  {
    id: 'chal-base64-beacon',
    title: 'Encoded Beacon Header',
    category: 'Cryptography',
    difficulty: 'Beginner',
    points: 100,
    description:
      'During a defensive proxy audit, analysts flagged an unusual Base64 string inside a custom `X-Diag` header.',
    objective: 'Decode the Base64 payload to recover the internal lab verification token.',
    artifact: 'T0JTSURJQU57YmFzZTY0X2lzX2VuY29kaW5nX25vdF9lbmNyeXB0aW9ufQ==',
    hint: 'Base64 uses A-Z, a-z, 0-9, +, /, and `=` padding. It provides zero secrecy.',
    answerFormat: 'OBSIDIAN{...}',
    answerHash: sha256Hex('OBSIDIAN{base64_is_encoding_not_encryption}'),
  },
  {
    id: 'chal-cidr-subnet',
    title: 'DMZ Subnet Calculation',
    category: 'Networking',
    difficulty: 'Beginner',
    points: 120,
    description:
      'A firewall architect allocated the CIDR block `192.168.40.128/26` for an isolated sensor enclave.',
    objective: 'Calculate the exact number of usable host IPv4 addresses available in a `/26` subnet.',
    artifact: 'Network: 192.168.40.128/26 (subtract network and broadcast addresses)',
    hint: 'A `/26` leaves 6 host bits: 2^6 - 2.',
    answerFormat: 'Numeric integer (e.g. 126)',
    answerHash: sha256Hex('62'),
  },
  {
    id: 'chal-linux-perm',
    title: 'Octal Permission Hardening',
    category: 'Linux',
    difficulty: 'Beginner',
    points: 100,
    description:
      'A service account requires an SSH private key file readable and writable strictly by its owner with zero group or world access.',
    objective: 'Provide the 4-digit octal chmod mode enforced by OpenSSH best practices.',
    artifact: 'Target permissions: -rw-------  1 svc_audit svc_audit 411 id_ed25519',
    hint: 'Read=4, Write=2, Execute=1 for owner, and 0 for group and others.',
    answerFormat: '4-digit octal (e.g. 0755)',
    answerHash: sha256Hex('0600'),
  },
  {
    id: 'chal-caesar-shift',
    title: 'Legacy ROT13 Dispatch',
    category: 'Cryptography',
    difficulty: 'Intermediate',
    points: 150,
    description:
      'A legacy alert forwarder obfuscated a rule identifier with a fixed 13-character alphabetic rotation.',
    objective: 'Reverse the ROT13 cipher to extract the original defense rule token.',
    artifact: 'BOFVQVNA{ebg13_erirefr_pncgher}',
    hint: 'Apply a shift of 13 letters across the English alphabet.',
    answerFormat: 'OBSIDIAN{...}',
    answerHash: sha256Hex('OBSIDIAN{rot13_reverse_capture}'),
  },
  {
    id: 'chal-http-status',
    title: 'RBAC Enforcement Status',
    category: 'Web Security',
    difficulty: 'Intermediate',
    points: 150,
    description:
      'A valid authenticated student attempts to access `PATCH /api/admin/users/99/role`. The server verifies the session token is valid, then rejects the request due to insufficient role privileges.',
    objective: 'Provide the correct 3-digit HTTP status code for an authenticated caller who lacks authorization.',
    artifact: 'Auth state: Valid Bearer Token | Role: student | Required: super_admin',
    hint: '401 means unauthenticated; what code means authenticated but forbidden?',
    answerFormat: '3-digit HTTP code',
    answerHash: sha256Hex('403'),
  },
  {
    id: 'chal-forensics-event',
    title: 'Windows Kerberoast Telemetry',
    category: 'Forensics',
    difficulty: 'Advanced',
    points: 250,
    description:
      'You are hunting for anomalous Kerberos service ticket (TGS) requests using RC4 downgrade encryption inside Windows Security Event Logs.',
    objective: 'Identify the exact 4-digit Windows Security Event ID logged for a Kerberos service ticket request.',
    artifact: 'Log channel: Security | Provider: Microsoft-Windows-Security-Auditing | Ticket Encryption: 0x17',
    hint: 'TGT requests are 4768. What immediately follows for service ticket requests?',
    answerFormat: '4-digit Event ID',
    answerHash: sha256Hex('4769'),
  },
];

export function getPublicExams(): PublicExam[] {
  return SERVER_EXAMS.map((exam) => {
    const totalMarks = exam.questions.reduce((sum, q) => sum + q.marks, 0);
    return {
      id: exam.id,
      title: exam.title,
      description: exam.description,
      category: exam.category,
      difficulty: exam.difficulty,
      durationMinutes: exam.durationMinutes,
      totalMarks,
      negativeMark: exam.negativeMark,
      passPercentage: exam.passPercentage,
      instructions: exam.instructions,
      questionCount: exam.questions.length,
      questions: exam.questions.map((q) => ({
        id: q.id,
        type: q.type,
        topic: q.topic,
        prompt: q.prompt,
        scenario: q.scenario,
        options: q.options,
        marks: q.marks,
      })),
    };
  });
}

export function getPublicChallenges(): PublicChallengeItem[] {
  return SERVER_CHALLENGES.map(({ answerHash: _ignored, ...pub }) => pub);
}

export function scoreExamSubmission(
  examId: string,
  answers: Record<string, string[]>
): ExamScoreResponse | null {
  const exam = SERVER_EXAMS.find((e) => e.id === examId);
  if (!exam) return null;

  let rawScore = 0;
  let totalMarks = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  const topicBreakdown: Record<string, { correct: number; total: number }> = {};
  const details: ExamScoreBreakdown[] = [];

  for (const q of exam.questions) {
    totalMarks += q.marks;
    if (!topicBreakdown[q.topic]) {
      topicBreakdown[q.topic] = { correct: 0, total: 0 };
    }
    topicBreakdown[q.topic].total += 1;

    const rawSelection = Array.isArray(answers[q.id]) ? answers[q.id] : [];
    const normalizedSelected = Array.from(new Set(rawSelection.map((v) => String(v)))).sort();
    const normalizedCorrect = [...q.correctOptions].sort();

    if (normalizedSelected.length === 0) {
      unansweredCount += 1;
      details.push({
        questionId: q.id,
        topic: q.topic,
        selected: [],
        correctOptions: normalizedCorrect,
        isCorrect: false,
        isUnanswered: true,
        marksAwarded: 0,
        explanation: q.explanation,
      });
      continue;
    }

    const isExactMatch =
      normalizedSelected.length === normalizedCorrect.length &&
      normalizedSelected.every((val, idx) => val === normalizedCorrect[idx]);

    if (isExactMatch) {
      correctCount += 1;
      rawScore += q.marks;
      topicBreakdown[q.topic].correct += 1;
      details.push({
        questionId: q.id,
        topic: q.topic,
        selected: normalizedSelected,
        correctOptions: normalizedCorrect,
        isCorrect: true,
        isUnanswered: false,
        marksAwarded: q.marks,
        explanation: q.explanation,
      });
    } else {
      incorrectCount += 1;
      rawScore -= exam.negativeMark;
      details.push({
        questionId: q.id,
        topic: q.topic,
        selected: normalizedSelected,
        correctOptions: normalizedCorrect,
        isCorrect: false,
        isUnanswered: false,
        marksAwarded: -exam.negativeMark,
        explanation: q.explanation,
      });
    }
  }

  const clampedScore = Math.max(0, Math.round(rawScore * 100) / 100);
  const percentage =
    totalMarks > 0 ? Math.min(100, Math.round((clampedScore / totalMarks) * 100)) : 0;

  return {
    examId: exam.id,
    examTitle: exam.title,
    score: clampedScore,
    totalMarks,
    percentage,
    passed: percentage >= exam.passPercentage,
    correctCount,
    incorrectCount,
    unansweredCount,
    topicBreakdown,
    details,
  };
}

export function verifyChallengeAnswer(
  challengeId: string,
  submission: string
): { found: boolean; correct: boolean; points: number; title?: string } {
  const challenge = SERVER_CHALLENGES.find((c) => c.id === challengeId);
  if (!challenge) return { found: false, correct: false, points: 0 };

  const submittedBuf = Buffer.from(sha256Hex(submission), 'hex');
  const targetBuf = Buffer.from(challenge.answerHash, 'hex');
  const correct =
    submittedBuf.length === targetBuf.length &&
    crypto.timingSafeEqual(submittedBuf, targetBuf);

  return {
    found: true,
    correct,
    points: correct ? challenge.points : 0,
    title: challenge.title,
  };
}
