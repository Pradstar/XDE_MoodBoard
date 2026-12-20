import { Router, Response } from 'express';
import pool from '../db.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';

const router = Router();

// All board routes require authentication
router.use(authMiddleware);

// GET /boards - List user's boards
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT * FROM boards WHERE user_id = $1 ORDER BY created_at DESC',
      [req.userId]
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch boards' });
  }
});

// POST /boards - Create a board
router.post('/', async (req: AuthRequest, res: Response) => {
  try {
    const { title, description } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Title is required' });
    }

    const result = await pool.query(
      'INSERT INTO boards (user_id, title, description) VALUES ($1, $2, $3) RETURNING *',
      [req.userId, title.trim(), description?.trim() || '']
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create board' });
  }
});

// GET /boards/:id - Get a single board
router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT * FROM boards WHERE id = $1',
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Board not found' });
    }

    if (result.rows[0].user_id !== req.userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch board' });
  }
});

// PUT /boards/:id - Update a board
router.put('/:id', async (req: AuthRequest, res: Response) => {
  try {
    // First verify ownership
    const existing = await pool.query(
      'SELECT * FROM boards WHERE id = $1',
      [req.params.id]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Board not found' });
    }

    if (existing.rows[0].user_id !== req.userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { title, description } = req.body;
    const result = await pool.query(
      'UPDATE boards SET title = COALESCE($1, title), description = COALESCE($2, description) WHERE id = $3 RETURNING *',
      [title?.trim(), description?.trim(), req.params.id]
    );

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update board' });
  }
});

// DELETE /boards/:id - Delete a board
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    // Verify ownership
    const existing = await pool.query(
      'SELECT * FROM boards WHERE id = $1',
      [req.params.id]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Board not found' });
    }

    if (existing.rows[0].user_id !== req.userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await pool.query('DELETE FROM boards WHERE id = $1', [req.params.id]);
    res.status(200).json({ message: 'Board deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete board' });
  }
});

// POST /boards/:id/pins - Add a pin to a board
router.post('/:id/pins', async (req: AuthRequest, res: Response) => {
  try {
    // Verify board ownership
    const board = await pool.query(
      'SELECT * FROM boards WHERE id = $1',
      [req.params.id]
    );

    if (board.rows.length === 0) {
      return res.status(404).json({ error: 'Board not found' });
    }

    if (board.rows[0].user_id !== req.userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { external_id, title, artist, image_url } = req.body;

    if (!external_id || !title || !image_url) {
      return res.status(400).json({ error: 'external_id, title, and image_url are required' });
    }

    // Check for duplicate
    const duplicate = await pool.query(
      'SELECT id FROM pins WHERE board_id = $1 AND external_id = $2',
      [req.params.id, external_id]
    );

    if (duplicate.rows.length > 0) {
      return res.status(400).json({ error: 'This artwork is already on this board' });
    }

    const result = await pool.query(
      'INSERT INTO pins (board_id, external_id, title, artist, image_url) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [req.params.id, external_id, title, artist || 'Unknown', image_url]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to add pin' });
  }
});

export default router;
