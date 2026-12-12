import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { isDatabaseConfigured, query } from './index.js';
import { ensureSchema } from './init.js';
import { SEED_PROFILES } from '../data/seedProfiles.js';

dotenv.config();

export async function seedDatabase({ onlyIfEmpty = false } = {}) {
  if (!isDatabaseConfigured()) {
    throw new Error('DATABASE_URL is missing in Server/.env');
  }

  await ensureSchema();

  if (onlyIfEmpty) {
    const { rows } = await query('SELECT COUNT(*)::int AS count FROM profiles');
    if (rows[0]?.count > 0) {
      return { seeded: 0, skipped: true };
    }
  }

  let inserted = 0;
  for (const p of SEED_PROFILES) {
    const result = await query(
      `INSERT INTO profiles (
        clerk_user_id, full_name, gender, date_of_birth, height_cm,
        marital_status, mother_tongue, religion, community, sub_caste,
        gotra, rashi, nakshatra, manglik, district, city, native_place,
        residing_country, education, college, profession, company,
        annual_income_lpa, diet, smoking, drinking, family_type,
        father_occupation, mother_occupation, siblings_summary,
        bio, partner_expectations, is_verified
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9, $10,
        $11, $12, $13, $14, $15, $16, $17,
        $18, $19, $20, $21, $22,
        $23, $24, $25, $26, $27,
        $28, $29, $30,
        $31, $32, $33
      )
      ON CONFLICT (clerk_user_id) DO NOTHING
      RETURNING id`,
      [
        p.clerk_user_id, p.full_name, p.gender, p.date_of_birth, p.height_cm,
        p.marital_status, p.mother_tongue, p.religion, p.community, p.sub_caste,
        p.gotra, p.rashi, p.nakshatra, p.manglik, p.district, p.city, p.native_place,
        p.residing_country, p.education, p.college, p.profession, p.company,
        p.annual_income_lpa, p.diet, p.smoking, p.drinking, p.family_type,
        p.father_occupation, p.mother_occupation, p.siblings_summary,
        p.bio, p.partner_expectations, p.is_verified,
      ]
    );
    if (result.rowCount > 0) {
      inserted += 1;
    }
  }

  return { seeded: inserted, skipped: false };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  seedDatabase()
    .then((res) => {
      console.log(`Seed complete. Inserted ${res.seeded} Maharashtra profiles.`);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Failed to seed Neon database:', err.message);
      process.exit(1);
    });
}
