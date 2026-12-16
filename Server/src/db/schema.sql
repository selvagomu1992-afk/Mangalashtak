CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_user_id TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  gender TEXT NOT NULL CHECK (gender IN ('Bride', 'Groom')),
  date_of_birth DATE NOT NULL,
  height_cm INTEGER,
  marital_status TEXT NOT NULL DEFAULT 'Never Married',
  mother_tongue TEXT NOT NULL DEFAULT 'Marathi',
  religion TEXT NOT NULL DEFAULT 'Hindu',
  community TEXT NOT NULL,
  sub_caste TEXT,
  gotra TEXT,
  rashi TEXT,
  nakshatra TEXT,
  manglik TEXT NOT NULL DEFAULT 'No',
  district TEXT NOT NULL,
  city TEXT NOT NULL,
  native_place TEXT,
  residing_country TEXT NOT NULL DEFAULT 'India',
  education TEXT NOT NULL,
  college TEXT,
  profession TEXT NOT NULL,
  company TEXT,
  annual_income_lpa INTEGER,
  diet TEXT NOT NULL DEFAULT 'Vegetarian',
  smoking TEXT NOT NULL DEFAULT 'No',
  drinking TEXT NOT NULL DEFAULT 'No',
  family_type TEXT NOT NULL DEFAULT 'Nuclear',
  father_occupation TEXT,
  mother_occupation TEXT,
  siblings_summary TEXT,
  bio TEXT,
  partner_expectations TEXT,
  avatar_url TEXT,
  phone TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  membership_plan TEXT NOT NULL DEFAULT 'Free',
  membership_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS membership_plan TEXT NOT NULL DEFAULT 'Free';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS membership_expires_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS membership_plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  marathi TEXT NOT NULL DEFAULT '',
  duration_label TEXT NOT NULL,
  duration_days INTEGER NOT NULL CHECK (duration_days > 0),
  amount_inr INTEGER NOT NULL CHECK (amount_inr > 0),
  is_popular BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  features JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_profiles_gender ON profiles(gender);
CREATE INDEX IF NOT EXISTS idx_profiles_district ON profiles(district);
CREATE INDEX IF NOT EXISTS idx_profiles_community ON profiles(community);
CREATE INDEX IF NOT EXISTS idx_profiles_active ON profiles(is_active);

CREATE TABLE IF NOT EXISTS interests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_clerk_id TEXT NOT NULL,
  receiver_clerk_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (sender_clerk_id, receiver_clerk_id)
);

CREATE INDEX IF NOT EXISTS idx_interests_sender ON interests(sender_clerk_id);
CREATE INDEX IF NOT EXISTS idx_interests_receiver ON interests(receiver_clerk_id);

CREATE TABLE IF NOT EXISTS shortlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_clerk_id TEXT NOT NULL,
  target_profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_clerk_id, target_profile_id)
);

CREATE INDEX IF NOT EXISTS idx_shortlists_user ON shortlists(user_clerk_id);

CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_user_id TEXT NOT NULL,
  order_id TEXT UNIQUE NOT NULL,
  cf_order_id TEXT,
  payment_session_id TEXT,
  plan_id TEXT NOT NULL,
  plan_name TEXT NOT NULL,
  amount_inr INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'PENDING',
  duration_days INTEGER NOT NULL DEFAULT 90,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_user ON payments(clerk_user_id);
CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);
