import { Router } from 'express';
import { query, isDatabaseConfigured } from '../db/index.js';
import { getOptionalUserId, requireApiAuth } from '../middleware/auth.js';

const router = Router();
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function computeAgeExpr() {
  return `EXTRACT(YEAR FROM AGE(CURRENT_DATE, p.date_of_birth))::int`;
}

function sanitizeProfileRow(row, viewerClerkId, acceptedPeers = new Set()) {
  if (!row) return null;
  const isMine = Boolean(viewerClerkId && row.clerk_user_id === viewerClerkId);
  const isConnected = isMine || acceptedPeers.has(row.clerk_user_id);

  return {
    ...row,
    is_mine: isMine,
    is_connected: isConnected,
    phone: isConnected ? row.phone : null,
  };
}

function requireDb(_req, res, next) {
  if (!isDatabaseConfigured()) {
    return res.status(503).json({
      error: 'Neon database is not configured. Add DATABASE_URL to Server/.env.',
    });
  }
  return next();
}

router.use(requireDb);

// GET /api/profiles/me
router.get('/me', requireApiAuth, async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT p.*, ${computeAgeExpr()} AS age
       FROM profiles p
       WHERE p.clerk_user_id = $1`,
      [req.clerkUserId]
    );

    if (rows.length === 0) {
      return res.json({ profile: null });
    }

    return res.json({ profile: sanitizeProfileRow(rows[0], req.clerkUserId) });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/profiles/me (create or update current user's profile)
router.put('/me', requireApiAuth, async (req, res, next) => {
  try {
    const {
      full_name,
      gender,
      date_of_birth,
      height_cm,
      marital_status = 'Never Married',
      mother_tongue = 'Marathi',
      religion = 'Hindu',
      community,
      sub_caste = null,
      gotra = null,
      rashi = null,
      nakshatra = null,
      manglik = 'No',
      district,
      city,
      native_place = null,
      residing_country = 'India',
      education,
      college = null,
      profession,
      company = null,
      annual_income_lpa = null,
      diet = 'Vegetarian',
      smoking = 'No',
      drinking = 'No',
      family_type = 'Nuclear',
      father_occupation = null,
      mother_occupation = null,
      siblings_summary = null,
      bio = null,
      partner_expectations = null,
      avatar_url = null,
      phone = null,
      is_active = true,
    } = req.body;

    if (!full_name || !gender || !date_of_birth || !community || !district || !city || !education || !profession) {
      return res.status(400).json({
        error: 'Please fill all required fields: full name, gender, date of birth, community, district, city, education, and profession.',
      });
    }

    if (!['Bride', 'Groom'].includes(gender)) {
      return res.status(400).json({ error: 'Gender must be Bride or Groom.' });
    }

    const parsedHeight = height_cm ? Number(height_cm) : null;
    const parsedIncome = annual_income_lpa !== '' && annual_income_lpa !== null && annual_income_lpa !== undefined
      ? Number(annual_income_lpa)
      : null;

    const { rows } = await query(
      `INSERT INTO profiles (
        clerk_user_id, full_name, gender, date_of_birth, height_cm,
        marital_status, mother_tongue, religion, community, sub_caste,
        gotra, rashi, nakshatra, manglik, district, city, native_place,
        residing_country, education, college, profession, company,
        annual_income_lpa, diet, smoking, drinking, family_type,
        father_occupation, mother_occupation, siblings_summary,
        bio, partner_expectations, avatar_url, phone, is_active, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9, $10,
        $11, $12, $13, $14, $15, $16, $17,
        $18, $19, $20, $21, $22,
        $23, $24, $25, $26, $27,
        $28, $29, $30,
        $31, $32, $33, $34, $35, NOW()
      )
      ON CONFLICT (clerk_user_id) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        gender = EXCLUDED.gender,
        date_of_birth = EXCLUDED.date_of_birth,
        height_cm = EXCLUDED.height_cm,
        marital_status = EXCLUDED.marital_status,
        mother_tongue = EXCLUDED.mother_tongue,
        religion = EXCLUDED.religion,
        community = EXCLUDED.community,
        sub_caste = EXCLUDED.sub_caste,
        gotra = EXCLUDED.gotra,
        rashi = EXCLUDED.rashi,
        nakshatra = EXCLUDED.nakshatra,
        manglik = EXCLUDED.manglik,
        district = EXCLUDED.district,
        city = EXCLUDED.city,
        native_place = EXCLUDED.native_place,
        residing_country = EXCLUDED.residing_country,
        education = EXCLUDED.education,
        college = EXCLUDED.college,
        profession = EXCLUDED.profession,
        company = EXCLUDED.company,
        annual_income_lpa = EXCLUDED.annual_income_lpa,
        diet = EXCLUDED.diet,
        smoking = EXCLUDED.smoking,
        drinking = EXCLUDED.drinking,
        family_type = EXCLUDED.family_type,
        father_occupation = EXCLUDED.father_occupation,
        mother_occupation = EXCLUDED.mother_occupation,
        siblings_summary = EXCLUDED.siblings_summary,
        bio = EXCLUDED.bio,
        partner_expectations = EXCLUDED.partner_expectations,
        avatar_url = EXCLUDED.avatar_url,
        phone = EXCLUDED.phone,
        is_active = EXCLUDED.is_active,
        updated_at = NOW()
      RETURNING *, EXTRACT(YEAR FROM AGE(CURRENT_DATE, date_of_birth))::int AS age`,
      [
        req.clerkUserId,
        full_name.trim(),
        gender,
        date_of_birth,
        parsedHeight,
        marital_status,
        mother_tongue,
        religion,
        community,
        sub_caste,
        gotra,
        rashi,
        nakshatra,
        manglik,
        district,
        city.trim(),
        native_place,
        residing_country,
        education.trim(),
        college,
        profession.trim(),
        company,
        parsedIncome,
        diet,
        smoking,
        drinking,
        family_type,
        father_occupation,
        mother_occupation,
        siblings_summary,
        bio,
        partner_expectations,
        avatar_url,
        phone,
        Boolean(is_active),
      ]
    );

    return res.status(200).json({ profile: sanitizeProfileRow(rows[0], req.clerkUserId) });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/profiles/me
router.delete('/me', requireApiAuth, async (req, res, next) => {
  try {
    await query('DELETE FROM profiles WHERE clerk_user_id = $1', [req.clerkUserId]);
    return res.json({ deleted: true });
  } catch (err) {
    return next(err);
  }
});

// GET /api/profiles (browse & search Maharashtra profiles)
router.get('/', async (req, res, next) => {
  try {
    const viewerClerkId = getOptionalUserId(req);
    const {
      gender,
      district,
      community,
      marital_status,
      manglik,
      diet,
      minAge,
      maxAge,
      search,
      limit = 50,
    } = req.query;

    const conditions = ['p.is_active = TRUE'];
    const params = [];

    if (gender && ['Bride', 'Groom'].includes(gender)) {
      params.push(gender);
      conditions.push(`p.gender = $${params.length}`);
    }
    if (district && district !== 'All') {
      params.push(district);
      conditions.push(`p.district = $${params.length}`);
    }
    if (community && community !== 'All') {
      params.push(community);
      conditions.push(`p.community = $${params.length}`);
    }
    if (marital_status && marital_status !== 'All') {
      params.push(marital_status);
      conditions.push(`p.marital_status = $${params.length}`);
    }
    if (manglik && manglik !== 'All') {
      params.push(manglik);
      conditions.push(`p.manglik = $${params.length}`);
    }
    if (diet && diet !== 'All') {
      params.push(diet);
      conditions.push(`p.diet = $${params.length}`);
    }
    if (minAge && !Number.isNaN(Number(minAge))) {
      params.push(Number(minAge));
      conditions.push(`${computeAgeExpr()} >= $${params.length}`);
    }
    if (maxAge && !Number.isNaN(Number(maxAge))) {
      params.push(Number(maxAge));
      conditions.push(`${computeAgeExpr()} <= $${params.length}`);
    }
    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      const idx = params.length;
      conditions.push(`(
        p.full_name ILIKE $${idx}
        OR p.city ILIKE $${idx}
        OR p.district ILIKE $${idx}
        OR COALESCE(p.native_place, '') ILIKE $${idx}
        OR p.education ILIKE $${idx}
        OR p.profession ILIKE $${idx}
        OR p.community ILIKE $${idx}
      )`);
    }

    const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);
    params.push(safeLimit);

    const { rows } = await query(
      `SELECT p.*, ${computeAgeExpr()} AS age
       FROM profiles p
       WHERE ${conditions.join(' AND ')}
       ORDER BY p.is_verified DESC, p.created_at DESC
       LIMIT $${params.length}`,
      params
    );

    let shortlistedIds = new Set();
    let sentInterests = new Map();
    let receivedInterests = new Map();
    let acceptedPeers = new Set();

    if (viewerClerkId) {
      const [shortlistRes, interestRes] = await Promise.all([
        query('SELECT target_profile_id FROM shortlists WHERE user_clerk_id = $1', [viewerClerkId]),
        query(
          `SELECT id, sender_clerk_id, receiver_clerk_id, status
           FROM interests
           WHERE sender_clerk_id = $1 OR receiver_clerk_id = $1`,
          [viewerClerkId]
        ),
      ]);

      shortlistedIds = new Set(shortlistRes.rows.map((r) => r.target_profile_id));

      for (const intr of interestRes.rows) {
        if (intr.sender_clerk_id === viewerClerkId) {
          sentInterests.set(intr.receiver_clerk_id, intr);
          if (intr.status === 'accepted') acceptedPeers.add(intr.receiver_clerk_id);
        } else {
          receivedInterests.set(intr.sender_clerk_id, intr);
          if (intr.status === 'accepted') acceptedPeers.add(intr.sender_clerk_id);
        }
      }
    }

    const profiles = rows.map((row) => {
      const base = sanitizeProfileRow(row, viewerClerkId, acceptedPeers);
      return {
        ...base,
        is_shortlisted: shortlistedIds.has(row.id),
        sent_interest: sentInterests.get(row.clerk_user_id) || null,
        received_interest: receivedInterests.get(row.clerk_user_id) || null,
      };
    });

    return res.json({ profiles, total: profiles.length });
  } catch (err) {
    return next(err);
  }
});

// GET /api/profiles/:id
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!UUID_REGEX.test(id)) {
      return res.status(400).json({ error: 'Invalid profile ID.' });
    }

    const viewerClerkId = getOptionalUserId(req);
    const { rows } = await query(
      `SELECT p.*, ${computeAgeExpr()} AS age
       FROM profiles p
       WHERE p.id = $1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Profile not found.' });
    }

    const row = rows[0];
    let isShortlisted = false;
    let sentInterest = null;
    let receivedInterest = null;
    const acceptedPeers = new Set();

    if (viewerClerkId) {
      const [shortlistRes, interestRes] = await Promise.all([
        query(
          'SELECT 1 FROM shortlists WHERE user_clerk_id = $1 AND target_profile_id = $2',
          [viewerClerkId, row.id]
        ),
        query(
          `SELECT id, sender_clerk_id, receiver_clerk_id, status, message, created_at
           FROM interests
           WHERE (sender_clerk_id = $1 AND receiver_clerk_id = $2)
              OR (sender_clerk_id = $2 AND receiver_clerk_id = $1)`,
          [viewerClerkId, row.clerk_user_id]
        ),
      ]);

      isShortlisted = shortlistRes.rowCount > 0;
      for (const intr of interestRes.rows) {
        if (intr.sender_clerk_id === viewerClerkId) {
          sentInterest = intr;
          if (intr.status === 'accepted') acceptedPeers.add(intr.receiver_clerk_id);
        } else {
          receivedInterest = intr;
          if (intr.status === 'accepted') acceptedPeers.add(intr.sender_clerk_id);
        }
      }
    }

    return res.json({
      profile: {
        ...sanitizeProfileRow(row, viewerClerkId, acceptedPeers),
        is_shortlisted: isShortlisted,
        sent_interest: sentInterest,
        received_interest: receivedInterest,
      },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
