import crypto from 'node:crypto';
import { Router } from 'express';
import { query, isDatabaseConfigured } from '../db/index.js';
import { requireApiAuth } from '../middleware/auth.js';

const router = Router();
const CASHFREE_API_VERSION = '2023-08-01';

export const MEMBERSHIP_PLANS = [
  {
    id: 'gold_3m',
    name: 'ShubhVivah Gold',
    marathi: 'शुभविवाह गोल्ड',
    durationLabel: '3 Months',
    durationDays: 90,
    amountInr: 499,
    features: [
      'Unlock direct family phone numbers on accepted matches',
      'Send up to 50 personalized interest requests per month',
      'Gold Member badge on your Maharashtra biodata',
    ],
  },
  {
    id: 'platinum_6m',
    name: 'Mangal Platinum',
    marathi: 'मंगल प्लॅटिनम',
    durationLabel: '6 Months',
    durationDays: 180,
    amountInr: 999,
    popular: true,
    features: [
      'Everything in ShubhVivah Gold',
      'Priority placement in Maharashtra district searches',
      'Unlimited interest requests & shortlist alerts',
      'Patrika & Horoscope highlight on profile card',
    ],
  },
  {
    id: 'rajashri_lifetime',
    name: 'Rajashri Lifetime',
    marathi: 'राजश्री आजीवन',
    durationLabel: 'Till Marriage',
    durationDays: 3650,
    amountInr: 1999,
    features: [
      'Everything in Mangal Platinum with no renewal',
      'Featured verification badge across Maharashtra',
      'Dedicated family support & profile boost',
    ],
  },
];

export function getCashfreeConfig() {
  const appId = process.env.CASHFREE_APP_ID?.trim() || '';
  const secretKey = process.env.CASHFREE_SECRET_KEY?.trim() || '';
  const env = (
    process.env.CASHFREE_ENV?.trim() ||
    (secretKey.includes('_prod_') ? 'production' : 'sandbox')
  ).toLowerCase();

  return {
    configured: Boolean(appId && secretKey),
    appId,
    secretKey,
    env: env === 'production' ? 'production' : 'sandbox',
    baseUrl:
      env === 'production'
        ? 'https://api.cashfree.com/pg'
        : 'https://sandbox.cashfree.com/pg',
  };
}

export async function ensureMembershipPlans() {
  for (const [index, plan] of MEMBERSHIP_PLANS.entries()) {
    await query(
      `INSERT INTO membership_plans (
        id, name, marathi, duration_label, duration_days, amount_inr,
        is_popular, is_active, sort_order, features
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE, $8, $9::jsonb)
      ON CONFLICT (id) DO NOTHING`,
      [
        plan.id,
        plan.name,
        plan.marathi,
        plan.durationLabel,
        plan.durationDays,
        plan.amountInr,
        Boolean(plan.popular),
        index,
        JSON.stringify(plan.features),
      ]
    );
  }
}

export function serializeMembershipPlan(row) {
  return {
    id: row.id,
    name: row.name,
    marathi: row.marathi,
    durationLabel: row.duration_label,
    durationDays: row.duration_days,
    amountInr: row.amount_inr,
    popular: row.is_popular,
    features: row.features,
    active: row.is_active,
  };
}

function sanitizePhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length >= 10) {
    return digits.slice(-10);
  }
  return '9876543210';
}

async function activateMembership(clerkUserId, planName, durationDays) {
  await query(
    `UPDATE profiles
     SET membership_plan = $1,
         membership_expires_at = NOW() + ($2 || ' days')::interval,
         updated_at = NOW()
     WHERE clerk_user_id = $3`,
    [planName, String(durationDays), clerkUserId]
  );
}

// GET /api/payments/plans
router.get('/plans', async (_req, res, next) => {
  try {
    if (!isDatabaseConfigured()) {
      return res.status(503).json({ error: 'Neon database is not configured.' });
    }

    await ensureMembershipPlans();
    const { rows } = await query(
      `SELECT * FROM membership_plans
       WHERE is_active = TRUE
       ORDER BY sort_order ASC, id ASC`
    );
    const cf = getCashfreeConfig();
    return res.json({
      plans: rows.map(serializeMembershipPlan),
      cashfreeConfigured: cf.configured,
      environment: cf.env,
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/payments/me
router.get('/me', requireApiAuth, async (req, res, next) => {
  try {
    if (!isDatabaseConfigured()) {
      return res.status(503).json({ error: 'Neon database is not configured.' });
    }

    const { rows } = await query(
      `SELECT id, order_id, cf_order_id, plan_id, plan_name, amount_inr, currency, status, duration_days, created_at, updated_at
       FROM payments
       WHERE clerk_user_id = $1
       ORDER BY created_at DESC
       LIMIT 20`,
      [req.clerkUserId]
    );

    const activePaid = rows.find((r) => {
      if (r.status !== 'PAID') return false;
      const expiresAt = new Date(r.updated_at).getTime() + r.duration_days * 86400000;
      return expiresAt > Date.now();
    });

    return res.json({
      activeMembership: activePaid
        ? {
            plan_id: activePaid.plan_id,
            plan_name: activePaid.plan_name,
            activated_at: activePaid.updated_at,
            expires_at: new Date(
              new Date(activePaid.updated_at).getTime() +
                activePaid.duration_days * 86400000
            ).toISOString(),
          }
        : null,
      payments: rows,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/payments/create-order
router.post('/create-order', requireApiAuth, async (req, res, next) => {
  try {
    if (!isDatabaseConfigured()) {
      return res.status(503).json({ error: 'Neon database is not configured.' });
    }

    const cf = getCashfreeConfig();
    if (!cf.configured) {
      return res.status(503).json({
        error: 'Cashfree is not configured. Add CASHFREE_APP_ID and CASHFREE_SECRET_KEY to Server/.env.',
      });
    }

    const { plan_id, customer_name, customer_email, customer_phone } = req.body;
    if (typeof plan_id !== 'string' || !plan_id) {
      return res.status(400).json({ error: 'A valid membership plan is required.' });
    }

    await ensureMembershipPlans();
    const { rows: planRows } = await query(
      `SELECT * FROM membership_plans
       WHERE id = $1 AND is_active = TRUE`,
      [plan_id]
    );
    const plan = planRows[0] ? serializeMembershipPlan(planRows[0]) : null;
    if (!plan) {
      return res.status(400).json({ error: 'Invalid membership plan selected.' });
    }

    const orderId = `MANGAL_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const safeCustomerId = req.clerkUserId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 45);
    const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');

    const payload = {
      order_id: orderId,
      order_amount: plan.amountInr,
      order_currency: 'INR',
      customer_details: {
        customer_id: safeCustomerId,
        customer_name: (customer_name || 'Mangalashtak Member').trim().slice(0, 80),
        customer_email: (customer_email || 'member@mangalashtak.in').trim(),
        customer_phone: sanitizePhone(customer_phone),
      },
      order_meta: {
        return_url: `${clientUrl}/membership?order_id={order_id}`,
      },
      order_note: `Mangalashtak ${plan.name} (${plan.durationLabel})`,
    };

    const cfRes = await fetch(`${cf.baseUrl}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-version': CASHFREE_API_VERSION,
        'x-client-id': cf.appId,
        'x-client-secret': cf.secretKey,
      },
      body: JSON.stringify(payload),
    });

    const cfData = await cfRes.json().catch(() => ({}));
    if (!cfRes.ok || !cfData.payment_session_id) {
      return res.status(cfRes.status >= 400 ? cfRes.status : 502).json({
        error: cfData.message || 'Failed to create Cashfree order.',
        details: cfData,
      });
    }

    await query(
      `INSERT INTO payments (
        clerk_user_id, order_id, cf_order_id, payment_session_id,
        plan_id, plan_name, amount_inr, currency, status, duration_days
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'INR', $8, $9)`,
      [
        req.clerkUserId,
        cfData.order_id || orderId,
        String(cfData.cf_order_id || ''),
        cfData.payment_session_id,
        plan.id,
        plan.name,
        plan.amountInr,
        cfData.order_status || 'ACTIVE',
        plan.durationDays,
      ]
    );

    return res.status(201).json({
      order_id: cfData.order_id || orderId,
      cf_order_id: cfData.cf_order_id,
      payment_session_id: cfData.payment_session_id,
      order_status: cfData.order_status,
      environment: cf.env,
      plan,
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/payments/verify
router.post('/verify', requireApiAuth, async (req, res, next) => {
  try {
    if (!isDatabaseConfigured()) {
      return res.status(503).json({ error: 'Neon database is not configured.' });
    }

    const cf = getCashfreeConfig();
    if (!cf.configured) {
      return res.status(503).json({ error: 'Cashfree is not configured.' });
    }

    const { order_id } = req.body;
    if (!order_id) {
      return res.status(400).json({ error: 'order_id is required.' });
    }

    const existing = await query(
      'SELECT * FROM payments WHERE order_id = $1 AND clerk_user_id = $2',
      [order_id, req.clerkUserId]
    );
    if (existing.rowCount === 0) {
      return res.status(404).json({ error: 'Payment order not found.' });
    }

    const paymentRow = existing.rows[0];
    const cfRes = await fetch(`${cf.baseUrl}/orders/${encodeURIComponent(order_id)}`, {
      method: 'GET',
      headers: {
        'x-api-version': CASHFREE_API_VERSION,
        'x-client-id': cf.appId,
        'x-client-secret': cf.secretKey,
      },
    });

    const cfData = await cfRes.json().catch(() => ({}));
    if (!cfRes.ok) {
      return res.status(cfRes.status >= 400 ? cfRes.status : 502).json({
        error: cfData.message || 'Unable to verify order with Cashfree.',
      });
    }

    const newStatus = cfData.order_status || paymentRow.status;

    const updated = await query(
      `UPDATE payments
       SET status = $1, cf_order_id = COALESCE(NULLIF($2, ''), cf_order_id), updated_at = NOW()
       WHERE order_id = $3
       RETURNING *`,
      [newStatus, String(cfData.cf_order_id || ''), order_id]
    );

    if (newStatus === 'PAID') {
      await activateMembership(
        req.clerkUserId,
        paymentRow.plan_name,
        paymentRow.duration_days
      );
    }

    return res.json({
      verified: newStatus === 'PAID',
      order_status: newStatus,
      payment: updated.rows[0],
    });
  } catch (err) {
    return next(err);
  }
});

// POST /api/payments/webhook (Cashfree webhook listener)
router.post('/webhook', async (req, res, next) => {
  try {
    const cf = getCashfreeConfig();
    if (!cf.configured || !isDatabaseConfigured()) {
      return res.status(200).json({ received: true });
    }

    const signature = req.headers['x-webhook-signature'];
    const timestamp = req.headers['x-webhook-timestamp'];
    if (signature && timestamp && req.rawBody) {
      const expected = crypto
        .createHmac('sha256', cf.secretKey)
        .update(`${timestamp}${req.rawBody}`)
        .digest('base64');

      if (signature !== expected) {
        return res.status(401).json({ error: 'Invalid Cashfree webhook signature.' });
      }
    }

    const orderId = req.body?.data?.order?.order_id;
    const orderStatus = req.body?.data?.payment?.payment_status === 'SUCCESS'
      ? 'PAID'
      : req.body?.data?.order?.order_status;

    if (orderId && orderStatus) {
      const { rows } = await query(
        `UPDATE payments
         SET status = $1, updated_at = NOW()
         WHERE order_id = $2
         RETURNING clerk_user_id, plan_name, duration_days`,
        [orderStatus, orderId]
      );

      if (orderStatus === 'PAID' && rows[0]) {
        await activateMembership(
          rows[0].clerk_user_id,
          rows[0].plan_name,
          rows[0].duration_days
        );
      }
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
