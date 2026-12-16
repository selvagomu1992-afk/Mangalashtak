export type Gender = 'Bride' | 'Groom';

export interface InterestSummary {
  id: string;
  sender_clerk_id: string;
  receiver_clerk_id: string;
  status: 'pending' | 'accepted' | 'declined';
  message?: string | null;
  created_at?: string;
}

export interface Profile {
  id: string;
  clerk_user_id: string;
  full_name: string;
  gender: Gender;
  date_of_birth: string;
  age: number;
  height_cm: number | null;
  marital_status: string;
  mother_tongue: string;
  religion: string;
  community: string;
  sub_caste: string | null;
  gotra: string | null;
  rashi: string | null;
  nakshatra: string | null;
  manglik: string;
  district: string;
  city: string;
  native_place: string | null;
  residing_country: string;
  education: string;
  college: string | null;
  profession: string;
  company: string | null;
  annual_income_lpa: number | null;
  diet: string;
  smoking: string;
  drinking: string;
  family_type: string;
  father_occupation: string | null;
  mother_occupation: string | null;
  siblings_summary: string | null;
  bio: string | null;
  partner_expectations: string | null;
  avatar_url: string | null;
  phone: string | null;
  is_verified: boolean;
  is_active: boolean;
  is_mine?: boolean;
  is_connected?: boolean;
  is_shortlisted?: boolean;
  sent_interest?: InterestSummary | null;
  received_interest?: InterestSummary | null;
  created_at?: string;
  updated_at?: string;
}

export interface InterestWithProfile extends InterestSummary {
  profile_id: string;
  full_name: string;
  gender: Gender;
  city: string;
  district: string;
  community: string;
  education: string;
  profession: string;
  avatar_url: string | null;
  phone: string | null;
  age: number;
  updated_at: string;
}

export interface ProfileFilters {
  gender?: string;
  district?: string;
  community?: string;
  marital_status?: string;
  manglik?: string;
  diet?: string;
  minAge?: string;
  maxAge?: string;
  search?: string;
}

export interface HealthResponse {
  ok: boolean;
  service: string;
  clerkConfigured: boolean;
  cashfree?: {
    configured: boolean;
    environment: 'production' | 'sandbox';
  };
  database: {
    configured: boolean;
    connected: boolean;
    message?: string;
  };
}

export interface MembershipPlan {
  id: string;
  name: string;
  marathi: string;
  durationLabel: string;
  durationDays: number;
  amountInr: number;
  popular?: boolean;
  features: string[];
}

export interface AdminMembershipPlan extends MembershipPlan {
  popular: boolean;
  active: boolean;
}

export interface PaymentRecord {
  id: string;
  order_id: string;
  cf_order_id: string | null;
  plan_id: string;
  plan_name: string;
  amount_inr: number;
  currency: string;
  status: string;
  duration_days: number;
  created_at: string;
  updated_at: string;
}

export interface ActiveMembership {
  plan_id: string;
  plan_name: string;
  activated_at: string;
  expires_at: string;
}

export interface AdminStatus {
  isAdmin: boolean;
  username: string | null;
  configured: boolean;
  accounts?: number;
}

export interface AdminStats {
  profiles: {
    total_profiles: number;
    total_brides: number;
    total_grooms: number;
    verified_profiles: number;
    unverified_profiles: number;
    active_profiles: number;
    premium_profiles: number;
  };
  topDistricts: { district: string; count: number }[];
  interests: {
    total_interests: number;
    pending_interests: number;
    accepted_interests: number;
    declined_interests: number;
  };
  shortlists: { total_shortlists: number };
  payments: {
    total_orders: number;
    paid_orders: number;
    total_revenue_inr: number;
  };
}

export interface AdminPaymentRow extends PaymentRecord {
  clerk_user_id: string;
  member_name: string | null;
  member_district: string | null;
}

export interface AdminInterestRow extends InterestSummary {
  sender_name: string | null;
  sender_district: string | null;
  receiver_name: string | null;
  receiver_district: string | null;
  updated_at: string;
}
