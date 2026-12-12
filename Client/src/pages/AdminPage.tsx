import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  Heart,
  IndianRupee,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import {
  deleteAdminProfile,
  fetchAdminInterests,
  fetchAdminMe,
  fetchAdminPayments,
  fetchAdminProfiles,
  fetchAdminStats,
  syncAdminPayment,
  triggerAdminSeed,
  updateAdminProfile,
} from '../lib/api';
import { useAppAuth } from '../lib/clerkSafe';
import type {
  AdminInterestRow,
  AdminPaymentRow,
  AdminStats,
  AdminStatus,
  Profile,
} from '../types/matrimony';
import ClerkAuthNotice from '../components/ClerkAuthNotice';

type AdminTab = 'overview' | 'profiles' | 'payments' | 'interests';

const PLAN_OPTIONS = [
  'Free',
  'ShubhVivah Gold',
  'Mangal Platinum',
  'Rajashri Lifetime',
];

export default function AdminPage() {
  const { isLoaded, isSignedIn, getToken } = useAppAuth();

  const [adminStatus, setAdminStatus] = useState<AdminStatus | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [tab, setTab] = useState<AdminTab>('profiles');

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [profiles, setProfiles] = useState<(Profile & { membership_plan?: string })[]>([]);
  const [payments, setPayments] = useState<AdminPaymentRow[]>([]);
  const [interests, setInterests] = useState<AdminInterestRow[]>([]);

  const [search, setSearch] = useState('');
  const [verifiedFilter, setVerifiedFilter] = useState('All');
  const [genderFilter, setGenderFilter] = useState('All');

  const [loadingData, setLoadingData] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const loadAdminWorkspace = useCallback(async () => {
    setLoadingData(true);
    try {
      const [statsRes, profRes, payRes, intRes] = await Promise.all([
        fetchAdminStats(getToken),
        fetchAdminProfiles(
          {
            search,
            verified:
              verifiedFilter === 'Verified'
                ? 'true'
                : verifiedFilter === 'Unverified'
                ? 'false'
                : 'All',
            gender: genderFilter,
          },
          getToken
        ),
        fetchAdminPayments(getToken),
        fetchAdminInterests(getToken),
      ]);
      setStats(statsRes);
      setProfiles(profRes.profiles);
      setPayments(payRes.payments);
      setInterests(intRes.interests);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to load admin data.',
      });
    } finally {
      setLoadingData(false);
    }
  }, [getToken, search, verifiedFilter, genderFilter]);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setCheckingAuth(false);
      return;
    }

    setCheckingAuth(true);
    fetchAdminMe(getToken)
      .then((res) => {
        setAdminStatus(res);
      })
      .catch(() => {
        setAdminStatus({
          isAdmin: false,
          userId: null,
          email: null,
          configured: false,
        });
      })
      .finally(() => setCheckingAuth(false));
  }, [isLoaded, isSignedIn, getToken]);

  useEffect(() => {
    if (adminStatus?.isAdmin) {
      loadAdminWorkspace();
    }
  }, [adminStatus?.isAdmin, loadAdminWorkspace]);

  if (!isLoaded || checkingAuth) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="bg-white rounded-2xl border border-[#E8DFD1] p-8 h-72 animate-pulse" />
      </div>
    );
  }

  if (!isSignedIn) {
    return <ClerkAuthNotice title="Sign in for Admin Console" />;
  }

  if (!adminStatus?.isAdmin) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl border border-amber-300 p-8 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-amber-100 text-[#B45309] flex items-center justify-center mb-4">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#1F1A17]">
            Admin Authorization Required
          </h1>
          <p className="text-sm text-[#4B3F39] mt-2 leading-relaxed">
            Your signed-in Clerk account does not currently have admin access. To grant
            admin permissions, add your email or Clerk User ID to{' '}
            <code>Server/.env</code> and restart the server (or set{' '}
            <code>publicMetadata.role = &quot;admin&quot;</code> in Clerk Dashboard):
          </p>

          <div className="mt-4 bg-[#FAF6F0] border border-[#E8DFD1] rounded-xl p-4 text-xs font-mono text-[#3A2E28] space-y-1.5 break-all">
            {adminStatus?.email && (
              <p>ADMIN_EMAILS={adminStatus.email}</p>
            )}
            {adminStatus?.userId && (
              <p>ADMIN_CLERK_IDS={adminStatus.userId}</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  async function handleToggleVerify(p: Profile) {
    setBusyId(p.id);
    try {
      await updateAdminProfile(p.id, { is_verified: !p.is_verified }, getToken);
      setBanner({
        type: 'success',
        text: `${p.full_name} marked as ${!p.is_verified ? 'Verified' : 'Unverified'}.`,
      });
      await loadAdminWorkspace();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Update failed.',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleActive(p: Profile) {
    setBusyId(p.id);
    try {
      await updateAdminProfile(p.id, { is_active: !p.is_active }, getToken);
      setBanner({
        type: 'success',
        text: `${p.full_name} is now ${!p.is_active ? 'Active' : 'Hidden'}.`,
      });
      await loadAdminWorkspace();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Update failed.',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handlePlanChange(p: Profile, plan: string) {
    setBusyId(p.id);
    try {
      await updateAdminProfile(p.id, { membership_plan: plan }, getToken);
      setBanner({
        type: 'success',
        text: `Updated ${p.full_name}'s plan to ${plan}.`,
      });
      await loadAdminWorkspace();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Plan update failed.',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteProfile(p: Profile) {
    if (!window.confirm(`Delete ${p.full_name}'s biodata permanently?`)) return;
    setBusyId(p.id);
    try {
      await deleteAdminProfile(p.id, getToken);
      setBanner({ type: 'success', text: `Deleted ${p.full_name}.` });
      await loadAdminWorkspace();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Delete failed.',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleSyncPayment(orderId: string) {
    setBusyId(orderId);
    try {
      const res = await syncAdminPayment(orderId, getToken);
      setBanner({
        type: 'success',
        text: `Synced order ${orderId}: ${res.payment.status}`,
      });
      await loadAdminWorkspace();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Cashfree sync failed.',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleSeed() {
    setBusyId('seed');
    try {
      const res = await triggerAdminSeed(getToken);
      setBanner({
        type: 'success',
        text: `Seed check complete. Inserted ${res.seeded} new sample profiles.`,
      });
      await loadAdminWorkspace();
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Seed failed.',
      });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#B45309]">
            <ShieldCheck className="w-4 h-4" />
            Admin Control Center
          </div>
          <h1 className="font-display text-3xl font-bold text-[#1F1A17] mt-1">
            Mangalashtak Maharashtra Admin
          </h1>
          <p className="text-xs text-[#6E6058] mt-0.5">
            Signed in as {adminStatus.email || adminStatus.userId}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={busyId === 'seed'}
            onClick={handleSeed}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#D9CBB8] bg-white text-[#3A2E28] hover:bg-[#FAF6F0]"
          >
            <Database className="w-4 h-4 text-[#7A1C24]" />
            Seed Sample Profiles
          </button>
          <button
            type="button"
            disabled={loadingData}
            onClick={loadAdminWorkspace}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white paithani-gradient"
          >
            <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {banner && (
        <div
          className={`mb-6 rounded-2xl border px-4 py-3 text-sm flex items-center justify-between gap-3 ${
            banner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {banner.text}
          </span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Cards */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-2xl border border-[#E8DFD1] p-5">
            <div className="flex items-center justify-between text-[#6E6058] text-xs font-semibold uppercase">
              <span>Total Profiles</span>
              <Users className="w-4 h-4 text-[#7A1C24]" />
            </div>
            <p className="font-display text-3xl font-bold text-[#1F1A17] mt-2">
              {stats.profiles.total_profiles}
            </p>
            <p className="text-xs text-[#6E6058] mt-1">
              {stats.profiles.total_brides} Brides • {stats.profiles.total_grooms} Grooms
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8DFD1] p-5">
            <div className="flex items-center justify-between text-[#6E6058] text-xs font-semibold uppercase">
              <span>Verification</span>
              <BadgeCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="font-display text-3xl font-bold text-[#1F1A17] mt-2">
              {stats.profiles.verified_profiles}
            </p>
            <p className="text-xs text-[#6E6058] mt-1">
              {stats.profiles.unverified_profiles} pending review •{' '}
              {stats.profiles.active_profiles} active
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8DFD1] p-5">
            <div className="flex items-center justify-between text-[#6E6058] text-xs font-semibold uppercase">
              <span>Match Activity</span>
              <Heart className="w-4 h-4 text-[#D97706]" />
            </div>
            <p className="font-display text-3xl font-bold text-[#1F1A17] mt-2">
              {stats.interests.total_interests}
            </p>
            <p className="text-xs text-[#6E6058] mt-1">
              {stats.interests.accepted_interests} accepted •{' '}
              {stats.shortlists.total_shortlists} shortlists
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8DFD1] p-5">
            <div className="flex items-center justify-between text-[#6E6058] text-xs font-semibold uppercase">
              <span>Cashfree Revenue</span>
              <IndianRupee className="w-4 h-4 text-emerald-700" />
            </div>
            <p className="font-display text-3xl font-bold text-[#7A1C24] mt-2">
              ₹{stats.payments.total_revenue_inr}
            </p>
            <p className="text-xs text-[#6E6058] mt-1">
              {stats.payments.paid_orders} paid of {stats.payments.total_orders} orders
            </p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E8DFD1] pb-3 mb-6">
        {(
          [
            { id: 'profiles', label: `Profiles (${profiles.length})` },
            { id: 'payments', label: `Cashfree Orders (${payments.length})` },
            { id: 'interests', label: `Interests (${interests.length})` },
            { id: 'overview', label: 'Maharashtra Insights' },
          ] as { id: AdminTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              tab === t.id
                ? 'bg-[#7A1C24] text-white'
                : 'bg-white border border-[#E8DFD1] text-[#4B3F39]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Profiles Moderation Tab */}
      {tab === 'profiles' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-[#E8DFD1] p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-[#8A796E] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, district, community, Clerk ID..."
                className="w-full rounded-xl border border-[#D9CBB8] pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-[#7A1C24]"
              />
            </div>

            <select
              value={genderFilter}
              onChange={(e) => setGenderFilter(e.target.value)}
              className="rounded-xl border border-[#D9CBB8] px-3 py-2 text-sm bg-white"
            >
              <option value="All">All Genders</option>
              <option value="Bride">Brides</option>
              <option value="Groom">Grooms</option>
            </select>

            <select
              value={verifiedFilter}
              onChange={(e) => setVerifiedFilter(e.target.value)}
              className="rounded-xl border border-[#D9CBB8] px-3 py-2 text-sm bg-white"
            >
              <option value="All">All Verification</option>
              <option value="Verified">Verified Only</option>
              <option value="Unverified">Unverified Only</option>
            </select>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8DFD1] overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-[#E8DFD1] bg-[#FAF6F0] text-xs uppercase text-[#6E6058]">
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">District &amp; Community</th>
                  <th className="py-3 px-4">Plan</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4EDE2]">
                {profiles.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[#6E6058]">
                      No profiles match the current filters.
                    </td>
                  </tr>
                ) : (
                  profiles.map((p) => (
                    <tr key={p.id} className="hover:bg-[#FDFBF7]">
                      <td className="py-3.5 px-4">
                        <Link
                          to={`/profiles/${p.id}`}
                          className="font-semibold text-[#1F1A17] hover:text-[#7A1C24]"
                        >
                          {p.full_name}
                        </Link>
                        <p className="text-xs text-[#6E6058]">
                          {p.gender} • {p.age} yrs • {p.profession}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium">{p.district}</p>
                        <p className="text-xs text-[#6E6058]">{p.community}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          disabled={busyId === p.id}
                          value={p.membership_plan || 'Free'}
                          onChange={(e) => handlePlanChange(p, e.target.value)}
                          className="rounded-lg border border-[#D9CBB8] px-2.5 py-1 text-xs bg-white"
                        >
                          {PLAN_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              p.is_verified
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {p.is_verified ? 'Verified' : 'Unverified'}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              p.is_active
                                ? 'bg-blue-50 text-blue-700'
                                : 'bg-stone-100 text-stone-600'
                            }`}
                          >
                            {p.is_active ? 'Active' : 'Hidden'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => handleToggleVerify(p)}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[#E8DFD1] hover:bg-[#FAF6F0]"
                            title={p.is_verified ? 'Revoke verification' : 'Verify profile'}
                          >
                            {p.is_verified ? 'Unverify' : 'Verify'}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => handleToggleActive(p)}
                            className="p-1.5 rounded-lg border border-[#E8DFD1] text-[#5C4D44] hover:bg-[#FAF6F0]"
                            title={p.is_active ? 'Hide profile' : 'Activate profile'}
                          >
                            {p.is_active ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === p.id}
                            onClick={() => handleDeleteProfile(p)}
                            className="p-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                            title="Delete profile"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Cashfree Payments Tab */}
      {tab === 'payments' && (
        <div className="bg-white rounded-2xl border border-[#E8DFD1] overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-[#E8DFD1] bg-[#FAF6F0] text-xs uppercase text-[#6E6058]">
                <th className="py-3 px-4">Order ID</th>
                <th className="py-3 px-4">Member</th>
                <th className="py-3 px-4">Plan</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Created</th>
                <th className="py-3 px-4 text-right">Cashfree</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4EDE2]">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#6E6058]">
                    No Cashfree orders recorded yet.
                  </td>
                </tr>
              ) : (
                payments.map((pay) => (
                  <tr key={pay.id}>
                    <td className="py-3.5 px-4 font-mono text-xs">{pay.order_id}</td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium">
                        {pay.member_name || pay.clerk_user_id}
                      </p>
                      {pay.member_district && (
                        <p className="text-xs text-[#6E6058]">{pay.member_district}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4">{pay.plan_name}</td>
                    <td className="py-3.5 px-4 font-semibold">₹{pay.amount_inr}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          pay.status === 'PAID'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {pay.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#6E6058]">
                      {new Date(pay.created_at).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        disabled={busyId === pay.order_id}
                        onClick={() => handleSyncPayment(pay.order_id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[#D9CBB8] hover:bg-[#FAF6F0]"
                      >
                        {busyId === pay.order_id ? 'Syncing...' : 'Sync Status'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Interests Activity Tab */}
      {tab === 'interests' && (
        <div className="bg-white rounded-2xl border border-[#E8DFD1] overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-[#E8DFD1] bg-[#FAF6F0] text-xs uppercase text-[#6E6058]">
                <th className="py-3 px-4">From</th>
                <th className="py-3 px-4">To</th>
                <th className="py-3 px-4">Message</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4EDE2]">
              {interests.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#6E6058]">
                    No interest requests recorded yet.
                  </td>
                </tr>
              ) : (
                interests.map((intr) => (
                  <tr key={intr.id}>
                    <td className="py-3.5 px-4">
                      <p className="font-medium">
                        {intr.sender_name || intr.sender_clerk_id}
                      </p>
                      {intr.sender_district && (
                        <p className="text-xs text-[#6E6058]">{intr.sender_district}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium">
                        {intr.receiver_name || intr.receiver_clerk_id}
                      </p>
                      {intr.receiver_district && (
                        <p className="text-xs text-[#6E6058]">{intr.receiver_district}</p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#4B3F39] max-w-xs truncate">
                      {intr.message || '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                          intr.status === 'accepted'
                            ? 'bg-emerald-50 text-emerald-700'
                            : intr.status === 'declined'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {intr.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#6E6058]">
                      {new Date(intr.updated_at).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Maharashtra Insights Tab */}
      {tab === 'overview' && stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-[#E8DFD1] p-6">
            <h2 className="font-display text-xl font-bold text-[#7A1C24] mb-4">
              Top Maharashtra Districts
            </h2>
            <div className="space-y-3">
              {stats.topDistricts.map((d) => {
                const pct =
                  stats.profiles.total_profiles > 0
                    ? Math.round((d.count / stats.profiles.total_profiles) * 100)
                    : 0;
                return (
                  <div key={d.district}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium">{d.district}</span>
                      <span className="text-xs text-[#6E6058]">
                        {d.count} profiles ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F4EDE2] overflow-hidden">
                      <div
                        className="h-full paithani-gradient rounded-full"
                        style={{ width: `${Math.max(pct, 6)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8DFD1] p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#7A1C24]">
              Matchmaking Funnel
            </h2>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-4 rounded-xl bg-[#FAF6F0]">
                <p className="text-xs text-[#6E6058]">Pending Interests</p>
                <p className="font-display text-2xl font-bold mt-1">
                  {stats.interests.pending_interests}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-emerald-50">
                <p className="text-xs text-emerald-700">Accepted Matches</p>
                <p className="font-display text-2xl font-bold text-emerald-900 mt-1">
                  {stats.interests.accepted_interests}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-red-50">
                <p className="text-xs text-red-700">Declined Requests</p>
                <p className="font-display text-2xl font-bold text-red-900 mt-1">
                  {stats.interests.declined_interests}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-amber-50">
                <p className="text-xs text-amber-800">Premium Members</p>
                <p className="font-display text-2xl font-bold text-amber-950 mt-1">
                  {stats.profiles.premium_profiles}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
