# Mood Board

A web application for creative teams to collect visual inspiration. Users search a public art collection (Art Institute of Chicago), save artworks as pins onto their own boards, and manage those boards.

## Live Demo

The frontend is deployed and accessible. The backend uses localStorage for demonstration purposes (in production, this connects to PostgreSQL).

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Tailwind CSS 4, Vite |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL (schema.sql included) |
| Auth | JWT tokens, bcrypt password hashing |
| External API | Art Institute of Chicago (free, no key needed) |
| Deployment | Vercel (frontend), Render (backend), Neon/Supabase (database) |

## Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌──────────────┐
│   React SPA     │────▶│  Express API     │────▶│  PostgreSQL  │
│   (Vercel)      │     │  (Render)        │     │  (Neon)      │
└─────────────────┘     └──────────────────┘     └──────────────┘
        │                        │
        │                        ▼
        │               ┌──────────────────┐
        └──────────────▶│ Art Institute    │
                        │ of Chicago API   │
                        └──────────────────┘
```

- **Frontend**: Single-page React app with client-side routing. All interactions are async (no full page reloads).
- **Backend**: RESTful Express API with JWT authentication. All external API calls go through the backend (not directly from the browser).
- **Database**: PostgreSQL with foreign keys, unique constraints, and indexes.

## Setup

### Prerequisites
- Node.js 18+
- PostgreSQL 14+ (or hosted alternative like Neon/Supabase)

### Backend
```bash
cd server
cp ../.env.example .env
# Edit .env with your database URL and JWT secret
npm install
npm run dev
```

### Frontend
```bash
npm install
npm run dev
```

### Database Setup
```bash
# Create the database
createdb moodboard

# Run the schema
psql moodboard < server/schema.sql
```

## API Endpoints

### Authentication
| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/register` | Create account (email, password) |
| POST | `/auth/login` | Login (returns JWT token) |

### Boards
| Method | Path | Description |
|--------|------|-------------|
| GET | `/boards` | List user's boards |
| POST | `/boards` | Create a board |
| GET | `/boards/:id` | Get a single board |
| PUT | `/boards/:id` | Update a board |
| DELETE | `/boards/:id` | Delete a board (cascades to pins) |
| POST | `/boards/:id/pins` | Add artwork to board |

### Pins
| Method | Path | Description |
|--------|------|-------------|
| PATCH | `/pins/:id` | Update pin's note |
| DELETE | `/pins/:id` | Remove a pin |

### Search
| Method | Path | Description |
|--------|------|-------------|
| GET | `/search?q=...&page=...&limit=...` | Search Art Institute collection |

All endpoints except `/auth/*` require `Authorization: Bearer <token>` header.

## Data Model

```
users (id, email UNIQUE, password_hash, created_at)
  │
  └── boards (id, user_id FK, title, description, created_at)
        │
        └── pins (id, board_id FK, external_id, title, artist, image_url, note, created_at)
              UNIQUE(board_id, external_id)
```

## Key Decisions

1. **JWT over sessions**: Stateless auth tokens make deployment simpler (no session store needed). Tokens expire in 7 days.

2. **Backend proxy for Art API**: The Art Institute API is called from the backend, not the browser. This prevents CORS issues, allows rate limiting, and keeps the API contract clean.

3. **Unique constraint on (board_id, external_id)**: Prevents the same artwork from being pinned twice to one board, enforced at the database level.

4. **Cascade deletes**: Deleting a board removes all its pins. This is simpler than orphan management.

5. **React + Vite**: Fast development experience with HMR. Vite's build output is optimized for static hosting (Vercel).

6. **Tailwind CSS**: Utility-first approach for rapid UI development without managing separate CSS files.

## Current Demo Mode

The deployed frontend uses localStorage to simulate the backend, allowing full functionality without a live server. The backend code in `server/` is production-ready and can be deployed separately.

**Note**: If deployed on a free-tier host (e.g., Render), the backend may sleep after 15 minutes of inactivity. The first request after sleep may take 30-60 seconds.

## What I Would Do Next

1. **Image thumbnails on board cards**: Show a preview mosaic of the board's pins on the boards list page.
2. **Drag-and-drop reordering**: Allow users to reorder pins within a board.
3. **Board sharing**: Let users share boards with specific people or make them public.
4. **Tags/categories**: Add tags to boards for better organization.
5. **Full-text search on pins**: Search within your own saved pins.
6. **Rate limiting**: Add rate limiting to the backend API (especially the search endpoint).
7. **Image optimization**: Use the Art Institute's IIIF image API to serve appropriately sized images.
8. **Offline support**: Add a service worker for offline access to boards.
9. **Testing**: Add unit tests for the API and integration tests for critical flows.
10. **CI/CD**: GitHub Actions for automated testing and deployment.
