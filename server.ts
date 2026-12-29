import 'dotenv/config';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import fs from 'fs';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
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

// API 404 fallback
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT) || 3000;

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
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

  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`OBSIDIAN server listening on http://0.0.0.0:${port} (${isProduction ? 'production' : 'development'})`);
  });

  const shutdown = () => {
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
