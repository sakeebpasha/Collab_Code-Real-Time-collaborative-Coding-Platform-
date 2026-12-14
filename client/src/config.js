// Central API and WebSocket URL configuration
// During development, defaults to 'http://localhost:5000'
// In production (Netlify), reads from VITE_BACKEND_URL environment variable

export const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';
