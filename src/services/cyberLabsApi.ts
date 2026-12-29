import { getAuthBearerHeader } from '../lib/firebase';
import type {
  LabBackendStatus,
  LabSessionSummary,
  LabValidationResult,
  LabWorkspaceFile,
  PublicCyberLab,
} from '../../shared/cyberLabTypes';

export interface AdminCyberLabsHealthResponse {
  status: LabBackendStatus;
  activeSessions: LabSessionSummary[];
  auditEvents: Array<{
    id: string;
    timestamp: string;
    actorUid: string;
    actorEmail: string;
    action: string;
    sessionId?: string;
    labId?: string;
    details: string;
  }>;
}

async function parseError(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    return data?.error || fallback;
  } catch {
    return fallback;
  }
}

export async function fetchCyberLabsStatus(): Promise<LabBackendStatus> {
  const res = await fetch('/api/cyberlabs/status');
  if (!res.ok) throw new Error(await parseError(res, 'Unable to load runtime status.'));
  return (await res.json()) as LabBackendStatus;
}

export async function fetchCyberLabsCatalog(): Promise<PublicCyberLab[]> {
  const res = await fetch('/api/cyberlabs/catalog');
  if (!res.ok) throw new Error(await parseError(res, 'Unable to load laboratory catalog.'));
  const data = (await res.json()) as { labs: PublicCyberLab[] };
  return data.labs || [];
}

export async function fetchMyLabSessions(): Promise<LabSessionSummary[]> {
  const headers = await getAuthBearerHeader();
  const res = await fetch('/api/cyberlabs/sessions', { headers });
  if (!res.ok) throw new Error(await parseError(res, 'Unable to fetch active lab sessions.'));
  const data = (await res.json()) as { sessions: LabSessionSummary[] };
  return data.sessions || [];
}

export async function launchLabSession(
  labId: string,
  persistenceMode: 'persistent' | 'ephemeral' = 'persistent'
): Promise<LabSessionSummary> {
  const headers = await getAuthBearerHeader();
  const res = await fetch('/api/cyberlabs/sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ labId, persistenceMode }),
  });
  if (!res.ok) throw new Error(await parseError(res, 'Unable to launch laboratory sandbox.'));
  const data = (await res.json()) as { session: LabSessionSummary };
  return data.session;
}

export async function validateLabTaskApi(
  sessionId: string,
  taskId: string,
  answer?: string
): Promise<LabValidationResult> {
  const headers = await getAuthBearerHeader();
  const res = await fetch(
    `/api/cyberlabs/sessions/${encodeURIComponent(sessionId)}/validate/${encodeURIComponent(taskId)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(answer !== undefined ? { answer } : {}),
    }
  );
  if (!res.ok) throw new Error(await parseError(res, 'Validation request failed.'));
  const data = (await res.json()) as { result: LabValidationResult };
  return data.result;
}

export async function resetLabSessionApi(sessionId: string): Promise<LabSessionSummary> {
  const headers = await getAuthBearerHeader();
  const res = await fetch(`/api/cyberlabs/sessions/${encodeURIComponent(sessionId)}/reset`, {
    method: 'POST',
    headers,
  });
  if (!res.ok) throw new Error(await parseError(res, 'Unable to reset workspace.'));
  const data = (await res.json()) as { session: LabSessionSummary };
  return data.session;
}

export async function restartLabShellApi(sessionId: string): Promise<LabSessionSummary> {
  const headers = await getAuthBearerHeader();
  const res = await fetch(`/api/cyberlabs/sessions/${encodeURIComponent(sessionId)}/restart`, {
    method: 'POST',
    headers,
  });
  if (!res.ok) throw new Error(await parseError(res, 'Unable to restart shell.'));
  const data = (await res.json()) as { session: LabSessionSummary };
  return data.session;
}

export async function terminateLabSessionApi(sessionId: string): Promise<void> {
  const headers = await getAuthBearerHeader();
  const res = await fetch(`/api/cyberlabs/sessions/${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
    headers,
  });
  if (!res.ok) throw new Error(await parseError(res, 'Unable to terminate lab session.'));
}

export async function fetchWorkspaceFilesApi(sessionId: string): Promise<LabWorkspaceFile[]> {
  const headers = await getAuthBearerHeader();
  const res = await fetch(`/api/cyberlabs/sessions/${encodeURIComponent(sessionId)}/files`, {
    headers,
  });
  if (!res.ok) throw new Error(await parseError(res, 'Unable to list workspace files.'));
  const data = (await res.json()) as { files: LabWorkspaceFile[] };
  return data.files || [];
}

export async function downloadWorkspaceFileApi(
  sessionId: string,
  relPath: string
): Promise<void> {
  const headers = await getAuthBearerHeader();
  const res = await fetch(
    `/api/cyberlabs/sessions/${encodeURIComponent(sessionId)}/files/download?path=${encodeURIComponent(relPath)}`,
    { headers }
  );
  if (!res.ok) throw new Error(await parseError(res, 'Unable to download workspace file.'));
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = relPath.split('/').pop() || 'artifact';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export async function fetchAdminCyberLabsHealth(): Promise<AdminCyberLabsHealthResponse> {
  const headers = await getAuthBearerHeader();
  const res = await fetch('/api/admin/cyberlabs/health', { headers });
  if (!res.ok) throw new Error(await parseError(res, 'Administrator authorization required.'));
  return (await res.json()) as AdminCyberLabsHealthResponse;
}

export async function adminTerminateLabSession(sessionId: string): Promise<void> {
  const headers = await getAuthBearerHeader();
  const res = await fetch(`/api/admin/cyberlabs/sessions/${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
    headers,
  });
  if (!res.ok) throw new Error(await parseError(res, 'Unable to terminate session.'));
}
