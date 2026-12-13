import { useEffect, useState } from 'react';
import { CheckCircle2, Download, Save, UserCheck } from 'lucide-react';
import {
  DIET_OPTIONS,
  MAHARASHTRA_COMMUNITIES,
  MAHARASHTRA_DISTRICTS,
  MANGLIK_OPTIONS,
  MARITAL_STATUSES,
  RASHIS,
  RELIGION_OPTIONS,
} from '../data/maharashtraConstants';
import { fetchMyProfile, saveMyProfile } from '../lib/api';
import { useAppAuth } from '../lib/clerkSafe';
import ClerkAuthNotice from '../components/ClerkAuthNotice';
import pdfBackground from '../assets/background.jpg';
import pdfFrame from '../assets/frame02.jpg';
import pdfGanesha from '../assets/OIP.webp';

interface ProfileFormState {
  full_name: string;
  gender: 'Bride' | 'Groom';
  date_of_birth: string;
  height_cm: string;
  marital_status: string;
  mother_tongue: string;
  religion: string;
  community: string;
  sub_caste: string;
  gotra: string;
  rashi: string;
  nakshatra: string;
  manglik: string;
  district: string;
  city: string;
  native_place: string;
  residing_country: string;
  education: string;
  college: string;
  profession: string;
  company: string;
  annual_income_lpa: string;
  diet: string;
  smoking: string;
  drinking: string;
  family_type: string;
  father_occupation: string;
  mother_occupation: string;
  siblings_summary: string;
  bio: string;
  partner_expectations: string;
  avatar_url: string;
  phone: string;
  is_active: boolean;
}

const INITIAL_FORM: ProfileFormState = {
  full_name: '',
  gender: 'Groom',
  date_of_birth: '1997-01-15',
  height_cm: '172',
  marital_status: 'Never Married',
  mother_tongue: 'Marathi',
  religion: 'Hindu',
  community: 'Maratha',
  sub_caste: '',
  gotra: '',
  rashi: 'Simha',
  nakshatra: '',
  manglik: 'No',
  district: 'Pune',
  city: '',
  native_place: '',
  residing_country: 'India',
  education: '',
  college: '',
  profession: '',
  company: '',
  annual_income_lpa: '',
  diet: 'Vegetarian',
  smoking: 'No',
  drinking: 'No',
  family_type: 'Nuclear',
  father_occupation: '',
  mother_occupation: '',
  siblings_summary: '',
  bio: '',
  partner_expectations: '',
  avatar_url: '',
  phone: '',
  is_active: true,
};

export default function MyProfilePage() {
  const { isLoaded, isSignedIn, userFullName, getToken } = useAppAuth();
  const [form, setForm] = useState<ProfileFormState>(INITIAL_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasExisting, setHasExisting] = useState(false);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      setLoading(false);
      return;
    }

    setLoading(true);
    fetchMyProfile(getToken)
      .then(({ profile }) => {
        if (profile) {
          setHasExisting(true);
          setForm({
            full_name: profile.full_name || '',
            gender: profile.gender || 'Groom',
            date_of_birth: profile.date_of_birth
              ? String(profile.date_of_birth).slice(0, 10)
              : '1997-01-15',
            height_cm: profile.height_cm ? String(profile.height_cm) : '',
            marital_status: profile.marital_status || 'Never Married',
            mother_tongue: profile.mother_tongue || 'Marathi',
            religion: profile.religion || 'Hindu',
            community: profile.community || 'Maratha',
            sub_caste: profile.sub_caste || '',
            gotra: profile.gotra || '',
            rashi: profile.rashi || '',
            nakshatra: profile.nakshatra || '',
            manglik: profile.manglik || 'No',
            district: profile.district || 'Pune',
            city: profile.city || '',
            native_place: profile.native_place || '',
            residing_country: profile.residing_country || 'India',
            education: profile.education || '',
            college: profile.college || '',
            profession: profile.profession || '',
            company: profile.company || '',
            annual_income_lpa:
              profile.annual_income_lpa !== null && profile.annual_income_lpa !== undefined
                ? String(profile.annual_income_lpa)
                : '',
            diet: profile.diet || 'Vegetarian',
            smoking: profile.smoking || 'No',
            drinking: profile.drinking || 'No',
            family_type: profile.family_type || 'Nuclear',
            father_occupation: profile.father_occupation || '',
            mother_occupation: profile.mother_occupation || '',
            siblings_summary: profile.siblings_summary || '',
            bio: profile.bio || '',
            partner_expectations: profile.partner_expectations || '',
            avatar_url: profile.avatar_url || '',
            phone: profile.phone || '',
            is_active: profile.is_active ?? true,
          });
        } else if (userFullName) {
          setForm((prev) => ({ ...prev, full_name: prev.full_name || userFullName }));
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to load your profile.');
      })
      .finally(() => setLoading(false));
  }, [isLoaded, isSignedIn, userFullName, getToken]);

  if (!isLoaded || loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10">
        <div className="bg-white rounded-2xl border border-[#E8DFD1] p-8 h-96 animate-pulse" />
      </div>
    );
  }

  if (!isSignedIn) {
    return <ClerkAuthNotice title="Sign in to Create Your Marathi Biodata" />;
  }

  function updateField<K extends keyof ProfileFormState>(key: K, value: ProfileFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedBanner(false);
    try {
      await saveMyProfile({ ...form }, getToken);
      setHasExisting(true);
      setSavedBanner(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save biodata.');
    } finally {
      setSaving(false);
    }
  }

  function downloadPdf() {
    document.title = `${form.full_name || 'My'}-Biodata`;
    window.print();
    window.setTimeout(() => {
      document.title = 'Maharashtra Matrimony';
    }, 500);
  }

  const inputClass =
    'w-full rounded-xl border border-[#D9CBB8] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#7A1C24]/25 focus:border-[#7A1C24]';
  const labelClass = 'block text-xs font-semibold text-[#5C4D44] mb-1';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#B45309]">
              <UserCheck className="w-4 h-4" />
              {hasExisting ? 'Update Biodata' : 'Create Biodata'}
            </div>
            <h1 className="font-display text-3xl font-bold text-[#1F1A17] mt-1">
              My Maharashtra Matrimony Biodata
            </h1>
            <p className="text-sm text-[#6E6058] mt-1">
              Stored securely in Neon PostgreSQL and linked to your Clerk account.
            </p>
          </div>
          <button
            type="button"
            onClick={downloadPdf}
            className="self-start inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold border border-[#7A1C24] text-[#7A1C24] bg-white hover:bg-[#FFF8F0]"
          >
            <Download className="w-4 h-4" />
            Download PDF
          </button>
        </div>
      </div>

      {savedBanner && (
        <div className="mb-6 rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-4 flex items-center gap-3 text-emerald-900 text-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>Your biodata has been saved and is visible to verified members!</span>
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-2xl bg-red-50 border border-red-200 px-5 py-4 text-red-800 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic & Cultural Details */}
        <section className="bg-white rounded-2xl border border-[#E8DFD1] p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#7A1C24] border-b border-[#F1E9DC] pb-2">
            1. Personal &amp; Patrika Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Full Name *</label>
              <input
                required
                type="text"
                value={form.full_name}
                onChange={(e) => updateField('full_name', e.target.value)}
                placeholder="e.g. Aditya Kulkarni"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Profile For *</label>
              <select
                value={form.gender}
                onChange={(e) => updateField('gender', e.target.value as 'Bride' | 'Groom')}
                className={inputClass}
              >
                <option value="Groom">Groom (वर)</option>
                <option value="Bride">Bride (वधू)</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Date of Birth *</label>
              <input
                required
                type="date"
                value={form.date_of_birth}
                onChange={(e) => updateField('date_of_birth', e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Height (cm)</label>
              <input
                type="number"
                min={130}
                max={220}
                value={form.height_cm}
                onChange={(e) => updateField('height_cm', e.target.value)}
                placeholder="e.g. 172"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Marital Status</label>
              <select
                value={form.marital_status}
                onChange={(e) => updateField('marital_status', e.target.value)}
                className={inputClass}
              >
                {MARITAL_STATUSES.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Religion</label>
              <select
                value={form.religion}
                onChange={(e) => updateField('religion', e.target.value)}
                className={inputClass}
              >
                {RELIGION_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Community *</label>
              <select
                value={form.community}
                onChange={(e) => updateField('community', e.target.value)}
                className={inputClass}
              >
                {MAHARASHTRA_COMMUNITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Sub-Caste (Optional)</label>
              <input
                type="text"
                value={form.sub_caste}
                onChange={(e) => updateField('sub_caste', e.target.value)}
                placeholder="e.g. 96 Kuli / Rigvedi"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Gotra</label>
              <input
                type="text"
                value={form.gotra}
                onChange={(e) => updateField('gotra', e.target.value)}
                placeholder="e.g. Kashyap / Bharadwaj"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Rashi (राशी)</label>
              <select
                value={form.rashi}
                onChange={(e) => updateField('rashi', e.target.value)}
                className={inputClass}
              >
                <option value="">Select Rashi</option>
                {RASHIS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Nakshatra (नक्षत्र)</label>
              <input
                type="text"
                value={form.nakshatra}
                onChange={(e) => updateField('nakshatra', e.target.value)}
                placeholder="e.g. Rohini / Swati"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Manglik</label>
              <select
                value={form.manglik}
                onChange={(e) => updateField('manglik', e.target.value)}
                className={inputClass}
              >
                {MANGLIK_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Location */}
        <section className="bg-white rounded-2xl border border-[#E8DFD1] p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#7A1C24] border-b border-[#F1E9DC] pb-2">
            2. Maharashtra Location &amp; Native Place
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>District in Maharashtra *</label>
              <select
                value={form.district}
                onChange={(e) => updateField('district', e.target.value)}
                className={inputClass}
              >
                {MAHARASHTRA_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass}>Current City / Area *</label>
              <input
                required
                type="text"
                value={form.city}
                onChange={(e) => updateField('city', e.target.value)}
                placeholder="e.g. Kothrud, Pune or Dadar, Mumbai"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Native Place (मूळ गाव)</label>
              <input
                type="text"
                value={form.native_place}
                onChange={(e) => updateField('native_place', e.target.value)}
                placeholder="e.g. Wai, Satara / Malvan"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Residing Country</label>
              <input
                type="text"
                value={form.residing_country}
                onChange={(e) => updateField('residing_country', e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
        </section>

        {/* Education & Career */}
        <section className="bg-white rounded-2xl border border-[#E8DFD1] p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#7A1C24] border-b border-[#F1E9DC] pb-2">
            3. Education &amp; Career
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Highest Qualification *</label>
              <input
                required
                type="text"
                value={form.education}
                onChange={(e) => updateField('education', e.target.value)}
                placeholder="e.g. B.E. Computer / MBBS / MBA"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>College / University</label>
              <input
                type="text"
                value={form.college}
                onChange={(e) => updateField('college', e.target.value)}
                placeholder="e.g. COEP Pune / VJTI Mumbai"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Profession / Role *</label>
              <input
                required
                type="text"
                value={form.profession}
                onChange={(e) => updateField('profession', e.target.value)}
                placeholder="e.g. Software Architect / Physician"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Company / Practice</label>
              <input
                type="text"
                value={form.company}
                onChange={(e) => updateField('company', e.target.value)}
                placeholder="e.g. Infosys / Tata Motors"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Annual Income (₹ LPA)</label>
              <input
                type="number"
                min={0}
                value={form.annual_income_lpa}
                onChange={(e) => updateField('annual_income_lpa', e.target.value)}
                placeholder="e.g. 18"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Diet</label>
              <select
                value={form.diet}
                onChange={(e) => updateField('diet', e.target.value)}
                className={inputClass}
              >
                {DIET_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Family & Expectations */}
        <section className="bg-white rounded-2xl border border-[#E8DFD1] p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-[#7A1C24] border-b border-[#F1E9DC] pb-2">
            4. Family, Bio &amp; Contact
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelClass}>Family Type</label>
              <select
                value={form.family_type}
                onChange={(e) => updateField('family_type', e.target.value)}
                className={inputClass}
              >
                <option value="Nuclear">Nuclear</option>
                <option value="Joint">Joint</option>
              </select>
            </div>

            <div>
              <label className={labelClass}>Family Contact Number (Private until accepted)</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Father&apos;s Occupation</label>
              <input
                type="text"
                value={form.father_occupation}
                onChange={(e) => updateField('father_occupation', e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Mother&apos;s Occupation</label>
              <input
                type="text"
                value={form.mother_occupation}
                onChange={(e) => updateField('mother_occupation', e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label className={labelClass}>Siblings Summary</label>
              <input
                type="text"
                value={form.siblings_summary}
                onChange={(e) => updateField('siblings_summary', e.target.value)}
                placeholder="e.g. 1 Younger Sister (Architect in Pune)"
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label className={labelClass}>About Yourself</label>
              <textarea
                rows={3}
                value={form.bio}
                onChange={(e) => updateField('bio', e.target.value)}
                placeholder="Share your values, hobbies, interests, and outlook..."
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label className={labelClass}>Partner Expectations</label>
              <textarea
                rows={3}
                value={form.partner_expectations}
                onChange={(e) => updateField('partner_expectations', e.target.value)}
                placeholder="Describe what you and your family are looking for..."
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2 flex items-center gap-2.5 pt-1">
              <input
                id="is_active"
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => updateField('is_active', e.target.checked)}
                className="w-4 h-4 accent-[#7A1C24]"
              />
              <label htmlFor="is_active" className="text-sm text-[#3A2E28]">
                List my profile publicly in Maharashtra Matrimony search
              </label>
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-7 py-3 rounded-xl text-sm font-semibold text-white paithani-gradient shadow-md hover:opacity-95 disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving Biodata...' : 'Save Biodata'}
          </button>
        </div>
      </form>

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
            <h2>{form.full_name || 'Name not provided'} ({form.gender})</h2>
          </div>
          <div className="print-profile-photo">
            {form.avatar_url ? (
              <img src={form.avatar_url} alt={`${form.full_name} profile`} />
            ) : (
              <span>{form.full_name.trim().charAt(0).toUpperCase() || 'M'}</span>
            )}
          </div>
        </div>

        <section>
          <h3>Personal &amp; Patrika Details</h3>
          <dl className="print-grid">
            <div><dt>Date of Birth</dt><dd>{form.date_of_birth || 'Not specified'}</dd></div>
            <div><dt>Height</dt><dd>{form.height_cm ? `${form.height_cm} cm` : 'Not specified'}</dd></div>
            <div><dt>Marital Status</dt><dd>{form.marital_status}</dd></div>
            <div><dt>Mother Tongue</dt><dd>{form.mother_tongue}</dd></div>
            <div><dt>Religion / Community</dt><dd>{form.religion} / {form.community}</dd></div>
            <div><dt>Sub-Caste</dt><dd>{form.sub_caste || 'Not specified'}</dd></div>
            <div><dt>Gotra</dt><dd>{form.gotra || 'Not specified'}</dd></div>
            <div><dt>Rashi / Nakshatra</dt><dd>{form.rashi || 'Not specified'} / {form.nakshatra || 'Not specified'}</dd></div>
            <div><dt>Manglik</dt><dd>{form.manglik}</dd></div>
          </dl>
        </section>

        <section>
          <h3>Location &amp; Education</h3>
          <dl className="print-grid">
            <div><dt>District</dt><dd>{form.district}</dd></div>
            <div><dt>Current City</dt><dd>{form.city || 'Not specified'}</dd></div>
            <div><dt>Native Place</dt><dd>{form.native_place || 'Not specified'}</dd></div>
            <div><dt>Residing Country</dt><dd>{form.residing_country}</dd></div>
            <div><dt>Education</dt><dd>{form.education || 'Not specified'}</dd></div>
            <div><dt>College</dt><dd>{form.college || 'Not specified'}</dd></div>
            <div><dt>Profession</dt><dd>{form.profession || 'Not specified'}</dd></div>
            <div><dt>Company</dt><dd>{form.company || 'Not specified'}</dd></div>
            <div><dt>Annual Income</dt><dd>{form.annual_income_lpa ? `₹${form.annual_income_lpa} Lakhs p.a.` : 'Not specified'}</dd></div>
          </dl>
        </section>

        <section>
          <h3>Family &amp; Lifestyle</h3>
          <dl className="print-grid">
            <div><dt>Family Type</dt><dd>{form.family_type}</dd></div>
            <div><dt>Father&apos;s Occupation</dt><dd>{form.father_occupation || 'Not specified'}</dd></div>
            <div><dt>Mother&apos;s Occupation</dt><dd>{form.mother_occupation || 'Not specified'}</dd></div>
            <div><dt>Siblings</dt><dd>{form.siblings_summary || 'Not specified'}</dd></div>
            <div><dt>Diet</dt><dd>{form.diet}</dd></div>
            <div><dt>Smoking / Drinking</dt><dd>{form.smoking} / {form.drinking}</dd></div>
          </dl>
        </section>

        {form.bio && <section><h3>About</h3><p>{form.bio}</p></section>}
        {form.partner_expectations && <section><h3>Partner Expectations</h3><p>{form.partner_expectations}</p></section>}
      </div>
    </div>
  );
}
