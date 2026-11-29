import { create } from 'zustand';
import api from '../lib/api';

export const useAuthStore = create((set, get) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: true,

  // Initialize session from localStorage on application load
  initializeAuth: () => {
    try {
      const storedToken = localStorage.getItem('unismart_access_token');
      const storedRefreshToken = localStorage.getItem('unismart_refresh_token');
      const storedUser = localStorage.getItem('unismart_user');

      if (storedToken && storedUser) {
        set({
          user: JSON.parse(storedUser),
          accessToken: storedToken,
          refreshToken: storedRefreshToken,
          isAuthenticated: true,
          isLoading: false,
        });
      } else {
        set({ isLoading: false });
      }
    } catch {
      localStorage.removeItem('unismart_access_token');
      localStorage.removeItem('unismart_refresh_token');
      localStorage.removeItem('unismart_user');
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  // Authenticate user with credentials
  login: async (email, password) => {
    set({ isLoading: true });
    try {
      const response = await api.post('/auth/login', { email, password });
      const data = response.data || {};

      if (data.requiresTwoFactor) {
        set({ isLoading: false });
        return {
          success: false,
          requiresTwoFactor: true,
          challengeToken: data.challengeToken,
          devOtpPreview: data.devOtpPreview,
          message: data.message,
        };
      }

      const { user, accessToken, refreshToken } = data;

      localStorage.setItem('unismart_access_token', accessToken);
      if (refreshToken) {
        localStorage.setItem('unismart_refresh_token', refreshToken);
      }
      localStorage.setItem('unismart_user', JSON.stringify(user));

      set({
        user,
        accessToken,
        refreshToken,
        isAuthenticated: true,
        isLoading: false,
      });

      return { success: true, user };
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  // Complete 2FA OTP verification
  verifyTwoFactor: async (challengeToken, otpCode) => {
    set({ isLoading: true });
    try {
      const response = await api.post('/auth/verify-2fa', { challengeToken, otpCode });
      const { user, accessToken, refreshToken } = response.data;

      localStorage.setItem('unismart_access_token', accessToken);
      if (refreshToken) {
        localStorage.setItem('unismart_refresh_token', refreshToken);
      }
      localStorage.setItem('unismart_user', JSON.stringify(user));

      set({
        user,
        accessToken,
        refreshToken,
        isAuthenticated: true,
        isLoading: false,
      });

      return { success: true, user };
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  // Terminate session
  logout: async () => {
    try {
      const refreshToken = get().refreshToken;
      if (refreshToken) {
        await api.post('/auth/logout', { refreshToken }).catch(() => {});
      }
    } finally {
      localStorage.removeItem('unismart_access_token');
      localStorage.removeItem('unismart_refresh_token');
      localStorage.removeItem('unismart_user');

      set({
        user: null,
        accessToken: null,
        refreshToken: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  },

  // Helper check for role
  hasRole: (role) => {
    const roles = get().user?.roles || [];
    return roles.includes(role);
  },

  // Helper check for permission
  hasPermission: (perm) => {
    const permissions = get().user?.permissions || [];
    return permissions.includes(perm);
  },
}));
