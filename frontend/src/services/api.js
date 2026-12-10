import axios from 'axios';

let inMemoryToken = null;
let unauthorizedHandler = null;

// Updates the in-memory JWT attached to outgoing Axios requests.
export function setAuthToken(token) {
  inMemoryToken = token || null;
}

export function getAuthToken() {
  return inMemoryToken;
}

// Registers a callback invoked when protected endpoints return HTTP 401.
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

/**
 * In Vite development mode, relative '/api/...' requests are proxied by vite.config.js
 * to VITE_API_URL (http://localhost:8080) to prevent browser CORS preflight blocks against
 * the unmodified Spring Boot backend.
 * In production builds, VITE_API_URL can be set if the frontend is served separately,
 * or left empty for same-origin hosting.
 */
const baseURL = import.meta.env.DEV ? '' : import.meta.env.VITE_API_URL || '';

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Attach the Bearer JWT automatically to every authenticated API request.
api.interceptors.request.use(
  (config) => {
    if (inMemoryToken) {
      config.headers.Authorization = `Bearer ${inMemoryToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Intercept 401 responses on protected routes to clear expired client sessions.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';

    // Avoid triggering session-expired logout when login itself returns 401 for bad credentials
    const isAuthEndpoint =
      requestUrl.includes('/api/auth/login') || requestUrl.includes('/api/auth/register');

    if (status === 401 && !isAuthEndpoint && typeof unauthorizedHandler === 'function') {
      unauthorizedHandler();
    }

    return Promise.reject(error);
  }
);

export default api;
