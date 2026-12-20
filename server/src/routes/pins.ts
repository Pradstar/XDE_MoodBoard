import { Router, Response } from 'express';
import pool from '../db.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

// PATCH /pins/:id - Update a pin's note
router.patch('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { note } = req.body;

    // Verify ownership through board
    const result = await pool.query(
      `SELECT pins.* FROM pins 
       JOIN boards ON pins.board_id = boards.id 
       WHERE pins.id = $1 AND boards.user_id = $2`,
      [req.params.id, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Pin not found' });
    }

    const updated = await pool.query(
      'UPDATE pins SET note = $1 WHERE id = $2 RETURNING *',
      [note || '', req.params.id]
    );

    res.json(updated.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update pin' });
  }
});

// DELETE /pins/:id - Delete a pin
router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    // Verify ownership through board
    const result = await pool.query(
      `SELECT pins.* FROM pins 
       JOIN boards ON pins.board_id = boards.id 
       WHERE pins.id = $1 AND boards.user_id = $2`,
      [req.params.id, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Pin not found' });
    }

    await pool.query('DELETE FROM pins WHERE id = $1', [req.params.id]);
    res.status(200).json({ message: 'Pin deleted' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete pin' });
  }
});

export default router;
