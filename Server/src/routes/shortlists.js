import { Router } from 'express';
import { query, isDatabaseConfigured } from '../db/index.js';
import { requireApiAuth } from '../middleware/auth.js';

const router = Router();
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

router.use((_req, res, next) => {
  if (!isDatabaseConfigured()) {
    return res.status(503).json({ error: 'Neon database is not configured.' });
  }
  return next();
});

router.use(requireApiAuth);

// GET /api/shortlists
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT p.*, EXTRACT(YEAR FROM AGE(CURRENT_DATE, p.date_of_birth))::int AS age,
              s.created_at AS shortlisted_at
       FROM shortlists s
       JOIN profiles p ON p.id = s.target_profile_id
       WHERE s.user_clerk_id = $1 AND p.is_active = TRUE
       ORDER BY s.created_at DESC`,
      [req.clerkUserId]
    );

    const sanitized = rows.map((row) => ({
      ...row,
      phone: row.clerk_user_id === req.clerkUserId ? row.phone : null,
      is_shortlisted: true,
    }));

    return res.json({ shortlists: sanitized });
  } catch (err) {
    return next(err);
  }
});

// POST /api/shortlists/:profileId (toggle shortlist)
router.post('/:profileId', async (req, res, next) => {
  try {
    const { profileId } = req.params;
    if (!UUID_REGEX.test(profileId)) {
      return res.status(400).json({ error: 'Invalid profile ID.' });
    }

    const existing = await query(
      'SELECT id FROM shortlists WHERE user_clerk_id = $1 AND target_profile_id = $2',
      [req.clerkUserId, profileId]
    );

    if (existing.rowCount > 0) {
      await query(
        'DELETE FROM shortlists WHERE user_clerk_id = $1 AND target_profile_id = $2',
        [req.clerkUserId, profileId]
      );
      return res.json({ shortlisted: false });
    }

    await query(
      'INSERT INTO shortlists (user_clerk_id, target_profile_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [req.clerkUserId, profileId]
    );
    return res.status(201).json({ shortlisted: true });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/shortlists/:profileId
router.delete('/:profileId', async (req, res, next) => {
  try {
    const { profileId } = req.params;
    if (!UUID_REGEX.test(profileId)) {
      return res.status(400).json({ error: 'Invalid profile ID.' });
    }

    await query(
      'DELETE FROM shortlists WHERE user_clerk_id = $1 AND target_profile_id = $2',
      [req.clerkUserId, profileId]
    );
    return res.json({ shortlisted: false });
  } catch (err) {
    return next(err);
  }
});

export default router;
