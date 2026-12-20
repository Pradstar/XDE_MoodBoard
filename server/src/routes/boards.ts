import { Router, Response } from 'express';
import pool from '../db.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';
import { asyncHandler, isUuid, isUniqueViolation } from '../utils.js';

const router = Router();

// All board routes require authentication
router.use(authMiddleware);

const MAX_TITLE = 255;
const MAX_DESCRIPTION = 1000;

/**
 * Loads a board and enforces ownership.
 * Returns the board row, or sends 404 / 403 and returns null.
 */
async function loadOwnedBoard(req: AuthRequest, res: Response) {
  const { id } = req.params;
  if (!isUuid(id)) {
    res.status(404).json({ error: 'Board not found' });
    return null;
  }
  const result = await pool.query('SELECT * FROM boards WHERE id = $1', [id]);
  if (result.rows.length === 0) {
    res.status(404).json({ error: 'Board not found' });
    return null;
  }
  if (result.rows[0].user_id !== req.userId) {
    res.status(403).json({ error: 'Access denied' });
    return null;
  }
  return result.rows[0];
}

// GET /boards - list the current user's boards, with pin count and up to 4 preview images
router.get(
  '/',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const result = await pool.query(
      `SELECT b.*,
              (SELECT COUNT(*)::int FROM pins p WHERE p.board_id = b.id) AS pin_count,
              COALESCE(
                (SELECT json_agg(t.image_url)
                   FROM (SELECT image_url FROM pins p
                          WHERE p.board_id = b.id
                          ORDER BY p.created_at DESC LIMIT 4) t),
                '[]'::json
              ) AS cover_images
         FROM boards b
        WHERE b.user_id = $1
        ORDER BY b.created_at DESC`,
      [req.userId]
    );
    res.json(result.rows);
  })
);

// POST /boards - create a board
router.post(
  '/',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { title, description } = req.body ?? {};

    if (typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ error: 'Title is required' });
    }
    if (title.trim().length > MAX_TITLE) {
      return res.status(400).json({ error: `Title must be at most ${MAX_TITLE} characters` });
    }
    if (description !== undefined && typeof description !== 'string') {
      return res.status(400).json({ error: 'Description must be a string' });
    }
    if ((description ?? '').trim().length > MAX_DESCRIPTION) {
      return res.status(400).json({ error: `Description must be at most ${MAX_DESCRIPTION} characters` });
    }

    const result = await pool.query(
      'INSERT INTO boards (user_id, title, description) VALUES ($1, $2, $3) RETURNING *',
      [req.userId, title.trim(), (description ?? '').trim()]
    );
    res.status(201).json({ ...result.rows[0], pin_count: 0, cover_images: [] });
  })
);

// GET /boards/:id - read one board
router.get(
  '/:id',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const board = await loadOwnedBoard(req, res);
    if (!board) return;
    res.json(board);
  })
);

// PUT /boards/:id - update a board
router.put(
  '/:id',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const board = await loadOwnedBoard(req, res);
    if (!board) return;

    const { title, description } = req.body ?? {};

    if (title === undefined && description === undefined) {
      return res.status(400).json({ error: 'Provide a title or description to update' });
    }
    if (title !== undefined && (typeof title !== 'string' || !title.trim())) {
      return res.status(400).json({ error: 'Title cannot be empty' });
    }
    if (title !== undefined && title.trim().length > MAX_TITLE) {
      return res.status(400).json({ error: `Title must be at most ${MAX_TITLE} characters` });
    }
    if (description !== undefined && typeof description !== 'string') {
      return res.status(400).json({ error: 'Description must be a string' });
    }
    if (description !== undefined && description.trim().length > MAX_DESCRIPTION) {
      return res.status(400).json({ error: `Description must be at most ${MAX_DESCRIPTION} characters` });
    }

    const result = await pool.query(
      `UPDATE boards
          SET title = COALESCE($1, title),
              description = COALESCE($2, description)
        WHERE id = $3
        RETURNING *`,
      [title?.trim() ?? null, description?.trim() ?? null, board.id]
    );
    res.json(result.rows[0]);
  })
);

// DELETE /boards/:id - delete a board (pins cascade)
router.delete(
  '/:id',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const board = await loadOwnedBoard(req, res);
    if (!board) return;
    await pool.query('DELETE FROM boards WHERE id = $1', [board.id]);
    res.status(200).json({ message: 'Board deleted' });
  })
);

// GET /boards/:id/pins - list pins on a board
router.get(
  '/:id/pins',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const board = await loadOwnedBoard(req, res);
    if (!board) return;
    const result = await pool.query(
      'SELECT * FROM pins WHERE board_id = $1 ORDER BY created_at DESC',
      [board.id]
    );
    res.json(result.rows);
  })
);

// POST /boards/:id/pins - save an artwork to a board
router.post(
  '/:id/pins',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const board = await loadOwnedBoard(req, res);
    if (!board) return;

    const { external_id, title, artist, image_url, note } = req.body ?? {};

    const externalId = Number(external_id);
    if (!Number.isInteger(externalId) || externalId <= 0) {
      return res.status(400).json({ error: 'external_id must be a positive integer' });
    }
    if (typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ error: 'title is required' });
    }
    if (typeof image_url !== 'string' || !/^https?:\/\//i.test(image_url)) {
      return res.status(400).json({ error: 'image_url must be an http(s) URL' });
    }
    if (artist !== undefined && typeof artist !== 'string') {
      return res.status(400).json({ error: 'artist must be a string' });
    }
    if (note !== undefined && (typeof note !== 'string' || note.length > 1000)) {
      return res.status(400).json({ error: 'note must be a string of at most 1000 characters' });
    }

    try {
      const result = await pool.query(
        `INSERT INTO pins (board_id, external_id, title, artist, image_url, note)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [
          board.id,
          externalId,
          title.trim().slice(0, 500),
          (artist?.trim() || 'Unknown').slice(0, 500),
          image_url,
          note?.trim() ?? '',
        ]
      );
      res.status(201).json(result.rows[0]);
    } catch (err) {
      // UNIQUE(board_id, external_id): same artwork cannot be pinned twice
      if (isUniqueViolation(err)) {
        return res.status(409).json({ error: 'This artwork is already on this board' });
      }
      throw err;
    }
  })
);

export default router;
