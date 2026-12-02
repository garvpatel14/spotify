const API_BASE = '/api';

async function request(path, options = {}) {
  const token = localStorage.getItem('spotify_token');
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

export const api = {
  register: (data) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data) => request('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  getMe: () => request('/auth/me'),
  upgradePremium: () => request('/auth/upgrade', { method: 'POST' }),

  getPlaylists: () => request('/playlists'),
  getPlaylist: (id) => request(`/playlists/${id}`),
  createPlaylist: (data) => request('/playlists', { method: 'POST', body: JSON.stringify(data) }),
  updatePlaylist: (id, data) => request(`/playlists/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  toggleSavePlaylist: (id) => request(`/playlists/${id}/save`, { method: 'PATCH' }),
  deletePlaylist: (id) => request(`/playlists/${id}`, { method: 'DELETE' }),
  addTrackToPlaylist: (playlistId, trackId) =>
    request(`/playlists/${playlistId}/tracks`, { method: 'POST', body: JSON.stringify({ trackId }) }),
  removeTrackFromPlaylist: (playlistId, trackId) =>
    request(`/playlists/${playlistId}/tracks/${trackId}`, { method: 'DELETE' }),
  getTracks: (q = '') => request(`/tracks${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  getLikes: () => request('/likes'),
  toggleLike: (trackId) => request(`/likes/${trackId}`, { method: 'POST' }),
};
