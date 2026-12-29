import 'dotenv/config';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import fs from 'fs';
import helmet from 'helmet';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, type WebSocket } from 'ws';
import { z } from 'zod';
import {
  getPublicChallenges,
  getPublicExams,
  scoreExamSubmission,
  verifyChallengeAnswer,
} from './server/scoring.ts';
import {
  AUTHORIZED_ADMIN_EMAILS,
  evaluateAdminAccess,
  isAuthorizedAdminEmailAddress,
  isAuthorizedAdminToken,
  resolveRoleFromToken,
} from './server/adminAuth.ts';
import { getPublicCyberLabs } from './server/cyberLabsCatalog.ts';
import {
  createLabSession,
  getAuditEvents,
  getBackendStatus,
  getSession,
  listAllSessionsAdmin,
  listUserSessions,
  listWorkspaceFiles,
  readWorkspaceFileForDownload,
  resetLabSession,
  resizeShell,
  restartSessionShells,
  shutdownAllLabSessions,
  spawnShellForSession,
  terminateLabSession,
  touchSession,
  validateLabTask,
  writeShellInput,
  type ActiveShellProcess,
} from './server/cyberLabsEngine.ts';
import {
  isAiMentorConfigured,
  MENTOR_MODE_DEFINITIONS,
  runAiMentorTurn,
  type MentorMode,
} from './server/aiMentor.ts';
import {
  createCommunityPost,
  deleteCommunityPost,
  fetchCisaKevFeed,
  getPublicSocIncidents,
  listCommunityPosts,
  replyToCommunityPost,
  verifySocQuestion,
} from './server/ecosystemData.ts';
import {
  evaluateCourseEligibility,
  getCertificateStats,
  issueCertificateIfEligible,
  listAllCertificatesAdmin,
  listAllRequirements,
  listAllTemplates,
  listCertificatesForUser,
  reissueCertificate,
  revokeCertificate,
  upsertRequirement,
  upsertTemplate,
  verifyCertificatePublicly,
} from './server/certificationEngine.ts';
import {
  buildLabDownloadArtifact,
  CISCO_OFFICIAL_URLS,
  getPublicPacketTracerLabs,
  getPublicPtAssessments,
  getUserPtSummary,
  gradePtAssessment,
  listAllPacketTracerSubmissionsAdmin,
  listUserPacketTracerSubmissions,
  processPacketTracerSubmission,
  PT_CURRICULUM_LEVELS,
  reviewPacketTracerSubmission,
} from './server/packetTracerData.ts';
import { buildRobotsTxt, buildSitemapXml } from './server/seo.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadFirebaseProjectId(): string {
  if (process.env.FIREBASE_PROJECT_ID) {
    return process.env.FIREBASE_PROJECT_ID;
  }
  const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
  const parentConfigPath = path.resolve(__dirname, '..', 'firebase-applet-config.json');
  const resolved = fs.existsSync(configPath) ? configPath : parentConfigPath;
  if (fs.existsSync(resolved)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(resolved, 'utf8'));
      if (parsed?.projectId && parsed.projectId !== 'remixed-project-id') {
        return String(parsed.projectId);
      }
    } catch {
      return '';
    }
  }
  return '';
}

const firebaseProjectId = loadFirebaseProjectId();
const firebaseAdminApp = firebaseProjectId
  ? getApps().length
    ? getApp()
    : initializeApp({ projectId: firebaseProjectId })
  : null;

const ALLOWED_CHECK_HOSTS = new Set([
  'www.youtube.com',
  'youtube.com',
  'youtu.be',
  'owasp.org',
  'www.owasp.org',
  'portswigger.net',
  'attack.mitre.org',
  'www.nist.gov',
  'nvd.nist.gov',
]);

interface AuthenticatedRequest extends Request {
  user?: DecodedIdToken;
}

async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication token required.' });
    return;
  }
  const idToken = header.slice(7).trim();
  if (!idToken || !firebaseAdminApp) {
    res.status(401).json({ error: 'Unable to verify authentication session.' });
    return;
  }
  try {
    const decoded = await getAuth(firebaseAdminApp).verifyIdToken(idToken);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

async function requireAdminAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  await requireFirebaseAuth(req, res, () => {
    const decision = evaluateAdminAccess(req.user);
    if (!decision.allowed) {
      res.status(decision.status).json({ error: decision.error });
      return;
    }
    next();
  });
}

const scoreSchema = z.object({
  answers: z.record(z.string().max(64), z.array(z.string().max(64)).max(10)),
});

const challengeSchema = z.object({
  answer: z.string().min(1).max(200),
});

const checkUrlSchema = z.object({
  url: z.string().url().max(300),
});

const app = express();
app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: false,
  })
);

const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.length === 0) {
        callback(null, true);
        return;
      }
      if (allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error('Origin not permitted by CORS policy'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '100kb' }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait before retrying.' },
});

app.use('/api', apiLimiter);

// Health Check (Render + Monitoring)
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'obsidian-platform',
    firebaseConfigured: Boolean(firebaseProjectId),
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Dynamic SEO Endpoints (served before Vite/static/SPA fallback)
app.get('/sitemap.xml', (_req: Request, res: Response) => {
  res.status(200);
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(buildSitemapXml());
});

app.get('/robots.txt', (_req: Request, res: Response) => {
  res.status(200);
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(buildRobotsTxt());
});

// Verify Firebase ID token identity and authoritative server-side role (zero IAM required)
app.get('/api/auth/me', requireFirebaseAuth, (req: AuthenticatedRequest, res: Response) => {
  const isAdmin = isAuthorizedAdminToken(req.user);
  const role = resolveRoleFromToken(req.user);
  res.json({
    uid: req.user?.uid,
    email: req.user?.email || null,
    emailVerified: Boolean(req.user?.email_verified),
    name: req.user?.name || null,
    isAdmin,
    role,
  });
});

// Strict Admin-Only Overview API (returns 401 unauthenticated, 403 for any non-allowlisted user)
app.get('/api/admin/overview', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({
    authorized: true,
    actorEmail: req.user?.email || null,
    actorUid: req.user?.uid || null,
    role: 'super_admin',
    allowlistCount: AUTHORIZED_ADMIN_EMAILS.length,
    customClaimsMode: 'verified_token_allowlist',
    examsCount: getPublicExams().length,
    challengesCount: getPublicChallenges().length,
    checkedAt: new Date().toISOString(),
  });
});

// Strict Admin-Only Security Settings API
app.get('/api/admin/settings', requireAdminAuth, (_req: AuthenticatedRequest, res: Response) => {
  res.json({
    strictTwoAdminMode: true,
    authorizedAdmins: AUTHORIZED_ADMIN_EMAILS,
    requireVerifiedEmail: true,
    selfPromotionBlocked: true,
    customClaimsNote:
      'Enforced via verified Firebase ID tokens and Firestore Security Rules. Firebase Admin SDK setCustomUserClaims() requires a user-owned Firebase project with IAM enabled.',
  });
});

// Strict Admin-Only Role Reconciliation Guidance Endpoint
app.post('/api/admin/users/reconcile', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
  const candidateEmails: string[] = Array.isArray(req.body?.emails)
    ? req.body.emails.filter((e: unknown): e is string => typeof e === 'string').slice(0, 500)
    : [];
  const decisions = candidateEmails.map((email: string) => ({
    email,
    expectedRole: isAuthorizedAdminEmailAddress(email) ? 'super_admin' : 'student',
  }));
  res.json({
    actorEmail: req.user?.email || null,
    authorizedAdminCount: AUTHORIZED_ADMIN_EMAILS.length,
    decisions,
  });
});

// Public Exams (answer keys strictly stripped)
app.get('/api/exams', (_req: Request, res: Response) => {
  res.json({ exams: getPublicExams() });
});

// Server-Side Exam Scoring (requires verified Firebase Auth token)
app.post(
  '/api/exams/:examId/score',
  requireFirebaseAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const parsed = scoreSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid exam submission payload.' });
      return;
    }
    const result = scoreExamSubmission(String(req.params.examId), parsed.data.answers);
    if (!result) {
      res.status(404).json({ error: 'Examination not found.' });
      return;
    }
    res.json({ result });
  }
);

// Public Challenges (flags/answers strictly stripped)
app.get('/api/challenges', (_req: Request, res: Response) => {
  res.json({ challenges: getPublicChallenges() });
});

// Server-Side Timing-Safe Challenge Verification
app.post(
  '/api/challenges/:challengeId/verify',
  requireFirebaseAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const parsed = challengeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide a non-empty answer.' });
      return;
    }
    const verification = verifyChallengeAnswer(
      String(req.params.challengeId),
      parsed.data.answer
    );
    if (!verification.found) {
      res.status(404).json({ error: 'Challenge not found.' });
      return;
    }
    res.json({
      correct: verification.correct,
      points: verification.points,
      title: verification.title,
    });
  }
);

// SSRF-Guarded External Resource Availability Checker for YouTube Learning Hub
app.post(
  '/api/resources/check-url',
  requireFirebaseAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const parsed = checkUrlSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide a valid HTTPS resource URL.' });
      return;
    }
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(parsed.data.url);
    } catch {
      res.status(400).json({ error: 'Malformed URL.' });
      return;
    }
    if (parsedUrl.protocol !== 'https:' || !ALLOWED_CHECK_HOSTS.has(parsedUrl.hostname)) {
      res.status(400).json({
        error: 'URL host is not in the verified educational reference allowlist.',
      });
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const response = await fetch(parsedUrl.toString(), {
        method: 'HEAD',
        redirect: 'manual',
        signal: controller.signal,
      });
      clearTimeout(timeout);
      res.json({
        url: parsedUrl.toString(),
        reachable: response.status >= 200 && response.status < 400,
        statusCode: response.status,
        checkedAt: new Date().toISOString(),
      });
    } catch {
      res.json({
        url: parsedUrl.toString(),
        reachable: false,
        statusCode: 0,
        checkedAt: new Date().toISOString(),
      });
    }
  }
);

const youtubeIdSchema = z.object({
  videoId: z.string().regex(/^[a-zA-Z0-9_-]{11}$/),
});

// SSRF-safe YouTube oEmbed verification (Admin-only, strictly pinned to youtube.com/oembed)
app.post(
  '/api/youtube/oembed',
  requireAdminAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const parsed = youtubeIdSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide a valid 11-character YouTube video ID.' });
      return;
    }
    const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(parsed.data.videoId)}`;
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`;
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      const response = await fetch(oembedUrl, { signal: controller.signal });
      clearTimeout(timeout);
      if (!response.ok) {
        res.json({
          videoId: parsed.data.videoId,
          available: false,
          embedAllowed: false,
        });
        return;
      }
      const data = (await response.json()) as {
        title?: string;
        author_name?: string;
        thumbnail_url?: string;
      };
      res.json({
        videoId: parsed.data.videoId,
        available: true,
        verified: true,
        embedAllowed: true,
        title: data.title || '',
        authorName: data.author_name || '',
        thumbnailUrl: data.thumbnail_url || '',
      });
    } catch {
      res.json({
        videoId: parsed.data.videoId,
        available: false,
        embedAllowed: false,
      });
    }
  }
);

// ============================================================================
// DRAQENOR CYBER LABS — Real Isolated Linux Sandbox API
// ============================================================================

const createLabSessionSchema = z.object({
  labId: z.string().min(2).max(80),
  persistenceMode: z.enum(['persistent', 'ephemeral']).optional(),
});

const validateLabTaskSchema = z.object({
  answer: z.string().max(300).optional(),
});

const labCreateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many lab launch requests. Wait a moment before retrying.' },
});

function canAccessSession(
  req: AuthenticatedRequest,
  sessionOwnerUid: string
): boolean {
  if (!req.user) return false;
  return req.user.uid === sessionOwnerUid || isAuthorizedAdminToken(req.user);
}

// Public execution backend status (no secrets, honest local vs Docker mode)
app.get('/api/cyberlabs/status', async (_req: Request, res: Response) => {
  try {
    const status = await getBackendStatus();
    res.json(status);
  } catch {
    res.status(500).json({ error: 'Unable to query laboratory runtime status.' });
  }
});

// Public sanitized Cyber Labs catalog (server validation rules strictly stripped)
app.get('/api/cyberlabs/catalog', (_req: Request, res: Response) => {
  res.json({ labs: getPublicCyberLabs() });
});

// Current authenticated student's active sessions
app.get(
  '/api/cyberlabs/sessions',
  requireFirebaseAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const uid = req.user?.uid;
    if (!uid) {
      res.status(401).json({ error: 'Unauthorized.' });
      return;
    }
    res.json({ sessions: listUserSessions(uid) });
  }
);

// Launch or reuse isolated student workspace session
app.post(
  '/api/cyberlabs/sessions',
  requireFirebaseAuth,
  labCreateLimiter,
  async (req: AuthenticatedRequest, res: Response) => {
    const parsed = createLabSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid laboratory session request.' });
      return;
    }
    const uid = req.user?.uid || '';
    const email = req.user?.email || 'unknown@user';
    const result = await createLabSession(
      uid,
      email,
      parsed.data.labId,
      parsed.data.persistenceMode || 'persistent'
    );
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(201).json({ session: result.session });
  }
);

// Validate a real task against the student's live isolated workspace
app.post(
  '/api/cyberlabs/sessions/:sessionId/validate/:taskId',
  requireFirebaseAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const session = getSession(String(req.params.sessionId));
    if (!session) {
      res.status(404).json({ error: 'Active lab session not found or expired.' });
      return;
    }
    if (!canAccessSession(req, session.ownerUid)) {
      res.status(403).json({ error: 'Forbidden: session belongs to another account.' });
      return;
    }
    const parsed = validateLabTaskSchema.safeParse(req.body || {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid validation payload.' });
      return;
    }
    const outcome = await validateLabTask(
      session,
      String(req.params.taskId),
      parsed.data.answer
    );
    if (!outcome.ok) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }
    res.json({ result: outcome.result });
  }
);

// Reset student workspace cleanly back to seeded lab artifacts
app.post(
  '/api/cyberlabs/sessions/:sessionId/reset',
  requireFirebaseAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const session = getSession(String(req.params.sessionId));
    if (!session) {
      res.status(404).json({ error: 'Active lab session not found.' });
      return;
    }
    if (!canAccessSession(req, session.ownerUid)) {
      res.status(403).json({ error: 'Forbidden: session belongs to another account.' });
      return;
    }
    const updated = resetLabSession(
      session,
      req.user?.uid || '',
      req.user?.email || 'unknown@user'
    );
    if (!updated) {
      res.status(404).json({ error: 'Laboratory definition not found.' });
      return;
    }
    res.json({ session: updated });
  }
);

// Restart shell processes preserving workspace files
app.post(
  '/api/cyberlabs/sessions/:sessionId/restart',
  requireFirebaseAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const session = getSession(String(req.params.sessionId));
    if (!session) {
      res.status(404).json({ error: 'Active lab session not found.' });
      return;
    }
    if (!canAccessSession(req, session.ownerUid)) {
      res.status(403).json({ error: 'Forbidden: session belongs to another account.' });
      return;
    }
    const updated = restartSessionShells(
      session,
      req.user?.uid || '',
      req.user?.email || 'unknown@user'
    );
    res.json({ session: updated });
  }
);

// Terminate & delete workspace
app.delete(
  '/api/cyberlabs/sessions/:sessionId',
  requireFirebaseAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const sessionId = String(req.params.sessionId);
    const session = getSession(sessionId);
    if (!session) {
      res.status(404).json({ error: 'Active lab session not found.' });
      return;
    }
    if (!canAccessSession(req, session.ownerUid)) {
      res.status(403).json({ error: 'Forbidden: session belongs to another account.' });
      return;
    }
    terminateLabSession(
      sessionId,
      req.user?.uid || '',
      req.user?.email || 'unknown@user',
      'user_terminated'
    );
    res.json({ terminated: true, sessionId });
  }
);

// List files inside student workspace (path-traversal safe)
app.get(
  '/api/cyberlabs/sessions/:sessionId/files',
  requireFirebaseAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const session = getSession(String(req.params.sessionId));
    if (!session) {
      res.status(404).json({ error: 'Active lab session not found.' });
      return;
    }
    if (!canAccessSession(req, session.ownerUid)) {
      res.status(403).json({ error: 'Forbidden.' });
      return;
    }
    touchSession(session);
    res.json({ files: listWorkspaceFiles(session) });
  }
);

// Download a permitted file strictly inside student workspace
app.get(
  '/api/cyberlabs/sessions/:sessionId/files/download',
  requireFirebaseAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const session = getSession(String(req.params.sessionId));
    if (!session) {
      res.status(404).json({ error: 'Active lab session not found.' });
      return;
    }
    if (!canAccessSession(req, session.ownerUid)) {
      res.status(403).json({ error: 'Forbidden.' });
      return;
    }
    const relPath = typeof req.query.path === 'string' ? req.query.path : '';
    const fileResult = readWorkspaceFileForDownload(session, relPath);
    if (!fileResult.ok) {
      res.status(fileResult.status).json({ error: fileResult.error });
      return;
    }
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${fileResult.fileName}"`
    );
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(fileResult.content);
  }
);

// Strict Admin-Only Cyber Labs Session Management & Infrastructure Health
app.get(
  '/api/admin/cyberlabs/sessions',
  requireAdminAuth,
  (_req: AuthenticatedRequest, res: Response) => {
    res.json({ sessions: listAllSessionsAdmin() });
  }
);

app.delete(
  '/api/admin/cyberlabs/sessions/:sessionId',
  requireAdminAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const sessionId = String(req.params.sessionId);
    const ok = terminateLabSession(
      sessionId,
      req.user?.uid || '',
      req.user?.email || 'admin',
      'admin_terminated'
    );
    if (!ok) {
      res.status(404).json({ error: 'Session not found.' });
      return;
    }
    res.json({ terminated: true, sessionId });
  }
);

app.get(
  '/api/admin/cyberlabs/health',
  requireAdminAuth,
  async (_req: AuthenticatedRequest, res: Response) => {
    const status = await getBackendStatus();
    res.json({
      status,
      activeSessions: listAllSessionsAdmin(),
      auditEvents: getAuditEvents().slice(0, 40),
    });
  }
);

// ============================================================================
// DRAQENOR AI INTELLIGENCE MENTOR (Server-Side Gemini Interactions API)
// ============================================================================

const mentorChatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'AI Mentor rate limit reached. Wait a moment before sending another question.' },
});

const mentorChatSchema = z.object({
  mode: z.enum([
    'beginner_tutor',
    'technical_mentor',
    'lab_assistant',
    'interview_coach',
    'research_assistant',
    'soc_analyst',
  ]),
  message: z.string().min(2).max(2000),
  contextLabel: z.string().max(140).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(2000),
      })
    )
    .max(10)
    .optional(),
});

app.get('/api/mentor/modes', (_req: Request, res: Response) => {
  res.json({
    configured: isAiMentorConfigured(),
    modes: Object.entries(MENTOR_MODE_DEFINITIONS).map(([id, def]) => ({
      id,
      label: def.label,
      description: def.description,
    })),
  });
});

app.post(
  '/api/mentor/chat',
  requireFirebaseAuth,
  mentorChatLimiter,
  async (req: AuthenticatedRequest, res: Response) => {
    const parsed = mentorChatSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide a valid mentor question and mode.' });
      return;
    }
    const result = await runAiMentorTurn({
      mode: parsed.data.mode as MentorMode,
      message: parsed.data.message,
      contextLabel: parsed.data.contextLabel,
      history: parsed.data.history,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({
      reply: result.reply,
      mode: result.mode,
      model: result.model,
    });
  }
);

// ============================================================================
// SOC COMMAND CENTRE & ATTACK REPLAY STUDIO
// ============================================================================

const socVerdictSchema = z.object({
  questionId: z.string().min(1).max(64),
  answer: z.string().min(1).max(200),
});

app.get('/api/soc/incidents', (_req: Request, res: Response) => {
  res.json({ incidents: getPublicSocIncidents() });
});

app.post(
  '/api/soc/incidents/:incidentId/verify',
  requireFirebaseAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const parsed = socVerdictSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide a valid question ID and answer.' });
      return;
    }
    const result = verifySocQuestion(
      String(req.params.incidentId),
      parsed.data.questionId,
      parsed.data.answer
    );
    if (!result.found) {
      res.status(404).json({ error: 'Incident or question not found.' });
      return;
    }
    res.json(result);
  }
);

// ============================================================================
// THREAT INTELLIGENCE OBSERVATORY (Official Pinned CISA KEV Feed Proxy)
// ============================================================================

app.get('/api/threat-intel/cisa-kev', async (_req: Request, res: Response) => {
  const payload = await fetchCisaKevFeed();
  res.json(payload);
});

// ============================================================================
// DRAQENOR COMMUNITY & RESEARCH Q&A
// ============================================================================

const communityPostSchema = z.object({
  category: z.enum(['Linux', 'Networking', 'SOC', 'Web Security', 'Career', 'Research']),
  title: z.string().min(4).max(140),
  body: z.string().min(8).max(2000),
});

const communityReplySchema = z.object({
  body: z.string().min(2).max(1000),
});

app.get('/api/community/posts', (_req: Request, res: Response) => {
  res.json({ posts: listCommunityPosts() });
});

app.post(
  '/api/community/posts',
  requireFirebaseAuth,
  labCreateLimiter,
  (req: AuthenticatedRequest, res: Response) => {
    const parsed = communityPostSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete title (4+ chars) and details (8+ chars).' });
      return;
    }
    const displayName =
      (typeof req.user?.name === 'string' && req.user.name) ||
      (typeof req.user?.email === 'string' && req.user.email.split('@')[0]) ||
      'DRAQENOR Student';
    const post = createCommunityPost(
      req.user?.uid || '',
      displayName,
      parsed.data.category,
      parsed.data.title,
      parsed.data.body
    );
    res.status(201).json({ post });
  }
);

app.post(
  '/api/community/posts/:postId/reply',
  requireFirebaseAuth,
  labCreateLimiter,
  (req: AuthenticatedRequest, res: Response) => {
    const parsed = communityReplySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Reply must be at least 2 characters.' });
      return;
    }
    const displayName =
      (typeof req.user?.name === 'string' && req.user.name) ||
      (typeof req.user?.email === 'string' && req.user.email.split('@')[0]) ||
      'DRAQENOR Student';
    const reply = replyToCommunityPost(
      String(req.params.postId),
      req.user?.uid || '',
      displayName,
      parsed.data.body
    );
    if (!reply) {
      res.status(404).json({ error: 'Discussion not found.' });
      return;
    }
    res.status(201).json({ reply });
  }
);

app.delete(
  '/api/community/posts/:postId',
  requireFirebaseAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const outcome = deleteCommunityPost(
      String(req.params.postId),
      req.user?.uid || '',
      isAuthorizedAdminToken(req.user)
    );
    if (!outcome.ok) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }
    res.json({ deleted: true });
  }
);

// ============================================================================
// AUTOMATED COURSE COMPLETION CERTIFICATES & PUBLIC VERIFICATION
// ============================================================================

const certEvaluateSchema = z.object({
  courseId: z.string().min(2).max(128),
  studentName: z.string().min(1).max(120).optional(),
  lessonPercentByCourse: z.record(z.string(), z.number().min(0).max(100)).optional(),
  completedLabIds: z.array(z.string().max(128)).max(100).optional(),
  bestExamScorePercentByExamId: z.record(z.string(), z.number().min(0).max(100)).optional(),
});

const certRevokeSchema = z.object({
  reason: z.string().min(4).max(400),
});

const certReissueSchema = z.object({
  studentName: z.string().min(1).max(120).optional(),
  courseTitle: z.string().min(2).max(180).optional(),
  achievementDescription: z.string().min(4).max(600).optional(),
});

const requirementUpdateSchema = z.object({
  courseTitle: z.string().min(2).max(180).optional(),
  trackType: z.enum(['academy', 'cyber_labs', 'packet_tracer', 'soc_range', 'ctf']).optional(),
  achievementDescription: z.string().min(4).max(600).optional(),
  issuingEnabled: z.boolean().optional(),
  minLessonPercent: z.number().min(0).max(100).optional(),
  requiredLabIds: z.array(z.string().max(128)).max(50).optional(),
  requiredPacketTracerLabIds: z.array(z.string().max(128)).max(50).optional(),
  requiredExamId: z.string().max(128).optional(),
  minExamScorePercent: z.number().min(0).max(100).optional(),
  requireAssignmentSubmission: z.boolean().optional(),
  expiryMonths: z.number().min(0).max(120).optional(),
  templateId: z.string().max(128).optional(),
});

const templateUpdateSchema = z.object({
  name: z.string().min(2).max(140).optional(),
  certificateTitle: z.string().min(2).max(160).optional(),
  organizationName: z.string().min(2).max(120).optional(),
  descriptor: z.string().min(2).max(160).optional(),
  authorizedIssuer: z.string().min(2).max(160).optional(),
  signatoryTitle: z.string().min(2).max(160).optional(),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  disclaimer: z.string().min(10).max(600).optional(),
});

app.get('/api/certificates/requirements', (_req: Request, res: Response) => {
  res.json({ requirements: listAllRequirements(), templates: listAllTemplates() });
});

app.get('/api/certificates/verify/:code', (req: Request, res: Response) => {
  res.json(verifyCertificatePublicly(String(req.params.code)));
});

app.get(
  '/api/certificates/my',
  requireFirebaseAuth,
  (req: AuthenticatedRequest, res: Response) => {
    res.json({ certificates: listCertificatesForUser(req.user?.uid || '') });
  }
);

app.post(
  '/api/certificates/eligibility',
  requireFirebaseAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const parsed = certEvaluateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid eligibility payload.' });
      return;
    }
    const uid = req.user?.uid || '';
    const pt = getUserPtSummary(uid);
    const result = evaluateCourseEligibility(parsed.data.courseId, {
      userId: uid,
      studentName:
        parsed.data.studentName ||
        (typeof req.user?.name === 'string' && req.user.name) ||
        (typeof req.user?.email === 'string' && req.user.email.split('@')[0]) ||
        'DRAQENOR Student',
      lessonPercentByCourse: parsed.data.lessonPercentByCourse || {},
      completedLabIds: parsed.data.completedLabIds || [],
      completedPacketTracerLabIds: pt.completedLabIds,
      submittedPacketTracerLabIds: pt.submittedLabIds,
      bestExamScorePercentByExamId: {
        ...(parsed.data.bestExamScorePercentByExamId || {}),
        ...pt.bestScoresByAssessment,
      },
    });
    if (!result) {
      res.status(404).json({ error: 'Course requirement configuration not found.' });
      return;
    }
    res.json(result);
  }
);

app.post(
  '/api/certificates/evaluate-and-issue',
  requireFirebaseAuth,
  labCreateLimiter,
  (req: AuthenticatedRequest, res: Response) => {
    const parsed = certEvaluateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid certificate issuance payload.' });
      return;
    }
    const uid = req.user?.uid || '';
    const pt = getUserPtSummary(uid);
    const studentName =
      parsed.data.studentName ||
      (typeof req.user?.name === 'string' && req.user.name) ||
      (typeof req.user?.email === 'string' && req.user.email.split('@')[0]) ||
      'DRAQENOR Student';

    const outcome = issueCertificateIfEligible(parsed.data.courseId, {
      userId: uid,
      studentName,
      lessonPercentByCourse: parsed.data.lessonPercentByCourse || {},
      completedLabIds: parsed.data.completedLabIds || [],
      completedPacketTracerLabIds: pt.completedLabIds,
      submittedPacketTracerLabIds: pt.submittedLabIds,
      bestExamScorePercentByExamId: {
        ...(parsed.data.bestExamScorePercentByExamId || {}),
        ...pt.bestScoresByAssessment,
      },
    });
    if (!outcome.eligibility) {
      res.status(404).json({ error: 'Course not configured for certification.' });
      return;
    }
    res.status(outcome.issued ? 201 : 200).json(outcome);
  }
);

// Admin Certificate Management Routes
app.get(
  '/api/admin/certificates/overview',
  requireFirebaseAuth,
  requireAdminAuth,
  (_req: AuthenticatedRequest, res: Response) => {
    res.json({
      stats: getCertificateStats(),
      certificates: listAllCertificatesAdmin(),
      requirements: listAllRequirements(),
      templates: listAllTemplates(),
    });
  }
);

app.put(
  '/api/admin/certificates/requirements/:courseId',
  requireFirebaseAuth,
  requireAdminAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const parsed = requirementUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid course requirement configuration.' });
      return;
    }
    const updated = upsertRequirement(
      String(req.params.courseId),
      parsed.data,
      req.user?.uid || '',
      typeof req.user?.email === 'string' ? req.user.email : undefined
    );
    res.json({ requirement: updated });
  }
);

app.put(
  '/api/admin/certificates/templates/:templateId',
  requireFirebaseAuth,
  requireAdminAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const parsed = templateUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid certificate template fields.' });
      return;
    }
    const updated = upsertTemplate(
      String(req.params.templateId),
      parsed.data,
      req.user?.uid || '',
      typeof req.user?.email === 'string' ? req.user.email : undefined
    );
    res.json({ template: updated });
  }
);

app.post(
  '/api/admin/certificates/:code/revoke',
  requireFirebaseAuth,
  requireAdminAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const parsed = certRevokeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide an audit reason (minimum 4 characters).' });
      return;
    }
    const revoked = revokeCertificate(
      String(req.params.code),
      parsed.data.reason,
      req.user?.uid || '',
      typeof req.user?.email === 'string' ? req.user.email : undefined
    );
    if (!revoked) {
      res.status(404).json({ error: 'Certificate not found.' });
      return;
    }
    res.json({ certificate: revoked });
  }
);

app.post(
  '/api/admin/certificates/:code/reissue',
  requireFirebaseAuth,
  requireAdminAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const parsed = certReissueSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid reissue details.' });
      return;
    }
    const replacement = reissueCertificate(
      String(req.params.code),
      parsed.data,
      req.user?.uid || '',
      typeof req.user?.email === 'string' ? req.user.email : undefined
    );
    if (!replacement) {
      res.status(404).json({ error: 'Original certificate not found.' });
      return;
    }
    res.status(201).json({ certificate: replacement });
  }
);

// ============================================================================
// DRAQENOR NETWORKING LAB — POWERED BY CISCO PACKET TRACER
// ============================================================================

const ptSubmitSchema = z.object({
  originalFileName: z.string().min(3).max(160),
  contentBase64: z.string().min(4).max(7_500_000),
});

const ptAssessmentSubmitSchema = z.object({
  answers: z.record(z.string(), z.string().max(16)),
});

const ptReviewSchema = z.object({
  decision: z.enum(['approved', 'revision_requested']),
  feedback: z.string().min(4).max(800),
});

app.get('/api/packet-tracer/catalog', (_req: Request, res: Response) => {
  res.json({
    officialUrls: CISCO_OFFICIAL_URLS,
    curriculum: PT_CURRICULUM_LEVELS,
    labs: getPublicPacketTracerLabs(),
    assessments: getPublicPtAssessments(),
  });
});

app.get('/api/packet-tracer/labs/:labId/download/:kind', (req: Request, res: Response) => {
  const kind = String(req.params.kind);
  if (kind !== 'manual' && kind !== 'config' && kind !== 'topology') {
    res.status(400).json({ error: 'Invalid artifact type. Use manual, config, or topology.' });
    return;
  }
  const artifact = buildLabDownloadArtifact(String(req.params.labId), kind);
  if (!artifact) {
    res.status(404).json({ error: 'Packet Tracer lab not found.' });
    return;
  }
  res.setHeader('Content-Type', artifact.contentType);
  res.setHeader('Content-Disposition', `attachment; filename="${artifact.filename}"`);
  res.send(artifact.content);
});

app.get(
  '/api/packet-tracer/my-progress',
  requireFirebaseAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const uid = req.user?.uid || '';
    res.json({
      submissions: listUserPacketTracerSubmissions(uid),
      summary: getUserPtSummary(uid),
    });
  }
);

app.post(
  '/api/packet-tracer/labs/:labId/submit',
  requireFirebaseAuth,
  labCreateLimiter,
  (req: AuthenticatedRequest, res: Response) => {
    const parsed = ptSubmitSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide a valid filename and file payload (max 5 MB).' });
      return;
    }
    const uid = req.user?.uid || '';
    const displayName =
      (typeof req.user?.name === 'string' && req.user.name) ||
      (typeof req.user?.email === 'string' && req.user.email.split('@')[0]) ||
      'DRAQENOR Student';
    const result = processPacketTracerSubmission({
      userId: uid,
      studentName: displayName,
      studentEmail: typeof req.user?.email === 'string' ? req.user.email : undefined,
      labId: String(req.params.labId),
      originalFileName: parsed.data.originalFileName,
      contentBase64: parsed.data.contentBase64,
    });
    if (!result.ok) {
      res.status(result.status || 400).json({ error: result.error });
      return;
    }
    res.status(201).json({ submission: result.submission });
  }
);

app.post(
  '/api/packet-tracer/assessments/:assessmentId/submit',
  requireFirebaseAuth,
  labCreateLimiter,
  (req: AuthenticatedRequest, res: Response) => {
    const parsed = ptAssessmentSubmitSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide valid assessment answers.' });
      return;
    }
    const result = gradePtAssessment(
      req.user?.uid || '',
      String(req.params.assessmentId),
      parsed.data.answers
    );
    if (!result) {
      res.status(404).json({ error: 'Networking assessment not found.' });
      return;
    }
    res.json({ result });
  }
);

app.get(
  '/api/admin/packet-tracer/submissions',
  requireFirebaseAuth,
  requireAdminAuth,
  (_req: AuthenticatedRequest, res: Response) => {
    res.json({ submissions: listAllPacketTracerSubmissionsAdmin() });
  }
);

app.post(
  '/api/admin/packet-tracer/submissions/:submissionId/review',
  requireFirebaseAuth,
  requireAdminAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const parsed = ptReviewSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide a review decision and feedback.' });
      return;
    }
    const updated = reviewPacketTracerSubmission(
      String(req.params.submissionId),
      parsed.data.decision,
      parsed.data.feedback,
      typeof req.user?.email === 'string' ? req.user.email : req.user?.uid || 'admin'
    );
    if (!updated) {
      res.status(404).json({ error: 'Submission not found.' });
      return;
    }
    res.json({ submission: updated });
  }
);

// API 404 fallback
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT) || 3000;

  const server = http.createServer(app);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : { server, path: '/__vite_hmr' },
        ...(disableHmr ? { ws: false } : {}),
      },
      appType: 'spa',
    });
    if (disableHmr) {
      app.get('/@vite/client', async (_req: Request, res: Response, next: NextFunction) => {
        try {
          const transformed = await vite.transformRequest('/@vite/client');
          if (!transformed?.code) {
            next();
            return;
          }
          const patched = transformed.code.replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled (DISABLE_HMR=true) */'
          );
          res.setHeader('Content-Type', 'application/javascript');
          res.setHeader('Cache-Control', 'no-cache');
          res.send(patched);
        } catch (err) {
          next(err);
        }
      });
    }
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname);
    const resolvedDist = fs.existsSync(path.join(distDir, 'index.html'))
      ? distDir
      : path.resolve(__dirname, 'dist');
    app.use(express.static(resolvedDist));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(resolvedDist, 'index.html'));
    });
  }

  // Centralized error handler
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Server error:', err.message);
    res.status(500).json({ error: 'Internal server error.' });
  });

  // Authenticated WebSocket PTY gateway on /ws/cyberlabs (first-frame Firebase token auth)
  const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });

  server.on('upgrade', (request, socket, head) => {
    try {
      const reqUrl = new URL(request.url || '/', 'http://localhost');
      if (reqUrl.pathname !== '/ws/cyberlabs') {
        return; // Allow other upgrade handlers (if any) untouched
      }
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    } catch {
      socket.destroy();
    }
  });

  wss.on('connection', (ws: WebSocket) => {
    let authenticated = false;
    let activeShell: ActiveShellProcess | null = null;
    let boundSessionId = '';
    let boundTabId = 'tab-1';

    const authTimeout = setTimeout(() => {
      if (!authenticated) {
        try {
          ws.send(JSON.stringify({ type: 'error', message: 'Authentication timeout.' }));
          ws.close(4001, 'Auth timeout');
        } catch {
          // ignore
        }
      }
    }, 6000);

    const safeSend = (obj: Record<string, unknown>) => {
      if (ws.readyState === ws.OPEN) {
        ws.send(JSON.stringify(obj));
      }
    };

    ws.on('message', async (rawData) => {
      let msg: {
        type?: string;
        token?: string;
        sessionId?: string;
        tabId?: string;
        cols?: number;
        rows?: number;
        data?: string;
      };
      try {
        msg = JSON.parse(rawData.toString('utf8'));
      } catch {
        return;
      }

      if (!authenticated) {
        if (msg.type !== 'auth' || !msg.token || !msg.sessionId) {
          safeSend({ type: 'error', message: 'Authentication frame required.' });
          ws.close(4001, 'Auth required');
          return;
        }
        if (!firebaseAdminApp) {
          safeSend({ type: 'error', message: 'Auth service unavailable.' });
          ws.close(4002, 'Auth unavailable');
          return;
        }
        try {
          const decoded = await getAuth(firebaseAdminApp).verifyIdToken(msg.token);
          const session = getSession(msg.sessionId);
          if (!session) {
            safeSend({ type: 'error', message: 'Lab session not found or expired.' });
            ws.close(4004, 'Session not found');
            return;
          }
          if (session.ownerUid !== decoded.uid && !isAuthorizedAdminToken(decoded)) {
            safeSend({ type: 'error', message: 'Forbidden: session access denied.' });
            ws.close(4003, 'Forbidden');
            return;
          }

          clearTimeout(authTimeout);
          authenticated = true;
          boundSessionId = session.sessionId;
          boundTabId = (msg.tabId || 'tab-1').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'tab-1';

          const cols = Math.max(20, Math.min(400, Number(msg.cols) || 100));
          const rows = Math.max(10, Math.min(200, Number(msg.rows) || 28));

          activeShell = spawnShellForSession(
            session,
            boundTabId,
            cols,
            rows,
            (base64Chunk) => {
              safeSend({ type: 'output', data: base64Chunk });
            },
            (exitCode) => {
              safeSend({ type: 'exit', code: exitCode });
            }
          );

          safeSend({
            type: 'ready',
            sessionId: session.sessionId,
            tabId: boundTabId,
            mode: session.mode,
            modeLabel:
              session.mode === 'docker_runner'
                ? 'Docker Container Runner (Ubuntu LTS)'
                : 'Local Isolated Sandbox (Real Linux)',
            labId: session.labId,
          });
        } catch {
          safeSend({ type: 'error', message: 'Invalid or expired authentication token.' });
          ws.close(4001, 'Invalid token');
        }
        return;
      }

      const session = getSession(boundSessionId);
      if (!session || !activeShell) {
        safeSend({ type: 'error', message: 'Session ended or expired.' });
        ws.close(4004, 'Session expired');
        return;
      }

      touchSession(session);

      if (msg.type === 'input' && typeof msg.data === 'string') {
        writeShellInput(activeShell, msg.data.slice(0, 4096));
      } else if (msg.type === 'resize') {
        resizeShell(activeShell, Number(msg.cols) || 100, Number(msg.rows) || 28);
      } else if (msg.type === 'ping') {
        safeSend({ type: 'pong', expiresAt: new Date(session.expiresAt).toISOString() });
      }
    });

    ws.on('close', () => {
      clearTimeout(authTimeout);
      if (activeShell && !activeShell.closed) {
        activeShell.closed = true;
        try {
          activeShell.proc.kill('SIGTERM');
        } catch {
          // ignore
        }
      }
      const session = boundSessionId ? getSession(boundSessionId) : undefined;
      if (session) {
        session.shells.delete(boundTabId);
      }
    });
  });

  server.listen(port, '0.0.0.0', () => {
    console.log(`OBSIDIAN server listening on http://0.0.0.0:${port} (${isProduction ? 'production' : 'development'})`);
  });

  const shutdown = () => {
    shutdownAllLabSessions();
    wss.close();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start OBSIDIAN server:', err);
  process.exit(1);
});
