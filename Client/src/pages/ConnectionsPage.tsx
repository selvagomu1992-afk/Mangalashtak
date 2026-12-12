import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Check, Inbox, Phone, Send, Trash2, X } from 'lucide-react';
import {
  fetchInterests,
  fetchShortlists,
  respondToInterest,
  toggleShortlist,
  withdrawInterest,
} from '../lib/api';
import { useAppAuth } from '../lib/clerkSafe';
import type { InterestWithProfile, Profile } from '../types/matrimony';
import ClerkAuthNotice from '../components/ClerkAuthNotice';
import ProfileAvatar from '../components/ProfileAvatar';

type Tab = 'received' | 'sent' | 'shortlisted';

export default function ConnectionsPage() {
  const { isLoaded, isSignedIn, getToken } = useAppAuth();
  const [tab, setTab] = useState<Tab>('received');
  const [received, setReceived] = useState<InterestWithProfile[]>([]);
  const [sent, setSent] = useState<InterestWithProfile[]>([]);
  const [shortlists, setShortlists] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [intRes, shortRes] = await Promise.all([
        fetchInterests(getToken),
        fetchShortlists(getToken),
      ]);
      setReceived(intRes.received);
      setSent(intRes.sent);
      setShortlists(shortRes.shortlists);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load connections.');
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    if (isLoaded && isSignedIn) {
      loadAll();
    } else if (isLoaded) {
      setLoading(false);
    }
  }, [isLoaded, isSignedIn, loadAll]);

  if (!isLoaded || loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="bg-white rounded-2xl border border-[#E8DFD1] p-8 h-72 animate-pulse" />
      </div>
    );
  }

  if (!isSignedIn) {
    return <ClerkAuthNotice title="Sign in to View Interests & Shortlists" />;
  }

  async function handleRespond(id: string, status: 'accepted' | 'declined') {
    await respondToInterest(id, status, getToken);
    await loadAll();
  }

  async function handleWithdraw(id: string) {
    await withdrawInterest(id, getToken);
    await loadAll();
  }

  async function handleRemoveShortlist(profileId: string) {
    await toggleShortlist(profileId, getToken);
    await loadAll();
  }

  const statusBadge = (status: string) => {
    if (status === 'accepted') {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
    if (status === 'declined') {
      return 'bg-red-50 text-red-700 border-red-200';
    }
    return 'bg-amber-50 text-amber-800 border-amber-200';
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="font-display text-3xl font-bold text-[#1F1A17]">
        Interests &amp; Shortlisted Matches
      </h1>
      <p className="text-sm text-[#6E6058] mt-1 mb-6">
        Manage incoming requests, track sent interests, and review saved profiles.
      </p>

      {error && (
        <div className="mb-6 rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E8DFD1] pb-3 mb-6">
        <button
          type="button"
          onClick={() => setTab('received')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
            tab === 'received'
              ? 'bg-[#7A1C24] text-white'
              : 'bg-white border border-[#E8DFD1] text-[#4B3F39]'
          }`}
        >
          <Inbox className="w-4 h-4" />
          Received ({received.length})
        </button>

        <button
          type="button"
          onClick={() => setTab('sent')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
            tab === 'sent'
              ? 'bg-[#7A1C24] text-white'
              : 'bg-white border border-[#E8DFD1] text-[#4B3F39]'
          }`}
        >
          <Send className="w-4 h-4" />
          Sent ({sent.length})
        </button>

        <button
          type="button"
          onClick={() => setTab('shortlisted')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition ${
            tab === 'shortlisted'
              ? 'bg-[#7A1C24] text-white'
              : 'bg-white border border-[#E8DFD1] text-[#4B3F39]'
          }`}
        >
          <Bookmark className="w-4 h-4" />
          Shortlisted ({shortlists.length})
        </button>
      </div>

      {tab === 'received' && (
        <div className="space-y-4">
          {received.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E8DFD1] p-10 text-center text-sm text-[#6E6058]">
              No incoming interest requests yet. Ensure your biodata is completed and active!
            </div>
          ) : (
            received.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-[#E8DFD1] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <ProfileAvatar
                    name={item.full_name}
                    gender={item.gender}
                    avatarUrl={item.avatar_url}
                    size="md"
                  />
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        to={`/profiles/${item.profile_id}`}
                        className="font-display text-lg font-bold text-[#1F1A17] hover:text-[#7A1C24]"
                      >
                        {item.full_name}
                      </Link>
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border capitalize ${statusBadge(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#6E6058] mt-0.5">
                      {item.age} yrs • {item.community} • {item.city}, {item.district}
                    </p>
                    <p className="text-xs text-[#4B3F39] mt-1">
                      {item.education} • {item.profession}
                    </p>
                    {item.message && (
                      <p className="mt-2 text-xs italic text-[#5C4D44] bg-[#FAF6F0] px-3 py-2 rounded-lg">
                        &ldquo;{item.message}&rdquo;
                      </p>
                    )}
                    {item.status === 'accepted' && item.phone && (
                      <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <Phone className="w-3.5 h-3.5" />
                        Contact: {item.phone}
                      </p>
                    )}
                  </div>
                </div>

                {item.status === 'pending' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleRespond(item.id, 'accepted')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      <Check className="w-4 h-4" />
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRespond(item.id, 'declined')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border border-red-200 text-red-700 hover:bg-red-50"
                    >
                      <X className="w-4 h-4" />
                      Decline
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'sent' && (
        <div className="space-y-4">
          {sent.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E8DFD1] p-10 text-center text-sm text-[#6E6058]">
              You haven&apos;t expressed interest in any profiles yet.{' '}
              <Link to="/matches" className="text-[#7A1C24] font-semibold underline">
                Browse Maharashtra matches
              </Link>
              .
            </div>
          ) : (
            sent.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-[#E8DFD1] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <ProfileAvatar
                    name={item.full_name}
                    gender={item.gender}
                    avatarUrl={item.avatar_url}
                    size="md"
                  />
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Link
                        to={`/profiles/${item.profile_id}`}
                        className="font-display text-lg font-bold text-[#1F1A17] hover:text-[#7A1C24]"
                      >
                        {item.full_name}
                      </Link>
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border capitalize ${statusBadge(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#6E6058] mt-0.5">
                      {item.age} yrs • {item.community} • {item.city}, {item.district}
                    </p>
                    {item.status === 'accepted' && item.phone && (
                      <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <Phone className="w-3.5 h-3.5" />
                        Contact: {item.phone}
                      </p>
                    )}
                  </div>
                </div>

                {item.status === 'pending' && (
                  <button
                    type="button"
                    onClick={() => handleWithdraw(item.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-[#E8DFD1] text-[#6E6058] hover:text-red-700 hover:border-red-200"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Withdraw
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'shortlisted' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {shortlists.length === 0 ? (
            <div className="md:col-span-2 bg-white rounded-2xl border border-[#E8DFD1] p-10 text-center text-sm text-[#6E6058]">
              No shortlisted profiles yet. Bookmark profiles while browsing!
            </div>
          ) : (
            shortlists.map((p) => (
              <div
                key={p.id}
                className="bg-white rounded-2xl border border-[#E8DFD1] p-5 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <ProfileAvatar
                    name={p.full_name}
                    gender={p.gender}
                    avatarUrl={p.avatar_url}
                    size="md"
                  />
                  <div className="min-w-0">
                    <Link
                      to={`/profiles/${p.id}`}
                      className="font-display text-lg font-bold text-[#1F1A17] hover:text-[#7A1C24] truncate block"
                    >
                      {p.full_name}
                    </Link>
                    <p className="text-xs text-[#6E6058] truncate">
                      {p.age} yrs • {p.community} • {p.district}
                    </p>
                    <p className="text-xs text-[#4B3F39] truncate mt-0.5">
                      {p.profession}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveShortlist(p.id)}
                  className="p-2 rounded-xl border border-[#E8DFD1] text-[#6E6058] hover:text-red-700 hover:border-red-200"
                  title="Remove from shortlist"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
