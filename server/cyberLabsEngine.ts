import { execFile, spawn, type ChildProcessWithoutNullStreams } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { promisify } from 'util';
import type {
  LabBackendStatus,
  LabExecutionMode,
  LabSessionSummary,
  LabValidationResult,
  LabWorkspaceFile,
} from '../shared/cyberLabTypes.ts';
import { getServerCyberLab, type ServerCyberLab, type ServerTaskRule } from './cyberLabsCatalog.ts';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_SANDBOX_DIR = path.resolve(
  process.env.CYBERLAB_WORKSPACE_ROOT || path.join(os.tmpdir(), 'draqenor-cyberlabs')
);

const MAX_SESSIONS = Math.max(1, Math.min(100, Number(process.env.MAX_LAB_SESSIONS) || 12));
const MAX_SESSIONS_PER_USER = 3;
const SESSION_TTL_MINUTES = Math.max(
  5,
  Math.min(180, Number(process.env.LAB_SESSION_TTL_MINUTES) || 30)
);
const SESSION_TTL_MS = SESSION_TTL_MINUTES * 60 * 1000;
const MAX_AUDIT_EVENTS = 120;
const MAX_DOWNLOAD_BYTES = 1024 * 1024; // 1 MB per downloaded workspace file

const CANDIDATE_TOOLS = [
  'bash',
  'python3',
  'find',
  'grep',
  'awk',
  'sed',
  'sort',
  'uniq',
  'wc',
  'stat',
  'chmod',
  'sha256sum',
  'openssl',
  'curl',
  'ip',
  'ss',
];

export interface ActiveShellProcess {
  tabId: string;
  proc: ChildProcessWithoutNullStreams;
  closed: boolean;
}

export interface InternalLabSession {
  sessionId: string;
  labId: string;
  labTitle: string;
  ownerUid: string;
  ownerEmail: string;
  mode: LabExecutionMode;
  status: 'active' | 'expired' | 'terminated';
  workspaceDir: string;
  createdAt: number;
  lastActivityAt: number;
  expiresAt: number;
  completedTaskIds: Set<string>;
  pointsEarned: number;
  persistenceMode: 'persistent' | 'ephemeral';
  shells: Map<string, ActiveShellProcess>;
}

export interface CyberLabAuditEvent {
  id: string;
  timestamp: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  sessionId?: string;
  labId?: string;
  details: string;
}

const sessions = new Map<string, InternalLabSession>();
const auditEvents: CyberLabAuditEvent[] = [];

function recordAudit(
  actorUid: string,
  actorEmail: string,
  action: string,
  details: string,
  sessionId?: string,
  labId?: string
): void {
  auditEvents.unshift({
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    actorUid,
    actorEmail,
    action,
    sessionId,
    labId,
    details: details.slice(0, 240),
  });
  if (auditEvents.length > MAX_AUDIT_EVENTS) {
    auditEvents.length = MAX_AUDIT_EVENTS;
  }
}

export function getAuditEvents(): CyberLabAuditEvent[] {
  return [...auditEvents];
}

function getDockerRunnerConfig(): { url: string; token: string } | null {
  const url = (process.env.CYBERLAB_RUNNER_URL || '').trim().replace(/\/+$/, '');
  const token = (process.env.CYBERLAB_RUNNER_TOKEN || '').trim();
  if (!url || !token) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return { url, token };
  } catch {
    return null;
  }
}

async function checkDockerRunnerHealth(): Promise<{ configured: boolean; healthy: boolean }> {
  const cfg = getDockerRunnerConfig();
  if (!cfg) return { configured: false, healthy: false };
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`${cfg.url}/health`, {
      headers: { Authorization: `Bearer ${cfg.token}` },
      signal: controller.signal,
    });
    clearTimeout(timer);
    return { configured: true, healthy: res.ok };
  } catch {
    return { configured: true, healthy: false };
  }
}

let cachedTools: string[] | null = null;
let cachedOsInfo: string | null = null;

async function detectHostCapabilities(): Promise<{
  osInfo: string;
  tools: string[];
  pythonAvailable: boolean;
  bashAvailable: boolean;
}> {
  if (!cachedOsInfo) {
    cachedOsInfo = `${os.type()} ${os.release()} (${os.arch()})`;
  }
  if (!cachedTools) {
    const found: string[] = [];
    for (const tool of CANDIDATE_TOOLS) {
      try {
        await execFileAsync('which', [tool], { timeout: 1500 });
        found.push(tool);
      } catch {
        // tool not present
      }
    }
    cachedTools = found;
  }
  return {
    osInfo: cachedOsInfo,
    tools: cachedTools,
    pythonAvailable: cachedTools.includes('python3'),
    bashAvailable: cachedTools.includes('bash'),
  };
}

function getPtyBridgePath(): string {
  const candidate = path.resolve(__dirname, 'pty_bridge.py');
  if (fs.existsSync(candidate)) return candidate;
  const fallback = path.resolve(__dirname, '..', 'server', 'pty_bridge.py');
  if (fs.existsSync(fallback)) return fallback;
  return path.resolve(process.cwd(), 'server', 'pty_bridge.py');
}

function modeLabelFor(mode: LabExecutionMode): string {
  return mode === 'docker_runner'
    ? 'Docker Container Runner (Ubuntu LTS)'
    : 'Local Isolated Sandbox (Real Linux)';
}

export async function getBackendStatus(): Promise<LabBackendStatus> {
  const [docker, caps] = await Promise.all([
    checkDockerRunnerHealth(),
    detectHostCapabilities(),
  ]);
  const mode: LabExecutionMode =
    docker.configured && docker.healthy ? 'docker_runner' : 'local_sandbox';

  const activeCount = Array.from(sessions.values()).filter((s) => s.status === 'active').length;

  return {
    mode,
    modeLabel: modeLabelFor(mode),
    dockerRunnerConfigured: docker.configured,
    dockerRunnerHealthy: docker.healthy,
    osInfo: caps.osInfo,
    pythonAvailable: caps.pythonAvailable,
    bashAvailable: caps.bashAvailable,
    activeSessions: activeCount,
    maxSessions: MAX_SESSIONS,
    sessionTtlMinutes: SESSION_TTL_MINUTES,
    tools: caps.tools,
    transparencyNotice:
      mode === 'docker_runner'
        ? 'Sessions are orchestrated via the dedicated hardened Docker Container Runner microservice.'
        : 'Docker daemon is not attached to this host. Sessions run real Linux bash/python3 commands inside strictly isolated per-student sandbox directories with stripped environment variables and zero access to host secrets.',
  };
}

function ensureBaseSandboxDir(): void {
  if (!fs.existsSync(BASE_SANDBOX_DIR)) {
    fs.mkdirSync(BASE_SANDBOX_DIR, { recursive: true, mode: 0o700 });
  }
}

/**
 * Resolves a relative path strictly inside a base directory, rejecting absolute paths,
 * path traversal (`..`), and symlinks escaping the root.
 */
export function resolveSafeWorkspacePath(workspaceDir: string, relPath: string): string | null {
  if (typeof relPath !== 'string' || relPath.length === 0 || relPath.length > 300) {
    return null;
  }
  if (relPath.includes('\0') || path.isAbsolute(relPath)) {
    return null;
  }
  const normalizedBase = path.resolve(workspaceDir);
  const candidate = path.resolve(normalizedBase, relPath);
  if (candidate !== normalizedBase && !candidate.startsWith(normalizedBase + path.sep)) {
    return null;
  }
  // Reject symlinks that escape the workspace root
  try {
    if (fs.existsSync(candidate)) {
      const real = fs.realpathSync(candidate);
      const realBase = fs.realpathSync(normalizedBase);
      if (real !== realBase && !real.startsWith(realBase + path.sep)) {
        return null;
      }
    }
  } catch {
    return null;
  }
  return candidate;
}

function seedWorkspace(workspaceDir: string, lab: ServerCyberLab): void {
  fs.mkdirSync(workspaceDir, { recursive: true, mode: 0o700 });
  for (const file of lab.seededFiles) {
    const target = resolveSafeWorkspacePath(workspaceDir, file.relPath);
    if (!target) continue;
    fs.mkdirSync(path.dirname(target), { recursive: true, mode: 0o750 });
    fs.writeFileSync(target, file.content, { encoding: 'utf8', mode: file.mode ?? 0o644 });
    if (file.mode !== undefined) {
      fs.chmodSync(target, file.mode);
    }
  }
}

function wipeDirectoryContents(dir: string): void {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir)) {
    const full = path.join(dir, entry);
    fs.rmSync(full, { recursive: true, force: true });
  }
}

function closeSessionShells(session: InternalLabSession): void {
  for (const shell of session.shells.values()) {
    if (!shell.closed) {
      shell.closed = true;
      try {
        shell.proc.kill('SIGTERM');
      } catch {
        // ignore
      }
    }
  }
  session.shells.clear();
}

export function toSessionSummary(session: InternalLabSession): LabSessionSummary {
  return {
    sessionId: session.sessionId,
    labId: session.labId,
    labTitle: session.labTitle,
    ownerUid: session.ownerUid,
    ownerEmail: session.ownerEmail,
    mode: session.mode,
    modeLabel: modeLabelFor(session.mode),
    status: session.status,
    createdAt: new Date(session.createdAt).toISOString(),
    lastActivityAt: new Date(session.lastActivityAt).toISOString(),
    expiresAt: new Date(session.expiresAt).toISOString(),
    completedTaskIds: Array.from(session.completedTaskIds),
    pointsEarned: session.pointsEarned,
    persistenceMode: session.persistenceMode,
    shellTabsOpen: Array.from(session.shells.values()).filter((s) => !s.closed).length,
  };
}

export async function createLabSession(
  ownerUid: string,
  ownerEmail: string,
  labId: string,
  persistenceMode: 'persistent' | 'ephemeral' = 'persistent'
): Promise<{ ok: true; session: LabSessionSummary } | { ok: false; status: number; error: string }> {
  const lab = getServerCyberLab(labId);
  if (!lab) {
    return { ok: false, status: 404, error: 'Laboratory module not found.' };
  }

  reapExpiredSessions();

  // Reuse existing active session for this user + lab if present
  for (const existing of sessions.values()) {
    if (existing.status === 'active' && existing.ownerUid === ownerUid && existing.labId === labId) {
      existing.lastActivityAt = Date.now();
      existing.expiresAt = Date.now() + SESSION_TTL_MS;
      return { ok: true, session: toSessionSummary(existing) };
    }
  }

  const activeAll = Array.from(sessions.values()).filter((s) => s.status === 'active');
  if (activeAll.length >= MAX_SESSIONS) {
    return {
      ok: false,
      status: 429,
      error: `Sandbox capacity reached (${MAX_SESSIONS} active sessions). Please retry shortly.`,
    };
  }

  const userActive = activeAll.filter((s) => s.ownerUid === ownerUid);
  if (userActive.length >= MAX_SESSIONS_PER_USER) {
    return {
      ok: false,
      status: 429,
      error: `Maximum ${MAX_SESSIONS_PER_USER} concurrent lab sessions per student. Terminate an existing session first.`,
    };
  }

  ensureBaseSandboxDir();
  const sessionId = `lab_${crypto.randomUUID().replace(/-/g, '').slice(0, 20)}`;
  const sessionRoot = path.join(BASE_SANDBOX_DIR, sessionId);
  const workspaceDir = path.join(sessionRoot, 'home', 'analyst');

  try {
    fs.mkdirSync(sessionRoot, { recursive: true, mode: 0o700 });
    seedWorkspace(workspaceDir, lab);
  } catch (err) {
    console.error('Failed to provision cyber lab workspace:', (err as Error).message);
    return { ok: false, status: 500, error: 'Failed to provision isolated lab workspace.' };
  }

  const dockerHealth = await checkDockerRunnerHealth();
  const mode: LabExecutionMode =
    dockerHealth.configured && dockerHealth.healthy ? 'docker_runner' : 'local_sandbox';

  const now = Date.now();
  const internal: InternalLabSession = {
    sessionId,
    labId: lab.id,
    labTitle: lab.title,
    ownerUid,
    ownerEmail,
    mode,
    status: 'active',
    workspaceDir,
    createdAt: now,
    lastActivityAt: now,
    expiresAt: now + SESSION_TTL_MS,
    completedTaskIds: new Set(),
    pointsEarned: 0,
    persistenceMode,
    shells: new Map(),
  };

  sessions.set(sessionId, internal);
  recordAudit(
    ownerUid,
    ownerEmail,
    'lab_session_created',
    `Provisioned ${lab.code} (${modeLabelFor(mode)})`,
    sessionId,
    lab.id
  );
  return { ok: true, session: toSessionSummary(internal) };
}

export function getSession(sessionId: string): InternalLabSession | undefined {
  reapExpiredSessions();
  const s = sessions.get(sessionId);
  if (!s || s.status !== 'active') return undefined;
  return s;
}

export function listUserSessions(ownerUid: string): LabSessionSummary[] {
  reapExpiredSessions();
  return Array.from(sessions.values())
    .filter((s) => s.status === 'active' && s.ownerUid === ownerUid)
    .map(toSessionSummary);
}

export function listAllSessionsAdmin(): LabSessionSummary[] {
  reapExpiredSessions();
  return Array.from(sessions.values())
    .filter((s) => s.status === 'active')
    .sort((a, b) => b.lastActivityAt - a.lastActivityAt)
    .map(toSessionSummary);
}

export function touchSession(session: InternalLabSession): void {
  session.lastActivityAt = Date.now();
  session.expiresAt = Date.now() + SESSION_TTL_MS;
}

export function resetLabSession(
  session: InternalLabSession,
  actorUid: string,
  actorEmail: string
): LabSessionSummary | null {
  const lab = getServerCyberLab(session.labId);
  if (!lab) return null;
  closeSessionShells(session);
  wipeDirectoryContents(session.workspaceDir);
  seedWorkspace(session.workspaceDir, lab);
  session.completedTaskIds.clear();
  session.pointsEarned = 0;
  touchSession(session);
  recordAudit(
    actorUid,
    actorEmail,
    'lab_session_reset',
    `Reset workspace for ${lab.code}`,
    session.sessionId,
    lab.id
  );
  return toSessionSummary(session);
}

export function restartSessionShells(
  session: InternalLabSession,
  actorUid: string,
  actorEmail: string
): LabSessionSummary {
  closeSessionShells(session);
  touchSession(session);
  recordAudit(
    actorUid,
    actorEmail,
    'lab_shell_restarted',
    `Restarted shell processes preserving workspace`,
    session.sessionId,
    session.labId
  );
  return toSessionSummary(session);
}

export function terminateLabSession(
  sessionId: string,
  actorUid: string,
  actorEmail: string,
  reason = 'user_terminated'
): boolean {
  const session = sessions.get(sessionId);
  if (!session) return false;
  closeSessionShells(session);
  session.status = reason === 'expired' ? 'expired' : 'terminated';
  const sessionRoot = path.resolve(session.workspaceDir, '..', '..');
  if (sessionRoot.startsWith(BASE_SANDBOX_DIR + path.sep)) {
    try {
      fs.rmSync(sessionRoot, { recursive: true, force: true });
    } catch {
      // ignore cleanup errors
    }
  }
  sessions.delete(sessionId);
  recordAudit(
    actorUid,
    actorEmail,
    reason === 'expired' ? 'lab_session_expired' : 'lab_session_terminated',
    `Terminated session (${reason})`,
    sessionId,
    session.labId
  );
  return true;
}

export function reapExpiredSessions(): void {
  const now = Date.now();
  for (const session of Array.from(sessions.values())) {
    if (session.expiresAt <= now) {
      terminateLabSession(session.sessionId, 'system', 'system', 'expired');
    }
  }
}

const reaperTimer = setInterval(reapExpiredSessions, 60_000);
reaperTimer.unref();

export function shutdownAllLabSessions(): void {
  for (const id of Array.from(sessions.keys())) {
    terminateLabSession(id, 'system', 'system', 'server_shutdown');
  }
}

export function spawnShellForSession(
  session: InternalLabSession,
  tabId: string,
  cols: number,
  rows: number,
  onOutput: (base64Data: string) => void,
  onExit: (exitCode: number) => void
): ActiveShellProcess {
  // Replace existing tab shell if reattaching
  const prev = session.shells.get(tabId);
  if (prev && !prev.closed) {
    prev.closed = true;
    try {
      prev.proc.kill('SIGTERM');
    } catch {
      // ignore
    }
  }

  const bridgePath = getPtyBridgePath();
  const proc = spawn('python3', ['-u', bridgePath, session.workspaceDir, String(cols), String(rows)], {
    stdio: ['pipe', 'pipe', 'pipe'],
    env: {
      PATH: '/usr/local/bin:/usr/bin:/bin',
      LANG: 'C.UTF-8',
      PYTHONUNBUFFERED: '1',
    },
  });

  const handle: ActiveShellProcess = {
    tabId,
    proc,
    closed: false,
  };
  session.shells.set(tabId, handle);
  touchSession(session);

  let stdoutBuf = '';
  proc.stdout.on('data', (chunk: Buffer) => {
    stdoutBuf += chunk.toString('utf8');
    let idx: number;
    while ((idx = stdoutBuf.indexOf('\n')) !== -1) {
      const line = stdoutBuf.slice(0, idx).trim();
      stdoutBuf = stdoutBuf.slice(idx + 1);
      if (!line) continue;
      try {
        const frame = JSON.parse(line) as { t?: string; d?: string; c?: number };
        if (frame.t === 'o' && typeof frame.d === 'string') {
          onOutput(frame.d);
        } else if (frame.t === 'e') {
          handle.closed = true;
          onExit(typeof frame.c === 'number' ? frame.c : 0);
        }
      } catch {
        // ignore malformed frame
      }
    }
  });

  proc.on('close', (code) => {
    if (!handle.closed) {
      handle.closed = true;
      session.shells.delete(tabId);
      onExit(code ?? 0);
    }
  });

  proc.on('error', () => {
    if (!handle.closed) {
      handle.closed = true;
      session.shells.delete(tabId);
      onExit(1);
    }
  });

  return handle;
}

export function writeShellInput(shell: ActiveShellProcess, data: string): void {
  if (shell.closed || shell.proc.stdin.destroyed) return;
  const payload = JSON.stringify({ t: 'i', d: Buffer.from(data, 'utf8').toString('base64') }) + '\n';
  shell.proc.stdin.write(payload);
}

export function resizeShell(shell: ActiveShellProcess, cols: number, rows: number): void {
  if (shell.closed || shell.proc.stdin.destroyed) return;
  const safeCols = Math.max(20, Math.min(400, Math.floor(cols) || 100));
  const safeRows = Math.max(10, Math.min(200, Math.floor(rows) || 28));
  const payload = JSON.stringify({ t: 'r', c: safeCols, l: safeRows }) + '\n';
  shell.proc.stdin.write(payload);
}

export function listWorkspaceFiles(session: InternalLabSession): LabWorkspaceFile[] {
  const results: LabWorkspaceFile[] = [];
  const root = path.resolve(session.workspaceDir);
  if (!fs.existsSync(root)) return results;

  const walk = (dir: string, depth: number) => {
    if (depth > 5 || results.length >= 120) return;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (results.length >= 120) break;
      const full = path.join(dir, entry.name);
      if (entry.isSymbolicLink()) continue;
      let stat: fs.Stats;
      try {
        stat = fs.lstatSync(full);
      } catch {
        continue;
      }
      const rel = path.relative(root, full).split(path.sep).join('/');
      results.push({
        path: rel,
        sizeBytes: stat.isDirectory() ? 0 : stat.size,
        modeOctal: (stat.mode & 0o777).toString(8).padStart(3, '0'),
        isDirectory: stat.isDirectory(),
        modifiedAt: stat.mtime.toISOString(),
      });
      if (stat.isDirectory()) {
        walk(full, depth + 1);
      }
    }
  };

  walk(root, 0);
  return results.sort((a, b) => a.path.localeCompare(b.path));
}

export function readWorkspaceFileForDownload(
  session: InternalLabSession,
  relPath: string
): { ok: true; fileName: string; content: Buffer } | { ok: false; status: number; error: string } {
  const target = resolveSafeWorkspacePath(session.workspaceDir, relPath);
  if (!target) {
    return { ok: false, status: 400, error: 'Invalid file path.' };
  }
  if (!fs.existsSync(target)) {
    return { ok: false, status: 404, error: 'File not found in workspace.' };
  }
  const stat = fs.lstatSync(target);
  if (stat.isSymbolicLink() || stat.isDirectory()) {
    return { ok: false, status: 400, error: 'Only regular files can be downloaded.' };
  }
  if (stat.size > MAX_DOWNLOAD_BYTES) {
    return { ok: false, status: 413, error: 'File exceeds 1 MB download limit.' };
  }
  return {
    ok: true,
    fileName: path.basename(target).replace(/[^a-zA-Z0-9._-]/g, '_'),
    content: fs.readFileSync(target),
  };
}

function compileRuleRegex(pattern: string): RegExp {
  let flags = '';
  let source = pattern;
  const inlineMatch = /^\(\?([imsu]+)\)/.exec(source);
  if (inlineMatch) {
    flags = inlineMatch[1];
    source = source.slice(inlineMatch[0].length);
  }
  return new RegExp(source, flags);
}

function timingSafeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function evaluateRule(
  session: InternalLabSession,
  rule: ServerTaskRule,
  submittedAnswer?: string
): Promise<{ passed: boolean; message: string }> {
  if (rule.type === 'dir_exists') {
    const target = resolveSafeWorkspacePath(session.workspaceDir, rule.relPath);
    if (!target || !fs.existsSync(target)) {
      return { passed: false, message: rule.failHint };
    }
    const stat = fs.lstatSync(target);
    if (!stat.isDirectory() || stat.isSymbolicLink()) {
      return { passed: false, message: rule.failHint };
    }
    return { passed: true, message: `Verified directory ~/${rule.relPath}.` };
  }

  if (rule.type === 'file_exists') {
    const target = resolveSafeWorkspacePath(session.workspaceDir, rule.relPath);
    if (!target || !fs.existsSync(target)) {
      return { passed: false, message: rule.failHint };
    }
    const stat = fs.lstatSync(target);
    if (!stat.isFile() || stat.isSymbolicLink()) {
      return { passed: false, message: rule.failHint };
    }
    if (rule.minBytes !== undefined && stat.size < rule.minBytes) {
      return { passed: false, message: rule.failHint };
    }
    if (rule.maxBytes !== undefined && stat.size > rule.maxBytes) {
      return { passed: false, message: rule.failHint };
    }
    const text = fs.readFileSync(target, 'utf8').slice(0, 256 * 1024);
    for (const needle of rule.mustContain || []) {
      if (!text.includes(needle)) {
        return { passed: false, message: rule.failHint };
      }
    }
    for (const pattern of rule.mustMatchRegex || []) {
      if (!compileRuleRegex(pattern).test(text)) {
        return { passed: false, message: rule.failHint };
      }
    }
    for (const pattern of rule.mustNotMatchRegex || []) {
      if (compileRuleRegex(pattern).test(text)) {
        return { passed: false, message: rule.failHint };
      }
    }
    return { passed: true, message: `Verified file ~/${rule.relPath}.` };
  }

  if (rule.type === 'file_mode') {
    const target = resolveSafeWorkspacePath(session.workspaceDir, rule.relPath);
    if (!target || !fs.existsSync(target)) {
      return { passed: false, message: rule.failHint };
    }
    const stat = fs.lstatSync(target);
    if (stat.isSymbolicLink()) {
      return { passed: false, message: rule.failHint };
    }
    const perms = stat.mode & 0o777;
    const octalStr = perms.toString(8).padStart(3, '0');
    if (rule.exactOctal && !rule.exactOctal.includes(octalStr)) {
      return { passed: false, message: `${rule.failHint} (current mode: ${octalStr})` };
    }
    if (rule.disallowGroupOrWorldBits && (perms & 0o077) !== 0) {
      return { passed: false, message: `${rule.failHint} (current mode: ${octalStr})` };
    }
    if (rule.disallowWorldWrite && (perms & 0o002) !== 0) {
      return { passed: false, message: `${rule.failHint} (current mode: ${octalStr})` };
    }
    if (rule.mustBeExecutable && (perms & 0o100) === 0) {
      return { passed: false, message: `${rule.failHint} (current mode: ${octalStr})` };
    }
    return { passed: true, message: `Verified permissions ${octalStr} on ~/${rule.relPath}.` };
  }

  if (rule.type === 'exec_output') {
    const target = resolveSafeWorkspacePath(session.workspaceDir, rule.commandRelPath);
    if (!target || !fs.existsSync(target)) {
      return { passed: false, message: rule.failHint };
    }
    const stat = fs.lstatSync(target);
    if (!stat.isFile() || stat.isSymbolicLink()) {
      return { passed: false, message: rule.failHint };
    }
    const safeArgs: string[] = [];
    for (const arg of rule.args || []) {
      const resolvedArg = resolveSafeWorkspacePath(session.workspaceDir, arg);
      if (!resolvedArg) {
        return { passed: false, message: 'Validation configuration error.' };
      }
      safeArgs.push(resolvedArg);
    }
    try {
      const bin = rule.runner === 'python3' ? 'python3' : 'bash';
      const { stdout, stderr } = await execFileAsync(bin, [target, ...safeArgs], {
        cwd: session.workspaceDir,
        timeout: 4000,
        maxBuffer: 128 * 1024,
        env: {
          HOME: session.workspaceDir,
          PATH: '/usr/local/bin:/usr/bin:/bin',
          LANG: 'C.UTF-8',
          DRAQENOR_SANDBOX: '1',
        },
      });
      const combined = `${stdout}\n${stderr}`;
      for (const expected of rule.expectedContains) {
        if (!combined.includes(expected)) {
          return { passed: false, message: rule.failHint };
        }
      }
      return { passed: true, message: `Script output verified against live workspace.` };
    } catch {
      return { passed: false, message: rule.failHint };
    }
  }

  if (rule.type === 'answer_sha256') {
    if (!submittedAnswer || !submittedAnswer.trim()) {
      return { passed: false, message: 'Enter your answer from the lab before validating.' };
    }
    const normalized = rule.caseSensitive
      ? submittedAnswer.trim()
      : submittedAnswer.trim().toLowerCase();
    const candidateHash = crypto.createHash('sha256').update(normalized).digest('hex');
    const matched = rule.acceptedHashes.some((h) => timingSafeHexEqual(candidateHash, h));
    if (!matched) {
      return { passed: false, message: rule.failHint };
    }
    return { passed: true, message: 'Answer verified against server challenge digest.' };
  }

  return { passed: false, message: 'Unknown validation check.' };
}

export async function validateLabTask(
  session: InternalLabSession,
  taskId: string,
  submittedAnswer?: string
): Promise<{ ok: true; result: LabValidationResult } | { ok: false; status: number; error: string }> {
  const lab = getServerCyberLab(session.labId);
  if (!lab) {
    return { ok: false, status: 404, error: 'Laboratory definition not found.' };
  }
  const task = lab.tasks.find((t) => t.id === taskId);
  if (!task) {
    return { ok: false, status: 404, error: 'Task not found in this lab.' };
  }

  touchSession(session);

  let passed = true;
  let lastMessage = 'Task verified.';
  for (const rule of task.rules) {
    const check = await evaluateRule(session, rule, submittedAnswer);
    if (!check.passed) {
      passed = false;
      lastMessage = check.message;
      break;
    }
    lastMessage = check.message;
  }

  let pointsAwarded = 0;
  if (passed && !session.completedTaskIds.has(task.id)) {
    session.completedTaskIds.add(task.id);
    session.pointsEarned += task.points;
    pointsAwarded = task.points;
    recordAudit(
      session.ownerUid,
      session.ownerEmail,
      'lab_task_completed',
      `Completed ${lab.code}/${task.id} (+${task.points} pts)`,
      session.sessionId,
      lab.id
    );
  }

  return {
    ok: true,
    result: {
      taskId: task.id,
      passed,
      message: lastMessage,
      pointsAwarded,
      completedTaskIds: Array.from(session.completedTaskIds),
      pointsEarned: session.pointsEarned,
      totalTasks: lab.tasks.length,
      allCompleted: session.completedTaskIds.size >= lab.tasks.length,
      checkedAt: new Date().toISOString(),
    },
  };
}
