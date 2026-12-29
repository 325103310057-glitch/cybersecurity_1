export type UserRole = 'student' | 'instructor' | 'admin' | 'super_admin';

export type CourseLevel =
  | 'Foundations'
  | 'Intermediate'
  | 'Advanced'
  | 'Specialization';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: UserRole;
  bio?: string;
  specialization?: string;
  suspended: boolean;
  emailVerified?: boolean;
  notificationsEnabled?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LessonItem {
  id: string;
  title: string;
  durationMinutes: number;
  summary: string;
  content: string[];
  codeExample?: string;
  keyTakeaways: string[];
  videoId?: string;
  externalRef?: { label: string; url: string };
}

export interface ModuleItem {
  id: string;
  title: string;
  description: string;
  lessons: LessonItem[];
}

export interface CourseItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  level: CourseLevel;
  duration: string;
  instructorName: string;
  imageUrl: string;
  prerequisites: string[];
  objectives: string[];
  modules: ModuleItem[];
  published: boolean;
  lessonCount: number;
  completionRequirement: string;
}

export interface LearningPathItem {
  id: string;
  levelNumber: string;
  level: CourseLevel;
  title: string;
  subtitle: string;
  description: string;
  topics: string[];
  courseIds: string[];
  estimatedDuration: string;
  outcomeRole: string;
}

export interface YouTubeChannelItem {
  id: string;
  name: string;
  handle: string;
  category:
    | 'Networking & Fundamentals'
    | 'Ethical Hacking & Penetration Testing'
    | 'Linux & Programming'
    | 'Web Security'
    | 'SOC & Defensive Security'
    | 'Cloud & DevSecOps';
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'All Levels';
  description: string;
  officialUrl: string;
  verified: boolean;
  relatedCourseIds: string[];
}

export type VideoCategory =
  | 'Cybersecurity Fundamentals'
  | 'Computer Networking'
  | 'Linux'
  | 'Python for Cybersecurity'
  | 'Ethical Hacking'
  | 'Penetration Testing'
  | 'Web Application Security'
  | 'OWASP'
  | 'Cryptography'
  | 'Digital Forensics'
  | 'SOC Operations'
  | 'SIEM'
  | 'Incident Response'
  | 'Cloud Security'
  | 'DevSecOps'
  | 'Career Preparation';

export interface YouTubeVideoItem {
  id: string;
  youtubeId: string;
  title: string;
  channelName: string;
  category: VideoCategory;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  description: string;
  courseId?: string;
  moduleId?: string;
  lessonId?: string;
  embedAllowed: boolean;
  verified: boolean;
  updatedAt?: unknown;
}

export interface VideoProgressRecord {
  id: string;
  userId: string;
  videoId: string;
  youtubeId: string;
  videoTitle: string;
  channelName: string;
  category: string;
  watched: boolean;
  courseId?: string;
  updatedAt?: unknown;
}

export interface LabTaskItem {
  id: string;
  title: string;
  instruction: string;
  hint: string;
  verificationNote: string;
}

export interface LabItem {
  id: string;
  title: string;
  category: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: string;
  environmentType: string;
  description: string;
  objectives: string[];
  prerequisites: string[];
  safetyNotice: string;
  tasks: LabTaskItem[];
  relatedCourseId: string;
}

export interface PublicChallengeItem {
  id: string;
  title: string;
  category:
    | 'Networking'
    | 'Linux'
    | 'Web Security'
    | 'Cryptography'
    | 'Forensics'
    | 'Defensive Security'
    | 'Programming';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  points: number;
  description: string;
  objective: string;
  artifact: string;
  hint: string;
  answerFormat: string;
}

export type ExamQuestionType = 'single' | 'multiple' | 'boolean' | 'scenario';

export interface PublicExamQuestion {
  id: string;
  type: ExamQuestionType;
  topic: string;
  prompt: string;
  scenario?: string;
  options: { id: string; label: string }[];
  marks: number;
}

export interface PublicExam {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: 'Foundations' | 'Intermediate' | 'Advanced';
  durationMinutes: number;
  totalMarks: number;
  negativeMark: number;
  passPercentage: number;
  instructions: string[];
  questionCount: number;
  questions: PublicExamQuestion[];
}

export interface ExamScoreBreakdown {
  questionId: string;
  topic: string;
  selected: string[];
  correctOptions: string[];
  isCorrect: boolean;
  isUnanswered: boolean;
  marksAwarded: number;
  explanation: string;
}

export interface ExamScoreResponse {
  examId: string;
  examTitle: string;
  score: number;
  totalMarks: number;
  percentage: number;
  passed: boolean;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  topicBreakdown: Record<string, { correct: number; total: number }>;
  details: ExamScoreBreakdown[];
}

export interface EnrollmentRecord {
  id: string;
  userId: string;
  courseId: string;
  courseTitle: string;
  status: 'active' | 'completed';
  progressPercent: number;
  completedLessons: number;
  totalLessons: number;
  lastLessonId?: string;
  enrolledAt?: unknown;
  updatedAt?: unknown;
}

export interface BookmarkRecord {
  id: string;
  userId: string;
  itemId: string;
  itemType: 'course' | 'lesson' | 'channel' | 'video' | 'lab' | 'resource';
  title: string;
  subtitle?: string;
  url?: string;
  createdAt?: unknown;
}

export interface CertificateRecord {
  id: string;
  certificateCode: string;
  userId: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  status: 'valid' | 'revoked';
  issuedAt?: unknown;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: 'course' | 'exam' | 'certificate' | 'announcement' | 'system';
  read: boolean;
  link?: string;
  createdAt?: unknown;
}
