import type {
  ActiveMembership,
  AdminInterestRow,
  AdminMembershipPlan,
  AdminPaymentRow,
  AdminStats,
  AdminStatus,
  HealthResponse,
  InterestWithProfile,
  MembershipPlan,
  PaymentRecord,
  Profile,
  ProfileFilters,
} from '../types/matrimony';
import { getAdminAuthHeaders } from './adminAuth';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

async function request<T>(
  path: string,
  options: RequestInit = {},
  getToken?: (() => Promise<string | null>) | null
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (getToken) {
    const token = await getToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status >= 500 && !data.error) {
      throw new Error(
        'Cannot reach the backend API server (port 5000). Make sure the Server is running (`cd Server && npm run dev`).'
      );
    }
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function fetchHealth(): Promise<HealthResponse> {
  return request<HealthResponse>('/api/health');
}

export async function fetchProfiles(
  filters: ProfileFilters = {},
  getToken?: (() => Promise<string | null>) | null
): Promise<{ profiles: Profile[]; total: number }> {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value && value !== 'All') {
      params.set(key, String(value));
    }
  });
  const qs = params.toString();
  return request<{ profiles: Profile[]; total: number }>(
    `/api/profiles${qs ? `?${qs}` : ''}`,
    {},
    getToken
  );
}

export async function fetchProfileById(
  id: string,
  getToken?: (() => Promise<string | null>) | null
): Promise<{ profile: Profile }> {
  return request<{ profile: Profile }>(`/api/profiles/${id}`, {}, getToken);
}

export async function fetchMyProfile(
  getToken: () => Promise<string | null>
): Promise<{ profile: Profile | null }> {
  return request<{ profile: Profile | null }>('/api/profiles/me', {}, getToken);
}

export async function saveMyProfile(
  payload: Record<string, unknown>,
  getToken: () => Promise<string | null>
): Promise<{ profile: Profile }> {
  return request<{ profile: Profile }>(
    '/api/profiles/me',
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    getToken
  );
}

export async function toggleShortlist(
  profileId: string,
  getToken: () => Promise<string | null>
): Promise<{ shortlisted: boolean }> {
  return request<{ shortlisted: boolean }>(
    `/api/shortlists/${profileId}`,
    { method: 'POST' },
    getToken
  );
}

export async function fetchShortlists(
  getToken: () => Promise<string | null>
): Promise<{ shortlists: Profile[] }> {
  return request<{ shortlists: Profile[] }>('/api/shortlists', {}, getToken);
}

export async function fetchInterests(
  getToken: () => Promise<string | null>
): Promise<{ sent: InterestWithProfile[]; received: InterestWithProfile[] }> {
  return request<{ sent: InterestWithProfile[]; received: InterestWithProfile[] }>(
    '/api/interests',
    {},
    getToken
  );
}

export async function sendInterest(
  receiverClerkId: string,
  message: string,
  getToken: () => Promise<string | null>
): Promise<{ interest: unknown }> {
  return request<{ interest: unknown }>(
    '/api/interests',
    {
      method: 'POST',
      body: JSON.stringify({ receiver_clerk_id: receiverClerkId, message }),
    },
    getToken
  );
}

export async function respondToInterest(
  interestId: string,
  status: 'accepted' | 'declined',
  getToken: () => Promise<string | null>
): Promise<{ interest: unknown }> {
  return request<{ interest: unknown }>(
    `/api/interests/${interestId}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
    getToken
  );
}

export async function withdrawInterest(
  interestId: string,
  getToken: () => Promise<string | null>
): Promise<{ deleted: boolean }> {
  return request<{ deleted: boolean }>(
    `/api/interests/${interestId}`,
    { method: 'DELETE' },
    getToken
  );
}

export async function fetchPaymentPlans(): Promise<{
  plans: MembershipPlan[];
  cashfreeConfigured: boolean;
  environment: 'production' | 'sandbox';
}> {
  return request('/api/payments/plans');
}

export async function fetchMyPayments(
  getToken: () => Promise<string | null>
): Promise<{ activeMembership: ActiveMembership | null; payments: PaymentRecord[] }> {
  return request('/api/payments/me', {}, getToken);
}

export async function createCashfreeOrder(
  payload: {
    plan_id: string;
    customer_name?: string;
    customer_email?: string;
    customer_phone?: string;
  },
  getToken: () => Promise<string | null>
): Promise<{
  order_id: string;
  cf_order_id: string;
  payment_session_id: string;
  order_status: string;
  environment: 'production' | 'sandbox';
  plan: MembershipPlan;
}> {
  return request(
    '/api/payments/create-order',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    getToken
  );
}

export async function verifyCashfreeOrder(
  order_id: string,
  getToken: () => Promise<string | null>
): Promise<{
  verified: boolean;
  order_status: string;
  payment: PaymentRecord;
}> {
  return request(
    '/api/payments/verify',
    {
      method: 'POST',
      body: JSON.stringify({ order_id }),
    },
    getToken
  );
}

export async function fetchAdminMe(): Promise<AdminStatus> {
  return request<AdminStatus>('/api/admin/me', { headers: getAdminAuthHeaders() });
}

export async function fetchAdminStats(): Promise<AdminStats> {
  return request<AdminStats>('/api/admin/stats', { headers: getAdminAuthHeaders() });
}

export async function fetchAdminMembershipPlans(): Promise<{ plans: AdminMembershipPlan[] }> {
  return request('/api/admin/membership-plans', { headers: getAdminAuthHeaders() });
}

export async function updateAdminMembershipPlan(
  plan: AdminMembershipPlan
): Promise<{ plan: AdminMembershipPlan }> {
  return request(`/api/admin/membership-plans/${encodeURIComponent(plan.id)}`, {
    method: 'PUT',
    headers: getAdminAuthHeaders(),
    body: JSON.stringify(plan),
  });
}

export async function fetchAdminProfiles(
  params: { search?: string; verified?: string; active?: string; gender?: string }
): Promise<{ profiles: (Profile & { membership_plan?: string })[] }> {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v && v !== 'All') qs.set(k, v);
  });
  return request(
    `/api/admin/profiles${qs.toString() ? `?${qs.toString()}` : ''}`,
    { headers: getAdminAuthHeaders() }
  );
}

export async function updateAdminProfile(
  profileId: string,
  patch: { is_verified?: boolean; is_active?: boolean; membership_plan?: string }
): Promise<{ profile: Profile }> {
  return request(`/api/admin/profiles/${profileId}`, {
    method: 'PATCH',
    headers: getAdminAuthHeaders(),
    body: JSON.stringify(patch),
  });
}

export async function deleteAdminProfile(
  profileId: string
): Promise<{ deleted: boolean }> {
  return request(`/api/admin/profiles/${profileId}`, {
    method: 'DELETE',
    headers: getAdminAuthHeaders(),
  });
}

export async function fetchAdminPayments(): Promise<{ payments: AdminPaymentRow[] }> {
  return request('/api/admin/payments', { headers: getAdminAuthHeaders() });
}

export async function syncAdminPayment(
  orderId: string
): Promise<{ payment: AdminPaymentRow }> {
  return request(`/api/admin/payments/${orderId}/sync`, {
    method: 'POST',
    headers: getAdminAuthHeaders(),
  });
}

export async function fetchAdminInterests(): Promise<{ interests: AdminInterestRow[] }> {
  return request('/api/admin/interests', { headers: getAdminAuthHeaders() });
}

export async function triggerAdminSeed(): Promise<{ seeded: number; skipped: boolean }> {
  return request('/api/admin/seed', {
    method: 'POST',
    headers: getAdminAuthHeaders(),
  });
}
