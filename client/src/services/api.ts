/**
 * Evalia — API Service Layer + Auth Store
 * Axios instance, API functions, and Zustand authentication store.
 */

import axios from 'axios';
import { useAuthStore } from '../store/authStore';

// ========================
// Axios Instance
// ========================

const api = axios.create({ baseURL: '/api' });

// Request interceptor: attach token
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: handle 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken = useAuthStore.getState().refreshToken;
      if (refreshToken) {
        try {
          const { data } = await axios.post('/api/auth/refresh', { refreshToken });
          useAuthStore.setState({ accessToken: data.accessToken });
          original.headers.Authorization = `Bearer ${data.accessToken}`;
          return api(original);
        } catch {
          useAuthStore.getState().logout();
        }
      } else {
        useAuthStore.getState().logout();
      }
    }
    return Promise.reject(error);
  }
);

// ========================
// API Functions
// ========================

// --- Auth ---
export const authAPI = {
  studentRegister: (data: any) => api.post('/auth/student/register', data),
  studentLogin: (data: { email: string; password: string }) => api.post('/auth/student/login', data),
  adminLogin: (data: { username: string; password: string }) => api.post('/auth/admin/login', data),
  refresh: (refreshToken: string) => api.post('/auth/refresh', { refreshToken }),
  me: () => api.get('/auth/me'),
  changePassword: (data: { currentPassword: string; newPassword: string }) => api.patch('/auth/change-password', data),
};

// --- Student ---
export const studentAPI = {
  getProfile: () => api.get('/students/profile'),
  updateProfile: (data: any) => api.patch('/students/profile', data),
  getDashboard: () => api.get('/students/dashboard'),

  startSession: (data: { topicId: number; numQuestions: number; difficultyMode: string }) =>
    api.post('/students/sessions/start', data),
  submitAnswer: (sessionId: number, data: { questionId: number; selectedOption: string | null; timeTakenSec: number }) =>
    api.post(`/students/sessions/${sessionId}/answer`, data),
  completeSession: (sessionId: number, durationSeconds: number) =>
    api.post(`/students/sessions/${sessionId}/complete`, { durationSeconds }),
  getHistory: (params?: any) => api.get('/students/sessions/history', { params }),

  getAnalyticsOverview: () => api.get('/students/analytics/overview'),
  getTopicAnalytics: () => api.get('/students/analytics/topics'),
  getMovingAverage: () => api.get('/students/analytics/moving-average'),
  getWeakAreas: () => api.get('/students/analytics/weak-areas'),
  getReadiness: () => api.get('/students/analytics/readiness'),
};

// --- Meta (Public) ---
export const metaAPI = {
  getBranches: () => api.get('/meta/branches'),
  getYears: () => api.get('/meta/years'),
  getSubjects: (branchId: number, yearId: number) => api.get('/meta/subjects', { params: { branchId, yearId } }),
  getTopics: (subjectId: number) => api.get('/meta/topics', { params: { subjectId } }),
};

// --- Admin ---
export const adminAPI = {
  getQuestions: (params?: any) => api.get('/admin/questions', { params }),
  getQuestionById: (id: number) => api.get(`/admin/questions/${id}`),
  createQuestion: (data: any) => api.post('/admin/questions', data),
  updateQuestion: (id: number, data: any) => api.patch(`/admin/questions/${id}`, data),
  deleteQuestion: (id: number) => api.delete(`/admin/questions/${id}`),
  bulkImport: (questions: any[]) => api.post('/admin/questions/bulk-import', { questions }),
  runSeed: () => api.post('/admin/seed'),

  getSubjects: () => api.get('/admin/subjects'),
  createSubject: (data: any) => api.post('/admin/subjects', data),
  getTopics: (subjectId?: number) => api.get('/admin/topics', { params: { subjectId } }),
  createTopic: (data: any) => api.post('/admin/topics', data),

  getStudents: (params?: any) => api.get('/admin/students', { params }),
  updateStudentStatus: (id: number, isActive: boolean) => api.patch(`/admin/students/${id}/status`, { isActive }),

  getAdminDashboard: () => api.get('/admin/analytics/overview'),
  getLeaderboard: (params: any) => api.get('/admin/analytics/leaderboard', { params }),
  getDailyActivity: () => api.get('/admin/analytics/daily-activity'),
};

export default api;
