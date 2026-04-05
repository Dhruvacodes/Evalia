export interface Branch {
  branchId: number;
  branchCode: string;
  branchName: string;
}

export interface AcademicYear {
  yearId: number;
  yearLabel: string;
  semester: number;
  isCurrent: boolean;
}

export interface Subject {
  subjectId: number;
  subjectCode: string;
  subjectName: string;
  credits: number;
}

export interface Topic {
  topicId: number;
  topicName: string;
  weightage: number;
  orderSequence: number;
  questionCount: number;
}

export interface Question {
  questionId: number;
  questionText: string;
  options: { A: string; B: string; C: string; D: string };
  difficultyLevel: number;
  topicId: number;
  correctOption?: 'A' | 'B' | 'C' | 'D';
  explanation?: string;
}

export interface SessionResult {
  sessionId: number;
  topicName: string;
  subjectName: string;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  scorePct: number;
  durationSeconds: number;
  xpEarned: number;
  grade: 'S' | 'A' | 'B' | 'C' | 'D' | 'F';
  questions: Array<{
    questionId: number;
    questionText: string;
    options: { A: string; B: string; C: string; D: string };
    selectedOption: 'A' | 'B' | 'C' | 'D' | null;
    correctOption: 'A' | 'B' | 'C' | 'D';
    isCorrect: boolean;
    timeTakenSec: number;
    explanation: string;
  }>;
}

export interface ApiError {
  code: string;
  message: string;
  details?: string | any;
}

export function calculateGrade(scorePct: number): 'S' | 'A' | 'B' | 'C' | 'D' | 'F' {
  if (scorePct >= 90) return 'S';
  if (scorePct >= 80) return 'A';
  if (scorePct >= 70) return 'B';
  if (scorePct >= 60) return 'C';
  if (scorePct >= 50) return 'D';
  return 'F';
}
