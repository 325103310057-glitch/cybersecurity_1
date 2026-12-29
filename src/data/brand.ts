export const DRAQENOR_BRAND = {
  name: 'DRAQENOR',
  descriptor: 'CYBER INTELLIGENCE ACADEMY',
  fullTitle: 'DRAQENOR — Cyber Intelligence Academy',
  tagline: 'INTELLIGENCE IS THE FIRST LINE OF DEFENCE.',
  designPhilosophy: 'PRECISION IN DARKNESS. CLARITY IN LIGHT.',
  supportingStatements: [
    'Know the Threat. Control the Future.',
    'Precision in Knowledge. Power in Defence.',
    'Think Beyond. Defend Ahead.',
  ],
} as const;

export interface BrandDivision {
  id: string;
  code: string;
  name: string;
  shortName: string;
  description: string;
  route: string;
  ctaLabel: string;
}

/**
 * Six official DRAQENOR institutional divisions mapped directly
 * to existing live platform modules and routes.
 */
export const BRAND_DIVISIONS: BrandDivision[] = [
  {
    id: 'academy',
    code: '01',
    name: 'DRAQENOR ACADEMY',
    shortName: 'Academy',
    description:
      'Structured cybersecurity education, progressive learning tiers, technical courses, and verifiable credentials.',
    route: '/paths',
    ctaLabel: 'Explore Curriculum',
  },
  {
    id: 'intelligence',
    code: '02',
    name: 'DRAQENOR INTELLIGENCE',
    shortName: 'Intelligence',
    description:
      'Curated threat intelligence lectures, verified educator channels, and analytical situational awareness.',
    route: '/youtube-hub',
    ctaLabel: 'Enter Video Hub',
  },
  {
    id: 'operations',
    code: '03',
    name: 'DRAQENOR OPERATIONS',
    shortName: 'Operations',
    description:
      'Practical defensive labs, isolated technical workbooks, and hands-on operational execution.',
    route: '/cyber-labs',
    ctaLabel: 'Launch Cyber Labs',
  },
  {
    id: 'defence',
    code: '04',
    name: 'DRAQENOR DEFENCE',
    shortName: 'Defence',
    description:
      'Server-verified defensive challenges, network security assessments, and incident response readiness.',
    route: '/challenges',
    ctaLabel: 'Open Challenges',
  },
  {
    id: 'research',
    code: '05',
    name: 'DRAQENOR RESEARCH',
    shortName: 'Research',
    description:
      'Authoritative standards, technical specifications, frameworks, and deep-domain security study.',
    route: '/resources',
    ctaLabel: 'View Library',
  },
  {
    id: 'careers',
    code: '06',
    name: 'DRAQENOR CAREERS',
    shortName: 'Careers',
    description:
      'Cybersecurity role pathways, skill progressions, certifications, and long-term professional trajectory.',
    route: '/careers',
    ctaLabel: 'Explore Careers',
  },
];
