import axios from 'axios';

const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim();
const isBrowserLocalhost =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
const pointsToLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(rawApiUrl);

const api = axios.create({
  baseURL: !isBrowserLocalhost && pointsToLocalhost ? '/api' : rawApiUrl || '/api',
  withCredentials: true, // Send cookies with every request
  headers: { 'Content-Type': 'application/json' },
});

// ── Request Montserratceptor ────────────────────────────────────────────────────────
api.interceptors.request.use(
  (config) => {
    // Access token can optionally be stored in memory for SSR-safe access
    const accessToken = sessionStorage.getItem('accessToken');
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    
    // Guest ID for cart
    let guestId = localStorage.getItem('guestId');
    if (!guestId) {
      guestId = (typeof crypto !== 'undefined' && crypto.randomUUID)
        ? crypto.randomUUID()
        : Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
      localStorage.setItem('guestId', guestId);
    }
    config.headers['x-guest-id'] = guestId;

    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response Montserratceptor (auto refresh on 401) ────────────────────────────────
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else prom.resolve(token);
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const reqUrl = originalRequest?.url || '';

    // Never attempt token refresh for auth endpoints themselves
    const skipRefresh =
      reqUrl.includes('/auth/login') ||
      reqUrl.includes('/auth/register') ||
      reqUrl.includes('/auth/refresh') ||
      reqUrl.includes('/auth/me');

    if (error.response?.status === 401 && !originalRequest?._retry && !skipRefresh) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (token) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const { data } = await api.post('/auth/refresh');
        const newToken = data.accessToken;
        if (newToken) {
          sessionStorage.setItem('accessToken', newToken);
          api.defaults.headers.common.Authorization = `Bearer ${newToken}`;
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
        }
        processQueue(null, newToken);
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        sessionStorage.removeItem('accessToken');
        localStorage.removeItem('tarini_user');
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;
