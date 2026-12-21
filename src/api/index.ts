import { User, Board, Pin, AuthResponse, PaginatedResponse, ArtworkResult } from '../types';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/$/, '');

export const TOKEN_KEY = 'moodboard_token';
export const USER_KEY = 'moodboard_user';
/** Fired on window when the server rejects our token, so AuthContext can log out. */
export const UNAUTHORIZED_EVENT = 'moodboard:unauthorized';

/**
 * The Art Institute's image server returns 403 for images embedded directly from
 * another site, so saved/search image URLs are loaded through our backend's /images route.
 * The database keeps the original canonical URL; we rewrite it only at display time.
 */
export function imageSrc(url: string): string {
  const m = url.match(/^https:\/\/www\.artic\.edu\/iiif\/2\/([0-9a-f-]{36})\/full\/(\d+),\/0\/default\.jpg$/i);
  return m ? `${API_URL}/images/${m[1]}?w=${m[2]}` : url;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown; auth?: boolean } = {}
): Promise<T> {
  const { method = 'GET', body, auth = true } = options;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const token = localStorage.getItem(TOKEN_KEY);
  if (auth && token) headers['Authorization'] = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      'Cannot reach the server. If it was idle it may be waking up — please try again in a few seconds.',
      0
    );
  }

  let data: any = null;
  try {
    data = await response.json();
  } catch {
    // empty or non-JSON body
  }

  if (!response.ok) {
    // A 401 on a protected call means the token is missing/expired.
    if (response.status === 401 && auth) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    throw new ApiError(data?.error || `Request failed (${response.status})`, response.status);
  }

  return data as T;
}

export const api = {
  // Auth
  register: (email: string, password: string) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body: { email, password }, auth: false }),

  login: (email: string, password: string) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: { email, password }, auth: false }),

  // Boards
  getBoards: () => request<Board[]>('/boards'),

  getBoard: (boardId: string) => request<Board>(`/boards/${boardId}`),

  createBoard: (title: string, description = '') =>
    request<Board>('/boards', { method: 'POST', body: { title, description } }),

  updateBoard: (boardId: string, updates: { title?: string; description?: string }) =>
    request<Board>(`/boards/${boardId}`, { method: 'PUT', body: updates }),

  deleteBoard: (boardId: string) =>
    request<{ message: string }>(`/boards/${boardId}`, { method: 'DELETE' }),

  // Pins
  getPinsForBoard: (boardId: string) => request<Pin[]>(`/boards/${boardId}/pins`),

  createPin: (
    boardId: string,
    artwork: { external_id: number; title: string; artist: string; image_url: string }
  ) => request<Pin>(`/boards/${boardId}/pins`, { method: 'POST', body: artwork }),

  updatePinNote: (pinId: string, note: string) =>
    request<Pin>(`/pins/${pinId}`, { method: 'PATCH', body: { note } }),

  deletePin: (pinId: string) =>
    request<{ message: string }>(`/pins/${pinId}`, { method: 'DELETE' }),

  // Search (proxied through our backend, never the browser -> Art Institute directly)
  searchArtworks: (query: string, page = 1, limit = 12) =>
    request<PaginatedResponse<ArtworkResult>>(
      `/search?${new URLSearchParams({ q: query, page: String(page), limit: String(limit) })}`
    ),
};

export type { User };
