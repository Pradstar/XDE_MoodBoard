import { Router, Request, Response } from 'express';
import { asyncHandler, isUuid } from '../utils.js';

const router = Router();

const ARTIC_IMAGE_BASE = 'https://www.artic.edu/iiif/2';
const ALLOWED_WIDTHS = [200, 400, 843];

/**
 * GET /images/:imageId?w=843
 *
 * Fetches an artwork image from the Art Institute server-side and streams it to the
 * browser. The museum's image server rejects (403) requests that come from a browser
 * page on another site, but accepts server-to-server requests.
 *
 * Public on purpose: <img> tags cannot send an Authorization header. It only serves
 * images for valid Art Institute image ids, in a few fixed sizes.
 */
router.get(
  '/:imageId',
  asyncHandler(async (req: Request, res: Response) => {
    const { imageId } = req.params;
    if (!isUuid(imageId)) {
      return res.status(400).json({ error: 'Invalid image id' });
    }

    const requested = parseInt(String(req.query.w), 10);
    const width = ALLOWED_WIDTHS.includes(requested) ? requested : 843;

    let upstream: globalThis.Response;
    try {
      upstream = await fetch(`${ARTIC_IMAGE_BASE}/${imageId}/full/${width},/0/default.jpg`, {
        headers: {
          Accept: 'image/jpeg,image/*;q=0.8',
          'User-Agent': 'MoodBoardApp/1.0 (student project)',
          'AIC-User-Agent': 'mood-board-app',
        },
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      return res.status(502).json({ error: 'Could not fetch image' });
    }

    const contentType = upstream.headers.get('content-type') || '';
    if (!upstream.ok || !contentType.startsWith('image/')) {
      return res.status(upstream.status === 404 ? 404 : 502).json({ error: 'Image unavailable' });
    }

    const body = Buffer.from(await upstream.arrayBuffer());
    res.set({
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=86400',
      'Cross-Origin-Resource-Policy': 'cross-origin',
    });
    res.send(body);
  })
);

export default router;
