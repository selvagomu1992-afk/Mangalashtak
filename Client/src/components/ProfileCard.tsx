import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Bookmark,
  Briefcase,
  GraduationCap,
  Heart,
  MapPin,
  Sparkles,
} from 'lucide-react';
import type { Profile } from '../types/matrimony';
import { formatHeight } from '../data/maharashtraConstants';
import ProfileAvatar from './ProfileAvatar';

interface ProfileCardProps {
  profile: Profile;
  onToggleShortlist: (profileId: string) => void;
  onExpressInterest: (profile: Profile) => void;
  busy?: boolean;
}

export default function ProfileCard({
  profile,
  onToggleShortlist,
  onExpressInterest,
  busy = false,
}: ProfileCardProps) {
  const sentStatus = profile.sent_interest?.status;
  const receivedStatus = profile.received_interest?.status;

  return (
    <div className="bg-white rounded-2xl border border-[#E8DFD1] shadow-sm hover:shadow-md transition-all flex flex-col overflow-hidden">
      <div className="h-1.5 w-full bg-gradient-to-r from-[#7A1C24] via-[#D97706] to-[#7A1C24]" />

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <ProfileAvatar
              name={profile.full_name}
              gender={profile.gender}
              avatarUrl={profile.avatar_url}
              size="md"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Link
                  to={`/profiles/${profile.id}`}
                  className="font-display text-lg font-bold text-[#1F1A17] hover:text-[#7A1C24] truncate"
                >
                  {profile.full_name}
                </Link>
                {profile.is_verified && (
                  <span title="Verified Profile">
                    <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  </span>
                )}
              </div>
              <p className="text-xs font-medium text-[#7A1C24] mt-0.5">
                {profile.age} yrs • {formatHeight(profile.height_cm)} • {profile.marital_status}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#FEF3C7] text-[#92400E]">
                  {profile.community}
                </span>
                {profile.rashi && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#F5EFE6] text-[#5C4D44]">
                    <Sparkles className="w-3 h-3 text-[#D97706]" />
                    {profile.rashi}
                  </span>
                )}
              </div>
            </div>
          </div>

          {!profile.is_mine && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onToggleShortlist(profile.id)}
              className={`p-2 rounded-xl border transition shrink-0 ${
                profile.is_shortlisted
                  ? 'bg-[#FEF3C7] border-[#F59E0B] text-[#B45309]'
                  : 'border-[#E8DFD1] text-[#6E6058] hover:border-[#7A1C24]/40 hover:text-[#7A1C24]'
              }`}
              title={profile.is_shortlisted ? 'Remove from Shortlist' : 'Shortlist Profile'}
            >
              <Bookmark
                className="w-4 h-4"
                fill={profile.is_shortlisted ? 'currentColor' : 'none'}
              />
            </button>
          )}
        </div>

        <div className="mt-4 space-y-2 text-sm text-[#4B3F39] flex-1">
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-[#7A1C24] shrink-0 mt-0.5" />
            <span className="line-clamp-1">
              {profile.city}, <strong>{profile.district}</strong>
              {profile.native_place ? ` (Native: ${profile.native_place})` : ''}
            </span>
          </div>
          <div className="flex items-start gap-2">
            <GraduationCap className="w-4 h-4 text-[#7A1C24] shrink-0 mt-0.5" />
            <span className="line-clamp-1">{profile.education}</span>
          </div>
          <div className="flex items-start gap-2">
            <Briefcase className="w-4 h-4 text-[#7A1C24] shrink-0 mt-0.5" />
            <span className="line-clamp-1">
              {profile.profession}
              {profile.annual_income_lpa ? ` • ₹${profile.annual_income_lpa} LPA` : ''}
            </span>
          </div>
          {profile.bio && (
            <p className="text-xs text-[#6E6058] line-clamp-2 pt-1 leading-relaxed">
              {profile.bio}
            </p>
          )}
        </div>

        <div className="mt-5 pt-4 border-t border-[#F1E9DC] flex items-center gap-2.5">
          <Link
            to={`/profiles/${profile.id}`}
            className="flex-1 text-center px-3 py-2 rounded-xl text-sm font-medium border border-[#E8DFD1] text-[#3A2E28] hover:bg-[#FAF6F0] transition"
          >
            View Biodata
          </Link>

          {profile.is_mine ? (
            <Link
              to="/my-profile"
              className="flex-1 text-center px-3 py-2 rounded-xl text-sm font-semibold bg-[#FEF3C7] text-[#92400E]"
            >
              Your Profile
            </Link>
          ) : sentStatus === 'accepted' || receivedStatus === 'accepted' ? (
            <Link
              to={`/profiles/${profile.id}`}
              className="flex-1 text-center px-3 py-2 rounded-xl text-sm font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200"
            >
              Connected ✓
            </Link>
          ) : sentStatus === 'pending' ? (
            <span className="flex-1 text-center px-3 py-2 rounded-xl text-sm font-semibold bg-amber-50 text-amber-800 border border-amber-200">
              Interest Sent
            </span>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => onExpressInterest(profile)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold text-white paithani-gradient hover:opacity-95 transition disabled:opacity-60"
            >
              <Heart className="w-4 h-4" />
              Express Interest
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
