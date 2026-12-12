import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Filter, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import {
  DIET_OPTIONS,
  MAHARASHTRA_COMMUNITIES,
  MAHARASHTRA_DISTRICTS,
  MANGLIK_OPTIONS,
  MARITAL_STATUSES,
} from '../data/maharashtraConstants';
import { fetchProfiles, sendInterest, toggleShortlist } from '../lib/api';
import { useAppAuth } from '../lib/clerkSafe';
import type { Profile, ProfileFilters } from '../types/matrimony';
import ProfileCard from '../components/ProfileCard';
import InterestModal from '../components/InterestModal';

export default function MatchesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isSignedIn, getToken } = useAppAuth();

  const [filters, setFilters] = useState<ProfileFilters>({
    gender: searchParams.get('gender') || 'All',
    district: searchParams.get('district') || 'All',
    community: searchParams.get('community') || 'All',
    marital_status: searchParams.get('marital_status') || 'All',
    manglik: searchParams.get('manglik') || 'All',
    diet: searchParams.get('diet') || 'All',
    minAge: searchParams.get('minAge') || '',
    maxAge: searchParams.get('maxAge') || '',
    search: searchParams.get('search') || '',
  });

  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const loadProfiles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchProfiles(filters, isSignedIn ? getToken : null);
      setProfiles(data.profiles);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load profiles.');
    } finally {
      setLoading(false);
    }
  }, [filters, isSignedIn, getToken]);

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  function updateFilter(key: keyof ProfileFilters, value: string) {
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      const params = new URLSearchParams();
      Object.entries(next).forEach(([k, v]) => {
        if (v && v !== 'All') params.set(k, v);
      });
      setSearchParams(params, { replace: true });
      return next;
    });
  }

  function resetFilters() {
    const empty: ProfileFilters = {
      gender: 'All',
      district: 'All',
      community: 'All',
      marital_status: 'All',
      manglik: 'All',
      diet: 'All',
      minAge: '',
      maxAge: '',
      search: '',
    };
    setFilters(empty);
    setSearchParams({}, { replace: true });
  }

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  }

  async function handleShortlist(profileId: string) {
    if (!isSignedIn) {
      navigate('/sign-in');
      return;
    }
    setActionBusy(true);
    try {
      const res = await toggleShortlist(profileId, getToken);
      setProfiles((prev) =>
        prev.map((p) =>
          p.id === profileId ? { ...p, is_shortlisted: res.shortlisted } : p
        )
      );
      showToast(res.shortlisted ? 'Added to your shortlist.' : 'Removed from shortlist.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Shortlist action failed.');
    } finally {
      setActionBusy(false);
    }
  }

  function handleOpenInterest(profile: Profile) {
    if (!isSignedIn) {
      navigate('/sign-in');
      return;
    }
    setSelectedProfile(profile);
  }

  async function handleSendInterest(message: string) {
    if (!selectedProfile) return;
    await sendInterest(selectedProfile.clerk_user_id, message, getToken);
    showToast(`Interest sent to ${selectedProfile.full_name}!`);
    await loadProfiles();
  }

  const filterForm = (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-[#7A1C24] flex items-center gap-2">
          <Filter className="w-4 h-4" />
          Filter Matches
        </h2>
        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#6E6058] hover:text-[#7A1C24]"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#5C4D44] mb-1">
          Keyword Search
        </label>
        <div className="relative">
          <Search className="w-4 h-4 text-[#8A796E] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.search || ''}
            onChange={(e) => updateFilter('search', e.target.value)}
            placeholder="Name, city, native place, job..."
            className="w-full rounded-xl border border-[#D9CBB8] bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-[#7A1C24]"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#5C4D44] mb-1">
          Looking For
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {['All', 'Bride', 'Groom'].map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => updateFilter('gender', g)}
              className={`py-2 rounded-lg text-xs font-semibold border transition ${
                filters.gender === g
                  ? 'bg-[#7A1C24] text-white border-[#7A1C24]'
                  : 'bg-white text-[#4B3F39] border-[#E8DFD1]'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#5C4D44] mb-1">
          Maharashtra District
        </label>
        <select
          value={filters.district || 'All'}
          onChange={(e) => updateFilter('district', e.target.value)}
          className="w-full rounded-xl border border-[#D9CBB8] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#7A1C24]"
        >
          <option value="All">All Districts</option>
          {MAHARASHTRA_DISTRICTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#5C4D44] mb-1">
          Community
        </label>
        <select
          value={filters.community || 'All'}
          onChange={(e) => updateFilter('community', e.target.value)}
          className="w-full rounded-xl border border-[#D9CBB8] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#7A1C24]"
        >
          <option value="All">All Communities</option>
          {MAHARASHTRA_COMMUNITIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-xs font-semibold text-[#5C4D44] mb-1">
            Min Age
          </label>
          <input
            type="number"
            min={18}
            max={75}
            value={filters.minAge || ''}
            onChange={(e) => updateFilter('minAge', e.target.value)}
            placeholder="21"
            className="w-full rounded-xl border border-[#D9CBB8] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#7A1C24]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#5C4D44] mb-1">
            Max Age
          </label>
          <input
            type="number"
            min={18}
            max={75}
            value={filters.maxAge || ''}
            onChange={(e) => updateFilter('maxAge', e.target.value)}
            placeholder="35"
            className="w-full rounded-xl border border-[#D9CBB8] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#7A1C24]"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-[#5C4D44] mb-1">
          Marital Status
        </label>
        <select
          value={filters.marital_status || 'All'}
          onChange={(e) => updateFilter('marital_status', e.target.value)}
          className="w-full rounded-xl border border-[#D9CBB8] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#7A1C24]"
        >
          <option value="All">Any</option>
          {MARITAL_STATUSES.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="block text-xs font-semibold text-[#5C4D44] mb-1">
            Manglik
          </label>
          <select
            value={filters.manglik || 'All'}
            onChange={(e) => updateFilter('manglik', e.target.value)}
            className="w-full rounded-xl border border-[#D9CBB8] bg-white px-2.5 py-2 text-sm focus:outline-none focus:border-[#7A1C24]"
          >
            <option value="All">Any</option>
            {MANGLIK_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#5C4D44] mb-1">
            Diet
          </label>
          <select
            value={filters.diet || 'All'}
            onChange={(e) => updateFilter('diet', e.target.value)}
            className="w-full rounded-xl border border-[#D9CBB8] bg-white px-2.5 py-2 text-sm focus:outline-none focus:border-[#7A1C24]"
          >
            <option value="All">Any</option>
            {DIET_OPTIONS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#231417] text-white px-4 py-3 rounded-xl shadow-lg text-sm border border-amber-400/40">
          {toast}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#1F1A17]">
            Maharashtra Matrimony Profiles
          </h1>
          <p className="text-sm text-[#6E6058] mt-1">
            {loading ? 'Loading matches...' : `${profiles.length} verified profiles found`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowMobileFilters((p) => !p)}
          className="lg:hidden inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#D9CBB8] bg-white text-sm font-medium text-[#3A2E28]"
        >
          <SlidersHorizontal className="w-4 h-4 text-[#7A1C24]" />
          {showMobileFilters ? 'Hide Filters' : 'Show Filters'}
        </button>
      </div>

      {showMobileFilters && (
        <div className="lg:hidden bg-white rounded-2xl border border-[#E8DFD1] p-5 mb-6 shadow-sm">
          {filterForm}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="hidden lg:block lg:col-span-3 bg-white rounded-2xl border border-[#E8DFD1] p-5 shadow-sm sticky top-24">
          {filterForm}
        </aside>

        <main className="lg:col-span-9">
          {error ? (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-red-800 text-sm">
              <p className="font-semibold mb-1">Could not load profiles from Neon API</p>
              <p>{error}</p>
            </div>
          ) : loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="bg-white rounded-2xl border border-[#E8DFD1] p-6 h-72 animate-pulse"
                >
                  <div className="flex gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-[#EFE6D8]" />
                    <div className="flex-1 space-y-2">
                      <div className="h-5 bg-[#EFE6D8] rounded w-2/3" />
                      <div className="h-3 bg-[#EFE6D8] rounded w-1/2" />
                    </div>
                  </div>
                  <div className="mt-6 space-y-3">
                    <div className="h-3 bg-[#EFE6D8] rounded w-full" />
                    <div className="h-3 bg-[#EFE6D8] rounded w-5/6" />
                    <div className="h-3 bg-[#EFE6D8] rounded w-4/6" />
                  </div>
                </div>
              ))}
            </div>
          ) : profiles.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E8DFD1] p-12 text-center">
              <h3 className="font-display text-xl font-bold text-[#1F1A17]">
                No matching profiles found
              </h3>
              <p className="text-sm text-[#6E6058] mt-1 mb-4">
                Try broadening your district, community, or age filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white paithani-gradient"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {profiles.map((profile) => (
                <ProfileCard
                  key={profile.id}
                  profile={profile}
                  busy={actionBusy}
                  onToggleShortlist={handleShortlist}
                  onExpressInterest={handleOpenInterest}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      <InterestModal
        profile={selectedProfile}
        onClose={() => setSelectedProfile(null)}
        onSubmit={handleSendInterest}
      />
    </div>
  );
}
