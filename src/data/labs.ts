import type { LabItem } from '../../shared/types';

export const PRACTICAL_LABS: LabItem[] = [
  {
    id: 'lab-ssh-hardening',
    title: 'Linux SSH & Key Permission Hardening',
    category: 'Linux Security',
    difficulty: 'Beginner',
    duration: '35 Minutes',
    environmentType: 'Isolated Guided Workbook',
    description:
      'Audit and harden a simulated Linux bastion host by enforcing Ed25519 key permissions, disabling root password login, and verifying listening sockets.',
    objectives: [
      'Restrict private key material strictly to owner-only read/write permissions.',
      'Disable direct SSH root authentication and idle sessions.',
      'Confirm only intended services bind to external interfaces.',
    ],
    prerequisites: ['Basic Linux command-line navigation'],
    safetyNotice:
      'Perform these commands strictly on an owned virtual machine, container, or isolated training environment.',
    relatedCourseId: 'course-linux-networking',
    tasks: [
      {
        id: 't1',
        title: 'Lock down SSH key permissions',
        instruction:
          'Verify `~/.ssh` is set to `0700` and `~/.ssh/id_ed25519` is set to `0600`. Use `stat -c "%a %n" ~/.ssh/id_ed25519` to confirm.',
        hint: 'Use `chmod 0700 ~/.ssh && chmod 0600 ~/.ssh/id_ed25519`.',
        verificationNote: 'Group and world permission bits must both equal zero.',
      },
      {
        id: 't2',
        title: 'Audit `/etc/ssh/sshd_config`',
        instruction:
          'Set `PermitRootLogin no`, `PasswordAuthentication no`, and `X11Forwarding no`, then run `sshd -t` to validate syntax before reloading.',
        hint: 'Always test configuration with `sshd -t` before restarting the daemon to avoid lockout.',
        verificationNote: 'Ensure syntax check exits with status 0.',
      },
      {
        id: 't3',
        title: 'Inspect active listening sockets',
        instruction:
          'Run `ss -tulpn` and document every daemon bound to `0.0.0.0` or `::`.',
        hint: 'Internal database ports should bind strictly to `127.0.0.1`.',
        verificationNote: 'Confirm no unnecessary debug ports remain exposed.',
      },
    ],
  },
  {
    id: 'lab-http-headers',
    title: 'HTTP Security Headers & TLS Audit',
    category: 'Web Security',
    difficulty: 'Intermediate',
    duration: '40 Minutes',
    environmentType: 'Isolated Guided Workbook',
    description:
      'Inspect an authorized staging application for missing security headers, weak cookie attributes, and overly permissive CORS responses.',
    objectives: [
      'Evaluate HSTS, X-Content-Type-Options, and Referrer-Policy headers.',
      'Validate session cookies include HttpOnly, Secure, and appropriate SameSite flags.',
      'Confirm wildcard CORS is absent on authenticated endpoints.',
    ],
    prerequisites: ['HTTP/HTTPS fundamentals'],
    safetyNotice:
      'Audit exclusively against applications you own or have explicit written authorization to test.',
    relatedCourseId: 'course-web-owasp',
    tasks: [
      {
        id: 't1',
        title: 'Inspect response headers safely',
        instruction:
          'Fetch headers from your staging endpoint with `curl -sI https://your-staging.local` and record HSTS and Content-Type protections.',
        hint: 'Look for `X-Content-Type-Options: nosniff` and `Strict-Transport-Security`.',
        verificationNote: 'All API JSON responses should return explicit MIME types.',
      },
      {
        id: 't2',
        title: 'Validate CORS boundary',
        instruction:
          'Send an unapproved `Origin` header and confirm the response does NOT reflect arbitrary origins alongside `Access-Control-Allow-Credentials: true`.',
        hint: 'Maintain an explicit allowlist of trusted origins.',
        verificationNote: 'Authenticated APIs must never use wildcard `*` origins.',
      },
      {
        id: 't3',
        title: 'Verify error sanitization',
        instruction:
          'Trigger a controlled 404 or 400 validation error and verify no stack traces, internal paths, or database error strings leak to the caller.',
        hint: 'Return structured JSON errors with concise messages.',
        verificationNote: 'Detailed traces should remain strictly in server logs.',
      },
    ],
  },
  {
    id: 'lab-siem-triage',
    title: 'SOC Alert Triage & Kerberoast Hunt',
    category: 'SOC & Defensive Security',
    difficulty: 'Advanced',
    duration: '50 Minutes',
    environmentType: 'Isolated Guided Workbook',
    description:
      'Walk through an end-to-end defensive investigation of anomalous Windows Security Event ID 4769 tickets inside a simulated enterprise domain.',
    objectives: [
      'Separate benign service ticket traffic from RC4 downgrade spikes.',
      'Correlate source host, user account, and timestamp sequences.',
      'Draft a concise containment and remediation ticket.',
    ],
    prerequisites: ['Windows Event Log familiarity', 'Kerberos basics'],
    safetyNotice:
      'All log samples and triage steps are designed purely for authorized defensive operations.',
    relatedCourseId: 'course-soc-ir',
    tasks: [
      {
        id: 't1',
        title: 'Filter legacy RC4 ticket encryption',
        instruction:
          'In your SIEM or PowerShell query, filter Windows Security logs for Event ID `4769` where `TicketEncryptionType` equals `0x17`.',
        hint: 'Exclude computer accounts ending with `$` to minimize background noise.',
        verificationNote: 'Identify any single workstation targeting > 5 unique SPNs within 2 minutes.',
      },
      {
        id: 't2',
        title: 'Correlate logon session origin',
        instruction:
          'Cross-reference the requesting account against Event ID `4624` (Type 3 network logon) to pinpoint the originating IP address.',
        hint: 'Document exact UTC timestamps for chain-of-custody clarity.',
        verificationNote: 'Confirm whether the host is an authorized admin jump box.',
      },
      {
        id: 't3',
        title: 'Recommend durable remediation',
        instruction:
          'Prepare a mitigation note recommending credential rotation for affected SPNs and migration to AES-only Kerberos encryption.',
        hint: 'Suggest Group Managed Service Accounts (gMSA) where supported.',
        verificationNote: 'Include both immediate containment and long-term hardening steps.',
      },
    ],
  },
];
