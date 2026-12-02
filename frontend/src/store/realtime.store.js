import { create } from 'zustand';

/**
 * Shared live connection and real-time event telemetry state
 */
export const useRealtimeStore = create((set) => ({
  isWsConnected: false,
  lastEventAt: null,
  liveProctoringAlerts: [],
  liveSystemMetrics: null,

  setWsConnected: (connected) => set({ isWsConnected: Boolean(connected) }),

  touchEvent: () => set({ lastEventAt: new Date().toISOString() }),

  pushProctoringAlert: (alert) =>
    set((state) => ({
      lastEventAt: new Date().toISOString(),
      liveProctoringAlerts: [alert, ...state.liveProctoringAlerts].slice(0, 25),
    })),

  setLiveSystemMetrics: (metrics) =>
    set({
      lastEventAt: new Date().toISOString(),
      liveSystemMetrics: metrics,
    }),
}));
