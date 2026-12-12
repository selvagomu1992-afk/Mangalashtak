import { Link } from 'react-router-dom';
import { KeyRound, Lock } from 'lucide-react';
import { useAppAuth } from '../lib/clerkSafe';

export default function ClerkAuthNotice({ title = 'Sign in to Continue' }: { title?: string }) {
  const { isClerkConfigured } = useAppAuth();

  if (!isClerkConfigured) {
    return (
      <div className="max-w-xl mx-auto my-12 bg-white rounded-2xl border border-amber-300 p-8 shadow-sm">
        <div className="w-12 h-12 rounded-xl bg-amber-100 text-[#B45309] flex items-center justify-center mb-4">
          <KeyRound className="w-6 h-6" />
        </div>
        <h2 className="font-display text-2xl font-bold text-[#1F1A17]">
          Configure Clerk Authentication
        </h2>
        <p className="text-sm text-[#4B3F39] mt-2 leading-relaxed">
          To enable login, registration, biodata creation, and interest requests, add your
          Clerk keys:
        </p>
        <div className="mt-4 bg-[#FAF6F0] border border-[#E8DFD1] rounded-xl p-4 text-xs font-mono text-[#3A2E28] space-y-1.5">
          <p># Client/.env</p>
          <p>VITE_CLERK_PUBLISHABLE_KEY=pk_test_...</p>
          <p className="pt-2"># Server/.env</p>
          <p>CLERK_PUBLISHABLE_KEY=pk_test_...</p>
          <p>CLERK_SECRET_KEY=sk_test_...</p>
          <p>DATABASE_URL=postgresql://...neon.tech/neondb?sslmode=require</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto my-12 bg-white rounded-2xl border border-[#E8DFD1] p-8 text-center shadow-sm">
      <div className="w-12 h-12 rounded-xl bg-[#7A1C24]/10 text-[#7A1C24] flex items-center justify-center mx-auto mb-4">
        <Lock className="w-6 h-6" />
      </div>
      <h2 className="font-display text-2xl font-bold text-[#1F1A17]">{title}</h2>
      <p className="text-sm text-[#6E6058] mt-2 mb-6">
        Sign in securely with Clerk to manage your Maharashtrian matrimony biodata,
        shortlist profiles, and send interest requests.
      </p>
      <div className="flex items-center justify-center gap-3">
        <Link
          to="/sign-in"
          className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white paithani-gradient"
        >
          Sign In
        </Link>
        <Link
          to="/sign-up"
          className="px-5 py-2.5 rounded-xl text-sm font-semibold border border-[#D9CBB8] text-[#3A2E28]"
        >
          Create Account
        </Link>
      </div>
    </div>
  );
}
