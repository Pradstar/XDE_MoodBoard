import { Router, Request, Response } from 'express';
import { authMiddleware } from '../middleware/auth.js';
import { asyncHandler } from '../utils.js';

const router = Router();

const ARTIC_BASE = 'https://api.artic.edu/api/v1';
// Image URL pattern from the AIC docs: {iiif_url}/{image_id}/full/{size}/0/default.jpg
const ARTIC_IMAGE_BASE = 'https://www.artic.edu/iiif/2';
// The AIC search endpoint only pages through the first 1,000 hits.
const ARTIC_MAX_RESULTS = 1000;

// GET /search?q=...&page=...&limit=...
router.get(
  '/',
  authMiddleware,
  asyncHandler(async (req: Request, res: Response) => {
    const { q, page = '1', limit = '12' } = req.query;

    if (typeof q !== 'string' || !q.trim()) {
      return res.status(400).json({ error: 'Search query is required' });
    }
    if (q.length > 200) {
      return res.status(400).json({ error: 'Search query is too long' });
    }

    const limitNum = Math.min(50, Math.max(1, parseInt(String(limit), 10) || 12));
    const maxPage = Math.floor(ARTIC_MAX_RESULTS / limitNum);
    const pageNum = Math.min(maxPage, Math.max(1, parseInt(String(page), 10) || 1));

    const params = new URLSearchParams({
      q: q.trim(),
      fields: 'id,title,artist_display,image_id,date_display',
      limit: String(limitNum),
      page: String(pageNum),
    });

    let upstream: globalThis.Response;
    try {
      upstream = await fetch(`${ARTIC_BASE}/artworks/search?${params}`, {
        headers: { Accept: 'application/json', 'AIC-User-Agent': 'mood-board-app' },
        signal: AbortSignal.timeout(8000),
      });
    } catch (err: any) {
      if (err?.name === 'TimeoutError' || err?.name === 'AbortError') {
        return res.status(504).json({ error: 'The artwork service took too long to respond' });
      }
      return res.status(502).json({ error: 'Could not reach the artwork service' });
    }

    if (!upstream.ok) {
      return res.status(502).json({ error: 'The artwork service returned an error' });
    }

    let data: any;
    try {
      data = await upstream.json();
    } catch {
      return res.status(502).json({ error: 'The artwork service returned an invalid response' });
    }

    const docs: any[] = Array.isArray(data?.data) ? data.data : [];
    const total = Math.min(Number(data?.pagination?.total) || 0, ARTIC_MAX_RESULTS);

    // Trim the upstream payload down to what the UI needs; drop works without an image.
    const artworks = docs
      .filter((doc) => doc.image_id)
      .map((doc) => ({
        id: doc.id,
        title: doc.title || 'Untitled',
        artist: doc.artist_display ? String(doc.artist_display).split('\n')[0] : 'Unknown Artist',
        image_url: `${ARTIC_IMAGE_BASE}/${doc.image_id}/full/843,/0/default.jpg`,
        date_display: doc.date_display || null,
      }));

    res.json({
      data: artworks,
      total,
      page: pageNum,
      limit: limitNum,
      total_pages: Math.min(Number(data?.pagination?.total_pages) || 0, maxPage),
    });
  })
);

export default router;
