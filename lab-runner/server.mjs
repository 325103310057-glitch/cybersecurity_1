/**
 * DRAQENOR Cyber Labs — Standalone Docker Container Runner Microservice
 * Deploy on a dedicated Linux VM/ECS/GCE host with Docker Engine enabled.
 * Never expose without TLS and a strong CYBERLAB_RUNNER_TOKEN.
 */
import { execFile, spawn } from 'child_process';
import crypto from 'crypto';
import express from 'express';
import http from 'http';
import { promisify } from 'util';
import { WebSocketServer } from 'ws';

const execFileAsync = promisify(execFile);

const PORT = Number(process.env.PORT) || 8090;
const RUNNER_TOKEN = process.env.CYBERLAB_RUNNER_TOKEN || '';
const STUDENT_IMAGE = process.env.CYBERLAB_STUDENT_IMAGE || 'draqenor/cyberlab-ubuntu:24.04';
const MAX_CONTAINERS = Number(process.env.MAX_LAB_CONTAINERS) || 20;
const CONTAINER_TTL_MS = (Number(process.env.LAB_SESSION_TTL_MINUTES) || 30) * 60 * 1000;

if (!RUNNER_TOKEN) {
  console.error('FATAL: CYBERLAB_RUNNER_TOKEN environment variable must be set.');
  process.exit(1);
}

const activeContainers = new Map();

function verifyBearer(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Bearer token required.' });
    return;
  }
  const provided = Buffer.from(header.slice(7).trim(), 'utf8');
  const expected = Buffer.from(RUNNER_TOKEN, 'utf8');
  if (provided.length !== expected.length || !crypto.timingSafeEqual(provided, expected)) {
    res.status(403).json({ error: 'Invalid runner token.' });
    return;
  }
  next();
}

const app = express();
app.use(express.json({ limit: '64kb' }));

app.get('/health', verifyBearer, async (_req, res) => {
  try {
    await execFileAsync('docker', ['version', '--format', '{{.Server.Version}}'], { timeout: 3000 });
    res.json({
      status: 'ok',
      mode: 'docker_runner',
      image: STUDENT_IMAGE,
      activeContainers: activeContainers.size,
      maxContainers: MAX_CONTAINERS,
    });
  } catch (err) {
    res.status(503).json({ error: 'Docker daemon unavailable', detail: String(err.message) });
  }
});

app.post('/sessions', verifyBearer, async (req, res) => {
  if (activeContainers.size >= MAX_CONTAINERS) {
    res.status(429).json({ error: 'Runner container capacity reached.' });
    return;
  }
  const sessionId = `drq-${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const args = [
    'run',
    '-d',
    '--rm',
    '--name', sessionId,
    '--hostname', 'draqenor-lab',
    '--network', 'none',
    '--read-only',
    '--tmpfs', '/tmp:rw,noexec,nosuid,size=64m',
    '--tmpfs', '/home/analyst:rw,exec,nosuid,size=128m,uid=1000,gid=1000',
    '--cpus', '0.5',
    '--memory', '256m',
    '--memory-swap', '256m',
    '--pids-limit', '64',
    '--cap-drop', 'ALL',
    '--security-opt', 'no-new-privileges:true',
    '--user', '1000:1000',
    '-i', '-t',
    STUDENT_IMAGE,
    '/bin/bash', '-i',
  ];
  try {
    await execFileAsync('docker', args, { timeout: 10000 });
    const record = {
      sessionId,
      createdAt: Date.now(),
      expiresAt: Date.now() + CONTAINER_TTL_MS,
      labId: String(req.body?.labId || 'linux-l1-fundamentals'),
    };
    activeContainers.set(sessionId, record);
    res.status(201).json({ session: record });
  } catch (err) {
    res.status(500).json({ error: 'Container launch failed.', detail: String(err.message) });
  }
});

app.delete('/sessions/:sessionId', verifyBearer, async (req, res) => {
  const sessionId = String(req.params.sessionId);
  if (!/^drq-[a-f0-9]{16}$/.test(sessionId)) {
    res.status(400).json({ error: 'Invalid container session ID.' });
    return;
  }
  try {
    await execFileAsync('docker', ['rm', '-f', sessionId], { timeout: 5000 });
  } catch {
    // already stopped
  }
  activeContainers.delete(sessionId);
  res.json({ terminated: true, sessionId });
});

setInterval(async () => {
  const now = Date.now();
  for (const [id, rec] of activeContainers.entries()) {
    if (rec.expiresAt <= now) {
      await execFileAsync('docker', ['rm', '-f', id]).catch(() => {});
      activeContainers.delete(id);
    }
  }
}, 60_000).unref();

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  let proc = null;
  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString('utf8'));
    } catch {
      return;
    }
    if (!proc) {
      if (msg.type !== 'auth' || msg.token !== RUNNER_TOKEN || !/^drq-[a-f0-9]{16}$/.test(msg.sessionId || '')) {
        ws.close(4001, 'Unauthorized');
        return;
      }
      proc = spawn('docker', ['exec', '-i', '-u', '1000:1000', msg.sessionId, '/bin/bash', '-i']);
      proc.stdout.on('data', (buf) => ws.send(JSON.stringify({ type: 'output', data: buf.toString('base64') })));
      proc.stderr.on('data', (buf) => ws.send(JSON.stringify({ type: 'output', data: buf.toString('base64') })));
      proc.on('close', (code) => ws.send(JSON.stringify({ type: 'exit', code: code ?? 0 })));
      ws.send(JSON.stringify({ type: 'ready', sessionId: msg.sessionId }));
      return;
    }
    if (msg.type === 'input' && typeof msg.data === 'string' && !proc.stdin.destroyed) {
      proc.stdin.write(msg.data);
    }
  });
  ws.on('close', () => {
    if (proc) proc.kill('SIGTERM');
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`DRAQENOR Cyber Labs Docker Runner listening on port ${PORT}`);
});
