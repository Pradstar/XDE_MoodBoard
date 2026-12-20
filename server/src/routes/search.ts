import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

const ARTIC_BASE = 'https://api.artic.edu/api/v1';
const ARTIC_IMAGE_BASE = 'https://www.artic.edu/iiif/2';

// GET /search?q=...&page=...&limit=...
router.get('/', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { q, page = '1', limit = '12' } = req.query;

    if (!q || typeof q !== 'string' || !q.trim()) {
      return res.status(400).json({ error: 'Search query is required' });
    }

    const pageNum = Math.max(1, parseInt(page as string) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit as string) || 12));

    const fields = 'id,title,artist_display,image_id,date_display';
    const url = `${ARTIC_BASE}/artworks/search?q=${encodeURIComponent(q)}&fields=${fields}&limit=${limitNum}&page=${pageNum}`;

    const response = await fetch(url);
    
    if (!response.ok) {
      return res.status(502).json({ error: 'Failed to fetch from artwork API' });
    }

    const data = await response.json();
    const docs = data.data || [];

    // Transform and trim results
    const artworks = docs
      .filter((doc: any) => doc.image_id)
      .map((doc: any) => ({
        id: doc.id,
        title: doc.title || 'Untitled',
        artist: doc.artist_display ? doc.artist_display.split('\n')[0] : 'Unknown Artist',
        image_url: `${ARTIC_IMAGE_BASE}/${doc.image_id}/full/843,/0/default.jpg`,
        date_display: doc.date_display,
      }));

    res.json({
      data: artworks,
      total: data.pagination?.total || 0,
      page: pageNum,
      limit: limitNum,
      total_pages: data.pagination?.total_pages || 0,
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

export default router;
