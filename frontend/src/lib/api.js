import axios from 'axios';
import { getErrorMessage } from './error-utils';
import queryClient from '../app/query-client';

let onTokensRefreshed = null;
let onSessionCleared = null;

export function registerAuthHandlers({ onRefresh, onClear } = {}) {
  onTokensRefreshed = typeof onRefresh === 'function' ? onRefresh : null;
  onSessionCleared = typeof onClear === 'function' ? onClear : null;
}

const api = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

const PUBLIC_AUTH_PATHS = [
  '/auth/login',
  '/auth/verify-2fa',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/refresh',
  '/auth/refresh-token',
];

function clearAuthAndRedirect() {
  localStorage.removeItem('unismart_access_token');
  localStorage.removeItem('unismart_refresh_token');
  localStorage.removeItem('unismart_user');
  queryClient.clear();
  onSessionCleared?.();
  if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
    window.location.href = '/login';
  }
}

// Request Interceptor: Attach Access Token & Request ID
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('unismart_access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (!config.headers['X-Request-ID']) {
      config.headers['X-Request-ID'] = `req-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Auto Refresh Token on 401
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

export async function refreshAccessToken() {
  const refreshToken = localStorage.getItem('unismart_refresh_token');
  if (!refreshToken) {
    throw new Error('No refresh token available');
  }

  const refreshResponse = await axios.post('/api/v1/auth/refresh', { refreshToken });
  const payload = refreshResponse.data?.data || refreshResponse.data || {};
  const newAccessToken = payload.accessToken;
  const newRefreshToken = payload.refreshToken;

  if (!newAccessToken) {
    throw new Error('Refresh response missing access token');
  }

  localStorage.setItem('unismart_access_token', newAccessToken);
  if (newRefreshToken) {
    localStorage.setItem('unismart_refresh_token', newRefreshToken);
  }
  api.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;
  onTokensRefreshed?.({ accessToken: newAccessToken, refreshToken: newRefreshToken });

  return newAccessToken;
}

api.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const originalRequest = error.config || {};
    const requestUrl = String(originalRequest.url || '');
    const isPublicAuthRequest = PUBLIC_AUTH_PATHS.some((path) => requestUrl.includes(path));

    if (error.response?.status === 401 && !originalRequest._retry && !isPublicAuthRequest) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers = originalRequest.headers || {};
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = localStorage.getItem('unismart_refresh_token');
        if (!refreshToken) {
          processQueue(error, null);
          clearAuthAndRedirect();
          return Promise.reject(error);
        }

        const newAccessToken = await refreshAccessToken();
        originalRequest.headers = originalRequest.headers || {};
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        processQueue(null, newAccessToken);
        return api(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        clearAuthAndRedirect();
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    const responseData = error.response?.data;
    const customError = {
      status: error.response?.status || 500,
      message: getErrorMessage(error, 'An unexpected server error occurred.'),
      errorCode:
        responseData?.error?.code ||
        responseData?.errorCode ||
        'UNKNOWN_ERROR',
      details: responseData?.error?.fields || responseData?.details || null,
      response: error.response,
    };

    return Promise.reject(customError);
  }
);

export function unwrapApiData(res, fallback = null) {
  if (res && typeof res === 'object' && 'data' in res) {
    const inner = res.data;
    if (inner && typeof inner === 'object' && !Array.isArray(inner) && 'data' in inner) {
      return inner.data ?? fallback;
    }
    return inner ?? fallback;
  }
  return res ?? fallback;
}

export function unwrapPaginatedResponse(res, fallbackLimit = 20) {
  const rawItems = Array.isArray(res?.data)
    ? res.data
    : Array.isArray(res?.data?.data)
    ? res.data.data
    : Array.isArray(res?.data?.items)
    ? res.data.items
    : Array.isArray(res?.items)
    ? res.items
    : Array.isArray(res)
    ? res
    : [];
  const paginationSource = res?.pagination || res?.data?.pagination || {};
  const total = Number(paginationSource?.total ?? res?.data?.total ?? rawItems.length);
  const limit = Number(paginationSource?.limit ?? res?.data?.limit ?? fallbackLimit) || fallbackLimit;
  const page = Number(paginationSource?.page ?? res?.data?.page ?? 1) || 1;
  const totalPages = Math.max(
    1,
    Number(paginationSource?.totalPages ?? Math.ceil(total / limit)) || 1
  );
  return {
    items: rawItems,
    pagination: { page, limit, total, totalPages },
  };
}

export { api };
export default api;
