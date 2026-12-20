import { Router, Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../db.js';
import { config } from '../config.js';
import { asyncHandler, isUniqueViolation } from '../utils.js';

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(userId: string) {
  return jwt.sign({ userId }, config.jwtSecret, { expiresIn: '7d' });
}

function readCredentials(body: any): { email: string; password: string } | null {
  if (typeof body?.email !== 'string' || typeof body?.password !== 'string') return null;
  return { email: body.email.trim().toLowerCase(), password: body.password };
}

// POST /auth/register
router.post(
  '/register',
  asyncHandler(async (req: Request, res: Response) => {
    const creds = readCredentials(req.body);
    if (!creds || !creds.email || !creds.password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const { email, password } = creds;

    if (email.length > 255 || !EMAIL_RE.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }
    // bcrypt silently truncates after 72 bytes
    if (Buffer.byteLength(password) > 72) {
      return res.status(400).json({ error: 'Password must be at most 72 bytes' });
    }

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    try {
      const result = await pool.query(
        'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email, created_at',
        [email, passwordHash]
      );
      const user = result.rows[0];
      return res.status(201).json({ token: signToken(user.id), user });
    } catch (err) {
      // Two simultaneous registrations for the same email
      if (isUniqueViolation(err)) {
        return res.status(400).json({ error: 'An account with this email already exists' });
      }
      throw err;
    }
  })
);

// POST /auth/login
router.post(
  '/login',
  asyncHandler(async (req: Request, res: Response) => {
    const creds = readCredentials(req.body);
    if (!creds || !creds.email || !creds.password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const result = await pool.query(
      'SELECT id, email, password_hash, created_at FROM users WHERE email = $1',
      [creds.email]
    );

    const user = result.rows[0];
    const valid = user ? await bcrypt.compare(creds.password, user.password_hash) : false;
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const { password_hash, ...safeUser } = user;
    res.json({ token: signToken(user.id), user: safeUser });
  })
);

export default router;
