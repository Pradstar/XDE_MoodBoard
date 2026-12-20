import dotenv from 'dotenv';

dotenv.config();

const isProd = process.env.NODE_ENV === 'production';

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const config = {
  isProd,
  port: Number(process.env.PORT) || 3001,
  databaseUrl: required('DATABASE_URL'),
  // Hosted Postgres (Neon, Supabase, Render) needs SSL; local usually does not.
  databaseSsl: process.env.DATABASE_SSL
    ? process.env.DATABASE_SSL === 'true'
    : isProd,
  jwtSecret: required('JWT_SECRET'),
  // Comma-separated list of allowed browser origins.
  frontendOrigins: (process.env.FRONTEND_URL || 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean),
};
