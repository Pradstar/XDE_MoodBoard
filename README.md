# Mood Board

A web application for creative teams to collect visual inspiration. Users search a public art collection (Art Institute of Chicago), save artworks as pins onto their own boards, and manage those boards.

## Live Demo

- Frontend: `<your Vercel URL>`
- Backend API: `<your Render URL>` (health check: `/health`)

> The backend runs on a free Render instance, which sleeps after ~15 minutes idle. The first request after a sleep can take 30-60 seconds; the UI shows a clear "cannot reach the server" message with a retry if that happens.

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
- PostgreSQL 14+ (local) or a hosted database (Neon / Supabase)

### 1. Database
```bash
createdb moodboard
psql moodboard < server/schema.sql      # or: cd server && npm run db:migrate
```

### 2. Backend
```bash
cd server
cp ../.env.example .env                  # then set DATABASE_URL and JWT_SECRET
npm install
npm run dev                              # http://localhost:3001
```

### 3. Frontend
```bash
cp .env.example .env                     # only VITE_API_URL is used here
npm install
npm run dev                              # http://localhost:3000
```

### Environment variables
| Variable | Where | Purpose |
|----------|-------|---------|
| `DATABASE_URL` | backend | Postgres connection string |
| `JWT_SECRET` | backend | Signs auth tokens (server will not start without it) |
| `FRONTEND_URL` | backend | Allowed CORS origin(s), comma-separated |
| `DATABASE_SSL` | backend | `true` for hosted Postgres that needs SSL |
| `PORT` | backend | Port to listen on (Render sets this) |
| `VITE_API_URL` | frontend | Backend base URL, baked in at build time |

## Deployment

1. **Database (Neon/Supabase)**: create a project, copy the connection string, run `server/schema.sql` in its SQL editor (or `npm run db:migrate` with `DATABASE_URL` pointing at it).
2. **Backend (Render, Web Service)**: root directory `server`, build `npm install && npm run build`, start `npm start`. Set `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URL=<your Vercel URL>`, `NODE_ENV=production`.
3. **Frontend (Vercel)**: framework Vite, build `npm run build`, output `dist`. Set `VITE_API_URL=<your Render URL>`. `vercel.json` rewrites all paths to `index.html` so deep links like `/boards/:id` work on refresh.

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
| GET | `/boards/:id/pins` | List pins on a board |
| POST | `/boards/:id/pins` | Save an artwork to a board |

### Pins
| Method | Path | Description |
|--------|------|-------------|
| PATCH | `/pins/:id` | Update pin's note |
| DELETE | `/pins/:id` | Remove a pin |

### Search
| Method | Path | Description |
|--------|------|-------------|
| GET | `/search?q=...&page=...&limit=...` | Search Art Institute collection |
| GET | `/images/:imageId?w=843` | Public image proxy (the museum's image server returns 403 for images embedded directly from other sites) |

All endpoints except `/auth/*`, `/health` and `/images/*` require an `Authorization: Bearer <token>` header.

### Status codes and errors
Every error is JSON: `{ "error": "message" }`.

| Code | Meaning |
|------|---------|
| 200 / 201 | Success / created |
| 400 | Validation failed (bad email, empty title, malformed JSON, ...) |
| 401 | Missing, invalid or expired token; wrong login |
| 403 | The board or pin exists but belongs to another user |
| 404 | Board, pin or route does not exist |
| 409 | Artwork is already pinned to that board |
| 502 / 504 | The Art Institute API failed or timed out |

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

6. **403 vs 404 for other people's data**: A valid id owned by someone else returns 403 (as the brief specifies); a malformed or unknown id returns 404. Ownership is checked in one helper per resource so no route can forget it.

7. **Search proxy is defensive**: 8s timeout, upstream failures mapped to 502/504, results without an image dropped, and pagination capped at the 1,000 hits the Art Institute search endpoint will return. The frontend shows loading, empty, error (with retry) and paginated states.

8. **Tailwind CSS**: Utility-first approach for rapid UI development without managing separate CSS files.

## What I Would Do Next

1. **Automated API tests**: Supertest suite covering auth and the cross-user 403 cases.
2. **Drag-and-drop reordering**: Allow users to reorder pins within a board.
3. **Board sharing**: Let users share boards with specific people or make them public.
4. **Tags/categories**: Add tags to boards for better organization.
5. **Full-text search on pins**: Search within your own saved pins.
6. **Rate limiting**: Add rate limiting to the backend API (especially the search endpoint).
7. **Image optimization**: Use the Art Institute's IIIF image API to serve appropriately sized images.
8. **Offline support**: Add a service worker for offline access to boards.
9. **Testing**: Add unit tests for the API and integration tests for critical flows.
10. **CI/CD**: GitHub Actions for automated testing and deployment.
