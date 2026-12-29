import { COURSES } from '../src/data/catalog.ts';
import { getPublicCyberLabs } from './cyberLabsCatalog.ts';

export const PRODUCTION_SITE_ORIGIN = 'https://cybersecurity-1-uq5h.onrender.com';

interface SitemapEntry {
  path: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
}

const PUBLIC_STATIC_ROUTES: SitemapEntry[] = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/courses', changefreq: 'weekly', priority: '0.9' },
  { path: '/paths', changefreq: 'weekly', priority: '0.9' },
  { path: '/domains', changefreq: 'monthly', priority: '0.8' },
  { path: '/cyber-labs', changefreq: 'weekly', priority: '0.9' },
  { path: '/cyber-labs/packet-tracer', changefreq: 'weekly', priority: '0.9' },
  { path: '/youtube-hub', changefreq: 'weekly', priority: '0.8' },
  { path: '/labs', changefreq: 'weekly', priority: '0.8' },
  { path: '/challenges', changefreq: 'weekly', priority: '0.8' },
  { path: '/exams', changefreq: 'weekly', priority: '0.8' },
  { path: '/soc-centre', changefreq: 'weekly', priority: '0.8' },
  { path: '/missions', changefreq: 'weekly', priority: '0.8' },
  { path: '/threat-intel', changefreq: 'daily', priority: '0.8' },
  { path: '/ai-mentor', changefreq: 'weekly', priority: '0.7' },
  { path: '/ecosystem', changefreq: 'weekly', priority: '0.7' },
  { path: '/community', changefreq: 'daily', priority: '0.7' },
  { path: '/resources', changefreq: 'weekly', priority: '0.8' },
  { path: '/careers', changefreq: 'monthly', priority: '0.7' },
  { path: '/about', changefreq: 'monthly', priority: '0.7' },
  { path: '/contact', changefreq: 'monthly', priority: '0.6' },
  { path: '/verify', changefreq: 'monthly', priority: '0.6' },
];

const EXCLUDED_PREFIXES = [
  '/admin',
  '/dashboard',
  '/login',
  '/register',
  '/forgot-password',
  '/api',
  '/ws',
  '/skill-passport',
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function isAllowedPublicPath(routePath: string): boolean {
  if (!routePath.startsWith('/')) return false;
  if (routePath.includes('..') || routePath.includes('?') || routePath.includes('#')) {
    return false;
  }
  const lower = routePath.toLowerCase();
  if (EXCLUDED_PREFIXES.some((prefix) => lower === prefix || lower.startsWith(`${prefix}/`))) {
    return false;
  }
  if (lower.includes('/learn/') || lower.includes('/attempt')) {
    return false;
  }
  return true;
}

export function getSitemapEntries(): SitemapEntry[] {
  const seen = new Set<string>();
  const entries: SitemapEntry[] = [];

  const add = (entry: SitemapEntry) => {
    const normalized = entry.path === '/' ? '/' : entry.path.replace(/\/+$/, '');
    if (!isAllowedPublicPath(normalized)) return;
    if (seen.has(normalized)) return;
    seen.add(normalized);
    entries.push({ ...entry, path: normalized });
  };

  for (const route of PUBLIC_STATIC_ROUTES) {
    add(route);
  }

  // Only published courses from catalog
  for (const course of COURSES) {
    if (!course.published || !course.id) continue;
    add({
      path: `/courses/${encodeURIComponent(course.id)}`,
      changefreq: 'weekly',
      priority: '0.8',
    });
  }

  // Public Cyber Labs catalog detail pages
  for (const lab of getPublicCyberLabs()) {
    if (!lab.id) continue;
    add({
      path: `/cyber-labs/${encodeURIComponent(lab.id)}`,
      changefreq: 'weekly',
      priority: '0.7',
    });
  }

  return entries;
}

export function buildSitemapXml(): string {
  const lastmod = new Date().toISOString().slice(0, 10);
  const entries = getSitemapEntries();

  const urlNodes = entries.map((entry) => {
    const loc = `${PRODUCTION_SITE_ORIGIN}${entry.path}`;
    return [
      '  <url>',
      `    <loc>${escapeXml(loc)}</loc>`,
      `    <lastmod>${lastmod}</lastmod>`,
      `    <changefreq>${entry.changefreq}</changefreq>`,
      `    <priority>${entry.priority}</priority>`,
      '  </url>',
    ].join('\n');
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="https://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urlNodes,
    '</urlset>',
    '',
  ].join('\n');
}

export function buildRobotsTxt(): string {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /dashboard',
    'Disallow: /api/',
    'Disallow: /ws/',
    'Disallow: /login',
    'Disallow: /register',
    'Disallow: /forgot-password',
    'Disallow: /skill-passport',
    '',
    `Sitemap: ${PRODUCTION_SITE_ORIGIN}/sitemap.xml`,
    '',
  ].join('\n');
}
