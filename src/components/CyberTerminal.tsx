import { useCallback, useEffect, useRef, useState } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebLinksAddon } from '@xterm/addon-web-links';
import '@xterm/xterm/css/xterm.css';
import {
  Copy,
  Download,
  FolderOpen,
  Maximize2,
  Minimize2,
  Plus,
  RefreshCw,
  RotateCcw,
  Terminal as TerminalIcon,
  Trash2,
  X,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import {
  downloadWorkspaceFileApi,
  fetchWorkspaceFilesApi,
} from '../services/cyberLabsApi';
import type { LabExecutionMode, LabWorkspaceFile } from '../../shared/cyberLabTypes';

interface CyberTerminalProps {
  sessionId: string;
  mode: LabExecutionMode;
  modeLabel: string;
  expiresAt: string;
  commandToSend?: { seq: number; text: string } | null;
  onRestartShell: () => Promise<void>;
  onResetWorkspace: () => Promise<void>;
  onWorkspaceMutated?: () => void;
}

interface TabItem {
  id: string;
  label: string;
}

function decodeBase64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function formatRemaining(expiresAtIso: string): string {
  const diffSec = Math.max(0, Math.floor((new Date(expiresAtIso).getTime() - Date.now()) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function CyberTerminal({
  sessionId,
  mode,
  modeLabel,
  expiresAt,
  commandToSend,
  onRestartShell,
  onResetWorkspace,
  onWorkspaceMutated,
}: CyberTerminalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const termRef = useRef<Terminal | null>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const [tabs, setTabs] = useState<TabItem[]>([{ id: 'tab-1', label: 'shell-1' }]);
  const [activeTabId, setActiveTabId] = useState('tab-1');
  const [connState, setConnState] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>(
    'connecting'
  );
  const [connMessage, setConnMessage] = useState('');
  const [fullscreen, setFullscreen] = useState(false);
  const [remaining, setRemaining] = useState(() => formatRemaining(expiresAt));
  const [filesOpen, setFilesOpen] = useState(false);
  const [files, setFiles] = useState<LabWorkspaceFile[]>([]);
  const [filesLoading, setFilesLoading] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [reconnectNonce, setReconnectNonce] = useState(0);
  const [activeModeLabel, setActiveModeLabel] = useState(modeLabel);
  const [copiedNotice, setCopiedNotice] = useState(false);

  useEffect(() => {
    setActiveModeLabel(modeLabel);
  }, [modeLabel]);

  useEffect(() => {
    const timer = setInterval(() => {
      setRemaining(formatRemaining(expiresAt));
    }, 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  const loadFiles = useCallback(async () => {
    setFilesLoading(true);
    try {
      const list = await fetchWorkspaceFilesApi(sessionId);
      setFiles(list);
    } catch {
      setFiles([]);
    } finally {
      setFilesLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    if (filesOpen) void loadFiles();
  }, [filesOpen, loadFiles]);

  // Mount real xterm.js terminal and connect WebSocket PTY stream for active tab
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;

    const isNarrow = window.innerWidth < 480;
    const term = new Terminal({
      cursorBlink: true,
      cursorStyle: 'block',
      fontFamily: '"IBM Plex Mono", ui-monospace, SFMono-Regular, monospace',
      fontSize: isNarrow ? 11.5 : 13.5,
      lineHeight: 1.32,
      scrollback: 3000,
      theme: {
        background: '#080C12',
        foreground: '#F2F6F9',
        cursor: '#8BC7D8',
        cursorAccent: '#080C12',
        selectionBackground: 'rgba(139, 199, 216, 0.28)',
        black: '#121B25',
        red: '#D97979',
        green: '#64B99A',
        yellow: '#D6A75D',
        blue: '#477F9B',
        magenta: '#A9BAC7',
        cyan: '#8BC7D8',
        white: '#F2F6F9',
        brightBlack: '#586B79',
        brightRed: '#E69494',
        brightGreen: '#7ECBB0',
        brightYellow: '#E2BC7D',
        brightBlue: '#6CA1BB',
        brightMagenta: '#C5D1DA',
        brightCyan: '#A6D7E5',
        brightWhite: '#FAFCFD',
      },
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.loadAddon(new WebLinksAddon());
    term.open(container);
    fitAddon.fit();

    termRef.current = term;
    fitRef.current = fitAddon;

    term.writeln(
      '\x1b[38;2;139;199;216mDRAQENOR CYBER LABS\x1b[0m \x1b[38;2;169;184;197m// Establishing authenticated PTY session...\x1b[0m'
    );

    const connectWs = async () => {
      setConnState('connecting');
      setConnMessage('');
      let idToken = '';
      try {
        idToken = (await auth.currentUser?.getIdToken()) || '';
      } catch {
        // handled below
      }
      if (!idToken || cancelled) {
        if (!cancelled) {
          setConnState('error');
          setConnMessage('Authentication token unavailable. Please sign in again.');
          term.writeln('\r\n\x1b[31m[ERR] Sign in required to attach terminal.\x1b[0m');
        }
        return;
      }

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws/cyberlabs`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (cancelled) {
          ws.close();
          return;
        }
        ws.send(
          JSON.stringify({
            type: 'auth',
            token: idToken,
            sessionId,
            tabId: activeTabId,
            cols: term.cols || 100,
            rows: term.rows || 28,
          })
        );
      };

      ws.onmessage = (event) => {
        if (cancelled) return;
        let msg: {
          type?: string;
          data?: string;
          message?: string;
          modeLabel?: string;
          code?: number;
        };
        try {
          msg = JSON.parse(String(event.data));
        } catch {
          return;
        }
        if (msg.type === 'ready') {
          setConnState('connected');
          if (msg.modeLabel) setActiveModeLabel(msg.modeLabel);
          term.clear();
          term.writeln(
            `\x1b[38;2;139;199;216m╔══════════════════════════════════════════════════════════╗\x1b[0m`
          );
          term.writeln(
            `\x1b[38;2;139;199;216m║\x1b[0m  \x1b[1;37mDRAQENOR CYBER LABS\x1b[0m  \x1b[38;2;169;184;197m•  ${(msg.modeLabel || modeLabel).slice(0, 32).padEnd(32)}\x1b[0m \x1b[38;2;139;199;216m║\x1b[0m`
          );
          term.writeln(
            `\x1b[38;2;139;199;216m╚══════════════════════════════════════════════════════════╝\x1b[0m`
          );
          term.writeln(
            `\x1b[38;2;169;184;197mType \x1b[38;2;139;199;216mls -la\x1b[38;2;169;184;197m or \x1b[38;2;139;199;216mcat README.txt\x1b[38;2;169;184;197m to begin.\x1b[0m\r\n`
          );
          term.focus();
        } else if (msg.type === 'output' && typeof msg.data === 'string') {
          term.write(decodeBase64ToBytes(msg.data));
        } else if (msg.type === 'error') {
          setConnState('error');
          setConnMessage(msg.message || 'Terminal connection rejected.');
          term.writeln(`\r\n\x1b[31m[ERR] ${msg.message || 'Connection error'}\x1b[0m`);
        } else if (msg.type === 'exit') {
          setConnState('disconnected');
          term.writeln(`\r\n\x1b[33m[Shell exited with code ${msg.code ?? 0}. Click Restart Shell to reconnect.]\x1b[0m`);
        }
      };

      ws.onclose = () => {
        if (!cancelled) {
          setConnState((prev) => (prev === 'error' ? prev : 'disconnected'));
        }
      };

      ws.onerror = () => {
        if (!cancelled) {
          setConnState('error');
          setConnMessage('WebSocket link interrupted.');
        }
      };
    };

    void connectWs();

    const dataDisposable = term.onData((data) => {
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'input', data }));
      }
    });

    const resizeObserver = new ResizeObserver(() => {
      try {
        fitAddon.fit();
        const ws = wsRef.current;
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'resize', cols: term.cols, rows: term.rows }));
        }
      } catch {
        // ignore transient resize errors
      }
    });
    resizeObserver.observe(container);

    return () => {
      cancelled = true;
      dataDisposable.dispose();
      resizeObserver.disconnect();
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          // ignore
        }
        wsRef.current = null;
      }
      term.dispose();
      termRef.current = null;
      fitRef.current = null;
    };
  }, [sessionId, activeTabId, reconnectNonce, modeLabel]);

  // Allow Lab Guide "Run in Terminal" snippets to inject directly into active shell
  useEffect(() => {
    if (!commandToSend?.text) return;
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'input', data: `${commandToSend.text}\r` }));
      termRef.current?.focus();
    }
  }, [commandToSend]);

  const handleAddTab = () => {
    if (tabs.length >= 3) return;
    const nextIdx = tabs.length + 1;
    const newId = `tab-${Date.now().toString(36)}`;
    setTabs((prev) => [...prev, { id: newId, label: `shell-${nextIdx}` }]);
    setActiveTabId(newId);
  };

  const handleCloseTab = (id: string) => {
    if (tabs.length <= 1) return;
    const remainingTabs = tabs.filter((t) => t.id !== id);
    setTabs(remainingTabs);
    if (activeTabId === id) {
      setActiveTabId(remainingTabs[0].id);
    }
  };

  const handleCopySelection = () => {
    const sel = termRef.current?.getSelection() || '';
    if (!sel) return;
    void navigator.clipboard.writeText(sel);
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 1500);
  };

  const handleRestart = async () => {
    setBusyAction(true);
    try {
      await onRestartShell();
      setReconnectNonce((n) => n + 1);
    } finally {
      setBusyAction(false);
    }
  };

  const handleReset = async () => {
    setBusyAction(true);
    try {
      await onResetWorkspace();
      onWorkspaceMutated?.();
      setReconnectNonce((n) => n + 1);
      if (filesOpen) void loadFiles();
    } finally {
      setBusyAction(false);
    }
  };

  const stateDotColor =
    connState === 'connected'
      ? 'bg-[#64B99A]'
      : connState === 'connecting'
      ? 'bg-[#D6A75D]'
      : 'bg-[#D97979]';

  return (
    <div
      className={`flex flex-col bg-[#080C12] border border-[#2A3946] ${
        fullscreen ? 'fixed inset-0 z-50 border-0 pt-safe pb-safe pl-safe pr-safe' : 'h-full min-h-[380px] sm:min-h-[460px]'
      }`}
    >
      {/* Terminal Tab & Status Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#121B25] border-b border-[#2A3946]">
        <div className="flex items-center gap-1 min-w-0">
          {tabs.map((tab) => {
            const active = tab.id === activeTabId;
            return (
              <div
                key={tab.id}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono border cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#080C12] border-[#8BC7D8]/50 text-[#F2F6F9]'
                    : 'bg-transparent border-transparent text-[#A9B8C5] hover:text-[#F2F6F9] hover:bg-[#18212B]'
                }`}
                onClick={() => setActiveTabId(tab.id)}
              >
                <TerminalIcon className="w-3 h-3 text-[#8BC7D8]" />
                <span>{tab.label}</span>
                {tabs.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Close ${tab.label}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCloseTab(tab.id);
                    }}
                    className="text-[#586B79] hover:text-[#D97979] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
          {tabs.length < 3 && (
            <button
              type="button"
              onClick={handleAddTab}
              title="New terminal tab (shared workspace)"
              className="p-1 text-[#A9B8C5] hover:text-[#8BC7D8] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 text-[10px] font-mono">
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 border border-[#2A3946] text-[#A9B8C5]">
            <span className={`w-1.5 h-1.5 ${stateDotColor}`} />
            {connState === 'connected'
              ? 'LIVE'
              : connState === 'connecting'
              ? 'CONNECTING'
              : 'OFFLINE'}
          </span>
          <span
            className={`hidden xl:inline-flex px-2 py-0.5 border ${
              mode === 'docker_runner'
                ? 'border-[#64B99A]/40 text-[#64B99A]'
                : 'border-[#8BC7D8]/35 text-[#8BC7D8]'
            }`}
            title={activeModeLabel}
          >
            {mode === 'docker_runner' ? 'Docker Runner' : 'Real Linux Sandbox'}
          </span>
          <span className="px-2 py-0.5 border border-[#2A3946] text-[#C5D1DA] tabular-nums">
            TTL {remaining}
          </span>
        </div>
      </div>

      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-[#0C131C] border-b border-[#2A3946]/70 text-[11px]">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilesOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 border transition-colors cursor-pointer ${
              filesOpen
                ? 'border-[#8BC7D8] text-[#8BC7D8] bg-[#18212B]'
                : 'border-[#2A3946] text-[#A9B8C5] hover:text-[#F2F6F9]'
            }`}
          >
            <FolderOpen className="w-3 h-3" />
            <span>Files</span>
          </button>
          <button
            type="button"
            onClick={handleCopySelection}
            className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#2A3946] text-[#A9B8C5] hover:text-[#F2F6F9] cursor-pointer"
          >
            <Copy className="w-3 h-3" />
            <span>{copiedNotice ? 'Copied' : 'Copy'}</span>
          </button>
          <button
            type="button"
            onClick={() => termRef.current?.clear()}
            className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#2A3946] text-[#A9B8C5] hover:text-[#F2F6F9] cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            <span>Clear</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={busyAction}
            onClick={() => void handleRestart()}
            className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#2A3946] text-[#A9B8C5] hover:text-[#8BC7D8] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Restart Shell</span>
          </button>
          <button
            type="button"
            disabled={busyAction}
            onClick={() => void handleReset()}
            className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#D97979]/40 text-[#D97979] hover:bg-[#D97979]/10 disabled:opacity-50 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Lab</span>
          </button>
          <button
            type="button"
            onClick={() => setFullscreen((prev) => !prev)}
            className="p-1.5 border border-[#2A3946] text-[#A9B8C5] hover:text-[#F2F6F9] cursor-pointer"
            aria-label={fullscreen ? 'Exit fullscreen' : 'Fullscreen terminal'}
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Main Split: Optional Workspace File Drawer + Live xterm.js Canvas */}
      <div className="relative flex-1 flex min-h-0 overflow-hidden">
        {filesOpen && (
          <div className="absolute inset-y-0 left-0 z-20 sm:static w-64 max-w-[82%] shrink-0 border-r border-[#2A3946] bg-[#121B25] flex flex-col min-h-0 shadow-2xl sm:shadow-none">
            <div className="px-3 py-2 border-b border-[#2A3946] flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8BC7D8]">
                ~/ Workspace
              </span>
              <button
                type="button"
                onClick={() => void loadFiles()}
                className="text-[#A9B8C5] hover:text-[#F2F6F9] cursor-pointer"
                aria-label="Refresh files"
              >
                <RefreshCw className={`w-3 h-3 ${filesLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-[#2A3946]/50">
              {files.length === 0 ? (
                <p className="p-3 text-[11px] text-[#A9B8C5]">
                  {filesLoading ? 'Scanning workspace...' : 'No files found.'}
                </p>
              ) : (
                files.map((file) => (
                  <div
                    key={file.path}
                    className="px-3 py-2 flex items-center justify-between gap-2 text-[11px] hover:bg-[#18212B]"
                  >
                    <div className="min-w-0">
                      <p
                        className={`font-mono truncate ${
                          file.isDirectory ? 'text-[#8BC7D8]' : 'text-[#F2F6F9]'
                        }`}
                        title={file.path}
                      >
                        {file.path}
                        {file.isDirectory ? '/' : ''}
                      </p>
                      <p className="font-mono text-[9px] text-[#A9B8C5] tabular-nums">
                        {file.modeOctal} • {file.isDirectory ? 'dir' : `${file.sizeBytes} B`}
                      </p>
                    </div>
                    {!file.isDirectory && (
                      <button
                        type="button"
                        onClick={() => void downloadWorkspaceFileApi(sessionId, file.path)}
                        className="p-1 text-[#A9B8C5] hover:text-[#8BC7D8] shrink-0 cursor-pointer"
                        title={`Download ${file.path}`}
                      >
                        <Download className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        <div className="relative flex-1 min-w-0 min-h-0 bg-[#080C12] p-2">
          <div ref={containerRef} className="w-full h-full" />
          {connState === 'error' && connMessage && (
            <div className="absolute bottom-3 left-3 right-3 px-3 py-2 bg-[#121B25]/95 border border-[#D97979]/50 text-xs text-[#D97979] flex items-center justify-between gap-3">
              <span>{connMessage}</span>
              <button
                type="button"
                onClick={() => setReconnectNonce((n) => n + 1)}
                className="font-mono text-[10px] underline shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
