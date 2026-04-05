import { create } from 'zustand';

interface SessionState {
  sessionId: number | null;
  questions: any[];
  userAnswers: Record<number, string>;
  isCompleted: boolean;
  timeRemainingSec: number | null;
  timerIntervalId: any | null;

  startSession: (sessionId: number, questions: any[], totalTimeSec?: number) => void;
  answerQuestion: (questionId: number, option: string) => void;
  completeSession: () => void;
  tickTimer: () => void;
  clearSession: () => void;
}

export const useSessionStore = create<SessionState>((set, get) => ({
  sessionId: null,
  questions: [],
  userAnswers: {},
  isCompleted: false,
  timeRemainingSec: null,
  timerIntervalId: null,

  startSession: (sessionId, questions, totalTimeSec) => {
    // Clear any existing timer
    const currentTimer = get().timerIntervalId;
    if (currentTimer) clearInterval(currentTimer);

    // Setup new timer if time bounded
    let intervalId = null;
    if (totalTimeSec) {
      intervalId = setInterval(() => {
        get().tickTimer();
      }, 1000);
    }

    set({
      sessionId,
      questions,
      userAnswers: {},
      isCompleted: false,
      timeRemainingSec: totalTimeSec || null,
      timerIntervalId: intervalId
    });
  },

  answerQuestion: (questionId, option) => set((state) => ({
    userAnswers: { ...state.userAnswers, [questionId]: option }
  })),

  tickTimer: () => {
    const { timeRemainingSec, isCompleted, timerIntervalId, completeSession } = get();
    if (isCompleted || timeRemainingSec === null) return;

    if (timeRemainingSec <= 1) {
      completeSession();
    } else {
      set({ timeRemainingSec: timeRemainingSec - 1 });
    }
  },

  completeSession: () => {
    const { timerIntervalId } = get();
    if (timerIntervalId) {
      clearInterval(timerIntervalId);
    }
    set({ isCompleted: true, timerIntervalId: null });
  },

  clearSession: () => {
    const { timerIntervalId } = get();
    if (timerIntervalId) clearInterval(timerIntervalId);
    set({
      sessionId: null,
      questions: [],
      userAnswers: {},
      isCompleted: false,
      timeRemainingSec: null,
      timerIntervalId: null
    });
  }
}));
