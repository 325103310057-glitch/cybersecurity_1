export type PacketTracerDeviceRole =
  | 'router'
  | 'switch'
  | 'server'
  | 'pc'
  | 'firewall'
  | 'wireless_ap'
  | 'cloud';

export interface PtTopologyNode {
  id: string;
  label: string;
  role: PacketTracerDeviceRole;
  model: string;
  ip?: string;
  subnet?: string;
  gateway?: string;
  vlan?: string;
  x: number;
  y: number;
}

export interface PtTopologyEdge {
  from: string;
  to: string;
  fromInterface: string;
  toInterface: string;
  linkType: 'access' | 'trunk' | 'serial' | 'routed' | 'wireless';
  label?: string;
}

export interface PtCurriculumLevel {
  id: string;
  levelNumber: number;
  title: string;
  summary: string;
  topics: string[];
  labCodes: string[];
}

export interface PublicPacketTracerLab {
  id: string;
  code: string;
  levelNumber: number;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  durationMinutes: number;
  summary: string;
  objectives: string[];
  equipment: string[];
  topology: {
    nodes: PtTopologyNode[];
    edges: PtTopologyEdge[];
    vlanSummary: string[];
  };
  instructions: string[];
  configurationTasks: string[];
  expectedOutcome: string[];
  troubleshooting: string[];
  assessmentCriteria: string[];
  submissionInstructions: string;
  activityFileNotice: string;
  downloadUrls: {
    manual: string;
    config: string;
    topology: string;
  };
  supportsAutoConfigCheck: boolean;
}

export type PtSubmissionStatus =
  | 'pending_instructor_review'
  | 'auto_checked_pass'
  | 'auto_checked_needs_work'
  | 'approved'
  | 'revision_requested';

export interface PtSubmissionRecord {
  id: string;
  userId: string;
  studentName: string;
  studentEmail?: string;
  labId: string;
  labCode: string;
  labTitle: string;
  attemptNumber: number;
  originalFileName: string;
  fileExtension: string;
  fileSizeBytes: number;
  sha256: string;
  submittedAt: string;
  status: PtSubmissionStatus;
  completed: boolean;
  validationSummary: string;
  matchedChecks: string[];
  missingChecks: string[];
  instructorFeedback?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
}

export interface PublicPtAssessmentQuestion {
  id: string;
  topic: string;
  prompt: string;
  options: { id: string; label: string }[];
  marks: number;
}

export interface PublicPtAssessment {
  id: string;
  title: string;
  description: string;
  durationMinutes: number;
  passPercentage: number;
  totalMarks: number;
  questions: PublicPtAssessmentQuestion[];
}

export interface PtAssessmentResult {
  assessmentId: string;
  assessmentTitle: string;
  score: number;
  totalMarks: number;
  percentage: number;
  passed: boolean;
  submittedAt: string;
  breakdown: {
    questionId: string;
    topic: string;
    correct: boolean;
    selectedOption: string;
    correctOption: string;
    explanation: string;
  }[];
}
