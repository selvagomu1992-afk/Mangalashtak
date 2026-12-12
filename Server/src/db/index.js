import { Pool, neonConfig } from '@neondatabase/serverless';
import dotenv from 'dotenv';

dotenv.config();

// Use HTTP fetch for Pool.query() so Neon works reliably in serverless and local Node environments.
neonConfig.poolQueryViaFetch = true;

let pool = null;

export function isDatabaseConfigured() {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function getPool() {
  if (!isDatabaseConfigured()) {
    throw new Error('DATABASE_URL is not configured. Add your Neon PostgreSQL connection string to Server/.env.');
  }
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });
  }
  return pool;
}

export async function query(text, params = []) {
  const db = getPool();
  return db.query(text, params);
}

export async function checkDatabaseHealth() {
  if (!isDatabaseConfigured()) {
    return { configured: false, connected: false, message: 'DATABASE_URL not set in Server/.env' };
  }
  try {
    await query('SELECT 1');
    return { configured: true, connected: true };
  } catch (err) {
    return { configured: true, connected: false, message: err.message };
  }
}
