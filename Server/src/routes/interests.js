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

// GET /api/interests
router.get('/', async (req, res, next) => {
  try {
    const userId = req.clerkUserId;

    const [sentRes, receivedRes] = await Promise.all([
      query(
        `SELECT i.*, p.id AS profile_id, p.full_name, p.gender, p.city, p.district,
                p.community, p.education, p.profession, p.avatar_url,
                CASE WHEN i.status = 'accepted' THEN p.phone ELSE NULL END AS phone,
                EXTRACT(YEAR FROM AGE(CURRENT_DATE, p.date_of_birth))::int AS age
         FROM interests i
         JOIN profiles p ON p.clerk_user_id = i.receiver_clerk_id
         WHERE i.sender_clerk_id = $1
         ORDER BY i.updated_at DESC`,
        [userId]
      ),
      query(
        `SELECT i.*, p.id AS profile_id, p.full_name, p.gender, p.city, p.district,
                p.community, p.education, p.profession, p.avatar_url,
                CASE WHEN i.status = 'accepted' THEN p.phone ELSE NULL END AS phone,
                EXTRACT(YEAR FROM AGE(CURRENT_DATE, p.date_of_birth))::int AS age
         FROM interests i
         JOIN profiles p ON p.clerk_user_id = i.sender_clerk_id
         WHERE i.receiver_clerk_id = $1
         ORDER BY i.updated_at DESC`,
        [userId]
      ),
    ]);

    return res.json({
      sent: sentRes.rows,
      received: receivedRes.rows,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/interests
router.post('/', async (req, res, next) => {
  try {
    const senderClerkId = req.clerkUserId;
    const { receiver_clerk_id, message = null } = req.body;

    if (!receiver_clerk_id) {
      return res.status(400).json({ error: 'receiver_clerk_id is required.' });
    }
    if (receiver_clerk_id === senderClerkId) {
      return res.status(400).json({ error: 'You cannot send an interest request to yourself.' });
    }

    const senderProfile = await query('SELECT id FROM profiles WHERE clerk_user_id = $1', [senderClerkId]);
    if (senderProfile.rowCount === 0) {
      return res.status(400).json({
        error: 'Please create your matrimony profile before expressing interest.',
      });
    }

    const receiverProfile = await query('SELECT id FROM profiles WHERE clerk_user_id = $1', [receiver_clerk_id]);
    if (receiverProfile.rowCount === 0) {
      return res.status(404).json({ error: 'Recipient profile not found.' });
    }

    const { rows } = await query(
      `INSERT INTO interests (sender_clerk_id, receiver_clerk_id, status, message, updated_at)
       VALUES ($1, $2, 'pending', $3, NOW())
       ON CONFLICT (sender_clerk_id, receiver_clerk_id)
       DO UPDATE SET message = COALESCE(EXCLUDED.message, interests.message), updated_at = NOW()
       RETURNING *`,
      [senderClerkId, receiver_clerk_id, message]
    );

    return res.status(201).json({ interest: rows[0] });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/interests/:id (accept or decline)
router.patch('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!UUID_REGEX.test(id)) {
      return res.status(400).json({ error: 'Invalid interest ID.' });
    }
    if (!['accepted', 'declined'].includes(status)) {
      return res.status(400).json({ error: 'Status must be accepted or declined.' });
    }

    const { rows } = await query(
      `UPDATE interests
       SET status = $1, updated_at = NOW()
       WHERE id = $2 AND receiver_clerk_id = $3
       RETURNING *`,
      [status, id, req.clerkUserId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Interest request not found or not authorized.' });
    }

    return res.json({ interest: rows[0] });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/interests/:id (withdraw sent request)
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!UUID_REGEX.test(id)) {
      return res.status(400).json({ error: 'Invalid interest ID.' });
    }

    const result = await query(
      'DELETE FROM interests WHERE id = $1 AND sender_clerk_id = $2',
      [id, req.clerkUserId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Interest request not found or not authorized.' });
    }

    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
