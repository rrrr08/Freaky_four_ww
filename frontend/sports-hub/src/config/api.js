// In development an empty base uses the Vite proxy to the local server.
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_APP_API_URL ||
  (import.meta.env.DEV ? '' : 'https://freaky-four.onrender.com')
).replace(/\/$/, '');

export const getApiUrl = (endpoint) => `${API_BASE_URL}/${endpoint.replace(/^\//, '')}`;

/** Sends JSON with the saved sign-in token. Throws an Error with a readable message. */
export const apiRequest = async (endpoint, { headers, body, ...options } = {}) => {
  const token = localStorage.getItem('token');
  let response;
  try {
    response = await fetch(getApiUrl(endpoint), {
      ...options,
      body: body && typeof body !== 'string' ? JSON.stringify(body) : body,
      headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }), ...headers }
    });
  } catch {
    throw new Error('Could not reach the server. Check your connection and try again.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    const error = new Error([data?.message || 'Something went wrong. Please try again.', response.status === 500 && data?.error].filter(Boolean).join(': '));
    error.status = response.status;
    throw error;
  }
  return data;
};

export const post = (endpoint, body = {}) => apiRequest(endpoint, { method: 'POST', body });

export const API_ENDPOINTS = {
  LOGIN: '/api/auth/login',
  REGISTER: '/api/auth/register',
  ME: '/api/auth/me',
  UPCOMING_MATCHES: '/api/upcoming_matches',
  RECENT_MATCHES: '/api/recent_matches',
  CLUBS: '/api/clubs',
  GALLERY: '/api/gallery',
  LIVE_MATCHES: '/api/game/live-matches',
  PREDICTION_MATCHES: '/api/prediction_match',
  ADMIN_LIVE_MATCHES: '/api/admin/live-matches',
  ADMIN_MATCHES: '/api/admin/matches',
  ADMIN_GALLERY: '/api/admin/gallery'
};

export default API_BASE_URL;
