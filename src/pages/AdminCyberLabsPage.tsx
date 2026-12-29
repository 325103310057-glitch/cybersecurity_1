import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cpu, RefreshCw, Shield, Terminal, Trash2 } from 'lucide-react';
import {
  adminTerminateLabSession,
  fetchAdminCyberLabsHealth,
  type AdminCyberLabsHealthResponse,
} from '../services/cyberLabsApi';

export function AdminCyberLabsPage() {
  const [data, setData] = useState<AdminCyberLabsHealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAdminCyberLabsHealth();
      setData(res);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleTerminate = async (sessionId: string) => {
    setBusyId(sessionId);
    try {
      await adminTerminateLabSession(sessionId);
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8 text-[#F2F6F9]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#8BC7D8]">
            Infrastructure Control
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight">
            Cyber Labs Monitor
          </h1>
          <p className="text-xs text-[#A9B8C5]">
            Live oversight of isolated student workspaces, sandbox capacity, execution backend mode, and audit events.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#2A3946] bg-[#121B25] text-xs text-[#F2F6F9] hover:border-[#8BC7D8] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <Link
            to="/cyber-labs"
            className="px-3.5 py-2 bg-[#8BC7D8] text-[#080C12] text-xs font-semibold hover:bg-[#A6D7E5]"
          >
            Open Student Labs
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-4 border border-[#D97979]/50 bg-[#121B25] text-xs text-[#D97979]">
          {error}
        </div>
      )}

      {data && (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#2A3946] bg-[#121B25]">
            <div className="p-5 border-r border-b border-[#2A3946]">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A9B8C5]">
                Backend Mode
              </p>
              <p className="text-sm font-medium text-[#8BC7D8] mt-2">
                {data.status.mode === 'docker_runner'
                  ? 'Docker Runner (Ubuntu)'
                  : 'Local Isolated Sandbox'}
              </p>
            </div>
            <div className="p-5 border-r border-b border-[#2A3946]">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A9B8C5]">
                Active Sessions
              </p>
              <p className="font-display text-3xl font-medium tabular-nums mt-1">
                {data.activeSessions.length} / {data.status.maxSessions}
              </p>
            </div>
            <div className="p-5 border-r border-b border-[#2A3946]">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A9B8C5]">
                Docker Runner Attached
              </p>
              <p
                className={`text-sm font-medium mt-2 ${
                  data.status.dockerRunnerHealthy ? 'text-[#64B99A]' : 'text-[#D6A75D]'
                }`}
              >
                {data.status.dockerRunnerHealthy
                  ? 'Healthy'
                  : data.status.dockerRunnerConfigured
                  ? 'Configured (Unreachable)'
                  : 'Not Attached (Local Mode)'}
              </p>
            </div>
            <div className="p-5 border-r border-b border-[#2A3946]">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A9B8C5]">
                Session Idle TTL
              </p>
              <p className="font-display text-3xl font-medium tabular-nums mt-1">
                {data.status.sessionTtlMinutes}m
              </p>
            </div>
          </div>

          {/* Host Capabilities */}
          <div className="border border-[#2A3946] bg-[#121B25] p-5 space-y-3">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#8BC7D8]">
              <Cpu className="w-3.5 h-3.5" />
              <span>Detected Sandbox Environment &amp; Utilities</span>
            </div>
            <p className="text-xs text-[#C5D1DA]">{data.status.osInfo}</p>
            <p className="text-xs text-[#A9B8C5] leading-relaxed">
              {data.status.transparencyNotice}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {data.status.tools.map((tool) => (
                <span
                  key={tool}
                  className="px-2 py-0.5 font-mono text-[10px] border border-[#2A3946] bg-[#080C12] text-[#8BC7D8]"
                >
                  {tool}
                </span>
              ))}
            </div>
          </div>

          {/* Active Sessions Table */}
          <section className="border border-[#2A3946] bg-[#121B25]">
            <div className="px-5 py-4 border-b border-[#2A3946] flex items-center justify-between">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#8BC7D8]">
                <Terminal className="w-3.5 h-3.5" />
                <span>Active Student Workspaces ({data.activeSessions.length})</span>
              </div>
            </div>
            {data.activeSessions.length === 0 ? (
              <p className="p-6 text-xs text-[#A9B8C5]">
                No active student lab sessions are currently running.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#0C131C] border-b border-[#2A3946] font-mono text-[10px] uppercase tracking-[0.14em] text-[#A9B8C5]">
                    <tr>
                      <th className="px-4 py-3">Session ID</th>
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">Lab Module</th>
                      <th className="px-4 py-3">Progress</th>
                      <th className="px-4 py-3">Tabs</th>
                      <th className="px-4 py-3">Expires</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#2A3946]/70">
                    {data.activeSessions.map((sess) => (
                      <tr key={sess.sessionId} className="hover:bg-[#18212B]">
                        <td className="px-4 py-3 font-mono text-[#8BC7D8]">{sess.sessionId}</td>
                        <td className="px-4 py-3 text-[#F2F6F9]">{sess.ownerEmail}</td>
                        <td className="px-4 py-3 text-[#C5D1DA]">{sess.labTitle}</td>
                        <td className="px-4 py-3 font-mono tabular-nums text-[#64B99A]">
                          {sess.completedTaskIds.length} verified ({sess.pointsEarned} pts)
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums">{sess.shellTabsOpen}</td>
                        <td className="px-4 py-3 font-mono text-[#A9B8C5]">
                          {new Date(sess.expiresAt).toLocaleTimeString()}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            disabled={busyId === sess.sessionId}
                            onClick={() => void handleTerminate(sess.sessionId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#D97979]/40 text-[#D97979] hover:bg-[#D97979]/10 text-[11px] cursor-pointer disabled:opacity-45"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Terminate</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Recent Cyber Labs Audit Events */}
          <section className="border border-[#2A3946] bg-[#121B25]">
            <div className="px-5 py-4 border-b border-[#2A3946] flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#8BC7D8]">
              <Shield className="w-3.5 h-3.5" />
              <span>Recent Lab Audit Events</span>
            </div>
            {data.auditEvents.length === 0 ? (
              <p className="p-6 text-xs text-[#A9B8C5]">No lab events recorded yet since server start.</p>
            ) : (
              <div className="divide-y divide-[#2A3946]/60 max-h-80 overflow-y-auto">
                {data.auditEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5">
                      <span className="font-mono text-[#8BC7D8]">{ev.action}</span>
                      <span className="text-[#A9B8C5] ml-2">{ev.details}</span>
                    </div>
                    <div className="font-mono text-[10px] text-[#A9B8C5]">
                      {ev.actorEmail} • {new Date(ev.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
