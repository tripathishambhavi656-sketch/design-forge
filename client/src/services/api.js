/**
 * Design Forge — Centralized API Client Helper
 * Dynamically resolves API endpoints using VITE_API_URL if configured,
 * otherwise defaults to relative /api endpoints (compatible with local Vite proxy and Vercel rewrites).
 */
const BASE_URL = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace(/\/$/, '')
  : '';

export function apiUrl(path) {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${BASE_URL}${cleanPath}`;
}

/**
 * Authentication token storage helpers
 */
export function getAuthToken() {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  return window.localStorage.getItem('design_forge_auth_token') || null;
}

export function setAuthToken(token) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  if (token) {
    window.localStorage.setItem('design_forge_auth_token', token);
  } else {
    window.localStorage.removeItem('design_forge_auth_token');
  }
}

export function getStoredUser() {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem('design_forge_auth_user');
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

export function setStoredUser(user) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  if (user) {
    window.localStorage.setItem('design_forge_auth_user', JSON.stringify(user));
  } else {
    window.localStorage.removeItem('design_forge_auth_user');
  }
}

export function clearAuth() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  window.localStorage.removeItem('design_forge_auth_token');
  window.localStorage.removeItem('design_forge_auth_user');
}

/**
 * Retrieves or initializes a persistent guest learner identifier from localStorage.
 * Ensures guest practice sessions remain consistent.
 */
export function getLearnerId() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return 'guest_learner';
  }
  let id = window.localStorage.getItem('design_forge_learner_id');
  if (!id || id.trim().length === 0) {
    id = `learner_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    window.localStorage.setItem('design_forge_learner_id', id);
  }
  return id;
}

/**
 * Returns standardized headers including Authorization Bearer and x-learner-id.
 */
export function getApiHeaders(additional = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    'x-learner-id': getLearnerId(),
    ...additional
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return headers;
}

export default apiUrl;
