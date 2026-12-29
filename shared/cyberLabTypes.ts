export type CyberLabCategory =
  | 'linux'
  | 'networking'
  | 'python'
  | 'bash'
  | 'web'
  | 'soc'
  | 'forensics'
  | 'cloud';

export type CyberLabDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export type LabExecutionMode = 'local_sandbox' | 'docker_runner';

export type LabTaskCheckKind =
  | 'workspace_file'
  | 'workspace_dir'
  | 'permissions'
  | 'script_output'
  | 'answer_check';

export interface PublicLabTask {
  id: string;
  title: string;
  instruction: string;
  hint: string;
  demoCommand?: string;
  points: number;
  checkKind: LabTaskCheckKind;
  requiresAnswer?: boolean;
  answerPlaceholder?: string;
}

export interface LabTopologyNode {
  id: string;
  label: string;
  ip: string;
  role: 'attacker' | 'firewall' | 'web' | 'dns' | 'db' | 'siem' | 'workstation';
  x: number;
  y: number;
  note: string;
}

export interface LabTopologyEdge {
  from: string;
  to: string;
  protocol: string;
  suspicious?: boolean;
}

export interface PublicCyberLab {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  category: CyberLabCategory;
  categoryLabel: string;
  difficulty: CyberLabDifficulty;
  linuxLevel?: number;
  durationMinutes: number;
  environmentLabel: string;
  pointsTotal: number;
  description: string;
  learningObjectives: string[];
  conceptNotes: Array<{ heading: string; body: string; command?: string }>;
  seededFilesPreview: string[];
  tasks: PublicLabTask[];
  topology?: {
    nodes: LabTopologyNode[];
    edges: LabTopologyEdge[];
  };
}

export interface LabBackendStatus {
  mode: LabExecutionMode;
  modeLabel: string;
  dockerRunnerConfigured: boolean;
  dockerRunnerHealthy: boolean;
  osInfo: string;
  pythonAvailable: boolean;
  bashAvailable: boolean;
  activeSessions: number;
  maxSessions: number;
  sessionTtlMinutes: number;
  tools: string[];
  transparencyNotice: string;
}

export interface LabSessionSummary {
  sessionId: string;
  labId: string;
  labTitle: string;
  ownerUid: string;
  ownerEmail: string;
  mode: LabExecutionMode;
  modeLabel: string;
  status: 'active' | 'expired' | 'terminated';
  createdAt: string;
  lastActivityAt: string;
  expiresAt: string;
  completedTaskIds: string[];
  pointsEarned: number;
  persistenceMode: 'persistent' | 'ephemeral';
  shellTabsOpen: number;
}

export interface LabWorkspaceFile {
  path: string;
  sizeBytes: number;
  modeOctal: string;
  isDirectory: boolean;
  modifiedAt: string;
}

export interface LabValidationResult {
  taskId: string;
  passed: boolean;
  message: string;
  pointsAwarded: number;
  completedTaskIds: string[];
  pointsEarned: number;
  totalTasks: number;
  allCompleted: boolean;
  checkedAt: string;
}

export const CYBER_LAB_CATEGORIES: Array<{
  id: CyberLabCategory | 'all';
  label: string;
  code: string;
}> = [
  { id: 'all', label: 'All Labs', code: '00' },
  { id: 'linux', label: 'Linux Academy (L1–L7)', code: '01' },
  { id: 'networking', label: 'Networking', code: '02' },
  { id: 'python', label: 'Python Security', code: '03' },
  { id: 'bash', label: 'Bash Automation', code: '04' },
  { id: 'web', label: 'Web Security', code: '05' },
  { id: 'soc', label: 'SOC Blue Team', code: '06' },
  { id: 'forensics', label: 'Digital Forensics', code: '07' },
  { id: 'cloud', label: 'Cloud & DevSecOps', code: '08' },
];
