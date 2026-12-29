import type { VideoCategory, YouTubeVideoItem } from '../../shared/types';

export const VIDEO_CATEGORIES: VideoCategory[] = [
  'Cybersecurity Fundamentals',
  'Computer Networking',
  'Linux',
  'Python for Cybersecurity',
  'Ethical Hacking',
  'Penetration Testing',
  'Web Application Security',
  'OWASP',
  'Cryptography',
  'Digital Forensics',
  'SOC Operations',
  'SIEM',
  'Incident Response',
  'Cloud Security',
  'DevSecOps',
  'Career Preparation',
];

export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const seg = parsed.pathname.split('/').filter(Boolean)[0] || '';
      return /^[a-zA-Z0-9_-]{11}$/.test(seg) ? seg : null;
    }
    if (host === 'youtube.com' || host === 'youtube-nocookie.com' || host === 'm.youtube.com') {
      const v = parsed.searchParams.get('v') || '';
      if (/^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = parsed.pathname.split('/').filter(Boolean);
      const embedIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live');
      if (embedIdx >= 0 && parts[embedIdx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[embedIdx + 1])) {
        return parts[embedIdx + 1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function getYouTubeThumbnailUrl(youtubeId: string): string {
  return `https://i.ytimg.com/vi/${encodeURIComponent(youtubeId)}/hqdefault.jpg`;
}

export function getYouTubeWatchUrl(youtubeId: string): string {
  return `https://www.youtube.com/watch?v=${encodeURIComponent(youtubeId)}`;
}

/**
 * Every video below was verified live via YouTube oEmbed API.
 * Titles, authors, and video IDs match YouTube's canonical records verbatim.
 */
export const VERIFIED_YOUTUBE_VIDEOS: YouTubeVideoItem[] = [
  {
    id: 'vid-cia-triad',
    youtubeId: 'SBcDGb9l6yo',
    title: 'The CIA Triad - CompTIA Security+ SY0-701 - 1.2',
    channelName: 'Professor Messer',
    category: 'Cybersecurity Fundamentals',
    level: 'Beginner',
    description:
      'Foundational Security+ lecture examining Confidentiality, Integrity, and Availability with practical security control examples.',
    courseId: 'course-linux-networking',
    lessonId: 'les-ln-301',
    embedAllowed: true,
    verified: true,
  },
  {
    id: 'vid-dns-powercert',
    youtubeId: 'mpQZVYPuDGU',
    title: 'How a DNS Server (Domain Name System) works.',
    channelName: 'PowerCert Animated Videos',
    category: 'Computer Networking',
    level: 'Beginner',
    description:
      'Animated visual walkthrough illustrating DNS resolvers, root servers, TLD lookups, and authoritative name resolution.',
    courseId: 'course-linux-networking',
    lessonId: 'les-ln-202',
    embedAllowed: true,
    verified: true,
  },
  {
    id: 'vid-osi-model',
    youtubeId: 'vv4y_uOneC0',
    title: 'OSI Model Explained | OSI Animation | Open System Interconnection Model | OSI 7 layers | TechTerms',
    channelName: 'TechTerms',
    category: 'Computer Networking',
    level: 'Beginner',
    description:
      'Clear layered animation walking through all seven layers of the OSI networking reference model from physical signaling to application protocols.',
    courseId: 'course-linux-networking',
    lessonId: 'les-ln-201',
    embedAllowed: true,
    verified: true,
  },
  {
    id: 'vid-network-course',
    youtubeId: 'qiQR5rTSshw',
    title: 'Computer Networking Course - Network Engineering [CompTIA Network+ Exam Prep]',
    channelName: 'freeCodeCamp.org',
    category: 'Computer Networking',
    level: 'Beginner',
    description:
      'Comprehensive full-length networking course covering TCP/IP addressing, subnetting, routing, switching, firewalls, and security baselines.',
    courseId: 'course-linux-networking',
    lessonId: 'les-ln-201',
    embedAllowed: true,
    verified: true,
  },
  {
    id: 'vid-linux-hackers',
    youtubeId: 'lZAoFs75_cs',
    title: 'Linux for Ethical Hackers (Kali Linux Tutorial)',
    channelName: 'freeCodeCamp.org',
    category: 'Linux',
    level: 'Beginner',
    description:
      'Hands-on Linux terminal primer covering filesystem layout, permissions, users, networking commands, and scripting essentials for security labs.',
    courseId: 'course-linux-networking',
    lessonId: 'les-ln-101',
    embedAllowed: true,
    verified: true,
  },
  {
    id: 'vid-virtual-machines',
    youtubeId: 'wX75Z-4MEoM',
    title: 'you need to learn Virtual Machines RIGHT NOW!! (Kali Linux VM, Ubuntu, Windows)',
    channelName: 'NetworkChuck',
    category: 'Cybersecurity Fundamentals',
    level: 'Beginner',
    description:
      'Setting up isolated virtual machine sandboxes safely for practicing Linux, Windows, and defensive security labs.',
    courseId: 'course-linux-networking',
    lessonId: 'les-ln-102',
    embedAllowed: true,
    verified: true,
  },
  {
    id: 'vid-python-full',
    youtubeId: 'rfscVS0vtbw',
    title: 'Learn Python - Full Course for Beginners [Tutorial]',
    channelName: 'freeCodeCamp.org',
    category: 'Python for Cybersecurity',
    level: 'Beginner',
    description:
      'Complete Python fundamentals covering data structures, functions, file handling, and scripting patterns essential for security automation.',
    courseId: 'course-python-security',
    lessonId: 'les-py-101',
    embedAllowed: true,
    verified: true,
  },
  {
    id: 'vid-non-repudiation',
    youtubeId: 'XxnCxPEllMg',
    title: 'Non-repudiation - CompTIA Security+ SY0-701 - 1.2',
    channelName: 'Professor Messer',
    category: 'Cryptography',
    level: 'Intermediate',
    description:
      'Explains hashing, digital signatures, and proof-of-origin cryptography controls used to guarantee non-repudiation.',
    courseId: 'course-crypto-identity',
    lessonId: 'les-cr-101',
    embedAllowed: true,
    verified: true,
  },
  {
    id: 'vid-sqli-rana',
    youtubeId: '1nJgupaUPEQ',
    title: 'SQL Injection | Complete Guide',
    channelName: 'Rana Khalil',
    category: 'OWASP',
    level: 'Intermediate',
    description:
      'In-depth explanation of SQL injection root causes, authorized lab exploitation techniques, and parameterized query remediation.',
    courseId: 'course-web-owasp',
    lessonId: 'les-ws-201',
    embedAllowed: true,
    verified: true,
  },
  {
    id: 'vid-webapp-pentest',
    youtubeId: '2_lswM1S264',
    title: 'Ethical Hacking 101: Web App Penetration Testing - a full course for beginners',
    channelName: 'freeCodeCamp.org',
    category: 'Web Application Security',
    level: 'Intermediate',
    description:
      'Structured web application testing course examining authentication flaws, access control, OWASP Top 10 risks, and defensive fixes.',
    courseId: 'course-web-owasp',
    lessonId: 'les-ws-101',
    embedAllowed: true,
    verified: true,
  },
  {
    id: 'vid-network-pentest',
    youtubeId: '3Kq1MIfTWCE',
    title: 'Full Ethical Hacking Course - Network Penetration Testing for Beginners (2019)',
    channelName: 'freeCodeCamp.org',
    category: 'Ethical Hacking',
    level: 'Intermediate',
    description:
      'Comprehensive network assessment methodology covering scoping, reconnaissance, enumeration, and defensive remediation reporting.',
    courseId: 'course-web-owasp',
    lessonId: 'les-ws-102',
    embedAllowed: true,
    verified: true,
  },
  {
    id: 'vid-liveoverflow-guide',
    youtubeId: '2TofunAI6fU',
    title: 'The Secret step-by-step Guide to learn Hacking',
    channelName: 'LiveOverflow',
    category: 'Penetration Testing',
    level: 'Intermediate',
    description:
      'Pragmatic engineering perspective on learning computer science, protocols, and authorized security research from first principles.',
    courseId: 'course-soc-ir',
    lessonId: 'les-soc-101',
    embedAllowed: true,
    verified: true,
  },
  {
    id: 'vid-zero-trust',
    youtubeId: 'zC_Pndpg8-c',
    title: 'Zero Trust - CompTIA Security+ SY0-701 - 1.2',
    channelName: 'Professor Messer',
    category: 'Cloud Security',
    level: 'Intermediate',
    description:
      'Architectural overview of control planes, policy engines, identity verification, and eliminating implicit network trust.',
    courseId: 'course-cloud-zero-trust',
    lessonId: 'les-cz-101',
    embedAllowed: true,
    verified: true,
  },
  {
    id: 'vid-docker-nana',
    youtubeId: '3c-iBn73dDE',
    title: 'Docker Tutorial for Beginners [FULL COURSE in 3 Hours]',
    channelName: 'TechWorld with Nana',
    category: 'DevSecOps',
    level: 'Beginner',
    description:
      'Foundational container engineering essential for understanding container isolation, image hardening, and reproducible CI/CD builds.',
    courseId: 'course-cloud-zero-trust',
    lessonId: 'les-cz-103',
    embedAllowed: true,
    verified: true,
  },
  {
    id: 'vid-k8s-nana',
    youtubeId: 'X48VuDVv0do',
    title: 'Kubernetes Tutorial for Beginners [FULL COURSE in 4 Hours]',
    channelName: 'TechWorld with Nana',
    category: 'Cloud Security',
    level: 'Advanced',
    description:
      'Cluster architecture, pods, namespaces, secrets, and deployment pipelines foundational to modern cloud security engineering.',
    courseId: 'course-cloud-zero-trust',
    lessonId: 'les-cz-102',
    embedAllowed: true,
    verified: true,
  },
  {
    id: 'vid-crashcourse-cyber',
    youtubeId: 'bPVaOlJ6ln0',
    title: 'Cybersecurity: Crash Course Computer Science #31',
    channelName: 'CrashCourse',
    category: 'Cybersecurity Fundamentals',
    level: 'Beginner',
    description:
      'Concise historical and conceptual introduction to threat modeling, authentication, access control, and software defense.',
    courseId: 'course-linux-networking',
    lessonId: 'les-ln-302',
    embedAllowed: true,
    verified: true,
  },
  {
    id: 'vid-hacker-roadmap',
    youtubeId: '5xWnmUEi1Qw',
    title: 'the hacker’s roadmap (how to get started in IT in 2025)',
    channelName: 'NetworkChuck',
    category: 'Career Preparation',
    level: 'Beginner',
    description:
      'Structured career guidance mapping foundational IT, networking, Linux, and cloud competencies to entry-level security roles.',
    courseId: 'course-soc-ir',
    lessonId: 'les-soc-103',
    embedAllowed: true,
    verified: true,
  },
];
