/** Shared TypeScript types for IAAPAS */

// ========================
// Database Entities
// ========================

export interface Branch {
  branchId: number;
  branchCode: string;
  branchName: string;
  description?: string;
  isActive: number;
  createdAt: Date;
}

export interface AcademicYear {
  yearId: number;
  yearLabel: string;
  semester: number;
  startDate: Date;
  endDate: Date;
  isCurrent: number;
  createdAt: Date;
}

export interface Admin {
  adminId: number;
  username: string;
  email: string;
  fullName: string;
  passwordHash: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'CONTENT_MANAGER';
  isActive: number;
  createdAt: Date;
  lastLoginAt?: Date;
}

export interface Student {
  studentId: number;
  rollNumber: string;
  email: string;
  fullName: string;
  passwordHash: string;
  branchId: number;
  yearId: number;
  phone?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  profilePicUrl?: string;
  totalXp: number;
  streakDays: number;
  lastStreakDate?: Date;
  isActive: number;
  createdAt: Date;
  lastLoginAt?: Date;
}

export interface Subject {
  subjectId: number;
  subjectCode: string;
  subjectName: string;
  branchId: number;
  yearId: number;
  credits?: number;
  description?: string;
  thumbnailUrl?: string;
  isActive: number;
  createdAt: Date;
  createdBy?: number;
}

export interface Topic {
  topicId: number;
  topicName: string;
  subjectId: number;
  weightage: number;
  orderSequence: number;
  description?: string;
  isActive: number;
  createdAt: Date;
}

export interface Question {
  questionId: number;
  topicId: number;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: 'A' | 'B' | 'C' | 'D';
  difficultyLevel: 1 | 2 | 3 | 4 | 5;
  explanation?: string;
  tags?: string;
  timesAttempted: number;
  timesCorrect: number;
  isActive: number;
  createdAt: Date;
  createdBy?: number;
}

export interface PracticeSession {
  sessionId: number;
  studentId: number;
  topicId: number;
  sessionDate: Date;
  numQuestions: number;
  correctCount: number;
  scorePct: number;
  durationSeconds: number;
  readinessIndex: number;
  difficultyMix?: string;
  completedFlag: number;
  xpEarned: number;
}

export interface AttemptLog {
  logId: number;
  sessionId: number;
  studentId: number;
  questionId: number;
  selectedOption?: 'A' | 'B' | 'C' | 'D';
  isCorrect: number;
  timeTakenSec: number;
  attemptedAt: Date;
  skippedFlag: number;
}

export interface PerformanceMetrics {
  metricId: number;
  studentId: number;
  topicId: number;
  totalAttempts: number;
  correctAttempts: number;
  avgScore: number;
  movingAvg3: number;
  movingAvg5: number;
  bestScore: number;
  improvementRate: number;
  weakFlag: number;
  readinessScore: number;
  lastComputedAt: Date;
}

// ========================
// Auth Types
// ========================

export interface TokenPayload {
  id: number;
  email: string;
  role: 'STUDENT' | 'ADMIN' | 'SUPER_ADMIN' | 'CONTENT_MANAGER';
  iat?: number;
  exp?: number;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  student?: Omit<Student, 'passwordHash'>;
  admin?: Omit<Admin, 'passwordHash'>;
}

// ========================
// API Request/Response Types
// ========================

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface SessionStartRequest {
  topicId: number;
  numQuestions: number;
  difficultyMode: 'ADAPTIVE' | 'EASY' | 'MEDIUM' | 'HARD' | 'MIXED';
}

export interface AnswerRequest {
  questionId: number;
  selectedOption: 'A' | 'B' | 'C' | 'D' | null;
  timeTakenSec: number;
}

export interface QuestionForStudent {
  questionId: number;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  difficultyLevel: number;
}

// ========================
// Express Augmentation
// ========================

declare global {
  namespace Express {
    interface Request {
      student?: Student;
      admin?: Admin;
      user?: TokenPayload;
    }
  }
}
