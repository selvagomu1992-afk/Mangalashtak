import { Link, NavLink } from 'react-router-dom';
import { Crown, HeartHandshake, LogOut, Menu, Search, ShieldCheck, UserCheck, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchAdminMe } from '../lib/api';
import { SafeUserButton, useAppAuth } from '../lib/clerkSafe';

export default function Navbar() {
  const { isSignedIn, getToken, signOut } = useAppAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!isSignedIn) {
      setIsAdmin(false);
      return;
    }
    fetchAdminMe(getToken)
      .then((res) => setIsAdmin(Boolean(res.isAdmin)))
      .catch(() => setIsAdmin(false));
  }, [isSignedIn, getToken]);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#7A1C24]/10 text-[#7A1C24]'
        : 'text-[#4B3F39] hover:text-[#7A1C24] hover:bg-[#7A1C24]/5'
    }`;

  async function handleLogout() {
    setMobileOpen(false);
    await signOut();
  }

  return (
    <header className="sticky top-0 z-40 bg-[#FDFBF7]/95 backdrop-blur-md border-b border-[#E8DFD1]">
      <div className="h-1 gold-border-pattern w-full" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl paithani-gradient flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-xl font-bold text-[#7A1C24] tracking-tight">
                  Mangalashtak
                </span>
                <span className="hidden sm:inline font-marathi text-xs font-medium text-[#B45309]">
                  मंगलाष्टक
                </span>
              </div>
              <p className="text-[11px] text-[#6E6058] -mt-0.5">
                Maharashtra Matrimony
              </p>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            <NavLink to="/matches" className={navLinkClass}>
              <Search className="w-4 h-4" />
              Browse Matches
            </NavLink>
            <NavLink to="/connections" className={navLinkClass}>
              <Users className="w-4 h-4" />
              Interests & Shortlist
            </NavLink>
            <NavLink to="/my-profile" className={navLinkClass}>
              <UserCheck className="w-4 h-4" />
              My Biodata
            </NavLink>
            <NavLink to="/membership" className={navLinkClass}>
              <Crown className="w-4 h-4 text-[#D97706]" />
              Membership
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                <ShieldCheck className="w-4 h-4 text-[#7A1C24]" />
                Admin
              </NavLink>
            )}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {isSignedIn ? (
              <div className="flex items-center gap-3">
                <Link
                  to="/my-profile"
                  className="text-xs font-semibold px-3 py-1.5 rounded-full bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/30 hover:bg-[#FDE68A] transition"
                >
                  Edit Biodata
                </Link>
                <SafeUserButton />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-[#7A1C24] border border-[#7A1C24]/25 hover:bg-[#7A1C24]/5 transition"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            ) : (
              <>
                <Link
                  to="/sign-in"
                  className="px-4 py-2 text-sm font-medium text-[#7A1C24] hover:bg-[#7A1C24]/5 rounded-lg transition"
                >
                  Sign In
                </Link>
                <Link
                  to="/sign-up"
                  className="px-4 py-2 text-sm font-semibold text-white rounded-lg paithani-gradient shadow-sm hover:opacity-95 transition"
                >
                  Register Free
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-[#4B3F39] hover:bg-[#7A1C24]/5"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#E8DFD1] bg-[#FDFBF7] px-4 py-3 space-y-2">
          <NavLink
            to="/matches"
            onClick={() => setMobileOpen(false)}
            className={navLinkClass}
          >
            <Search className="w-4 h-4" />
            Browse Matches
          </NavLink>
          <NavLink
            to="/connections"
            onClick={() => setMobileOpen(false)}
            className={navLinkClass}
          >
            <Users className="w-4 h-4" />
            Interests & Shortlist
          </NavLink>
          <NavLink
            to="/my-profile"
            onClick={() => setMobileOpen(false)}
            className={navLinkClass}
          >
            <UserCheck className="w-4 h-4" />
            My Biodata
          </NavLink>
          <NavLink
            to="/membership"
            onClick={() => setMobileOpen(false)}
            className={navLinkClass}
          >
            <Crown className="w-4 h-4 text-[#D97706]" />
            Membership
          </NavLink>
          {isAdmin && (
            <NavLink
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass}
            >
              <ShieldCheck className="w-4 h-4 text-[#7A1C24]" />
              Admin
            </NavLink>
          )}

          <div className="pt-2 border-t border-[#E8DFD1] flex items-center justify-between">
            {isSignedIn ? (
              <div className="flex items-center gap-3">
                <SafeUserButton />
                <span className="text-sm text-[#4B3F39]">Signed in with Clerk</span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-[#7A1C24] border border-[#7A1C24]/25"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 w-full">
                <Link
                  to="/sign-in"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-3 py-2 text-sm font-medium text-[#7A1C24] border border-[#7A1C24]/30 rounded-lg"
                >
                  Sign In
                </Link>
                <Link
                  to="/sign-up"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-3 py-2 text-sm font-semibold text-white rounded-lg paithani-gradient"
                >
                  Register Free
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
