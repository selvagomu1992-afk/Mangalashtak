import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkDatabaseHealth, isDatabaseConfigured } from './db/index.js';
import { seedDatabase } from './db/seed.js';
import { createClerkMiddleware, isClerkConfigured } from './middleware/auth.js';
import {
  MAHARASHTRA_DISTRICTS,
  MAHARASHTRA_COMMUNITIES,
  RASHIS,
  MARITAL_STATUSES,
  DIET_OPTIONS,
  MANGLIK_OPTIONS,
} from './data/maharashtraMeta.js';
import profileRoutes from './routes/profiles.js';
import interestRoutes from './routes/interests.js';
import shortlistRoutes from './routes/shortlists.js';
import paymentRoutes, { getCashfreeConfig } from './routes/payments.js';
import adminRoutes from './routes/admin.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(__dirname, '../../Client/dist');

const allowedClientOrigins = [
  ...(process.env.CLIENT_URL || '').split(','),
  process.env.RENDER_EXTERNAL_URL || '',
]
  .map((origin) => origin.trim())
  .map((origin) => origin.replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: allowedClientOrigins.length > 0
      ? (origin, callback) => {
          if (!origin || allowedClientOrigins.includes(origin)) {
            callback(null, true);
          } else {
            callback(new Error('Origin not allowed'));
          }
        }
      : true,
    credentials: true,
  })
);
app.use(
  express.json({
    limit: '1mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf.toString('utf8');
    },
  })
);
app.use(createClerkMiddleware());

app.get('/api/health', async (_req, res) => {
  const db = await checkDatabaseHealth();
  const cf = getCashfreeConfig();
  res.json({
    ok: true,
    service: 'maharashtra-matrimony-api',
    clerkConfigured: isClerkConfigured(),
    cashfree: { configured: cf.configured, environment: cf.env },
    database: db,
  });
});

app.get('/api/meta', (_req, res) => {
  res.json({
    districts: MAHARASHTRA_DISTRICTS,
    communities: MAHARASHTRA_COMMUNITIES,
    rashis: RASHIS,
    maritalStatuses: MARITAL_STATUSES,
    dietOptions: DIET_OPTIONS,
    manglikOptions: MANGLIK_OPTIONS,
  });
});

app.use('/api/profiles', profileRoutes);
app.use('/api/interests', interestRoutes);
app.use('/api/shortlists', shortlistRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);

if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  console.error('Unhandled API error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

async function bootstrap() {
  if (isDatabaseConfigured()) {
    try {
      const result = await seedDatabase({ onlyIfEmpty: true });
      if (result.seeded > 0) {
        console.log(`Initialized Neon schema and seeded ${result.seeded} Maharashtra profiles.`);
      } else {
        console.log('Neon schema verified.');
      }
    } catch (err) {
      console.warn('Neon database initialization warning:', err.message);
    }
  } else {
    console.warn('DATABASE_URL not set yet. Copy Server/.env.example to Server/.env and add your Neon connection string.');
  }

  if (!isClerkConfigured()) {
    console.warn('Clerk keys not set yet. Add CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY to Server/.env.');
  }

  app.listen(PORT, () => {
    console.log(`Maharashtra Matrimony API listening on http://localhost:${PORT}`);
  });
}

bootstrap();
