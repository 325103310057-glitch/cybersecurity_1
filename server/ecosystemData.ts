import crypto from 'crypto';

// ============================================================================
// SOC Command Centre & Attack Replay Studio (Synthetic Training Scenarios)
// ============================================================================

export interface ReplayStage {
  step: number;
  time: string;
  phase: string;
  mitreId: string;
  asset: string;
  summary: string;
  logSnippet: string;
  detectionOpportunity: string;
  defenceAction: string;
}

export interface ServerSocIncident {
  id: string;
  code: string;
  title: string;
  severity: 'Critical' | 'High' | 'Medium';
  scenarioType: 'Blue Team' | 'Purple Team' | 'Incident Response';
  affectedAsset: string;
  linkedLabId: string;
  summary: string;
  evidenceLogs: Array<{ ts: string; source: string; level: string; message: string }>;
  replayStages: ReplayStage[];
  questions: Array<{
    id: string;
    prompt: string;
    placeholder: string;
    acceptedHashes: string[];
    points: number;
  }>;
}

function sha256Lower(v: string): string {
  return crypto.createHash('sha256').update(v.trim().toLowerCase()).digest('hex');
}

export const SERVER_SOC_INCIDENTS: ServerSocIncident[] = [
  {
    id: 'inc-ssh-exfil',
    code: 'INC-001',
    title: 'Enterprise Server Compromise & Archive Staging',
    severity: 'Critical',
    scenarioType: 'Incident Response',
    affectedAsset: 'fin-srv-02 (10.30.2.18)',
    linkedLabId: 'soc-siem-triage',
    summary:
      'Multiple failed SSH password attempts escalated to an accepted session on a finance host, followed by rapid archive creation and outbound HTTPS upload.',
    evidenceLogs: [
      { ts: '14:10:02Z', source: 'sshd', level: 'WARN', message: 'Failed password for svc_deploy from 192.0.2.77 port 51204' },
      { ts: '14:10:04Z', source: 'sshd', level: 'WARN', message: 'Failed password for svc_deploy from 192.0.2.77 port 51208' },
      { ts: '14:10:19Z', source: 'sshd', level: 'HIGH', message: 'Accepted password for svc_deploy from 192.0.2.77 port 51220' },
      { ts: '14:11:05Z', source: 'edr', level: 'INFO', message: 'proc=whoami user=svc_deploy parent=bash' },
      { ts: '14:12:44Z', source: 'edr', level: 'HIGH', message: 'proc=tar cmd="tar -czf /tmp/q4_payroll.tar.gz /srv/finance"' },
      { ts: '14:13:09Z', source: 'proxy', level: 'CRIT', message: 'PUT https://drop.evil-demo.invalid/u bytes=48219200 user=svc_deploy' },
    ],
    replayStages: [
      {
        step: 1,
        time: '14:10:02Z',
        phase: 'Initial Access (Brute Force)',
        mitreId: 'T1110',
        asset: 'fin-srv-02',
        summary: 'External IP 192.0.2.77 launched rapid SSH password attempts against svc_deploy.',
        logSnippet: 'Failed password for svc_deploy from 192.0.2.77',
        detectionOpportunity: 'Alert on >5 SSH failures per IP within 60 seconds.',
        defenceAction: 'Disable password auth in sshd_config and enforce MFA / fail2ban.',
      },
      {
        step: 2,
        time: '14:10:19Z',
        phase: 'Valid Account Compromise',
        mitreId: 'T1078',
        asset: 'fin-srv-02',
        summary: 'Attacker authenticated successfully using the service account password.',
        logSnippet: 'Accepted password for svc_deploy from 192.0.2.77',
        detectionOpportunity: 'Correlate successful login immediately after failed burst from non-internal ASN.',
        defenceAction: 'Revoke svc_deploy credentials, lock account, terminate active SSH sessions.',
      },
      {
        step: 3,
        time: '14:12:44Z',
        phase: 'Data Staging',
        mitreId: 'T1560',
        asset: 'fin-srv-02',
        summary: 'Finance directory compressed into /tmp/q4_payroll.tar.gz.',
        logSnippet: 'tar -czf /tmp/q4_payroll.tar.gz /srv/finance',
        detectionOpportunity: 'EDR alert on archive utilities reading sensitive /srv/finance paths.',
        defenceAction: 'Isolate host from network and snapshot memory/disk for forensic custody.',
      },
      {
        step: 4,
        time: '14:13:09Z',
        phase: 'Exfiltration Over Web',
        mitreId: 'T1041',
        asset: 'Perimeter Proxy',
        summary: 'Compressed archive uploaded over HTTPS to unapproved external endpoint.',
        logSnippet: 'PUT https://drop.evil-demo.invalid/u bytes=48219200',
        detectionOpportunity: 'DLP/proxy alert on large HTTP PUT uploads to newly observed domains.',
        defenceAction: 'Block destination domain/IP at firewall and initiate breach notification workflow.',
      },
    ],
    questions: [
      {
        id: 'inc1-ip',
        prompt: 'What external source IP executed the SSH brute force?',
        placeholder: 'e.g. 192.0.x.x',
        acceptedHashes: [sha256Lower('192.0.2.77')],
        points: 100,
      },
      {
        id: 'inc1-user',
        prompt: 'Which account was compromised?',
        placeholder: 'username',
        acceptedHashes: [sha256Lower('svc_deploy')],
        points: 100,
      },
      {
        id: 'inc1-mitre',
        prompt: 'MITRE ATT&CK ID for the Initial Access Brute Force stage?',
        placeholder: 'T1xxx',
        acceptedHashes: [sha256Lower('T1110'), sha256Lower('T1110.001')],
        points: 100,
      },
    ],
  },
  {
    id: 'inc-dns-beacon',
    code: 'INC-002',
    title: 'DNS Tunneling & Periodic C2 Beaconing',
    severity: 'High',
    scenarioType: 'Blue Team',
    affectedAsset: 'Workstation-07 (10.20.9.44)',
    linkedLabId: 'net-packet-topology',
    summary:
      'An internal workstation emitted regular 10-second intervals of high-entropy DNS subdomain lookups paired with elevated outbound HTTPS traffic.',
    evidenceLogs: [
      { ts: '09:00:05Z', source: 'netflow', level: 'HIGH', message: '10.20.9.44 -> 198.51.100.204:443 bytes_out=1842000' },
      { ts: '09:00:12Z', source: 'dns', level: 'WARN', message: '10.20.9.44 query=a9f3c2d10b4e.exfil.cobalt-demo.invalid' },
      { ts: '09:00:22Z', source: 'dns', level: 'WARN', message: '10.20.9.44 query=7e11ab9c4f22.exfil.cobalt-demo.invalid' },
      { ts: '09:00:32Z', source: 'dns', level: 'WARN', message: '10.20.9.44 query=c840de77b109.exfil.cobalt-demo.invalid' },
    ],
    replayStages: [
      {
        step: 1,
        time: '09:00:05Z',
        phase: 'Outbound C2 Channel',
        mitreId: 'T1071.001',
        asset: 'Workstation-07',
        summary: 'Suspicious large HTTPS egress to 198.51.100.204 at exact 60-second cadence.',
        logSnippet: '10.20.9.44 -> 198.51.100.204:443 bytes_out=1842000',
        detectionOpportunity: 'Beacon jitter scoring detects periodic egress flows.',
        defenceAction: 'Quarantine Workstation-07 on isolated VLAN.',
      },
      {
        step: 2,
        time: '09:00:12Z',
        phase: 'DNS Encoded Tunneling',
        mitreId: 'T1071.004',
        asset: 'DNS Resolver',
        summary: 'Hex-encoded chunks sent as subdomains under exfil.cobalt-demo.invalid.',
        logSnippet: 'query=a9f3c2d10b4e.exfil.cobalt-demo.invalid',
        detectionOpportunity: 'Monitor Shannon entropy and NXDOMAIN/query volume per base domain.',
        defenceAction: 'Sinkhole cobalt-demo.invalid on internal DNS resolver.',
      },
    ],
    questions: [
      {
        id: 'inc2-host',
        prompt: 'Which internal IP is emitting DNS tunneling queries?',
        placeholder: '10.20.x.x',
        acceptedHashes: [sha256Lower('10.20.9.44')],
        points: 100,
      },
      {
        id: 'inc2-c2',
        prompt: 'What external C2 IP received the HTTPS uploads?',
        placeholder: '198.51.x.x',
        acceptedHashes: [sha256Lower('198.51.100.204')],
        points: 100,
      },
    ],
  },
  {
    id: 'inc-web-sqli',
    code: 'INC-003',
    title: 'Web Application SQLi Probe & Automated Scanning',
    severity: 'Medium',
    scenarioType: 'Purple Team',
    affectedAsset: 'api-gateway-01 (10.10.1.15)',
    linkedLabId: 'web-owasp-audit',
    summary:
      'Automated scanner fingerprints hit authentication and user lookup routes with tautology SQL injection and reflected XSS payloads.',
    evidenceLogs: [
      { ts: '11:20:01Z', source: 'waf', level: 'WARN', message: '198.51.100.88 UA="sqlmap/1.7" GET /api/users?id=1%20OR%201=1' },
      { ts: '11:20:03Z', source: 'waf', level: 'WARN', message: '203.0.113.71 GET /search?q=<script>alert(1)</script> HTTP 400' },
      { ts: '11:20:08Z', source: 'app', level: 'HIGH', message: 'Uncaught SQL syntax warning in legacy user_repo.py' },
    ],
    replayStages: [
      {
        step: 1,
        time: '11:20:01Z',
        phase: 'Active Scanning',
        mitreId: 'T1595.002',
        asset: 'api-gateway-01',
        summary: 'sqlmap scanner signature probed API parameters with boolean tautologies.',
        logSnippet: 'UA="sqlmap/1.7" GET /api/users?id=1%20OR%201=1',
        detectionOpportunity: 'WAF rule flagging sqlmap User-Agent and SQL metacharacters.',
        defenceAction: 'Rate-limit offending IPs and replace string-formatted SQL with parameterized queries.',
      },
      {
        step: 2,
        time: '11:20:08Z',
        phase: 'Exploit Attempt (SQLi)',
        mitreId: 'T1190',
        asset: 'user_repo.py',
        summary: 'Application logged SQL warning indicating unsanitized input reached the query parser.',
        logSnippet: 'Uncaught SQL syntax warning in legacy user_repo.py',
        detectionOpportunity: 'Monitor DB error rates and deploy SAST scanning in CI/CD.',
        defenceAction: 'Patch handler with bound placeholders and suppress raw DB errors.',
      },
    ],
    questions: [
      {
        id: 'inc3-tool',
        prompt: 'Which automated scanning tool appears in the WAF User-Agent?',
        placeholder: 'tool name',
        acceptedHashes: [sha256Lower('sqlmap'), sha256Lower('sqlmap/1.7')],
        points: 100,
      },
    ],
  },
];

export function getPublicSocIncidents() {
  return SERVER_SOC_INCIDENTS.map((inc) => ({
    id: inc.id,
    code: inc.code,
    title: inc.title,
    severity: inc.severity,
    scenarioType: inc.scenarioType,
    affectedAsset: inc.affectedAsset,
    linkedLabId: inc.linkedLabId,
    summary: inc.summary,
    datasetLabel: 'Synthetic Training Dataset',
    evidenceLogs: inc.evidenceLogs,
    replayStages: inc.replayStages,
    questions: inc.questions.map((q) => ({
      id: q.id,
      prompt: q.prompt,
      placeholder: q.placeholder,
      points: q.points,
    })),
  }));
}

export function verifySocQuestion(
  incidentId: string,
  questionId: string,
  answer: string
): { found: boolean; correct: boolean; points: number } {
  const inc = SERVER_SOC_INCIDENTS.find((i) => i.id === incidentId);
  if (!inc) return { found: false, correct: false, points: 0 };
  const q = inc.questions.find((item) => item.id === questionId);
  if (!q) return { found: false, correct: false, points: 0 };
  const candidate = Buffer.from(sha256Lower(answer), 'utf8');
  const correct = q.acceptedHashes.some((h) => {
    const ref = Buffer.from(h, 'utf8');
    return ref.length === candidate.length && crypto.timingSafeEqual(ref, candidate);
  });
  return { found: true, correct, points: correct ? q.points : 0 };
}

// ============================================================================
// Live Official CISA KEV Feed Proxy (Pinned HTTPS host, 15-min cache)
// ============================================================================

export interface CisaKevSummaryItem {
  cveID: string;
  vendorProject: string;
  product: string;
  vulnerabilityName: string;
  dateAdded: string;
  shortDescription: string;
  requiredAction: string;
  dueDate: string;
}

let kevCache: { fetchedAt: number; catalogVersion: string; items: CisaKevSummaryItem[] } | null = null;
const KEV_TTL_MS = 15 * 60 * 1000;

export async function fetchCisaKevFeed(): Promise<{
  live: boolean;
  source: string;
  catalogVersion: string;
  fetchedAt: string;
  items: CisaKevSummaryItem[];
  error?: string;
}> {
  if (kevCache && Date.now() - kevCache.fetchedAt < KEV_TTL_MS) {
    return {
      live: true,
      source: 'CISA Known Exploited Vulnerabilities Catalog',
      catalogVersion: kevCache.catalogVersion,
      fetchedAt: new Date(kevCache.fetchedAt).toISOString(),
      items: kevCache.items,
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(
      'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json',
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const json = (await res.json()) as {
      catalogVersion?: string;
      vulnerabilities?: CisaKevSummaryItem[];
    };
    const vulns = Array.isArray(json.vulnerabilities) ? json.vulnerabilities : [];
    const sorted = [...vulns]
      .sort((a, b) => (b.dateAdded || '').localeCompare(a.dateAdded || ''))
      .slice(0, 20)
      .map((v) => ({
        cveID: String(v.cveID || ''),
        vendorProject: String(v.vendorProject || ''),
        product: String(v.product || ''),
        vulnerabilityName: String(v.vulnerabilityName || ''),
        dateAdded: String(v.dateAdded || ''),
        shortDescription: String(v.shortDescription || ''),
        requiredAction: String(v.requiredAction || ''),
        dueDate: String(v.dueDate || ''),
      }));
    kevCache = {
      fetchedAt: Date.now(),
      catalogVersion: String(json.catalogVersion || 'unknown'),
      items: sorted,
    };
    return {
      live: true,
      source: 'CISA Known Exploited Vulnerabilities Catalog',
      catalogVersion: kevCache.catalogVersion,
      fetchedAt: new Date(kevCache.fetchedAt).toISOString(),
      items: sorted,
    };
  } catch {
    return {
      live: false,
      source: 'CISA Known Exploited Vulnerabilities Catalog',
      catalogVersion: '',
      fetchedAt: new Date().toISOString(),
      items: [],
      error:
        'Live CISA KEV feed is currently unreachable from this host. Curated official standards references below remain available.',
    };
  }
}

// ============================================================================
// DRAQENOR Community & Research Q&A Store (Server-Validated, Auth-Protected)
// ============================================================================

export interface CommunityReply {
  id: string;
  authorUid: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  category: 'Linux' | 'Networking' | 'SOC' | 'Web Security' | 'Career' | 'Research';
  title: string;
  body: string;
  authorUid: string;
  authorName: string;
  createdAt: string;
  replies: CommunityReply[];
}

const communityPosts: CommunityPost[] = [
  {
    id: 'post-welcome-brief',
    category: 'Research',
    title: 'DRAQENOR Community Standards & Lab Collaboration Guide',
    body: 'Share technical notes, debugging questions, blue-team playbooks, and career prep resources. Do not post active CTF flags or exam answer keys — help peers learn with hints and documentation.',
    authorUid: 'system',
    authorName: 'DRAQENOR Editorial',
    createdAt: '2026-12-01T09:00:00.000Z',
    replies: [],
  },
];

export function listCommunityPosts(): CommunityPost[] {
  return [...communityPosts];
}

export function createCommunityPost(
  authorUid: string,
  authorName: string,
  category: CommunityPost['category'],
  title: string,
  body: string
): CommunityPost {
  const post: CommunityPost = {
    id: `post_${crypto.randomUUID().slice(0, 10)}`,
    category,
    title: title.trim().slice(0, 140),
    body: body.trim().slice(0, 2000),
    authorUid,
    authorName: authorName.trim().slice(0, 80) || 'Learner',
    createdAt: new Date().toISOString(),
    replies: [],
  };
  communityPosts.unshift(post);
  if (communityPosts.length > 100) communityPosts.length = 100;
  return post;
}

export function replyToCommunityPost(
  postId: string,
  authorUid: string,
  authorName: string,
  body: string
): CommunityReply | null {
  const post = communityPosts.find((p) => p.id === postId);
  if (!post) return null;
  const reply: CommunityReply = {
    id: `rep_${crypto.randomUUID().slice(0, 10)}`,
    authorUid,
    authorName: authorName.trim().slice(0, 80) || 'Learner',
    body: body.trim().slice(0, 1000),
    createdAt: new Date().toISOString(),
  };
  post.replies.push(reply);
  return reply;
}

export function deleteCommunityPost(
  postId: string,
  actorUid: string,
  isAdmin: boolean
): { ok: boolean; status: number; error?: string } {
  const idx = communityPosts.findIndex((p) => p.id === postId);
  if (idx === -1) return { ok: false, status: 404, error: 'Discussion not found.' };
  const post = communityPosts[idx];
  if (post.authorUid !== actorUid && !isAdmin) {
    return { ok: false, status: 403, error: 'Only the author or an administrator may delete this post.' };
  }
  communityPosts.splice(idx, 1);
  return { ok: true, status: 200 };
}
