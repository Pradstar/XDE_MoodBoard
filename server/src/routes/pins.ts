import { Router, Response } from 'express';
import pool from '../db.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';
import { asyncHandler, isUuid } from '../utils.js';

const router = Router();

router.use(authMiddleware);

const MAX_NOTE = 1000;

/** Loads a pin plus its board owner. Sends 404/403 and returns null on failure. */
async function loadOwnedPin(req: AuthRequest, res: Response) {
  const { id } = req.params;
  if (!isUuid(id)) {
    res.status(404).json({ error: 'Pin not found' });
    return null;
  }
  const result = await pool.query(
    `SELECT p.*, b.user_id AS owner_id
       FROM pins p JOIN boards b ON b.id = p.board_id
      WHERE p.id = $1`,
    [id]
  );
  if (result.rows.length === 0) {
    res.status(404).json({ error: 'Pin not found' });
    return null;
  }
  if (result.rows[0].owner_id !== req.userId) {
    res.status(403).json({ error: 'Access denied' });
    return null;
  }
  return result.rows[0];
}

// PATCH /pins/:id - edit a pin's note
router.patch(
  '/:id',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const pin = await loadOwnedPin(req, res);
    if (!pin) return;

    const { note } = req.body ?? {};
    if (typeof note !== 'string') {
      return res.status(400).json({ error: 'note must be a string' });
    }
    if (note.length > MAX_NOTE) {
      return res.status(400).json({ error: `note must be at most ${MAX_NOTE} characters` });
    }

    const updated = await pool.query('UPDATE pins SET note = $1 WHERE id = $2 RETURNING *', [
      note.trim(),
      pin.id,
    ]);
    res.json(updated.rows[0]);
  })
);

// DELETE /pins/:id - remove a pin
router.delete(
  '/:id',
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const pin = await loadOwnedPin(req, res);
    if (!pin) return;
    await pool.query('DELETE FROM pins WHERE id = $1', [pin.id]);
    res.status(200).json({ message: 'Pin deleted' });
  })
);

export default router;
