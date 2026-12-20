export interface User {
  id: string;
  email: string;
  created_at: string;
}

export interface Board {
  id: string;
  user_id: string;
  title: string;
  description: string;
  created_at: string;
}

export interface Pin {
  id: string;
  board_id: string;
  external_id: number;
  title: string;
  artist: string;
  image_url: string;
  note: string;
  created_at: string;
}

export interface ArtworkSearchResult {
  id: number;
  title: string;
  artist_display: string;
  image_id: string;
  date_display?: string;
  thumbnail?: {
    alt_text?: string;
  };
}

export interface ArtworkResult {
  id: number;
  title: string;
  artist: string;
  image_url: string;
  date_display?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}
