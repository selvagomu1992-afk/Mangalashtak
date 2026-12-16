import { Router } from 'express';
import { query, isDatabaseConfigured } from '../db/index.js';
import { seedDatabase } from '../db/seed.js';
import { requireAdminLogin, resolveAdminLogin } from '../middleware/auth.js';
import {
  ensureMembershipPlans,
  getCashfreeConfig,
  serializeMembershipPlan,
} from './payments.js';

const router = Router();
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CASHFREE_API_VERSION = '2023-08-01';

router.use((_req, res, next) => {
  if (!isDatabaseConfigured()) {
    return res.status(503).json({ error: 'Neon database is not configured.' });
  }
  return next();
});

// GET /api/admin/me - reports whether the supplied admin login is valid
router.get('/me', (_req, res) => {
  return res.json(resolveAdminLogin(_req));
});

// All routes below require a valid fixed admin username + password
router.use(requireAdminLogin);

// GET /api/admin/membership-plans - list editable plan catalog
router.get('/membership-plans', async (_req, res, next) => {
  try {
    await ensureMembershipPlans();
    const { rows } = await query(
      'SELECT * FROM membership_plans ORDER BY sort_order ASC, id ASC'
    );
    return res.json({ plans: rows.map(serializeMembershipPlan) });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/admin/membership-plans/:id - update a plan shown on the public Membership page
router.put('/membership-plans/:id', async (req, res, next) => {
  try {
    const {
      name,
      marathi,
      durationLabel,
      durationDays,
      amountInr,
      popular,
      active,
      features,
    } = req.body;
    const cleanFeatures = Array.isArray(features)
      ? features.map((feature) => typeof feature === 'string' ? feature.trim() : '')
      : [];

    if (
      typeof name !== 'string' || !name.trim() || name.trim().length > 100 ||
      typeof marathi !== 'string' || marathi.trim().length > 150 ||
      typeof durationLabel !== 'string' || !durationLabel.trim() || durationLabel.trim().length > 60 ||
      !Number.isInteger(durationDays) || durationDays < 1 || durationDays > 2147483647 ||
      !Number.isInteger(amountInr) || amountInr < 1 || amountInr > 2147483647 ||
      typeof popular !== 'boolean' ||
      typeof active !== 'boolean' ||
      cleanFeatures.length === 0 ||
      cleanFeatures.length > 20 ||
      cleanFeatures.some((feature) => !feature || feature.length > 240)
    ) {
      return res.status(400).json({ error: 'Provide valid plan details and at least one feature.' });
    }

    const { rows } = await query(
      `UPDATE membership_plans
       SET name = $1, marathi = $2, duration_label = $3, duration_days = $4,
           amount_inr = $5, is_popular = $6, is_active = $7, features = $8::jsonb
       WHERE id = $9
       RETURNING *`,
      [
        name.trim(),
        marathi.trim(),
        durationLabel.trim(),
        durationDays,
        amountInr,
        popular,
        active,
        JSON.stringify(cleanFeatures),
        req.params.id,
      ]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Membership plan not found.' });
    }
    return res.json({ plan: serializeMembershipPlan(rows[0]) });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/stats - aggregate platform overview
router.get('/stats', async (_req, res, next) => {
  try {
    const [profileAgg, districtRows, interestAgg, shortlistAgg, paymentAgg] =
      await Promise.all([
        query(`
          SELECT
            COUNT(*)::int AS total_profiles,
            COUNT(*) FILTER (WHERE gender = 'Bride')::int AS total_brides,
            COUNT(*) FILTER (WHERE gender = 'Groom')::int AS total_grooms,
            COUNT(*) FILTER (WHERE is_verified = TRUE)::int AS verified_profiles,
            COUNT(*) FILTER (WHERE is_verified = FALSE)::int AS unverified_profiles,
            COUNT(*) FILTER (WHERE is_active = TRUE)::int AS active_profiles,
            COUNT(*) FILTER (WHERE membership_plan <> 'Free')::int AS premium_profiles
          FROM profiles
        `),
        query(`
          SELECT district, COUNT(*)::int AS count
          FROM profiles
          GROUP BY district
          ORDER BY count DESC, district ASC
          LIMIT 10
        `),
        query(`
          SELECT
            COUNT(*)::int AS total_interests,
            COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_interests,
            COUNT(*) FILTER (WHERE status = 'accepted')::int AS accepted_interests,
            COUNT(*) FILTER (WHERE status = 'declined')::int AS declined_interests
          FROM interests
        `),
        query(`SELECT COUNT(*)::int AS total_shortlists FROM shortlists`),
        query(`
          SELECT
            COUNT(*)::int AS total_orders,
            COUNT(*) FILTER (WHERE status = 'PAID')::int AS paid_orders,
            COALESCE(SUM(amount_inr) FILTER (WHERE status = 'PAID'), 0)::int AS total_revenue_inr
          FROM payments
        `),
      ]);

    return res.json({
      profiles: profileAgg.rows[0],
      topDistricts: districtRows.rows,
      interests: interestAgg.rows[0],
      shortlists: shortlistAgg.rows[0],
      payments: paymentAgg.rows[0],
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/profiles - list all profiles (including inactive/unverified)
router.get('/profiles', async (req, res, next) => {
  try {
    const { search, verified, active, gender } = req.query;
    const conditions = [];
    const params = [];

    if (gender && ['Bride', 'Groom'].includes(gender)) {
      params.push(gender);
      conditions.push(`p.gender = $${params.length}`);
    }
    if (verified === 'true' || verified === 'false') {
      params.push(verified === 'true');
      conditions.push(`p.is_verified = $${params.length}`);
    }
    if (active === 'true' || active === 'false') {
      params.push(active === 'true');
      conditions.push(`p.is_active = $${params.length}`);
    }
    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      const idx = params.length;
      conditions.push(`(
        p.full_name ILIKE $${idx}
        OR p.district ILIKE $${idx}
        OR p.city ILIKE $${idx}
        OR p.community ILIKE $${idx}
        OR p.clerk_user_id ILIKE $${idx}
      )`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await query(
      `SELECT p.*, EXTRACT(YEAR FROM AGE(CURRENT_DATE, p.date_of_birth))::int AS age
       FROM profiles p
       ${whereClause}
       ORDER BY p.created_at DESC
       LIMIT 200`,
      params
    );

    return res.json({ profiles: rows });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/admin/profiles/:id - moderate verification, active state, or membership plan
router.patch('/profiles/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!UUID_REGEX.test(id)) {
      return res.status(400).json({ error: 'Invalid profile ID.' });
    }

    const { is_verified, is_active, membership_plan } = req.body;
    const updates = [];
    const params = [];

    if (typeof is_verified === 'boolean') {
      params.push(is_verified);
      updates.push(`is_verified = $${params.length}`);
    }
    if (typeof is_active === 'boolean') {
      params.push(is_active);
      updates.push(`is_active = $${params.length}`);
    }
    if (typeof membership_plan === 'string' && membership_plan.trim()) {
      params.push(membership_plan.trim());
      updates.push(`membership_plan = $${params.length}`);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No valid update fields provided.' });
    }

    params.push(id);
    const { rows } = await query(
      `UPDATE profiles
       SET ${updates.join(', ')}, updated_at = NOW()
       WHERE id = $${params.length}
       RETURNING *, EXTRACT(YEAR FROM AGE(CURRENT_DATE, date_of_birth))::int AS age`,
      params
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Profile not found.' });
    }

    return res.json({ profile: rows[0] });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/admin/profiles/:id
router.delete('/profiles/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!UUID_REGEX.test(id)) {
      return res.status(400).json({ error: 'Invalid profile ID.' });
    }

    const result = await query('DELETE FROM profiles WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Profile not found.' });
    }

    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/payments - list all Cashfree orders
router.get('/payments', async (_req, res, next) => {
  try {
    const { rows } = await query(`
      SELECT pay.*, p.full_name AS member_name, p.district AS member_district
      FROM payments pay
      LEFT JOIN profiles p ON p.clerk_user_id = pay.clerk_user_id
      ORDER BY pay.created_at DESC
      LIMIT 200
    `);

    return res.json({ payments: rows });
  } catch (err) {
    return next(err);
  }
});

// POST /api/admin/payments/:orderId/sync - fetch latest order status from Cashfree
router.post('/payments/:orderId/sync', async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const cf = getCashfreeConfig();
    if (!cf.configured) {
      return res.status(503).json({ error: 'Cashfree is not configured.' });
    }

    const existing = await query('SELECT * FROM payments WHERE order_id = $1', [orderId]);
    if (existing.rowCount === 0) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    const paymentRow = existing.rows[0];

    const cfRes = await fetch(
      `${cf.baseUrl}/orders/${encodeURIComponent(orderId)}`,
      {
        headers: {
          'x-api-version': CASHFREE_API_VERSION,
          'x-client-id': cf.appId,
          'x-client-secret': cf.secretKey,
        },
      }
    );

    const cfData = await cfRes.json().catch(() => ({}));
    if (!cfRes.ok) {
      return res.status(cfRes.status >= 400 ? cfRes.status : 502).json({
        error: cfData.message || 'Cashfree sync failed.',
      });
    }

    const newStatus = cfData.order_status || paymentRow.status;
    const updated = await query(
      `UPDATE payments
       SET status = $1, cf_order_id = COALESCE(NULLIF($2, ''), cf_order_id), updated_at = NOW()
       WHERE order_id = $3
       RETURNING *`,
      [newStatus, String(cfData.cf_order_id || ''), orderId]
    );

    if (newStatus === 'PAID') {
      await query(
        `UPDATE profiles
         SET membership_plan = $1,
             membership_expires_at = NOW() + ($2 || ' days')::interval,
             updated_at = NOW()
         WHERE clerk_user_id = $3`,
        [paymentRow.plan_name, String(paymentRow.duration_days), paymentRow.clerk_user_id]
      );
    }

    return res.json({ payment: updated.rows[0] });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/interests - recent interest requests across platform
router.get('/interests', async (_req, res, next) => {
  try {
    const { rows } = await query(`
      SELECT
        i.*,
        sp.full_name AS sender_name,
        sp.district AS sender_district,
        rp.full_name AS receiver_name,
        rp.district AS receiver_district
      FROM interests i
      LEFT JOIN profiles sp ON sp.clerk_user_id = i.sender_clerk_id
      LEFT JOIN profiles rp ON rp.clerk_user_id = i.receiver_clerk_id
      ORDER BY i.updated_at DESC
      LIMIT 100
    `);

    return res.json({ interests: rows });
  } catch (err) {
    return next(err);
  }
});

// POST /api/admin/seed - idempotently ensure sample Maharashtra profiles exist
router.post('/seed', async (_req, res, next) => {
  try {
    const result = await seedDatabase({ onlyIfEmpty: false });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

export default router;
