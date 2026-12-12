import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { isDatabaseConfigured, query } from './index.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function ensureSchema() {
  if (!isDatabaseConfigured()) {
    throw new Error('DATABASE_URL is missing in Server/.env');
  }

  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = await fs.readFile(schemaPath, 'utf8');

  // Split statements safely on semicolon + newline so Neon HTTP driver executes each DDL statement cleanly.
  const statements = sql
    .split(/;\s*(?:\r?\n|$)/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const statement of statements) {
    await query(statement);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  ensureSchema()
    .then(() => {
      console.log('Neon database schema initialized successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Failed to initialize Neon schema:', err.message);
      process.exit(1);
    });
}
