import { useCallback, useEffect, useState, type FormEvent } from 'react';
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
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import {
  deleteAdminProfile,
  fetchAdminInterests,
  fetchAdminMembershipPlans,
  fetchAdminMe,
  fetchAdminPayments,
  fetchAdminProfiles,
  fetchAdminStats,
  syncAdminPayment,
  triggerAdminSeed,
  updateAdminMembershipPlan,
  updateAdminProfile,
} from '../lib/api';
import {
  clearAdminCredentials,
  saveAdminCredentials,
} from '../lib/adminAuth';
import type {
  AdminInterestRow,
  AdminMembershipPlan,
  AdminPaymentRow,
  AdminStats,
  AdminStatus,
  Profile,
} from '../types/matrimony';

type AdminProfileRow = Profile & { membership_plan?: string };
type AdminTab = 'overview' | 'profiles' | 'membership' | 'payments' | 'interests';

export default function AdminPage() {
  const [adminStatus, setAdminStatus] = useState<AdminStatus | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [tab, setTab] = useState<AdminTab>('profiles');

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [profiles, setProfiles] = useState<AdminProfileRow[]>([]);
  const [membershipPlans, setMembershipPlans] = useState<AdminMembershipPlan[]>([]);
  const [payments, setPayments] = useState<AdminPaymentRow[]>([]);
  const [interests, setInterests] = useState<AdminInterestRow[]>([]);
  const [detailProfile, setDetailProfile] = useState<AdminProfileRow | null>(null);

  const [search, setSearch] = useState('');
  const [verifiedFilter, setVerifiedFilter] = useState('All');
  const [genderFilter, setGenderFilter] = useState('All');

  const [loadingData, setLoadingData] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [loginError, setLoginError] = useState<string | null>(null);
  const [submittingLogin, setSubmittingLogin] = useState(false);

  const loadAdminWorkspace = useCallback(async () => {
    setLoadingData(true);
    try {
      const [statsRes, profRes, plansRes, payRes, intRes] = await Promise.all([
        fetchAdminStats(),
        fetchAdminProfiles({
          search,
          verified:
            verifiedFilter === 'Verified'
              ? 'true'
              : verifiedFilter === 'Unverified'
              ? 'false'
              : 'All',
          gender: genderFilter,
        }),
        fetchAdminMembershipPlans(),
        fetchAdminPayments(),
        fetchAdminInterests(),
      ]);
      setStats(statsRes);
      setProfiles(profRes.profiles);
      setMembershipPlans(plansRes.plans);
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
  }, [search, verifiedFilter, genderFilter]);

  const refreshAdminStatus = useCallback(async () => {
    setCheckingAuth(true);
    try {
      const status = await fetchAdminMe();
      setAdminStatus(status);
    } catch {
      setAdminStatus({ isAdmin: false, username: null, configured: false });
    } finally {
      setCheckingAuth(false);
    }
  }, []);

  useEffect(() => {
    refreshAdminStatus();
  }, [refreshAdminStatus]);

  useEffect(() => {
    if (adminStatus?.isAdmin) {
      loadAdminWorkspace();
    }
  }, [adminStatus?.isAdmin, loadAdminWorkspace]);

  async function handleAdminLogin(event: FormEvent) {
    event.preventDefault();
    setSubmittingLogin(true);
    setLoginError(null);
    try {
      saveAdminCredentials(loginForm.username.trim(), loginForm.password);
      const status = await fetchAdminMe();
      if (!status.isAdmin) {
        clearAdminCredentials();
        throw new Error(status.configured
          ? 'Invalid admin username or password.'
          : 'Admin login is not configured on the server.');
      }
      setAdminStatus(status);
      setLoginForm({ username: '', password: '' });
    } catch (err) {
      clearAdminCredentials();
      setLoginError(err instanceof Error ? err.message : 'Admin login failed.');
    } finally {
      setSubmittingLogin(false);
    }
  }

  function handleAdminSignOut() {
    clearAdminCredentials();
    setAdminStatus({ isAdmin: false, username: null, configured: Boolean(adminStatus?.configured) });
    setStats(null);
    setProfiles([]);
    setPayments([]);
    setInterests([]);
  }

  if (checkingAuth) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="bg-white rounded-2xl border border-[#E8DFD1] p-8 h-72 animate-pulse" />
      </div>
    );
  }

  if (!adminStatus?.isAdmin) {
    return (
      <div className="max-w-md w-full mx-auto px-4 py-12">
        <form
          onSubmit={handleAdminLogin}
          className="bg-white rounded-2xl border border-[#E8DFD1] p-8 shadow-sm"
        >
          <div className="w-12 h-12 rounded-xl bg-amber-100 text-[#B45309] flex items-center justify-center mb-4">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#1F1A17]">
            Admin Sign In
          </h1>
          <p className="text-sm text-[#4B3F39] mt-2 leading-relaxed">
            Restricted console — one admin account only. Sign in with the admin
            username and password configured on the server.
          </p>

          <label className="block mt-6 text-xs font-semibold uppercase tracking-wide text-[#6E6058]">
            Username
            <input
              type="text"
              required
              autoComplete="username"
              value={loginForm.username}
              onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#D9CBB8] px-3.5 py-2.5 text-sm font-normal normal-case tracking-normal focus:outline-none focus:border-[#7A1C24]"
            />
          </label>

          <label className="block mt-4 text-xs font-semibold uppercase tracking-wide text-[#6E6058]">
            Password
            <input
              type="password"
              required
              autoComplete="current-password"
              value={loginForm.password}
              onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-[#D9CBB8] px-3.5 py-2.5 text-sm font-normal normal-case tracking-normal focus:outline-none focus:border-[#7A1C24]"
            />
          </label>

          {loginError && (
            <p className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
              {loginError}
            </p>
          )}

          {adminStatus && !adminStatus.configured && !loginError && (
            <p className="mt-4 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
              No admin accounts are configured yet. On the server (Render service{' '}
              <code>mangalashtak</code>), set <code>ADMIN_USERS</code> as{' '}
              <code>username:password</code>.
            </p>
          )}

          <button
            type="submit"
            disabled={submittingLogin}
            className="mt-6 w-full px-4 py-2.5 rounded-xl text-sm font-semibold text-white paithani-gradient disabled:opacity-60"
          >
            {submittingLogin ? 'Signing in...' : 'Sign In to Admin Console'}
          </button>
        </form>
      </div>
    );
  }

  async function handleToggleVerify(p: Profile) {
    setBusyId(p.id);
    try {
      await updateAdminProfile(p.id, { is_verified: !p.is_verified });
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
      await updateAdminProfile(p.id, { is_active: !p.is_active });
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
      await updateAdminProfile(p.id, { membership_plan: plan });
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
      await deleteAdminProfile(p.id);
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
      const res = await syncAdminPayment(orderId);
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
      const res = await triggerAdminSeed();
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

  function updatePlanDraft(planId: string, update: Partial<AdminMembershipPlan>) {
    setMembershipPlans((current) =>
      current.map((plan) => plan.id === planId ? { ...plan, ...update } : plan)
    );
  }

  async function handleSaveMembershipPlan(plan: AdminMembershipPlan) {
    const key = `plan-${plan.id}`;
    setBusyId(key);
    try {
      const result = await updateAdminMembershipPlan(plan);
      setMembershipPlans((current) =>
        current.map((item) => item.id === plan.id ? result.plan : item)
      );
      setBanner({
        type: 'success',
        text: `${result.plan.name} saved. Changes are now live on the Membership page.`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Membership plan update failed.',
      });
    } finally {
      setBusyId(null);
    }
  }

  const planOptions = Array.from(new Set([
    'Free',
    ...membershipPlans.map((plan) => plan.name),
    ...profiles.map((profile) => profile.membership_plan).filter((plan): plan is string => Boolean(plan)),
  ]));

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
            Signed in as admin <span className="font-semibold">{adminStatus.username}</span>
            {typeof adminStatus.accounts === 'number' && (
              <> • {adminStatus.accounts} admin account{adminStatus.accounts === 1 ? '' : 's'} enabled</>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleAdminSignOut}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#D9CBB8] bg-white text-[#3A2E28] hover:bg-[#FAF6F0]"
          >
            <ShieldAlert className="w-4 h-4 text-[#7A1C24]" />
            Sign Out
          </button>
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
            { id: 'membership', label: 'Membership Control' },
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
                          {planOptions.map((opt) => (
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
                            onClick={() => setDetailProfile(p)}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[#E8DFD1] hover:bg-[#FAF6F0]"
                            title="View full biodata details"
                          >
                            Details
                          </button>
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

      {tab === 'membership' && (
        <section className="space-y-4">
          <div className="rounded-2xl border border-[#E8DFD1] bg-white p-5">
            <h2 className="font-display text-xl font-bold text-[#1F1A17]">
              Membership plan catalog
            </h2>
            <p className="mt-1 text-sm text-[#6E6058]">
              Saved changes immediately update the plans and checkout prices shown on the public Membership page.
              Inactive plans are hidden and cannot be purchased.
            </p>
          </div>
          {membershipPlans.map((plan) => {
            const saving = busyId === `plan-${plan.id}`;
            return (
              <form
                key={plan.id}
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleSaveMembershipPlan(plan);
                }}
                className="rounded-2xl border border-[#E8DFD1] bg-white p-5"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#1F1A17]">
                      {plan.name}
                    </h3>
                    <p className="text-xs text-[#6E6058]">Plan ID: {plan.id}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-sm">
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={plan.active}
                        onChange={(event) => updatePlanDraft(plan.id, { active: event.target.checked })}
                      />
                      Available on Membership page
                    </label>
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={plan.popular}
                        onChange={(event) => updatePlanDraft(plan.id, { popular: event.target.checked })}
                      />
                      Mark as popular
                    </label>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <label className="text-xs font-semibold text-[#5C4D44]">
                    Plan name
                    <input
                      required
                      maxLength={100}
                      value={plan.name}
                      onChange={(event) => updatePlanDraft(plan.id, { name: event.target.value })}
                      className="mt-1 w-full rounded-xl border border-[#D9CBB8] px-3 py-2 text-sm font-normal"
                    />
                  </label>
                  <label className="text-xs font-semibold text-[#5C4D44]">
                    Marathi name
                    <input
                      maxLength={150}
                      value={plan.marathi}
                      onChange={(event) => updatePlanDraft(plan.id, { marathi: event.target.value })}
                      className="mt-1 w-full rounded-xl border border-[#D9CBB8] px-3 py-2 text-sm font-normal"
                    />
                  </label>
                  <label className="text-xs font-semibold text-[#5C4D44]">
                    Duration label
                    <input
                      required
                      maxLength={60}
                      value={plan.durationLabel}
                      onChange={(event) => updatePlanDraft(plan.id, { durationLabel: event.target.value })}
                      className="mt-1 w-full rounded-xl border border-[#D9CBB8] px-3 py-2 text-sm font-normal"
                    />
                  </label>
                  <label className="text-xs font-semibold text-[#5C4D44]">
                    Duration in days
                    <input
                      required
                      type="number"
                      min={1}
                      step={1}
                      value={plan.durationDays}
                      onChange={(event) => updatePlanDraft(plan.id, { durationDays: Number(event.target.value) })}
                      className="mt-1 w-full rounded-xl border border-[#D9CBB8] px-3 py-2 text-sm font-normal"
                    />
                  </label>
                  <label className="text-xs font-semibold text-[#5C4D44]">
                    Price (INR)
                    <input
                      required
                      type="number"
                      min={1}
                      step={1}
                      value={plan.amountInr}
                      onChange={(event) => updatePlanDraft(plan.id, { amountInr: Number(event.target.value) })}
                      className="mt-1 w-full rounded-xl border border-[#D9CBB8] px-3 py-2 text-sm font-normal"
                    />
                  </label>
                  <label className="text-xs font-semibold text-[#5C4D44] sm:col-span-2 lg:col-span-1">
                    Plan features (one per line)
                    <textarea
                      required
                      rows={4}
                      value={plan.features.join('\n')}
                      onChange={(event) => updatePlanDraft(plan.id, {
                        features: event.target.value.split('\n').map((feature) => feature.trim()).filter(Boolean),
                      })}
                      className="mt-1 w-full rounded-xl border border-[#D9CBB8] px-3 py-2 text-sm font-normal"
                    />
                  </label>
                </div>
                <div className="mt-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#7A1C24] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                  >
                    <Save className="h-4 w-4" />
                    {saving ? 'Saving...' : 'Save plan'}
                  </button>
                </div>
              </form>
            );
          })}
        </section>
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

      {/* Profile details modal */}
      {detailProfile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setDetailProfile(null)}
        >
          <div
            className="bg-white rounded-2xl border border-[#E8DFD1] w-full max-w-3xl max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white border-b border-[#E8DFD1] px-6 py-4 flex items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#B45309]">
                  <UserRound className="w-3.5 h-3.5" />
                  Biodata Details
                </div>
                <h2 className="font-display text-2xl font-bold text-[#1F1A17] mt-0.5">
                  {detailProfile.full_name}
                </h2>
                <p className="text-xs text-[#6E6058] mt-0.5">
                  {detailProfile.gender} • {detailProfile.age} yrs •{' '}
                  {detailProfile.district}, Maharashtra
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailProfile(null)}
                className="p-2 rounded-lg border border-[#E8DFD1] text-[#5C4D44] hover:bg-[#FAF6F0]"
                title="Close details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 py-5 space-y-6">
              <div className="flex flex-wrap gap-2">
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                    detailProfile.is_verified
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  {detailProfile.is_verified ? 'Verified' : 'Unverified'}
                </span>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                    detailProfile.is_active
                      ? 'bg-blue-50 text-blue-700'
                      : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  {detailProfile.is_active ? 'Active' : 'Hidden'}
                </span>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#FAF6F0] text-[#7A1C24]">
                  Plan: {detailProfile.membership_plan || 'Free'}
                </span>
              </div>

              {(
                [
                  {
                    title: 'Identity & Location',
                    rows: [
                      ['Full Name', detailProfile.full_name],
                      ['Gender', detailProfile.gender],
                      ['Date of Birth', detailProfile.date_of_birth?.slice(0, 10)],
                      ['Height', detailProfile.height_cm ? `${detailProfile.height_cm} cm` : null],
                      ['Marital Status', detailProfile.marital_status],
                      ['Mother Tongue', detailProfile.mother_tongue],
                      ['Religion', detailProfile.religion],
                      ['District', detailProfile.district],
                      ['City', detailProfile.city],
                      ['Native Place', detailProfile.native_place],
                      ['Residing Country', detailProfile.residing_country],
                    ],
                  },
                  {
                    title: 'Community & Horoscope',
                    rows: [
                      ['Community', detailProfile.community],
                      ['Sub-caste', detailProfile.sub_caste],
                      ['Gotra', detailProfile.gotra],
                      ['Rashi', detailProfile.rashi],
                      ['Nakshatra', detailProfile.nakshatra],
                      ['Manglik', detailProfile.manglik],
                    ],
                  },
                  {
                    title: 'Education & Career',
                    rows: [
                      ['Education', detailProfile.education],
                      ['College', detailProfile.college],
                      ['Profession', detailProfile.profession],
                      ['Company', detailProfile.company],
                      [
                        'Annual Income',
                        detailProfile.annual_income_lpa != null
                          ? `₹${detailProfile.annual_income_lpa} LPA`
                          : null,
                      ],
                    ],
                  },
                  {
                    title: 'Lifestyle',
                    rows: [
                      ['Diet', detailProfile.diet],
                      ['Smoking', detailProfile.smoking],
                      ['Drinking', detailProfile.drinking],
                    ],
                  },
                  {
                    title: 'Family',
                    rows: [
                      ['Family Type', detailProfile.family_type],
                      ['Father Occupation', detailProfile.father_occupation],
                      ['Mother Occupation', detailProfile.mother_occupation],
                      ['Siblings', detailProfile.siblings_summary],
                    ],
                  },
                  {
                    title: 'About & Partner Expectations',
                    rows: [
                      ['Bio', detailProfile.bio],
                      ['Partner Expectations', detailProfile.partner_expectations],
                    ],
                  },
                  {
                    title: 'Account & Moderation',
                    rows: [
                      ['Profile ID', detailProfile.id],
                      ['Clerk User ID', detailProfile.clerk_user_id],
                      ['Phone', detailProfile.phone],
                      ['Avatar URL', detailProfile.avatar_url],
                      ['Created At', detailProfile.created_at?.replace('T', ' ').slice(0, 19)],
                      ['Updated At', detailProfile.updated_at?.replace('T', ' ').slice(0, 19)],
                    ],
                  },
                ] as { title: string; rows: [string, string | null | undefined][] }[]
              ).map((section) => (
                <section key={section.title}>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#7A1C24] mb-2">
                    {section.title}
                  </h3>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 bg-[#FAF6F0] rounded-xl p-4">
                    {section.rows.map(([label, value]) => (
                      <div key={label} className="flex gap-2 text-sm">
                        <dt className="text-[#6E6058] shrink-0">{label}:</dt>
                        <dd className="font-medium text-[#1F1A17] break-all">
                          {value || '—'}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleToggleVerify(detailProfile)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#E8DFD1] hover:bg-[#FAF6F0]"
                >
                  {detailProfile.is_verified ? 'Unverify' : 'Verify'}
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleActive(detailProfile)}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#E8DFD1] hover:bg-[#FAF6F0]"
                >
                  {detailProfile.is_active ? 'Hide Profile' : 'Activate Profile'}
                </button>
                <Link
                  to={`/profiles/${detailProfile.id}`}
                  className="px-3.5 py-2 rounded-xl text-xs font-semibold text-white paithani-gradient"
                >
                  Open Public Profile
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
