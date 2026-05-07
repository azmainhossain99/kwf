import { neon } from '@neondatabase/serverless';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is not set');
}

const sql = neon(process.env.DATABASE_URL);
export default sql;

// Generate a random, unpredictable Reg ID: KWF-2025-XXXXX (alphanumeric, not sequential)
export function generateRegId(): string {
  const year = new Date().getFullYear();
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let id = '';
  for (let i = 0; i < 6; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return `KWF-${year}-${id}`;
}

// Generate a unique QR token
export function generateQrToken(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYz23456789';
  let token = '';
  for (let i = 0; i < 16; i++) {
    token += chars[Math.floor(Math.random() * chars.length)];
  }
  return token;
}
