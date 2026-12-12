import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Database,
  HeartHandshake,
  Lock,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  MAHARASHTRA_COMMUNITIES,
  MAHARASHTRA_DISTRICTS,
  MAHARASHTRA_REGIONS,
} from '../data/maharashtraConstants';
import { fetchHealth, fetchProfiles } from '../lib/api';
import { useAppAuth } from '../lib/clerkSafe';
import type { HealthResponse, Profile } from '../types/matrimony';
import ProfileAvatar from '../components/ProfileAvatar';

export default function HomePage() {
  const navigate = useNavigate();
  const { isSignedIn, getToken } = useAppAuth();

  const [gender, setGender] = useState('Bride');
  const [district, setDistrict] = useState('All');
  const [community, setCommunity] = useState('All');
  const [minAge, setMinAge] = useState('22');
  const [maxAge, setMaxAge] = useState('34');

  const [featured, setFeatured] = useState<Profile[]>([]);
  const [health, setHealth] = useState<HealthResponse | null>(null);

  useEffect(() => {
    fetchHealth()
      .then(setHealth)
      .catch(() => setHealth(null));

    fetchProfiles({ limit: '3' } as never, isSignedIn ? getToken : null)
      .then((res) => setFeatured(res.profiles.slice(0, 3)))
      .catch(() => setFeatured([]));
  }, [isSignedIn, getToken]);

  function handleQuickSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (gender) params.set('gender', gender);
    if (district !== 'All') params.set('district', district);
    if (community !== 'All') params.set('community', community);
    if (minAge) params.set('minAge', minAge);
    if (maxAge) params.set('maxAge', maxAge);
    navigate(`/matches?${params.toString()}`);
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden paithani-gradient text-white">
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 25%, #FDE68A 1px, transparent 1px), radial-gradient(circle at 80% 70%, #FDE68A 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20 relative">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 border border-amber-300/30 text-amber-200 text-xs font-medium">
                <Sparkles className="w-3.5 h-3.5" />
                <span className="font-marathi">शुभमंगल सावधान •</span>
                <span>Trusted Maharashtra Matrimony</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight">
                Where Maharashtrian Hearts &amp; Families Unite
              </h1>

              <p className="text-base sm:text-lg text-amber-50/90 max-w-2xl leading-relaxed">
                Discover compatible Marathi brides and grooms across Pune, Mumbai,
                Nashik, Nagpur, Kolhapur, Konkan, and Marathwada — with verified Clerk
                login, Patrika details, and privacy-first family connections.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/matches"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#231417] font-semibold text-sm shadow-lg transition"
                >
                  Browse Maharashtra Profiles
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to={isSignedIn ? '/my-profile' : '/sign-up'}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white font-semibold text-sm transition"
                >
                  {isSignedIn ? 'Manage My Biodata' : 'Create Free Biodata'}
                </Link>
              </div>
            </div>

            {/* Quick Search Card */}
            <div className="lg:col-span-5">
              <form
                onSubmit={handleQuickSearch}
                className="bg-[#FDFBF7] text-[#1F1A17] rounded-2xl p-6 shadow-2xl border border-amber-200/70 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-[#E8DFD1] pb-3">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#7A1C24]">
                      Find Your Life Partner
                    </h2>
                    <p className="text-xs text-[#6E6058]">
                      Search across all 35 Maharashtra districts
                    </p>
                  </div>
                  <HeartHandshake className="w-6 h-6 text-[#D97706]" />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5C4D44] mb-1.5">
                    I am looking for a
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['Bride', 'Groom'] as const).map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setGender(option)}
                        className={`py-2.5 rounded-xl text-sm font-semibold border transition ${
                          gender === option
                            ? 'bg-[#7A1C24] text-white border-[#7A1C24]'
                            : 'bg-white text-[#4B3F39] border-[#E8DFD1] hover:border-[#7A1C24]/40'
                        }`}
                      >
                        {option === 'Bride' ? 'Maharashtrian Bride' : 'Maharashtrian Groom'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#5C4D44] mb-1">
                      Age From
                    </label>
                    <input
                      type="number"
                      min={18}
                      max={70}
                      value={minAge}
                      onChange={(e) => setMinAge(e.target.value)}
                      className="w-full rounded-xl border border-[#D9CBB8] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#7A1C24]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#5C4D44] mb-1">
                      Age To
                    </label>
                    <input
                      type="number"
                      min={18}
                      max={70}
                      value={maxAge}
                      onChange={(e) => setMaxAge(e.target.value)}
                      className="w-full rounded-xl border border-[#D9CBB8] bg-white px-3 py-2 text-sm focus:outline-none focus:border-[#7A1C24]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#5C4D44] mb-1">
                    Maharashtra District
                  </label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full rounded-xl border border-[#D9CBB8] bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-[#7A1C24]"
                  >
                    <option value="All">All Maharashtra Districts</option>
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
                    value={community}
                    onChange={(e) => setCommunity(e.target.value)}
                    className="w-full rounded-xl border border-[#D9CBB8] bg-white px-3 py-2.5 text-sm focus:outline-none focus:border-[#7A1C24]"
                  >
                    <option value="All">All Communities</option>
                    {MAHARASHTRA_COMMUNITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold text-white paithani-gradient shadow-md hover:opacity-95 transition"
                >
                  <Search className="w-4 h-4" />
                  Search Matches
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Setup Status Banner if Neon or Clerk env keys are still pending */}
      {health && (!health.database.connected || !health.clerkConfigured) && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-amber-950">
            <div>
              <strong className="font-semibold">Environment Setup Notice:</strong>{' '}
              {!health.database.connected && 'Connect your Neon DATABASE_URL in Server/.env. '}
              {!health.clerkConfigured && 'Add Clerk API keys in Server/.env and Client/.env to enable login.'}
            </div>
            <span className="text-xs font-mono bg-amber-100 px-2.5 py-1 rounded-lg">
              GET /api/health
            </span>
          </div>
        </section>
      )}

      {/* Maharashtra Regions */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#B45309]">
              Across Maharashtra
            </p>
            <h2 className="font-display text-3xl font-bold text-[#1F1A17] mt-1">
              Explore Matches by Region
            </h2>
          </div>
          <Link
            to="/matches"
            className="text-sm font-semibold text-[#7A1C24] hover:underline inline-flex items-center gap-1"
          >
            View all districts <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {MAHARASHTRA_REGIONS.map((region) => (
            <div
              key={region.name}
              className="bg-white rounded-2xl border border-[#E8DFD1] p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <p className="font-marathi text-xs font-semibold text-[#B45309]">
                  {region.marathi}
                </p>
                <h3 className="font-display text-lg font-bold text-[#1F1A17] mt-1">
                  {region.name}
                </h3>
                <p className="text-xs text-[#6E6058] mt-2 leading-relaxed">
                  {region.tagline}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-4 pt-3 border-t border-[#F4EDE2]">
                {region.districts.map((d) => (
                  <Link
                    key={d}
                    to={`/matches?district=${encodeURIComponent(d)}`}
                    className="text-xs px-2.5 py-1 rounded-full bg-[#FAF6F0] hover:bg-[#7A1C24] hover:text-white text-[#4B3F39] transition"
                  >
                    {d}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Profiles */}
      {featured.length > 0 && (
        <section className="bg-[#F6EFE4] py-14 border-y border-[#E8DFD1]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#B45309]">
                  Verified Members
                </p>
                <h2 className="font-display text-3xl font-bold text-[#1F1A17] mt-1">
                  Featured Maharashtra Profiles
                </h2>
              </div>
              <Link
                to="/matches"
                className="text-sm font-semibold text-[#7A1C24] hover:underline inline-flex items-center gap-1"
              >
                Explore all matches <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featured.map((p) => (
                <Link
                  key={p.id}
                  to={`/profiles/${p.id}`}
                  className="bg-white rounded-2xl border border-[#E8DFD1] p-5 shadow-sm hover:shadow-md transition flex flex-col gap-4"
                >
                  <div className="flex items-center gap-3.5">
                    <ProfileAvatar
                      name={p.full_name}
                      gender={p.gender}
                      avatarUrl={p.avatar_url}
                      size="md"
                    />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-display text-lg font-bold text-[#1F1A17]">
                          {p.full_name}
                        </h3>
                        {p.is_verified && (
                          <BadgeCheck className="w-4 h-4 text-emerald-600" />
                        )}
                      </div>
                      <p className="text-xs text-[#7A1C24] font-medium">
                        {p.age} yrs • {p.community}
                      </p>
                    </div>
                  </div>
                  <div className="text-sm text-[#4B3F39] space-y-1">
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#D97706]" />
                      {p.city}, {p.district}
                    </p>
                    <p className="text-xs text-[#6E6058] line-clamp-1">
                      {p.education} • {p.profession}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Trust Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="font-display text-3xl font-bold text-[#1F1A17]">
            Built with Cultural Respect &amp; Modern Security
          </h2>
          <p className="text-sm text-[#6E6058] mt-2">
            Every profile is protected by modern authentication and relational privacy controls.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl border border-[#E8DFD1] p-6">
            <div className="w-11 h-11 rounded-xl bg-[#7A1C24]/10 text-[#7A1C24] flex items-center justify-center mb-4">
              <Lock className="w-5 h-5" />
            </div>
            <h3 className="font-display text-xl font-bold mb-2">
              Clerk Verified Login
            </h3>
            <p className="text-sm text-[#6E6058] leading-relaxed">
              Seamless sign-in and account security powered by Clerk, keeping fake
              registrations away while letting families manage biodatas effortlessly.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8DFD1] p-6">
            <div className="w-11 h-11 rounded-xl bg-amber-100 text-[#B45309] flex items-center justify-center mb-4">
              <Sparkles className="w-5 h-5" />
            </div>
            <h3 className="font-display text-xl font-bold mb-2">
              Patrika &amp; Native Roots
            </h3>
            <p className="text-sm text-[#6E6058] leading-relaxed">
              Dedicated fields for Rashi, Nakshatra, Gotra, Manglik status, Native Place
              (मूळ गाव), and Maharashtra districts from Sindhudurg to Gondia.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#E8DFD1] p-6">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4">
              <Database className="w-5 h-5" />
            </div>
            <h3 className="font-display text-xl font-bold mb-2">
              Neon PostgreSQL &amp; Privacy
            </h3>
            <p className="text-sm text-[#6E6058] leading-relaxed">
              Backed by serverless Neon PostgreSQL. Contact numbers remain strictly hidden
              until both families mutually accept an interest request.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
