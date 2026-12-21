import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import authRoutes from './routes/auth.js';
import boardRoutes from './routes/boards.js';
import pinRoutes from './routes/pins.js';
import searchRoutes from './routes/search.js';
import imageRoutes from './routes/images.js';

const app = express();

// Render/Heroku-style proxies
app.set('trust proxy', 1);

app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser clients (curl, health checks) that send no Origin header.
      if (!origin || config.frontendOrigins.includes(origin)) return callback(null, true);
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json({ limit: '100kb' }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/auth', authRoutes);
app.use('/boards', boardRoutes);
app.use('/pins', pinRoutes);
app.use('/search', searchRoutes);
app.use('/images', imageRoutes);

// Unknown routes -> consistent JSON 404
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Central error handler -> consistent JSON errors
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(400).json({ error: 'Request body too large' });
  }
  if (typeof err?.message === 'string' && err.message.includes('not allowed by CORS')) {
    return res.status(403).json({ error: 'Origin not allowed' });
  }
  const status = err?.status && err.status >= 400 && err.status < 600 ? err.status : 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Internal server error' : err.message });
});

app.listen(config.port, () => {
  console.log(`Server running on port ${config.port}`);
});

export default app;
