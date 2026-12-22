export const authEndpoint = "https://accounts.spotify.com/authorize";
const redirectUri = process.env.REACT_APP_REDIRECT_URI || (typeof window !== 'undefined' ? window.location.origin + "/" : "http://localhost:3000/");
const clientId = process.env.REACT_APP_SPOTIFY_CLIENT_ID || "77548cf67c374ae58b3dc22635ae2b3c";

const scopes = [
  "user-read-currently-playing",
  "user-read-recently-played",
  "user-read-playback-state",
  "user-top-read",
  "user-modify-playback-state",
  "streaming",
];

export const getTokenFromUrl = () => {
  return window.location.hash
    .substring(1)
    .split("&")
    .reduce((initial, item) => {
      var parts = item.split("=");
      if (parts[0]) {
        initial[parts[0]] = decodeURIComponent(parts[1] || "");
      }
      return initial;
    }, {});
};

export const loginUrl = `${authEndpoint}?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${scopes.join(
  "%20"
)}&response_type=token&show_dialog=true`;

// Lightweight API wrapper with dedup + cache
const inFlight = new Map();
const cache = new Map();
const DEFAULT_TTL_MS = 60 * 1000;

function cacheKey(url, options) {
  const method = (options?.method || 'GET').toUpperCase();
  const body = options?.body ? JSON.stringify(options.body) : '';
  return `${method}:${url}:${body}`;
}

export async function api(url, options = {}, { ttl = DEFAULT_TTL_MS } = {}) {
  const token = (typeof window !== 'undefined' && window.localStorage.getItem('spotify_token')) || '';
  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  const fullUrl = url.startsWith('http') ? url : `https://api.spotify.com/v1${url}`;
  const key = cacheKey(fullUrl, { ...options, headers });

  const hit = cache.get(key);
  if (hit && Date.now() - hit.ts < ttl) return hit.value;

  if (inFlight.has(key)) return inFlight.get(key);

  const p = fetch(fullUrl, { ...options, headers })
    .then(async (r) => {
      if (!r.ok) {
        const err = new Error(`${r.status} ${r.statusText}`);
        err.status = r.status;
        err.url = fullUrl;
        throw err;
      }
      const json = await r.json();
      cache.set(key, { value: json, ts: Date.now() });
      inFlight.delete(key);
      return json;
    })
    .catch((e) => {
      inFlight.delete(key);
      throw e;
    });

  inFlight.set(key, p);
  return p;
}

// Domain helpers
export const getUserPlaylists = (limit = 50) =>
  api(`/me/playlists?limit=${limit}&market=from_token`, {}, { ttl: 5 * 60_000 });

export const getPlaylist = (id, fields) =>
  api(`/playlists/${id}${fields ? `?fields=${encodeURIComponent(fields)}&market=from_token` : `?market=from_token`}`, {}, { ttl: 60_000 });

export const searchAll = (q) =>
  api(`/search?type=track,artist,album,playlist&limit=10&q=${encodeURIComponent(q)}&market=from_token`, {}, { ttl: 30_000 });

// Playback helpers
export const getPlaybackState = () => api('/me/player');
export const transferPlayback = (deviceId, play = false) =>
  api('/me/player', { method: 'PUT', body: JSON.stringify({ device_ids: [deviceId], play }) });
export const play = (body) => api('/me/player/play', { method: 'PUT', body: JSON.stringify(body || {}) });
export const pause = () => api('/me/player/pause', { method: 'PUT' });
export const nextTrack = () => api('/me/player/next', { method: 'POST' });
export const previousTrack = () => api('/me/player/previous', { method: 'POST' });
export const setVolume = (volumePercent) => api(`/me/player/volume?volume_percent=${Math.round(volumePercent)}`, { method: 'PUT' });
export const seek = (positionMs) => api(`/me/player/seek?position_ms=${Math.round(positionMs)}`, { method: 'PUT' });
export const setShuffle = (state) => api(`/me/player/shuffle?state=${state}`, { method: 'PUT' });
export const setRepeat = (state) => api(`/me/player/repeat?state=${state}`, { method: 'PUT' });