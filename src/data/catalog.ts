import type { CourseItem, LearningPathItem } from '../../shared/types';

export const HERO_MEDIA = {
  citadel: '/src/assets/images/arctic_hero_clean_1798519314498.jpg',
  atrium: '/src/assets/images/arctic_porcelain_lab_1798519300322.jpg',
  command: '/src/assets/images/arctic_command_center_1798519299875.jpg',
  corridor: '/src/assets/images/arctic_auth_corridor_1798519301345.jpg',
  sculpture: '/src/assets/images/arctic_domain_sculpture_1798519300551.jpg',
  foundations: '/src/assets/images/course_foundations_1798515152026.jpg',
  webSec: '/src/assets/images/course_web_sec_1798515152055.jpg',
  advancedOps: '/src/assets/images/course_advanced_ops_1798515153457.jpg',
  cloudArch: '/src/assets/images/course_cloud_arch_1798515154553.jpg',
};

export const LEARNING_PATHS: LearningPathItem[] = [
  {
    id: 'path-foundations',
    levelNumber: 'Level 01',
    level: 'Foundations',
    title: 'Computing, Systems & Networking Foundations',
    subtitle: 'Build rigorous first-principles mastery before touching security tooling.',
    description:
      'Covers computer architecture, Windows and Linux administration, command-line workflows, TCP/IP, DNS, HTTP/HTTPS, Python scripting, and core security principles.',
    topics: [
      'Computer & OS Fundamentals',
      'Windows & Linux Administration',
      'Command-Line Interfaces',
      'TCP/IP, DNS, HTTP & HTTPS',
      'Python Scripting',
      'CIA Triad & Security Principles',
    ],
    courseIds: ['course-linux-networking', 'course-python-security'],
    estimatedDuration: '6 Weeks',
    outcomeRole: 'Junior IT & Security Trainee',
  },
  {
    id: 'path-intermediate',
    levelNumber: 'Level 02',
    level: 'Intermediate',
    title: 'Defensive & Application Security Core',
    subtitle: 'Harden networks, APIs, identities, and production codebases.',
    description:
      'Develop operational fluency across network security, authentication & authorization, applied cryptography, vulnerability assessment, OWASP Top 10, and secure coding.',
    topics: [
      'Network Security Controls',
      'Web Application Security',
      'AuthN / AuthZ Architecture',
      'Applied Cryptography',
      'OWASP Top 10 & Secure Coding',
      'Vulnerability Assessment',
    ],
    courseIds: ['course-web-owasp', 'course-crypto-identity'],
    estimatedDuration: '8 Weeks',
    outcomeRole: 'Application or Network Security Analyst',
  },
  {
    id: 'path-advanced',
    levelNumber: 'Level 03',
    level: 'Advanced',
    title: 'Offensive Testing, Forensics & SOC Operations',
    subtitle: 'Execute authorized assessments and defend live enterprise environments.',
    description:
      'Advance into structured penetration testing methodology, digital forensics, incident response, malware analysis triage, threat intelligence, SIEM, and SOC operations.',
    topics: [
      'Ethical Hacking Methodology',
      'Web & Network Pentesting',
      'Digital Forensics & Incident Response',
      'Malware Triage & Threat Intel',
      'SIEM & SOC Operations',
      'Cloud Security & DevSecOps',
    ],
    courseIds: ['course-soc-ir', 'course-pentest-methodology'],
    estimatedDuration: '10 Weeks',
    outcomeRole: 'SOC Analyst / Penetration Tester',
  },
  {
    id: 'path-specialization',
    levelNumber: 'Level 04',
    level: 'Specialization',
    title: 'Architecture, Detection Engineering & Leadership',
    subtitle: 'Design resilient security programs and lead engineering teams.',
    description:
      'Master red/blue team governance, zero-trust architecture, detection engineering, security automation, cloud security engineering, and risk & compliance strategy.',
    topics: [
      'Red & Blue Team Operations',
      'Security Architecture',
      'Detection Engineering',
      'Security Automation',
      'Governance, Risk & Compliance',
      'Cloud Security Engineering',
    ],
    courseIds: ['course-cloud-zero-trust', 'course-grc-architecture'],
    estimatedDuration: '12 Weeks',
    outcomeRole: 'Security Architect / Cloud Security Engineer',
  },
];

export const COURSES: CourseItem[] = [
  {
    id: 'course-linux-networking',
    slug: 'linux-networking-foundations',
    title: 'Linux, TCP/IP & Networking Foundations',
    subtitle: 'Operating system fluency and packet-level protocol literacy.',
    description:
      'A disciplined foundations course covering Linux filesystem hierarchy, POSIX permissions, process control, SSH hardening, subnetting, TCP/IP handshakes, DNS resolution, and HTTP/HTTPS mechanics.',
    category: 'Foundations',
    level: 'Foundations',
    duration: '14 Hours',
    instructorName: 'Dr. Elena Mercer',
    imageUrl: HERO_MEDIA.foundations,
    prerequisites: ['Basic familiarity with desktop operating systems'],
    objectives: [
      'Navigate and administer Linux systems confidently via the command line.',
      'Apply least-privilege POSIX ownership and octal file permissions.',
      'Trace DNS lookups, TCP three-way handshakes, and TLS 1.3 negotiations.',
      'Interpret CIDR notation and design segmented private subnets.',
    ],
    published: true,
    lessonCount: 6,
    completionRequirement: 'Complete all 6 lessons and pass the Foundations assessment at 70% or higher.',
    modules: [
      {
        id: 'mod-ln-1',
        title: 'Module 1: Linux Architecture & Command Line',
        description: 'Core filesystem layout, permissions, and process hygiene.',
        lessons: [
          {
            id: 'les-ln-101',
            title: 'The Filesystem Hierarchy & Least Privilege',
            durationMinutes: 28,
            summary: 'Understanding /etc, /var/log, /proc, and POSIX owner/group/other boundaries.',
            content: [
              'Every security control on Linux rests on explicit filesystem boundaries. Configuration files live under /etc, volatile runtime logs under /var/log, and kernel telemetry inside virtual paths such as /proc.',
              'Permission modes are expressed in octal triplets: Read (4), Write (2), and Execute (1). Sensitive private keys must strictly enforce 0600 or 0400 so sibling accounts on a multi-tenant host cannot read credential material.',
              'Regularly auditing world-writable paths and SUID binaries prevents trivial local privilege escalation paths before any external perimeter control is even tested.',
            ],
            codeExample: `# Inspect SSH key permissions and audit world-writable directories
chmod 0600 ~/.ssh/id_ed25519
ls -la ~/.ssh/
find /var -xdev -type d -perm -0002 -ls 2>/dev/null`,
            keyTakeaways: [
              'Always scope service accounts to the minimum directory and file rights needed.',
              'Verify SSH keys use 0600/0400 and ~/.ssh uses 0700.',
              'Review /var/log/auth.log for repeated privilege escalation attempts.',
            ],
            externalRef: {
              label: 'Linux Filesystem Reference',
              url: 'https://www.freecodecamp.org/',
            },
          },
          {
            id: 'les-ln-102',
            title: 'Processes, Daemons & Socket Inspection',
            durationMinutes: 32,
            summary: 'Mapping running processes directly to listening network interfaces.',
            content: [
              'Before deploying a firewall, defenders must know which local services bind to public interfaces versus loopback (127.0.0.1).',
              'Modern Linux distributions replace legacy netstat with the faster `ss` utility. Pairing `ss -tulpn` with `ps auxf` exposes unexpected daemons or development servers mistakenly exposed on 0.0.0.0.',
              'Using systemd unit hardening directives such as `NoNewPrivileges=true` and `ProtectSystem=strict` drastically limits blast radius if a network daemon is compromised.',
            ],
            codeExample: `# List listening TCP/UDP sockets with owning process identifiers
ss -tulpn
# Inspect active systemd service configuration
systemctl status sshd --no-pager`,
            keyTakeaways: [
              'Bind internal admin tools strictly to 127.0.0.1 or private VPN interfaces.',
              'Audit listening sockets regularly against your baseline asset inventory.',
            ],
          },
        ],
      },
      {
        id: 'mod-ln-2',
        title: 'Module 2: TCP/IP, DNS & Encrypted Transport',
        description: 'Packet mechanics, addressing, and TLS fundamentals.',
        lessons: [
          {
            id: 'les-ln-201',
            title: 'CIDR Subnetting & Network Segmentation',
            durationMinutes: 35,
            summary: 'Calculating host ranges and isolating trust zones cleanly.',
            content: [
              'Network segmentation prevents lateral movement by grouping assets with similar sensitivity into separate broadcast domains and enforcing stateful firewall policies between them.',
              'For any IPv4 CIDR prefix `/n`, there are `32 - n` host bits, yielding `2^(32 - n) - 2` usable host addresses after accounting for the network identifier and broadcast address.',
              'A `/26` enclave allocates 6 host bits (64 total addresses, 62 usable hosts), making it ideal for small isolated DMZ or sensor tiers.',
            ],
            codeExample: `# Verify active route table and interface subnet prefixes
ip -brief address show
ip route show table main`,
            keyTakeaways: [
              'Subtract 2 from 2^(host bits) for standard IPv4 usable host count.',
              'Segment databases, management planes, and public ingress onto distinct VLANs.',
            ],
          },
          {
            id: 'les-ln-202',
            title: 'TCP Handshakes, DNS Resolution & HTTP/TLS',
            durationMinutes: 38,
            summary: 'How modern encrypted sessions establish identity and confidentiality.',
            content: [
              'Reliable connections begin with the TCP three-way handshake: SYN, SYN-ACK, and ACK. Understanding state transitions clarifies how firewalls distinguish established traffic from unsolicited probes.',
              'DNS translates domain names to IP records over UDP port 53 (or TCP 53 for large payloads and zone transfers). Because unencrypted DNS reveals browsing intent, modern environments adopt DNS over HTTPS (DoH) or DNSSEC validation.',
              'TLS 1.3 protects HTTP headers, cookies, and body payloads in transit while verifying server identity through X.509 certificate chains rooted in trusted certificate authorities.',
            ],
            codeExample: `# Inspect DNS A record and TLS certificate chain for an authorized domain
dig +short example.com A
openssl s_client -connect example.com:443 -servername example.com </dev/null 2>/dev/null | openssl x509 -noout -dates -subject`,
            keyTakeaways: [
              'TCP establishes ordered delivery; TLS guarantees confidentiality and server authenticity.',
              'Never disable TLS certificate validation in production clients.',
            ],
          },
        ],
      },
      {
        id: 'mod-ln-3',
        title: 'Module 3: Core Security Principles & Governance',
        description: 'CIA triad, defense in depth, and threat modeling basics.',
        lessons: [
          {
            id: 'les-ln-301',
            title: 'Confidentiality, Integrity & Availability in Practice',
            durationMinutes: 25,
            summary: 'Mapping real controls to measurable security guarantees.',
            content: [
              'Encryption and access control protect confidentiality; cryptographic hashes and digital signatures verify integrity; redundancy, rate limiting, and tested backups sustain availability.',
              'Defense in depth layers independent safeguards so no single misconfiguration exposes critical assets.',
            ],
            keyTakeaways: [
              'Every architecture review should explicitly document controls for all three CIA pillars.',
              'Measure backups by tested restore time, not storage capacity alone.',
            ],
          },
          {
            id: 'les-ln-302',
            title: 'Windows Fundamentals & Security Event Channels',
            durationMinutes: 30,
            summary: 'NTFS ACLs, Active Directory basics, and core auditing.',
            content: [
              'Enterprise Windows hosts rely on NTFS Access Control Lists, local security policies, and structured Event Log channels (Security, System, Application, and PowerShell Operational).',
              'Baseline visibility begins by monitoring logon events (4624/4625), privilege assignments (4672), and service ticket requests (4769).',
            ],
            keyTakeaways: [
              'Forward Windows Security events off-host so compromised machines cannot erase audit trails.',
              'Distinguish failed logons (4625) from legitimate account lockouts and service retries.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'course-web-owasp',
    slug: 'web-application-security-owasp',
    title: 'Web Application Security & OWASP Top 10',
    subtitle: 'Access control, injection mitigation, and hardened API engineering.',
    description:
      'Examine how modern web applications and REST APIs fail in production—and how to architect resilient defenses against Broken Access Control, SQL/NoSQL injection, XSS, SSRF, and session hijacking.',
    category: 'Web Security',
    level: 'Intermediate',
    duration: '18 Hours',
    instructorName: 'Marcus Vance',
    imageUrl: HERO_MEDIA.webSec,
    prerequisites: ['HTTP/HTTPS fundamentals', 'Basic JavaScript or Python reading ability'],
    objectives: [
      'Identify and remediate Broken Access Control and IDOR flaws.',
      'Eliminate injection risks via parameterized queries and strict schema validation.',
      'Design SSRF-resistant backend fetch handlers with scheme and IP validation.',
      'Implement secure cookie attributes, CSP headers, and token verification.',
    ],
    published: true,
    lessonCount: 4,
    completionRequirement: 'Complete all 4 lessons and pass the Web Application & OWASP Top 10 exam.',
    modules: [
      {
        id: 'mod-ws-1',
        title: 'Module 1: Access Control & Session Integrity',
        description: 'Enforcing server-side authorization on every route.',
        lessons: [
          {
            id: 'les-ws-101',
            title: 'Preventing Broken Access Control (IDOR / BOLA)',
            durationMinutes: 40,
            summary: 'Why authentication alone never protects object-level API endpoints.',
            content: [
              'Broken Access Control remains the top risk in the OWASP Top 10. A common failure occurs when an endpoint verifies a user is logged in, then returns or mutates a database record solely by a client-supplied identifier.',
              'Every protected handler must derive the acting user from a cryptographically verified server token and explicitly compare ownership or role grants before reading or modifying data.',
            ],
            codeExample: `// Always enforce ownership against the verified token UID
if (record.userId !== req.user.uid && !isAdmin(req.user)) {
  return res.status(403).json({ error: 'Forbidden' });
}`,
            keyTakeaways: [
              'Return HTTP 401 for missing/invalid authentication and 403 for insufficient permission.',
              'Never trust client-supplied role fields during registration or profile updates.',
            ],
            externalRef: {
              label: 'OWASP Top 10 Official Guide',
              url: 'https://owasp.org/www-project-top-ten/',
            },
          },
          {
            id: 'les-ws-102',
            title: 'Secure Authentication & Password Hashing',
            durationMinutes: 35,
            summary: 'Memory-hard password KDFs, MFA, and revocation hygiene.',
            content: [
              'General-purpose digests like SHA-256 are engineered for speed, allowing modern GPUs to test billions of candidates per second. Passwords must always be stored via salted, slow, memory-hard algorithms such as Argon2id, scrypt, or bcrypt.',
              'Delegate identity lifecycle to mature providers such as Firebase Authentication where possible, and pair email login with MFA and email verification.',
            ],
            keyTakeaways: [
              'Never store plaintext passwords or reversible encrypted passwords.',
              'Use constant-time comparison when verifying sensitive tokens or hashes.',
            ],
          },
        ],
      },
      {
        id: 'mod-ws-2',
        title: 'Module 2: Injection, XSS & SSRF Hardening',
        description: 'Eliminating untrusted input execution pathways.',
        lessons: [
          {
            id: 'les-ws-201',
            title: 'Parameterized Queries & Schema Validation',
            durationMinutes: 36,
            summary: 'Separating data from executable syntax across APIs.',
            content: [
              'Injection occurs whenever untrusted user data is concatenated into an executable interpreter string—SQL, shell commands, or LDAP filters. Parameterized queries bind inputs strictly as literal values.',
              'Combine prepared statements with runtime schema validation (e.g., Zod) so unexpected object shapes or operator keys are rejected at the API boundary.',
            ],
            keyTakeaways: [
              'Validate types, lengths, and allowlists strictly on the server.',
              'Avoid shell execution with interpolated request parameters.',
            ],
          },
          {
            id: 'les-ws-202',
            title: 'SSRF Defense & Output Encoding',
            durationMinutes: 34,
            summary: 'Blocking internal metadata pivots and cross-site scripting.',
            content: [
              'Any backend endpoint that fetches a user-supplied URL risks Server-Side Request Forgery against internal networks or cloud metadata endpoints (169.254.169.254).',
              'Restrict allowed schemes strictly to https, enforce an explicit host allowlist, disable automatic redirects, and apply tight timeouts.',
            ],
            codeExample: `const ALLOWED_HOSTS = new Set(['www.youtube.com', 'owasp.org']);
const parsed = new URL(inputUrl);
if (parsed.protocol !== 'https:' || !ALLOWED_HOSTS.has(parsed.hostname)) {
  throw new Error('Disallowed target host');
}`,
            keyTakeaways: [
              'Never allow server-side URL fetchers to target loopback or private IP ranges.',
              'Rely on React safe JSX escaping instead of dangerouslySetInnerHTML.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'course-soc-ir',
    slug: 'soc-operations-incident-response',
    title: 'SOC Operations, SIEM & Incident Response',
    subtitle: 'Telemetry engineering, live triage, and forensic containment.',
    description:
      'Step inside modern defensive security operations. Learn alert triage discipline, NIST SP 800-61 incident lifecycle execution, order of volatility forensics, and high-signal detection engineering.',
    category: 'SOC & Defensive Security',
    level: 'Advanced',
    duration: '22 Hours',
    instructorName: 'Priya Ramanathan',
    imageUrl: HERO_MEDIA.advancedOps,
    prerequisites: ['Linux & Windows log familiarity', 'TCP/IP networking proficiency'],
    objectives: [
      'Execute NIST SP 800-61 incident response phases systematically.',
      'Preserve volatile forensic evidence following RFC 3227.',
      'Author low-noise detection rules for credential abuse and lateral movement.',
    ],
    published: true,
    lessonCount: 3,
    completionRequirement: 'Complete all 3 lessons and pass the SOC Operations Readiness exam.',
    modules: [
      {
        id: 'mod-soc-1',
        title: 'Module 1: Incident Lifecycle & Triage',
        description: 'Structured response under operational pressure.',
        lessons: [
          {
            id: 'les-soc-101',
            title: 'NIST SP 800-61 Response Architecture',
            durationMinutes: 42,
            summary: 'Preparation, Detection, Containment, Eradication, Recovery, and Lessons Learned.',
            content: [
              'Effective incident response is rehearsed long before an alert fires. Preparation defines escalation contacts, legal hold processes, isolated containment networks, and verified forensic tooling.',
              'During Containment, prioritize halting active data exfiltration without prematurely rebooting volatile hosts whose memory holds injected processes or active network keys.',
            ],
            keyTakeaways: [
              'Isolate compromised hosts at the network layer while preserving RAM.',
              'Document every containment action with synchronized UTC timestamps.',
            ],
          },
          {
            id: 'les-soc-102',
            title: 'Order of Volatility & Forensic Preservation',
            durationMinutes: 35,
            summary: 'Collecting perishable artifacts before persistent disk media.',
            content: [
              'RFC 3227 establishes that evidence must be captured from most volatile to least volatile: CPU registers/cache, routing tables and live sockets, RAM, temporary filesystems, persistent disks, remote logs, and archival backups.',
              'Always hash collected artifacts immediately using SHA-256 to prove chain-of-custody integrity.',
            ],
            keyTakeaways: [
              'Record SHA-256 hashes of every forensic image at acquisition time.',
              'Never analyze primary evidence directly; work exclusively on verified copies.',
            ],
          },
          {
            id: 'les-soc-103',
            title: 'Detecting Active Directory Credential Attacks',
            durationMinutes: 45,
            summary: 'Correlating Event ID 4769 RC4 spikes and anomalous SPN access.',
            content: [
              'Kerberoasting targets service principal names by requesting TGS tickets that can be cracked offline. High-signal detections watch for bursts of Windows Security Event ID 4769 using legacy RC4 encryption (0x17) from a single workstation.',
              'Enforcing strong gMSA passwords and AES-only Kerberos encryption neutralizes offline cracking feasibility.',
            ],
            keyTakeaways: [
              'Tune SIEM rules around baseline ticket volume per account type.',
              'Prioritize long, randomly generated service account credentials.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'course-cloud-zero-trust',
    slug: 'cloud-security-zero-trust',
    title: 'Cloud Security & Zero-Trust Architecture',
    subtitle: 'IAM governance, immutable infrastructure, and DevSecOps pipelines.',
    description:
      'Design resilient cloud platforms built on identity-first zero trust, least-privilege IAM, automated security scanning in CI/CD, and strict secret management boundaries.',
    category: 'Cloud & DevSecOps',
    level: 'Specialization',
    duration: '20 Hours',
    instructorName: 'David Okafor',
    imageUrl: HERO_MEDIA.cloudArch,
    prerequisites: ['Intermediate networking & API security', 'Basic cloud service familiarity'],
    objectives: [
      'Apply least-privilege IAM policies and short-lived workload credentials.',
      'Separate public client configuration from private server secrets.',
      'Embed automated static, dependency, and container checks into CI pipelines.',
    ],
    published: true,
    lessonCount: 3,
    completionRequirement: 'Complete all 3 lessons in the specialization track.',
    modules: [
      {
        id: 'mod-cz-1',
        title: 'Module 1: Identity-First Cloud Defense',
        description: 'Eliminating implicit network trust and long-lived static keys.',
        lessons: [
          {
            id: 'les-cz-101',
            title: 'Least-Privilege IAM & Workload Federation',
            durationMinutes: 40,
            summary: 'Replacing static service account JSON keys with scoped managed identities.',
            content: [
              'Static cloud keys committed to source repositories remain a leading breach vector. Modern cloud architectures rely on workload identity federation and short-lived OIDC tokens.',
              'Grant narrowly scoped operational roles rather than broad Owner or Editor entitlements.',
            ],
            keyTakeaways: [
              'Audit IAM bindings quarterly to prune dormant privileges.',
              'Prefer short-lived ambient credentials over downloadable key files.',
            ],
          },
          {
            id: 'les-cz-102',
            title: 'Firestore & Storage Zero-Trust Rules Design',
            durationMinutes: 38,
            summary: 'Enforcing schema, ownership, and RBAC at the database perimeter.',
            content: [
              'When clients interact directly with cloud databases like Firestore, security rules act as the authoritative enforcement layer. Every rule must validate caller identity, field types, maximum string lengths, and server timestamps.',
              'Default-deny catch-all blocks ensure newly added collections cannot accidentally ship exposed.',
            ],
            keyTakeaways: [
              'Never ship `allow read, write: if true` in production rules.',
              'Always restrict PII reads strictly to document owner or verified admin.',
            ],
          },
          {
            id: 'les-cz-103',
            title: 'DevSecOps Supply Chain & Secret Hygiene',
            durationMinutes: 34,
            summary: 'Lockfile determinism, npm ci builds, and secret scanning.',
            content: [
              'Deterministic production builds using `npm ci` guarantee dependency integrity matches the verified lockfile. Combine lockfile pinning with automated dependency auditing and pre-commit secret scanning.',
            ],
            keyTakeaways: [
              'Keep private environment variables strictly server-side without VITE_ prefixes.',
              'Run health checks and graceful shutdown handlers on every web service.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'course-python-security',
    slug: 'python-for-security-automation',
    title: 'Python for Security Automation',
    subtitle: 'Log parsing, indicator extraction, and defensive tooling.',
    description:
      'Build clean, maintainable Python automation scripts for analyzing firewall logs, verifying cryptographic file hashes, querying authorized APIs safely, and automating repetitive triage tasks.',
    category: 'Linux & Programming',
    level: 'Foundations',
    duration: '12 Hours',
    instructorName: 'Dr. Elena Mercer',
    imageUrl: HERO_MEDIA.foundations,
    prerequisites: ['Basic programming logic'],
    objectives: [
      'Parse structured JSON and syslog streams efficiently.',
      'Compute streaming SHA-256 checksums for forensic integrity.',
      'Handle HTTP timeouts and rate limits responsibly.',
    ],
    published: true,
    lessonCount: 2,
    completionRequirement: 'Complete both core modules.',
    modules: [
      {
        id: 'mod-py-1',
        title: 'Module 1: Defensive Scripting',
        description: 'Hashing and structured log triage.',
        lessons: [
          {
            id: 'les-py-101',
            title: 'Streaming SHA-256 Verification',
            durationMinutes: 25,
            summary: 'Computing digests safely without exhausting host memory.',
            content: [
              'Forensic images and firmware archives often exceed available RAM. Reading files in fixed 64 KiB chunks ensures constant memory overhead while computing accurate SHA-256 checksums.',
            ],
            codeExample: `import hashlib

def sha256_file(path: str) -> str:
    digest = hashlib.sha256()
    with open(path, 'rb') as handle:
        for chunk in iter(lambda: handle.read(65536), b''):
            digest.update(chunk)
    return digest.hexdigest()`,
            keyTakeaways: ['Always hash in binary chunked mode (`rb`).'],
          },
          {
            id: 'les-py-102',
            title: 'Auth Log Brute-Force Summarizer',
            durationMinutes: 28,
            summary: 'Counting failed SSH attempts per source IP.',
            content: [
              'Using Python Counter collections and strict regular expressions allows rapid triage of high-volume authentication logs during incident containment.',
            ],
            keyTakeaways: ['Output normalized JSON for seamless SIEM ingestion.'],
          },
        ],
      },
    ],
  },
  {
    id: 'course-crypto-identity',
    slug: 'applied-cryptography-identity',
    title: 'Applied Cryptography & Modern Identity',
    subtitle: 'Symmetric/asymmetric primitives, PKI, and OAuth 2.0/OIDC.',
    description:
      'Gain grounded engineering intuition for AES-GCM, RSA vs Ed25519, TLS certificate validation, key derivation functions, and federated identity protocols.',
    category: 'Cryptography',
    level: 'Intermediate',
    duration: '15 Hours',
    instructorName: 'Marcus Vance',
    imageUrl: HERO_MEDIA.webSec,
    prerequisites: ['Foundations security principles'],
    objectives: [
      'Choose appropriate modern cryptographic algorithms for real systems.',
      'Explain OAuth 2.0 authorization code flow with PKCE.',
    ],
    published: true,
    lessonCount: 2,
    completionRequirement: 'Complete all lessons.',
    modules: [
      {
        id: 'mod-cr-1',
        title: 'Module 1: Modern Primitives',
        description: 'Practical cryptography without footguns.',
        lessons: [
          {
            id: 'les-cr-101',
            title: 'Encoding vs Encryption vs Hashing',
            durationMinutes: 24,
            summary: 'Eliminating the most frequent architectural misconception.',
            content: [
              'Base64 and hex encoding convert data representation with zero secrecy. Encryption provides reversible confidentiality with a secret key. Cryptographic hashing creates a deterministic one-way fingerprint for integrity verification.',
            ],
            keyTakeaways: [
              'Never treat Base64 tokens or obscured query strings as security boundaries.',
            ],
          },
          {
            id: 'les-cr-102',
            title: 'PKI & X.509 Certificate Validation',
            durationMinutes: 30,
            summary: 'Trust anchors, revocation, and automated renewal.',
            content: [
              'TLS relies on Public Key Infrastructure to bind domain identities to public keys. Enforce automated short-lived certificate rotation to minimize compromise windows.',
            ],
            keyTakeaways: ['Pin trust chains carefully and automate TLS expiry alerting.'],
          },
        ],
      },
    ],
  },
];

export const CYBER_DOMAINS = [
  {
    title: 'Network & Infrastructure Defense',
    description: 'Segmentation, firewalls, packet inspection, DNS security, and hardened routing.',
    level: 'Foundations – Advanced',
  },
  {
    title: 'Application & API Security',
    description: 'OWASP Top 10 mitigation, secure code review, authz enforcement, and SSRF defense.',
    level: 'Intermediate – Advanced',
  },
  {
    title: 'SOC Operations & Incident Response',
    description: 'SIEM engineering, detection rules, volatile forensics, and NIST lifecycle execution.',
    level: 'Advanced',
  },
  {
    title: 'Authorized Offensive Testing',
    description: 'Scoped vulnerability assessment and penetration testing inside isolated environments.',
    level: 'Advanced',
  },
  {
    title: 'Cloud Security & DevSecOps',
    description: 'Zero-trust IAM, workload identity, secret management, and CI/CD hardening.',
    level: 'Specialization',
  },
  {
    title: 'Governance, Risk & Compliance',
    description: 'Control frameworks, risk quantification, audit readiness, and security architecture.',
    level: 'Specialization',
  },
];

export const CAREER_PATHWAYS = [
  {
    role: 'SOC Analyst (Tier 1–2)',
    focus: 'Alert triage, log correlation, SIEM monitoring, and incident escalation.',
    recommendedPath: 'Foundations → SOC Operations',
    coreSkills: ['TCP/IP', 'Windows & Linux Logs', 'SIEM Queries', 'NIST IR'],
  },
  {
    role: 'Application Security Engineer',
    focus: 'Threat modeling, secure code review, API hardening, and CI/CD guardrails.',
    recommendedPath: 'Foundations → Web Security → Cloud & DevSecOps',
    coreSkills: ['OWASP Top 10', 'OAuth/OIDC', 'Secure Coding', 'SAST/DAST'],
  },
  {
    role: 'Cloud Security Architect',
    focus: 'Zero-trust infrastructure, least-privilege IAM, and multi-cloud resilience.',
    recommendedPath: 'Intermediate → Cloud Security Specialization',
    coreSkills: ['IAM Design', 'Zero Trust', 'IaC Security', 'Compliance'],
  },
  {
    role: 'Penetration Tester (Authorized)',
    focus: 'Scoped offensive validation of web apps, APIs, and enterprise networks.',
    recommendedPath: 'Foundations → Intermediate → Advanced Testing',
    coreSkills: ['Methodology', 'Web Exploitation', 'Reporting', 'Remediation'],
  },
];

export const REFERENCE_RESOURCES = [
  {
    id: 'res-owasp-top10',
    title: 'OWASP Top 10 Web Application Security Risks',
    category: 'Web Security',
    description: 'Industry-standard awareness document categorizing critical web vulnerabilities.',
    url: 'https://owasp.org/www-project-top-ten/',
  },
  {
    id: 'res-portswigger-academy',
    title: 'PortSwigger Web Security Academy',
    category: 'Web Security',
    description: 'Free authorized interactive web security labs and methodology documentation.',
    url: 'https://portswigger.net/web-security',
  },
  {
    id: 'res-mitre-attack',
    title: 'MITRE ATT&CK Framework',
    category: 'SOC & Defensive Security',
    description: 'Globally accessible knowledge base of adversary tactics and detection guidance.',
    url: 'https://attack.mitre.org/',
  },
  {
    id: 'res-nist-csf',
    title: 'NIST Cybersecurity Framework',
    category: 'Governance & Risk',
    description: 'Authoritative guidance for managing and reducing enterprise cybersecurity risk.',
    url: 'https://www.nist.gov/cyberframework',
  },
  {
    id: 'res-nvd',
    title: 'National Vulnerability Database (NVD)',
    category: 'Vulnerability Management',
    description: 'Official U.S. government repository of standards-based vulnerability data (CVE/CVSS).',
    url: 'https://nvd.nist.gov/',
  },
];
