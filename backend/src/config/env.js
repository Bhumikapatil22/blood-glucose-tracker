import 'dotenv/config';
import { fileURLToPath } from 'node:url';

export const isTest = process.env.NODE_ENV === 'test';
export const isProduction = process.env.NODE_ENV === 'production';

// In tests the API runs against a dedicated database so real data is never touched.
const databaseUrl = isTest ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL;

const missing = [];
if (!databaseUrl) missing.push(isTest ? 'TEST_DATABASE_URL' : 'DATABASE_URL');
if (!process.env.JWT_SECRET) missing.push('JWT_SECRET');
if (missing.length) {
  throw new Error(`Missing environment variables: ${missing.join(', ')}. Copy .env.example to .env.`);
}

export { databaseUrl };
export const port = Number(process.env.PORT) || 5000;
// Comma-separated list of allowed browser origins (only needed when the frontend is hosted separately).
export const clientOrigins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((o) => o.trim());
// Folder with the built frontend. When it exists the API serves it too (single-service deployment).
export const clientDistDir = process.env.CLIENT_DIST_DIR || fileURLToPath(new URL('../../../frontend/dist', import.meta.url));
export const jwtSecret = process.env.JWT_SECRET;
export const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '7d';
