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

export default apiUrl;
