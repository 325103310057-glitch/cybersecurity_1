import type { YouTubeChannelItem } from '../../shared/types';

export const YOUTUBE_CATEGORIES: YouTubeChannelItem['category'][] = [
  'Networking & Fundamentals',
  'Ethical Hacking & Penetration Testing',
  'Linux & Programming',
  'Web Security',
  'SOC & Defensive Security',
  'Cloud & DevSecOps',
];

/**
 * Curated official cybersecurity educator channels.
 * All links point directly to verified official YouTube channel pages.
 * No fabricated video IDs or titles are included.
 */
export const DEFAULT_YOUTUBE_CHANNELS: YouTubeChannelItem[] = [
  // Networking and fundamentals
  {
    id: 'yt-professor-messer',
    name: 'Professor Messer',
    handle: '@professormesser',
    category: 'Networking & Fundamentals',
    level: 'Beginner',
    description:
      'Structured CompTIA A+, Network+, and Security+ training courses focused on core networking and defensive fundamentals.',
    officialUrl: 'https://www.youtube.com/@professormesser',
    verified: true,
    relatedCourseIds: ['course-linux-networking'],
  },
  {
    id: 'yt-powercert',
    name: 'PowerCert Animated Videos',
    handle: '@PowerCertAnimatedVideos',
    category: 'Networking & Fundamentals',
    level: 'Beginner',
    description:
      'Clear visual explanations of TCP/IP, DNS, routing, hardware architecture, and operating system fundamentals.',
    officialUrl: 'https://www.youtube.com/@PowerCertAnimatedVideos',
    verified: true,
    relatedCourseIds: ['course-linux-networking'],
  },
  {
    id: 'yt-networkchuck',
    name: 'NetworkChuck',
    handle: '@NetworkChuck',
    category: 'Networking & Fundamentals',
    level: 'Beginner',
    description:
      'Accessible hands-on walkthroughs covering home networking, Linux basics, Docker, and cloud fundamentals.',
    officialUrl: 'https://www.youtube.com/@NetworkChuck',
    verified: true,
    relatedCourseIds: ['course-linux-networking', 'course-python-security'],
  },
  {
    id: 'yt-david-bombal',
    name: 'David Bombal',
    handle: '@davidbombal',
    category: 'Networking & Fundamentals',
    level: 'Intermediate',
    description:
      'Deep-dive interviews and practical labs spanning Cisco networking, packet analysis, Linux, and ethical cybersecurity.',
    officialUrl: 'https://www.youtube.com/@davidbombal',
    verified: true,
    relatedCourseIds: ['course-linux-networking'],
  },

  // Ethical hacking and penetration testing
  {
    id: 'yt-the-cyber-mentor',
    name: 'The Cyber Mentor',
    handle: '@TCMSecurityAcademy',
    category: 'Ethical Hacking & Penetration Testing',
    level: 'Intermediate',
    description:
      'Practical penetration testing methodology, Active Directory security labs, and career-oriented security training.',
    officialUrl: 'https://www.youtube.com/@TCMSecurityAcademy',
    verified: true,
    relatedCourseIds: ['course-web-owasp', 'course-soc-ir'],
  },
  {
    id: 'yt-john-hammond',
    name: 'John Hammond',
    handle: '@_JohnHammond',
    category: 'Ethical Hacking & Penetration Testing',
    level: 'Intermediate',
    description:
      'Malware analysis, CTF walkthroughs, reverse engineering insights, and defensive security awareness briefings.',
    officialUrl: 'https://www.youtube.com/@_JohnHammond',
    verified: true,
    relatedCourseIds: ['course-soc-ir'],
  },
  {
    id: 'yt-hackersploit',
    name: 'HackerSploit',
    handle: '@HackerSploit',
    category: 'Ethical Hacking & Penetration Testing',
    level: 'Intermediate',
    description:
      'Structured red team and blue team video series covering Linux hardening, vulnerability scanning, and pentesting.',
    officialUrl: 'https://www.youtube.com/@HackerSploit',
    verified: true,
    relatedCourseIds: ['course-linux-networking', 'course-web-owasp'],
  },
  {
    id: 'yt-nahamsec',
    name: 'NahamSec',
    handle: '@NahamSec',
    category: 'Ethical Hacking & Penetration Testing',
    level: 'Advanced',
    description:
      'Authorized bug bounty reconnaissance methodologies, web application testing workshops, and researcher interviews.',
    officialUrl: 'https://www.youtube.com/@NahamSec',
    verified: true,
    relatedCourseIds: ['course-web-owasp'],
  },
  {
    id: 'yt-liveoverflow',
    name: 'LiveOverflow',
    handle: '@LiveOverflow',
    category: 'Ethical Hacking & Penetration Testing',
    level: 'Advanced',
    description:
      'First-principles explorations of binary exploitation, browser internals, protocol security, and CTF challenges.',
    officialUrl: 'https://www.youtube.com/@LiveOverflow',
    verified: true,
    relatedCourseIds: ['course-crypto-identity'],
  },
  {
    id: 'yt-ippsec',
    name: 'IppSec',
    handle: '@ippsec',
    category: 'Ethical Hacking & Penetration Testing',
    level: 'Advanced',
    description:
      'Methodical authorized lab walkthroughs emphasizing disciplined enumeration, documentation, and post-exploitation analysis.',
    officialUrl: 'https://www.youtube.com/@ippsec',
    verified: true,
    relatedCourseIds: ['course-soc-ir'],
  },

  // Linux and programming
  {
    id: 'yt-freecodecamp',
    name: 'freeCodeCamp.org',
    handle: '@freecodecamp',
    category: 'Linux & Programming',
    level: 'All Levels',
    description:
      'Full-length open courses on Python, Linux system administration, networking, cryptography, and secure software engineering.',
    officialUrl: 'https://www.youtube.com/@freecodecamp',
    verified: true,
    relatedCourseIds: ['course-python-security', 'course-linux-networking'],
  },
  {
    id: 'yt-traversy-media',
    name: 'Traversy Media',
    handle: '@TraversyMedia',
    category: 'Linux & Programming',
    level: 'Beginner',
    description:
      'Pragmatic web architecture, REST API, and TypeScript tutorials essential for understanding modern application attack surfaces.',
    officialUrl: 'https://www.youtube.com/@TraversyMedia',
    verified: true,
    relatedCourseIds: ['course-web-owasp'],
  },

  // Web security
  {
    id: 'yt-portswigger',
    name: 'PortSwigger',
    handle: '@PortSwigger',
    category: 'Web Security',
    level: 'Intermediate',
    description:
      'Official web security research talks, Burp Suite guides, and application vulnerability breakdowns from the Web Security Academy team.',
    officialUrl: 'https://www.youtube.com/@PortSwigger',
    verified: true,
    relatedCourseIds: ['course-web-owasp'],
  },
  {
    id: 'yt-owasp',
    name: 'OWASP Foundation',
    handle: '@OWASPGLOBAL',
    category: 'Web Security',
    level: 'All Levels',
    description:
      'Official conference presentations, AppSec standards briefings, and open-source security project talks.',
    officialUrl: 'https://www.youtube.com/@OWASPGLOBAL',
    verified: true,
    relatedCourseIds: ['course-web-owasp'],
  },
  {
    id: 'yt-rana-khalil',
    name: 'Rana Khalil',
    handle: '@RanaKhalil101',
    category: 'Web Security',
    level: 'Intermediate',
    description:
      'Methodical walkthroughs of authorized PortSwigger Web Security Academy labs with clear root-cause remediation notes.',
    officialUrl: 'https://www.youtube.com/@RanaKhalil101',
    verified: true,
    relatedCourseIds: ['course-web-owasp'],
  },

  // SOC and defensive security
  {
    id: 'yt-cyberdefenders',
    name: 'CyberDefenders',
    handle: '@CyberDefenders',
    category: 'SOC & Defensive Security',
    level: 'Intermediate',
    description:
      'Blue-team training, digital forensics lab walkthroughs, threat hunting, and SOC investigation techniques.',
    officialUrl: 'https://www.youtube.com/@CyberDefenders',
    verified: true,
    relatedCourseIds: ['course-soc-ir'],
  },
  {
    id: 'yt-simply-cyber',
    name: 'Simply Cyber',
    handle: '@SimplyCyber',
    category: 'SOC & Defensive Security',
    level: 'Beginner',
    description:
      'Daily threat briefings, GRC career advice, SOC workflow education, and practitioner community interviews.',
    officialUrl: 'https://www.youtube.com/@SimplyCyber',
    verified: true,
    relatedCourseIds: ['course-soc-ir'],
  },
  {
    id: 'yt-security-onion',
    name: 'Security Onion',
    handle: '@SecurityOnion',
    category: 'SOC & Defensive Security',
    level: 'Advanced',
    description:
      'Official tutorials on open-source network security monitoring, enterprise threat hunting, and log management.',
    officialUrl: 'https://www.youtube.com/@SecurityOnion',
    verified: true,
    relatedCourseIds: ['course-soc-ir'],
  },

  // Cloud and DevSecOps
  {
    id: 'yt-microsoft-security',
    name: 'Microsoft Security',
    handle: '@MicrosoftSecurity',
    category: 'Cloud & DevSecOps',
    level: 'Intermediate',
    description:
      'Enterprise identity defense, zero-trust architecture, cloud workload protection, and Sentinel SIEM briefings.',
    officialUrl: 'https://www.youtube.com/@MicrosoftSecurity',
    verified: true,
    relatedCourseIds: ['course-cloud-zero-trust'],
  },
  {
    id: 'yt-aws',
    name: 'AWS',
    handle: '@amazonwebservices',
    category: 'Cloud & DevSecOps',
    level: 'Intermediate',
    description:
      'Official cloud architecture talks, IAM security deep dives, and re:Inforce defensive engineering sessions.',
    officialUrl: 'https://www.youtube.com/@amazonwebservices',
    verified: true,
    relatedCourseIds: ['course-cloud-zero-trust'],
  },
  {
    id: 'yt-google-cloud-tech',
    name: 'Google Cloud Tech',
    handle: '@googlecloudtech',
    category: 'Cloud & DevSecOps',
    level: 'Intermediate',
    description:
      'Official engineering guides covering IAM, VPC security, Kubernetes hardening, and Firebase security architecture.',
    officialUrl: 'https://www.youtube.com/@googlecloudtech',
    verified: true,
    relatedCourseIds: ['course-cloud-zero-trust'],
  },
  {
    id: 'yt-techworld-nana',
    name: 'TechWorld with Nana',
    handle: '@TechWorldwithNana',
    category: 'Cloud & DevSecOps',
    level: 'Beginner',
    description:
      'Clear DevOps and DevSecOps foundations spanning Linux, containers, Kubernetes, Terraform, and CI/CD pipelines.',
    officialUrl: 'https://www.youtube.com/@TechWorldwithNana',
    verified: true,
    relatedCourseIds: ['course-cloud-zero-trust', 'course-linux-networking'],
  },
];
