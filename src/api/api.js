const DEFAULT_PROD_API = 'https://melody-backend-rlbe.onrender.com';

function resolveApiBase() {
  const configured = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (configured) return configured;
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('.vercel.app')) {
    return DEFAULT_PROD_API;
  }
  return '';
}

const API_BASE = resolveApiBase();
const AUTH_TOKEN_KEY = 'melodyAuthToken';

export function getAuthToken() {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors (e.g. private mode restrictions)
  }
}

function getFallbackOrigin() {
  if (typeof window === 'undefined') return 'http://localhost:3000';
  const host = window.location.hostname || 'localhost';
  return `http://${host}:3000`;
}

async function execFetch(url, options) {
  const isFormData = options.body instanceof FormData;
  const token = getAuthToken();
  const headers = isFormData
    ? { ...(options.headers || {}) }
    : { 'Content-Type': 'application/json', ...(options.headers || {}) };

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    credentials: 'include',
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  return { response, data };
}

async function request(path, options = {}) {
  try {
    let { response, data } = await execFetch(`${API_BASE}${path}`, options);

    // If Vite returned an empty 404 (e.g. proxy not reloaded yet), hit backend directly on :3000
    if (!API_BASE && response.status === 404 && !data.message) {
      ({ response, data } = await execFetch(`${getFallbackOrigin()}${path}`, options));
    }

    if (!response.ok) {
      if (response.status >= 500 && !data.message) {
        throw new Error(
          API_BASE
            ? 'Backend server is starting up or unavailable. Please wait a moment and try again.'
            : 'Backend server is not responding on port 3000. Start it with "npm start" in D:\\MUSIC CLONE\\spotifyclone.'
        );
      }
      const err = new Error(data.message || `Request failed (${response.status})`);
      err.status = response.status;
      throw err;
    }
    return data;
  } catch (err) {
    if (err.name === 'TypeError') {
      throw new Error(
        API_BASE
          ? 'Cannot connect to backend server. It may be waking up—please try again in a few seconds.'
          : 'Cannot connect to backend on port 3000. Run "npm start" in D:\\MUSIC CLONE\\spotifyclone.'
      );
    }
    throw err;
  }
}

export function registerUser({ username, email, password, role = 'user' }) {
  return request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username, email, password, role }),
  });
}

export function loginUser({ email, username, password }) {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, username, password }),
  });
}

export function logoutUser() {
  return request('/api/auth/logout', { method: 'POST' });
}

export function fetchCurrentUser() {
  return request('/api/auth/me');
}

export function fetchAllMusic() {
  return request('/api/music/');
}

export function fetchAllAlbums() {
  return request('/api/music/albums');
}

export function fetchAlbumById(albumId) {
  return request(`/api/music/albums/${albumId}`);
}

export function uploadMusic(formData) {
  return request('/api/music/upload', {
    method: 'POST',
    body: formData,
  });
}

export function createAlbum({ title, musics }) {
  return request('/api/music/album', {
    method: 'POST',
    body: JSON.stringify({ title, musics }),
  });
}

export function fetchArtistSongs() {
  return request('/api/music/artist/songs');
}

export function fetchArtistAlbums() {
  return request('/api/music/artist/albums');
}

export function getAudioStreamUrl(song) {
  return song?.uri || song?.audio || '';
}

export const PLACEHOLDER_COVER =
  'https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=500';

const IMAGEKIT_TRANSFORM = 'w-800,h-800,c-at_max,q-85';

export function normalizeImageUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return PLACEHOLDER_COVER;
  try {
    const parsed = new URL(rawUrl);
    if (!parsed.hostname.endsWith('imagekit.io')) {
      return rawUrl;
    }
    parsed.pathname = parsed.pathname.replace(/\/tr:[^/]+\//, '/');
    parsed.searchParams.set('tr', IMAGEKIT_TRANSFORM);
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

export function normalizeSong(song, index = 0) {
  const id = song._id || song.id || `song-${index}`;
  const artistName =
    typeof song.artist === 'object' && song.artist !== null
      ? song.artist.username || song.artist.email || 'Unknown Artist'
      : song.artist || 'Unknown Artist';

  const mediaUrl = song.uri || song.audio || '';

  return {
    id,
    _id: song._id || null,
    title: song.title || 'Untitled Track',
    artist: artistName,
    genre: song.genre || 'Melody',
    image: normalizeImageUrl(song.image),
    uri: mediaUrl,
    audio: mediaUrl,
    isBackend: Boolean(song._id),
  };
}
