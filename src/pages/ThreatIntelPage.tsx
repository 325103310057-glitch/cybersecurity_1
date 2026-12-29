import { useEffect, useState } from 'react';
import { ExternalLink, RefreshCw, Search, ShieldAlert } from 'lucide-react';

interface CisaKevItem {
  cveID: string;
  vendorProject: string;
  product: string;
  vulnerabilityName: string;
  dateAdded: string;
  shortDescription: string;
  requiredAction: string;
  dueDate: string;
}

const OFFICIAL_SOURCES = [
  {
    name: 'NIST National Vulnerability Database (NVD)',
    category: 'CVE Database',
    description: 'Authoritative U.S. repository of standards-based vulnerability management data and CVSS severity scores.',
    url: 'https://nvd.nist.gov/',
  },
  {
    name: 'CISA Known Exploited Vulnerabilities (KEV)',
    category: 'Active Exploitation',
    description: 'Authoritative catalog of vulnerabilities verified to be actively exploited in the wild.',
    url: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',
  },
  {
    name: 'MITRE ATT&CK Enterprise Matrix',
    category: 'Threat Frameworks',
    description: 'Globally accessible knowledge base of adversary tactics, techniques, and defensive mitigations.',
    url: 'https://attack.mitre.org/',
  },
  {
    name: 'OWASP Top 10 & Testing Guide',
    category: 'Web Application Security',
    description: 'Consensus standard awareness document for critical web application security risks.',
    url: 'https://owasp.org/www-project-top-ten/',
  },
  {
    name: 'CERT-In Security Advisories',
    category: 'National Advisories',
    description: 'Official Indian Computer Emergency Response Team vulnerability notes and defensive guidelines.',
    url: 'https://www.cert-in.org.in/',
  },
  {
    name: 'PortSwigger Web Security Academy',
    category: 'Research & Reference',
    description: 'In-depth technical documentation covering HTTP vulnerabilities, SQLi, XSS, SSRF, and auth flaws.',
    url: 'https://portswigger.net/web-security',
  },
];

export function ThreatIntelPage() {
  const [items, setItems] = useState<CisaKevItem[]>([]);
  const [live, setLive] = useState<boolean | null>(null);
  const [catalogVersion, setCatalogVersion] = useState('');
  const [fetchedAt, setFetchedAt] = useState('');
  const [feedError, setFeedError] = useState('');
  const [queryText, setQueryText] = useState('');
  const [loading, setLoading] = useState(true);

  const loadFeed = async () => {
    setLoading(true);
    setFeedError('');
    try {
      const res = await fetch('/api/threat-intel/cisa-kev');
      const data = (await res.json()) as {
        live: boolean;
        catalogVersion: string;
        fetchedAt: string;
        items: CisaKevItem[];
        error?: string;
      };
      setLive(Boolean(data.live));
      setCatalogVersion(data.catalogVersion || '');
      setFetchedAt(data.fetchedAt || '');
      setItems(data.items || []);
      if (data.error) setFeedError(data.error);
    } catch {
      setLive(false);
      setFeedError('Unable to reach backend threat intelligence proxy.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFeed();
  }, []);

  const filtered = items.filter((item) => {
    const q = queryText.trim().toLowerCase();
    if (!q) return true;
    return `${item.cveID} ${item.vendorProject} ${item.product} ${item.vulnerabilityName} ${item.shortDescription}`
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="bg-[#080C12] text-[#F2F6F9] min-h-dvh">
      <section className="border-b border-[#2A3946] glacial-sheen">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#8BC7D8]">
              Division H // Threat Intelligence Observatory
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-medium tracking-tight">
              Threat Intelligence Observatory
            </h1>
            <p className="text-sm text-[#A9B8C5] leading-relaxed">
              Verified CVE advisories proxied directly from the official CISA Known Exploited Vulnerabilities feed alongside attributable standards references. Zero fabricated telemetry.
            </p>
          </div>
          <div className="border border-[#2A3946] bg-[#121B25] p-4 space-y-2 w-full lg:w-auto lg:min-w-[260px]">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8BC7D8]">
                CISA KEV Feed
              </span>
              <button
                type="button"
                onClick={() => void loadFeed()}
                className="text-[#A9B8C5] hover:text-[#8BC7D8] cursor-pointer"
                aria-label="Refresh feed"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
            <p className={`text-xs font-medium ${live ? 'text-[#64B99A]' : 'text-[#D6A75D]'}`}>
              {loading
                ? 'Querying official feed...'
                : live
                ? `Live • Catalog v${catalogVersion}`
                : 'Live feed unavailable'}
            </p>
            {fetchedAt && (
              <p className="font-mono text-[10px] text-[#586B79]">
                Checked {new Date(fetchedAt).toLocaleString()}
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-6 py-12 space-y-12">
        {/* Live CISA KEV Advisories */}
        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#8BC7D8]" />
              <h2 className="font-display text-2xl font-medium">
                Recent CISA Known Exploited Vulnerabilities
              </h2>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#A9B8C5] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Filter CVE, vendor, product..."
                className="bg-[#121B25] border border-[#2A3946] pl-8 pr-3 py-1.5 text-xs text-[#F2F6F9] placeholder:text-[#586B79] focus:border-[#8BC7D8] focus:outline-none w-60"
              />
            </div>
          </div>

          {feedError && (
            <div className="p-4 border border-[#D6A75D]/45 bg-[#121B25] text-xs text-[#D6A75D]">
              {feedError}
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center font-mono text-xs text-[#8BC7D8] uppercase tracking-[0.2em]">
              Fetching official CISA advisories...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-8 border border-[#2A3946] bg-[#121B25] text-xs text-[#A9B8C5]">
              {items.length === 0
                ? 'No live CVE entries loaded. Use the official authoritative sources below.'
                : 'No CVEs match your search filter.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 border-t border-l border-[#2A3946]">
              {filtered.map((item) => (
                <article
                  key={item.cveID}
                  className="p-5 border-r border-b border-[#2A3946] bg-[#121B25] space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                    <span className="text-[#8BC7D8]">{item.cveID}</span>
                    <span className="text-[#A9B8C5]">Added {item.dateAdded}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#F2F6F9]">
                    {item.vendorProject} — {item.product}
                  </h3>
                  <p className="text-xs text-[#C5D1DA] leading-relaxed">{item.shortDescription}</p>
                  <p className="text-[11px] text-[#64B99A] border-t border-[#2A3946]/70 pt-2">
                    Remediation: {item.requiredAction}
                  </p>
                  <div className="flex items-center justify-between text-[10px] font-mono pt-1">
                    <span className="text-[#D6A75D]">Due {item.dueDate}</span>
                    <a
                      href={`https://nvd.nist.gov/vuln/detail/${encodeURIComponent(item.cveID)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#8BC7D8] hover:underline"
                    >
                      <span>View on NIST NVD</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Official Attributable Standards & Sources */}
        <section className="space-y-5">
          <div className="space-y-1 border-b border-[#2A3946] pb-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8BC7D8]">
              Verified External Sources
            </p>
            <h2 className="font-display text-2xl font-medium">
              Authoritative Intelligence &amp; Standards Directory
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[#2A3946]">
            {OFFICIAL_SOURCES.map((src) => (
              <a
                key={src.name}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group p-6 border-r border-b border-[#2A3946] bg-[#121B25] hover:bg-[#18212B] transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8BC7D8]">
                    {src.category}
                  </span>
                  <h3 className="text-sm font-medium text-[#F2F6F9] group-hover:text-[#8BC7D8] transition-colors">
                    {src.name}
                  </h3>
                  <p className="text-xs text-[#A9B8C5] leading-relaxed">{src.description}</p>
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#8BC7D8]">
                  <span>Open Official Source</span>
                  <ExternalLink className="w-3 h-3" />
                </span>
              </a>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
