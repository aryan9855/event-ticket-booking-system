import { Calendar, Clock, LayoutGrid, LogOut, ShieldCheck, Ticket } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const PAGE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/bookings': 'My Bookings',
  '/admin': 'Admin Console',
};

function formatIstNow(): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Kolkata',
  }).format(new Date());
}

export function Sidebar() {
  const { user, logout } = useAuth();
  const location = useLocation();

  if (!user) return null;

  const linkClass = (path: string) =>
    `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
      location.pathname === path
        ? 'bg-[#0D6E4E] text-white'
        : 'text-slate-300 hover:bg-white/5 hover:text-white'
    }`;

  return (
    <aside className="flex w-full flex-col justify-between bg-[#1B2023] text-slate-200 md:min-h-screen md:w-64 md:shrink-0">
      <div>
        {/* Brand */}
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
          <span className="h-7 w-1.5 rounded-full bg-[#0D6E4E]" aria-hidden="true" />
          <div>
            <Link to="/" className="block text-base font-bold tracking-tight text-white">
              StagePass
            </Link>
            <span className="block text-xs text-slate-400">Event Booking Portal</span>
          </div>
        </div>

        {/* Navigation */}
        <nav aria-label="Main navigation" className="space-y-1 p-3">
          <Link to="/" className={linkClass('/')}>
            <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
            Events
          </Link>
          <Link to="/bookings" className={linkClass('/bookings')}>
            <Ticket className="h-4 w-4 shrink-0" aria-hidden="true" />
            My Bookings
          </Link>
          {user.role === 'ADMIN' && (
            <Link to="/admin" className={linkClass('/admin')}>
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              Admin Console
            </Link>
          )}
        </nav>
      </div>

      {/* User Footer */}
      <div className="border-t border-white/10 p-4 space-y-3">
        <div>
          <span
            className={`inline-block rounded px-2 py-0.5 text-[11px] font-semibold ${
              user.role === 'ADMIN'
                ? 'bg-amber-500/20 text-amber-300'
                : 'bg-emerald-500/20 text-emerald-300'
            }`}
          >
            {user.role === 'ADMIN' ? 'Administrator' : 'Member'}
          </span>
          <p className="mt-1.5 text-sm font-semibold text-white truncate">{user.name}</p>
          <p className="text-xs text-slate-400 truncate">{user.email}</p>
        </div>

        <button
          type="button"
          onClick={logout}
          aria-label="Sign out"
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Sign out
        </button>
      </div>
    </aside>
  );
}

export function TopBar() {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return null;

  const title = PAGE_TITLES[location.pathname] ?? 'StagePass';

  return (
    <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-8">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
        <Calendar className="h-4 w-4 text-[#0D6E4E] md:hidden" aria-hidden="true" />
        <span>{title}</span>
      </div>
      <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-[#0D6E4E]">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Server IST: {formatIstNow()} IST</span>
      </div>
    </header>
  );
}
