import { User, Board, Pin, AuthResponse, ArtworkResult } from '../types';

// Simulated backend using localStorage
// In production, these would be HTTP calls to the Express backend

const STORAGE_KEYS = {
  USERS: 'moodboard_users',
  BOARDS: 'moodboard_boards',
  PINS: 'moodboard_pins',
};

function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

function hashPassword(password: string): string {
  // Simple hash simulation - in production, bcrypt on the server
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    const char = password.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return 'hashed_' + Math.abs(hash).toString(36) + '_' + password.length;
}

function getUsers(): any[] {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
}

function saveUsers(users: any[]) {
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
}

function getBoards(): Board[] {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.BOARDS) || '[]');
}

function saveBoards(boards: Board[]) {
  localStorage.setItem(STORAGE_KEYS.BOARDS, JSON.stringify(boards));
}

function getPins(): Pin[] {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.PINS) || '[]');
}

function savePins(pins: Pin[]) {
  localStorage.setItem(STORAGE_KEYS.PINS, JSON.stringify(pins));
}

// Art Institute of Chicago API
// Use proxy in development to avoid CORS issues
const ARTIC_BASE = '/artic-api/api/v1';
const ARTIC_IMAGE_BASE = 'https://www.artic.edu/iiif/2';

export async function searchArtworks(query: string, page: number = 1, limit: number = 12): Promise<{
   ArtworkResult[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}> {
  try {
    const fields = 'id,title,artist_display,image_id,date_display';
    const url = `${ARTIC_BASE}/artworks/search?q=${encodeURIComponent(query)}&fields=${fields}&limit=${limit}&page=${page}`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`API returned ${response.status}`);
    }
    
    const result = await response.json();
    const docs = result.data || [];
    const total = result.pagination?.total || 0;
    const totalPages = result.pagination?.total_pages || 0;
    
    const artworks: ArtworkResult[] = docs
      .filter((doc: any) => doc.image_id)
      .map((doc: any) => ({
        id: doc.id,
        title: doc.title || 'Untitled',
        artist: doc.artist_display ? doc.artist_display.split('\n')[0] : 'Unknown Artist',
        image_url: `${ARTIC_IMAGE_BASE}/${doc.image_id}/full/843,/0/default.jpg`,
        date_display: doc.date_display,
      }));
    
    return {
       artworks,
      total,
      page,
      limit,
      total_pages: totalPages,
    };
  } catch (error) {
    console.error('Art API error:', error);
    // Return mock data as fallback when API is unavailable
    return getMockSearchResults(query, page, limit);
  }
}

// Mock data fallback for when API is unavailable
function getMockSearchResults(query: string, page: number, limit: number) {
  const mockArtworks: ArtworkResult[] = [
    {
      id: 1001,
      title: `Artwork inspired by "${query}" - Piece 1`,
      artist: 'Claude Monet',
      image_url: 'https://picsum.photos/seed/art1/400/400',
      date_display: '1872',
    },
    {
      id: 1002,
      title: `Artwork inspired by "${query}" - Piece 2`,
      artist: 'Vincent van Gogh',
      image_url: 'https://picsum.photos/seed/art2/400/400',
      date_display: '1889',
    },
    {
      id: 1003,
      title: `Artwork inspired by "${query}" - Piece 3`,
      artist: 'Pablo Picasso',
      image_url: 'https://picsum.photos/seed/art3/400/400',
      date_display: '1907',
    },
    {
      id: 1004,
      title: `Artwork inspired by "${query}" - Piece 4`,
      artist: 'Georgia O\'Keeffe',
      image_url: 'https://picsum.photos/seed/art4/400/400',
      date_display: '1928',
    },
    {
      id: 1005,
      title: `Artwork inspired by "${query}" - Piece 5`,
      artist: 'Salvador Dalí',
      image_url: 'https://picsum.photos/seed/art5/400/400',
      date_display: '1931',
    },
    {
      id: 1006,
      title: `Artwork inspired by "${query}" - Piece 6`,
      artist: 'Frida Kahlo',
      image_url: 'https://picsum.photos/seed/art6/400/400',
      date_display: '1939',
    },
  ];

  return {
     mockArtworks.slice(0, limit),
    total: mockArtworks.length,
    page,
    limit,
    total_pages: 1,
  };
}

export const api = {
  // Auth
  async register(email: string, password: string): Promise<AuthResponse> {
    await new Promise(r => setTimeout(r, 500)); // Simulate network delay
    
    const users = getUsers();
    if (users.find(u => u.email === email)) {
      throw new Error('An account with this email already exists');
    }
    
    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters');
    }
    
    const user = {
      id: generateId(),
      email,
      password_hash: hashPassword(password),
      created_at: new Date().toISOString(),
    };
    
    users.push(user);
    saveUsers(users);
    
    const token = 'token_' + generateId();
    const { password_hash, ...safeUser } = user;
    
    return { token, user: safeUser as User };
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    await new Promise(r => setTimeout(r, 500));
    
    const users = getUsers();
    const user = users.find(u => u.email === email && u.password_hash === hashPassword(password));
    
    if (!user) {
      throw new Error('Invalid email or password');
    }
    
    const token = 'token_' + generateId();
    const { password_hash, ...safeUser } = user;
    
    return { token, user: safeUser as User };
  },

  // Boards
  async getBoards(userId: string): Promise<Board[]> {
    await new Promise(r => setTimeout(r, 300));
    const boards = getBoards();
    return boards.filter(b => b.user_id === userId);
  },

  async getBoard(boardId: string, userId: string): Promise<Board> {
    await new Promise(r => setTimeout(r, 200));
    const boards = getBoards();
    const board = boards.find(b => b.id === boardId);
    
    if (!board) throw new Error('Board not found');
    if (board.user_id !== userId) throw new Error('Access denied');
    
    return board;
  },

  async createBoard(userId: string, title: string, description: string = ''): Promise<Board> {
    await new Promise(r => setTimeout(r, 300));
    
    if (!title.trim()) throw new Error('Title is required');
    
    const board: Board = {
      id: generateId(),
      user_id: userId,
      title: title.trim(),
      description: description.trim(),
      created_at: new Date().toISOString(),
    };
    
    const boards = getBoards();
    boards.push(board);
    saveBoards(boards);
    
    return board;
  },

  async updateBoard(boardId: string, userId: string, updates: { title?: string; description?: string }): Promise<Board> {
    await new Promise(r => setTimeout(r, 300));
    
    const boards = getBoards();
    const index = boards.findIndex(b => b.id === boardId);
    
    if (index === -1) throw new Error('Board not found');
    if (boards[index].user_id !== userId) throw new Error('Access denied');
    
    if (updates.title !== undefined) boards[index].title = updates.title.trim();
    if (updates.description !== undefined) boards[index].description = updates.description.trim();
    
    saveBoards(boards);
    return boards[index];
  },

  async deleteBoard(boardId: string, userId: string): Promise<void> {
    await new Promise(r => setTimeout(r, 300));
    
    const boards = getBoards();
    const board = boards.find(b => b.id === boardId);
    
    if (!board) throw new Error('Board not found');
    if (board.user_id !== userId) throw new Error('Access denied');
    
    saveBoards(boards.filter(b => b.id !== boardId));
    
    // Also delete all pins on this board
    const pins = getPins();
    savePins(pins.filter(p => p.board_id !== boardId));
  },

  // Pins
  async getPinsForBoard(boardId: string, userId: string): Promise<Pin[]> {
    await new Promise(r => setTimeout(r, 200));
    
    // Verify board ownership
    const boards = getBoards();
    const board = boards.find(b => b.id === boardId);
    if (!board) throw new Error('Board not found');
    if (board.user_id !== userId) throw new Error('Access denied');
    
    const pins = getPins();
    return pins.filter(p => p.board_id === boardId);
  },

  async createPin(boardId: string, userId: string, artwork: {
    external_id: number;
    title: string;
    artist: string;
    image_url: string;
  }): Promise<Pin> {
    await new Promise(r => setTimeout(r, 300));
    
    // Verify board ownership
    const boards = getBoards();
    const board = boards.find(b => b.id === boardId);
    if (!board) throw new Error('Board not found');
    if (board.user_id !== userId) throw new Error('Access denied');
    
    // Check for duplicate
    const pins = getPins();
    const existing = pins.find(p => p.board_id === boardId && p.external_id === artwork.external_id);
    if (existing) throw new Error('This artwork is already on this board');
    
    const pin: Pin = {
      id: generateId(),
      board_id: boardId,
      external_id: artwork.external_id,
      title: artwork.title,
      artist: artwork.artist,
      image_url: artwork.image_url,
      note: '',
      created_at: new Date().toISOString(),
    };
    
    pins.push(pin);
    savePins(pins);
    
    return pin;
  },

  async updatePinNote(pinId: string, userId: string, note: string): Promise<Pin> {
    await new Promise(r => setTimeout(r, 200));
    
    const pins = getPins();
    const pin = pins.find(p => p.id === pinId);
    
    if (!pin) throw new Error('Pin not found');
    
    // Verify ownership through board
    const boards = getBoards();
    const board = boards.find(b => b.id === pin.board_id);
    if (!board || board.user_id !== userId) throw new Error('Access denied');
    
    pin.note = note;
    savePins(pins);
    
    return pin;
  },

  async deletePin(pinId: string, userId: string): Promise<void> {
    await new Promise(r => setTimeout(r, 200));
    
    const pins = getPins();
    const pin = pins.find(p => p.id === pinId);
    
    if (!pin) throw new Error('Pin not found');
    
    // Verify ownership through board
    const boards = getBoards();
    const board = boards.find(b => b.id === pin.board_id);
    if (!board || board.user_id !== userId) throw new Error('Access denied');
    
    savePins(pins.filter(p => p.id !== pinId));
  },
};
