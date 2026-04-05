import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface StudentUser {
  studentId: number;
  rollNumber: string;
  email: string;
  fullName: string;
  branchId: number;
  yearId: number;
  totalXp: number;
  streakDays: number;
  profilePicUrl?: string;
  branchName?: string;
  yearLabel?: string;
}

export interface AdminUser {
  adminId: number;
  username: string;
  email: string;
  fullName: string;
  role: string;
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  student: StudentUser | null;
  admin: AdminUser | null;
  isAuthenticated: boolean;
  role: 'STUDENT' | 'ADMIN' | 'SUPER_ADMIN' | 'CONTENT_MANAGER' | null;
  login: (tokens: { accessToken: string; refreshToken: string }, user: StudentUser | AdminUser, role: string) => void;
  logout: () => void;
  updateStudent: (data: Partial<StudentUser>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      student: null,
      admin: null,
      isAuthenticated: false,
      role: null,

      login: (tokens, user, role) => set({
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        student: role === 'STUDENT' ? user as StudentUser : null,
        admin: role !== 'STUDENT' ? user as AdminUser : null,
        isAuthenticated: true,
        role: role as any,
      }),

      logout: () => set({
        accessToken: null, refreshToken: null,
        student: null, admin: null,
        isAuthenticated: false, role: null,
      }),

      updateStudent: (data) => set((state) => ({
        student: state.student ? { ...state.student, ...data } : null,
      })),
    }),
    { name: 'evalia-auth' }
  )
);
