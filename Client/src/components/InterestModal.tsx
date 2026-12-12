import { useState } from 'react';
import { Heart, X } from 'lucide-react';
import type { Profile } from '../types/matrimony';

interface InterestModalProps {
  profile: Profile | null;
  onClose: () => void;
  onSubmit: (message: string) => Promise<void>;
}

export default function InterestModal({
  profile,
  onClose,
  onSubmit,
}: InterestModalProps) {
  const [message, setMessage] = useState(
    'Namaskar! We liked your profile on Mangalashtak and would love to connect and take things forward with our families.'
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!profile) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(message);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send interest.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full border border-[#E8DFD1] shadow-xl overflow-hidden">
        <div className="paithani-gradient px-6 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5" />
            <h3 className="font-display text-lg font-bold">
              Express Interest
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/15"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-sm text-[#4B3F39]">
            Sending a match request to{' '}
            <strong className="text-[#7A1C24]">{profile.full_name}</strong> ({profile.city},{' '}
            {profile.district}). Once accepted, both families can view contact details.
          </p>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#6E6058] mb-1.5">
              Personal Note (Optional)
            </label>
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-[#D9CBB8] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#7A1C24]/30 focus:border-[#7A1C24]"
              placeholder="Write a warm introductory message..."
            />
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium border border-[#E8DFD1] text-[#4B3F39] hover:bg-[#FAF6F0]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl text-sm font-semibold text-white paithani-gradient hover:opacity-95 disabled:opacity-60"
            >
              {submitting ? 'Sending...' : 'Send Interest'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
