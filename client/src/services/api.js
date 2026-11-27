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
 * Retrieves or initializes a persistent learner identifier from localStorage.
 * Ensures the learner's attempts and practice history persist across browser reloads.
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
 * Returns standardized headers including x-learner-id for persistence.
 */
export function getApiHeaders(additional = {}) {
  return {
    'Content-Type': 'application/json',
    'x-learner-id': getLearnerId(),
    ...additional
  };
}

export default apiUrl;
