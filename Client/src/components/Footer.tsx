import { HeartHandshake, ShieldCheck, Database, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-[#231417] text-[#EDE4DC] mt-16 border-t border-[#3E2429]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-9 h-9 rounded-lg paithani-gradient flex items-center justify-center text-white">
                <HeartHandshake className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-white">
                  Mangalashtak Maharashtra Matrimony
                </h3>
                <p className="font-marathi text-xs text-amber-300">
                  मंगलाष्टक — महाराष्ट्रातील विश्वासार्ह विवाह मंच
                </p>
              </div>
            </div>
            <p className="text-sm text-[#CBBDB3] max-w-md leading-relaxed">
              Dedicated to uniting Maharashtrian brides, grooms, and families across Pune,
              Mumbai, Nashik, Nagpur, Kolhapur, Konkan, and Marathwada with respect for
              tradition, horoscope matching, and privacy.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              Explore
            </h4>
            <ul className="space-y-2 text-sm text-[#CBBDB3]">
              <li>
                <Link to="/matches?gender=Bride" className="hover:text-amber-300 transition">
                  Maharashtrian Brides
                </Link>
              </li>
              <li>
                <Link to="/matches?gender=Groom" className="hover:text-amber-300 transition">
                  Maharashtrian Grooms
                </Link>
              </li>
              <li>
                <Link to="/my-profile" className="hover:text-amber-300 transition">
                  Create Biodata
                </Link>
              </li>
              <li>
                <Link to="/connections" className="hover:text-amber-300 transition">
                  Interests & Shortlists
                </Link>
              </li>
              <li>
                <Link to="/membership" className="hover:text-amber-300 transition">
                  Membership Plans
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-amber-300 transition">
                  Admin Console
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              Platform Security
            </h4>
            <ul className="space-y-2.5 text-sm text-[#CBBDB3]">
              <li className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Authenticated via Clerk</span>
              </li>
              <li className="flex items-center gap-2">
                <Database className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Powered by Neon PostgreSQL</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Phone hidden until mutual acceptance</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#3E2429] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#A8968B]">
          <p>© {new Date().getFullYear()} Mangalashtak Matrimony. Built for Maharashtra.</p>
          <p className="font-marathi">शुभमंगल सावधान</p>
        </div>
      </div>
    </footer>
  );
}
