import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  Bookmark,
  Briefcase,
  GraduationCap,
  Heart,
  Home,
  Lock,
  MapPin,
  Phone,
  Download,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { formatHeight } from '../data/maharashtraConstants';
import {
  fetchProfileById,
  respondToInterest,
  sendInterest,
  toggleShortlist,
} from '../lib/api';
import { useAppAuth } from '../lib/clerkSafe';
import type { Profile } from '../types/matrimony';
import ProfileAvatar from '../components/ProfileAvatar';
import InterestModal from '../components/InterestModal';
import pdfBackground from '../assets/background.jpg';
import pdfFrame from '../assets/frame02.jpg';
import pdfGanesha from '../assets/OIP.webp';

export default function ProfileDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isSignedIn, getToken } = useAppAuth();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetchProfileById(id, isSignedIn ? getToken : null);
      setProfile(res.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load biodata.');
    } finally {
      setLoading(false);
    }
  }, [id, isSignedIn, getToken]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleShortlist() {
    if (!profile) return;
    if (!isSignedIn) {
      navigate('/sign-in');
      return;
    }
    setBusy(true);
    try {
      const res = await toggleShortlist(profile.id, getToken);
      setProfile({ ...profile, is_shortlisted: res.shortlisted });
    } finally {
      setBusy(false);
    }
  }

  async function handleRespond(status: 'accepted' | 'declined') {
    if (!profile?.received_interest) return;
    setBusy(true);
    try {
      await respondToInterest(profile.received_interest.id, status, getToken);
      await load();
    } finally {
      setBusy(false);
    }
  }

  function downloadPdf() {
    if (!profile) return;
    document.title = `${profile.full_name}-Biodata`;
    window.print();
    window.setTimeout(() => {
      document.title = 'Maharashtra Matrimony';
    }, 500);
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="bg-white rounded-2xl border border-[#E8DFD1] p-8 h-80 animate-pulse" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <div className="bg-white rounded-2xl border border-[#E8DFD1] p-8">
          <h2 className="font-display text-2xl font-bold text-[#7A1C24]">
            Biodata Unavailable
          </h2>
          <p className="text-sm text-[#6E6058] mt-2">{error || 'Profile not found.'}</p>
          <Link
            to="/matches"
            className="inline-flex items-center gap-2 mt-5 px-5 py-2.5 rounded-xl text-sm font-semibold text-white paithani-gradient"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Matches
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        to="/matches"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#7A1C24] hover:underline mb-5"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Maharashtra Profiles
      </Link>

      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-[#E8DFD1] shadow-sm overflow-hidden mb-6">
        <div className="h-2.5 paithani-gradient" />
        <div className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <ProfileAvatar
              name={profile.full_name}
              gender={profile.gender}
              avatarUrl={profile.avatar_url}
              size="lg"
            />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-display text-3xl font-bold text-[#1F1A17]">
                  {profile.full_name}
                </h1>
                {profile.is_verified && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <BadgeCheck className="w-3.5 h-3.5" />
                    Verified
                  </span>
                )}
              </div>

              <p className="text-sm font-medium text-[#7A1C24] mt-1">
                {profile.gender} • {profile.age} years • {formatHeight(profile.height_cm)} •{' '}
                {profile.marital_status}
              </p>

              <div className="flex flex-wrap gap-2 mt-3">
                <span className="px-3 py-1 rounded-full text-xs font-medium bg-[#FEF3C7] text-[#92400E]">
                  {profile.religion} • {profile.community}
                  {profile.sub_caste ? ` (${profile.sub_caste})` : ''}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-medium bg-[#FAF6F0] text-[#4B3F39] border border-[#E8DFD1] inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#7A1C24]" />
                  {profile.city}, {profile.district}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={downloadPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-[#7A1C24] text-[#7A1C24] bg-white hover:bg-[#FFF8F0]"
            >
              <Download className="w-4 h-4" />
              Download PDF
            </button>
            {profile.is_mine ? (
              <Link
                to="/my-profile"
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white paithani-gradient"
              >
                Edit My Biodata
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleShortlist}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border transition ${
                    profile.is_shortlisted
                      ? 'bg-[#FEF3C7] border-[#F59E0B] text-[#92400E]'
                      : 'border-[#D9CBB8] text-[#3A2E28] hover:bg-[#FAF6F0]'
                  }`}
                >
                  <Bookmark
                    className="w-4 h-4"
                    fill={profile.is_shortlisted ? 'currentColor' : 'none'}
                  />
                  {profile.is_shortlisted ? 'Shortlisted' : 'Shortlist'}
                </button>

                {profile.received_interest?.status === 'pending' ? (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleRespond('accepted')}
                      className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      Accept Interest
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleRespond('declined')}
                      className="px-4 py-2.5 rounded-xl text-sm font-semibold border border-red-200 text-red-700 hover:bg-red-50"
                    >
                      Decline
                    </button>
                  </>
                ) : profile.is_connected ? (
                  <span className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Connected ✓
                  </span>
                ) : profile.sent_interest?.status === 'pending' ? (
                  <span className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                    Interest Sent (Pending)
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      if (!isSignedIn) {
                        navigate('/sign-in');
                        return;
                      }
                      setShowModal(true);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white paithani-gradient hover:opacity-95 shadow-sm"
                  >
                    <Heart className="w-4 h-4" />
                    Express Interest
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          {profile.bio && (
            <section className="bg-white rounded-2xl border border-[#E8DFD1] p-6">
              <h2 className="font-display text-xl font-bold text-[#7A1C24] mb-3">
                About {profile.full_name}
              </h2>
              <p className="text-sm text-[#3A2E28] leading-relaxed whitespace-pre-line">
                {profile.bio}
              </p>
            </section>
          )}

          <section className="bg-white rounded-2xl border border-[#E8DFD1] p-6">
            <h2 className="font-display text-xl font-bold text-[#7A1C24] mb-4 flex items-center gap-2">
              <GraduationCap className="w-5 h-5" />
              Education &amp; Career
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-[#6E6058] uppercase">Education</dt>
                <dd className="font-medium text-[#1F1A17] mt-0.5">{profile.education}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6E6058] uppercase">College / University</dt>
                <dd className="font-medium text-[#1F1A17] mt-0.5">
                  {profile.college || 'Not specified'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#6E6058] uppercase">Profession</dt>
                <dd className="font-medium text-[#1F1A17] mt-0.5 flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-[#D97706]" />
                  {profile.profession}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#6E6058] uppercase">Organization</dt>
                <dd className="font-medium text-[#1F1A17] mt-0.5">
                  {profile.company || 'Not specified'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#6E6058] uppercase">Annual Income</dt>
                <dd className="font-medium text-[#1F1A17] mt-0.5">
                  {profile.annual_income_lpa ? `₹${profile.annual_income_lpa} Lakhs p.a.` : 'Not specified'}
                </dd>
              </div>
            </dl>
          </section>

          <section className="bg-white rounded-2xl border border-[#E8DFD1] p-6">
            <h2 className="font-display text-xl font-bold text-[#7A1C24] mb-4 flex items-center gap-2">
              <Home className="w-5 h-5" />
              Family Background &amp; Native Place
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-[#6E6058] uppercase">Native Place (मूळ गाव)</dt>
                <dd className="font-medium text-[#1F1A17] mt-0.5">
                  {profile.native_place || profile.district}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#6E6058] uppercase">Family Type</dt>
                <dd className="font-medium text-[#1F1A17] mt-0.5">{profile.family_type}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#6E6058] uppercase">Father&apos;s Occupation</dt>
                <dd className="font-medium text-[#1F1A17] mt-0.5">
                  {profile.father_occupation || 'Not specified'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#6E6058] uppercase">Mother&apos;s Occupation</dt>
                <dd className="font-medium text-[#1F1A17] mt-0.5">
                  {profile.mother_occupation || 'Not specified'}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#6E6058] uppercase">Siblings</dt>
                <dd className="font-medium text-[#1F1A17] mt-0.5">
                  {profile.siblings_summary || 'Not specified'}
                </dd>
              </div>
            </dl>
          </section>

          {profile.partner_expectations && (
            <section className="bg-white rounded-2xl border border-[#E8DFD1] p-6">
              <h2 className="font-display text-xl font-bold text-[#7A1C24] mb-3">
                Partner Expectations
              </h2>
              <p className="text-sm text-[#3A2E28] leading-relaxed whitespace-pre-line">
                {profile.partner_expectations}
              </p>
            </section>
          )}
        </div>

        {/* Right Sidebar: Patrika & Contact */}
        <div className="space-y-6">
          <section className="bg-white rounded-2xl border border-[#E8DFD1] p-6">
            <h2 className="font-display text-lg font-bold text-[#7A1C24] mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#D97706]" />
              Patrika &amp; Cultural Details
            </h2>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#6E6058]">Mother Tongue</dt>
                <dd className="font-medium">{profile.mother_tongue}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6E6058]">Gotra</dt>
                <dd className="font-medium">{profile.gotra || 'Not specified'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6E6058]">Rashi</dt>
                <dd className="font-medium">{profile.rashi || 'Not specified'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6E6058]">Nakshatra</dt>
                <dd className="font-medium">{profile.nakshatra || 'Not specified'}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6E6058]">Manglik</dt>
                <dd className="font-medium">{profile.manglik}</dd>
              </div>
            </dl>
          </section>

          <section className="bg-white rounded-2xl border border-[#E8DFD1] p-6">
            <h2 className="font-display text-lg font-bold text-[#7A1C24] mb-4 flex items-center gap-2">
              <Utensils className="w-4 h-4 text-[#D97706]" />
              Lifestyle
            </h2>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#6E6058]">Diet</dt>
                <dd className="font-medium">{profile.diet}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6E6058]">Smoking</dt>
                <dd className="font-medium">{profile.smoking}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#6E6058]">Drinking</dt>
                <dd className="font-medium">{profile.drinking}</dd>
              </div>
            </dl>
          </section>

          <section className="bg-[#FAF6F0] rounded-2xl border border-[#E8DFD1] p-6">
            <h2 className="font-display text-lg font-bold text-[#7A1C24] mb-2 flex items-center gap-2">
              <Phone className="w-4 h-4" />
              Family Contact
            </h2>
            {profile.is_connected && profile.phone ? (
              <div className="mt-2">
                <p className="text-xs text-emerald-700 font-medium mb-1">
                  Contact unlocked via accepted match
                </p>
                <p className="text-base font-bold text-[#1F1A17]">{profile.phone}</p>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 text-xs text-[#6E6058] mt-2">
                <Lock className="w-4 h-4 text-[#7A1C24] shrink-0 mt-0.5" />
                <p>
                  Phone number is protected and revealed automatically once an interest
                  request is mutually accepted.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>

      <div
        className="print-biodata"
        style={{ borderImage: `url("${pdfFrame}") 14% / 12mm / 0 stretch` }}
      >
        <img className="print-background-image" src={pdfBackground} alt="" aria-hidden="true" />
        <img className="print-god-watermark" src={pdfGanesha} alt="" aria-hidden="true" />
        <div className="print-header">
          <img className="print-ganesha" src={pdfGanesha} alt="Ganesha" />
          <div className="print-title">
            <h1>Mangalashtak</h1>
            <p>Maharashtra Matrimony Biodata</p>
            <h2>{profile.full_name} ({profile.gender})</h2>
          </div>
          <div className="print-profile-photo">
            {profile.avatar_url ? (
              <img src={profile.avatar_url} alt={`${profile.full_name} profile`} />
            ) : (
              <span>{profile.full_name.trim().charAt(0).toUpperCase() || 'M'}</span>
            )}
          </div>
        </div>
        <section>
          <h3>Personal Details</h3>
          <dl className="print-grid">
            <div><dt>Age</dt><dd>{profile.age} years</dd></div>
            <div><dt>Date of Birth</dt><dd>{profile.date_of_birth ? String(profile.date_of_birth).slice(0, 10) : 'Not specified'}</dd></div>
            <div><dt>Height</dt><dd>{profile.height_cm ? `${profile.height_cm} cm` : 'Not specified'}</dd></div>
            <div><dt>Marital Status</dt><dd>{profile.marital_status}</dd></div>
            <div><dt>Religion / Community</dt><dd>{profile.religion} / {profile.community}</dd></div>
            <div><dt>Sub-Caste</dt><dd>{profile.sub_caste || 'Not specified'}</dd></div>
            <div><dt>Mother Tongue</dt><dd>{profile.mother_tongue}</dd></div>
            <div><dt>Location</dt><dd>{profile.city}, {profile.district}</dd></div>
            <div><dt>Native Place</dt><dd>{profile.native_place || profile.district}</dd></div>
          </dl>
        </section>
        <section>
          <h3>Patrika &amp; Cultural Details</h3>
          <dl className="print-grid">
            <div><dt>Gotra</dt><dd>{profile.gotra || 'Not specified'}</dd></div>
            <div><dt>Rashi</dt><dd>{profile.rashi || 'Not specified'}</dd></div>
            <div><dt>Nakshatra</dt><dd>{profile.nakshatra || 'Not specified'}</dd></div>
            <div><dt>Manglik</dt><dd>{profile.manglik}</dd></div>
          </dl>
        </section>
        <section>
          <h3>Education &amp; Career</h3>
          <dl className="print-grid">
            <div><dt>Education</dt><dd>{profile.education}</dd></div>
            <div><dt>College</dt><dd>{profile.college || 'Not specified'}</dd></div>
            <div><dt>Profession</dt><dd>{profile.profession}</dd></div>
            <div><dt>Company</dt><dd>{profile.company || 'Not specified'}</dd></div>
            <div><dt>Annual Income</dt><dd>{profile.annual_income_lpa ? `₹${profile.annual_income_lpa} Lakhs p.a.` : 'Not specified'}</dd></div>
          </dl>
        </section>
        <section>
          <h3>Family &amp; Lifestyle</h3>
          <dl className="print-grid">
            <div><dt>Family Type</dt><dd>{profile.family_type}</dd></div>
            <div><dt>Father&apos;s Occupation</dt><dd>{profile.father_occupation || 'Not specified'}</dd></div>
            <div><dt>Mother&apos;s Occupation</dt><dd>{profile.mother_occupation || 'Not specified'}</dd></div>
            <div><dt>Siblings</dt><dd>{profile.siblings_summary || 'Not specified'}</dd></div>
            <div><dt>Diet</dt><dd>{profile.diet}</dd></div>
            <div><dt>Smoking / Drinking</dt><dd>{profile.smoking} / {profile.drinking}</dd></div>
          </dl>
        </section>
        {profile.bio && <section><h3>About</h3><p>{profile.bio}</p></section>}
        {profile.partner_expectations && <section><h3>Partner Expectations</h3><p>{profile.partner_expectations}</p></section>}
      </div>

      <InterestModal
        profile={showModal ? profile : null}
        onClose={() => setShowModal(false)}
        onSubmit={async (msg) => {
          await sendInterest(profile.clerk_user_id, msg, getToken);
          await load();
        }}
      />
    </div>
  );
}
