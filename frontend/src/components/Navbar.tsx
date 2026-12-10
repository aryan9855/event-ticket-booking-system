import { Link, useLocation } from 'react-router-dom';
import { LogOut, ShieldCheck, Sparkles, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();

  const navLinkClass = (path: string) =>
    `px-3.5 py-1.5 rounded-full text-sm font-medium transition-all ${
      location.pathname === path
        ? 'bg-white/15 text-white shadow-sm ring-1 ring-white/20'
        : 'text-slate-300 hover:text-white hover:bg-white/10'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/95 text-white backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link to="/" className="group flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 shadow-md shadow-indigo-500/25 transition-transform group-hover:scale-105">
            <Ticket className="h-5 w-5 text-white" aria-hidden="true" />
          </span>
          <div className="flex flex-col">
            <span className="text-lg font-bold tracking-tight text-white leading-none">
              StagePass
            </span>
            <span className="text-[10px] font-medium uppercase tracking-widest text-indigo-300/80">
              Live Access
            </span>
          </div>
        </Link>

        {user ? (
          <nav aria-label="Main navigation" className="flex items-center gap-1.5 sm:gap-2.5">
            <Link to="/" className={navLinkClass('/')}>
              Events
            </Link>
            <Link to="/bookings" className={navLinkClass('/bookings')}>
              My Bookings
            </Link>
            {user.role === 'ADMIN' && (
              <Link to="/admin" className={navLinkClass('/admin')}>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-fuchsia-300" aria-hidden="true" />
                  Admin
                </span>
              </Link>
            )}
            <div className="hidden sm:flex items-center gap-2.5 pl-3 ml-1 border-l border-slate-800">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-300 ring-1 ring-slate-800">
                <Sparkles className="h-3 w-3 text-indigo-400" aria-hidden="true" />
                {user.name}
              </span>
              <button
                type="button"
                onClick={logout}
                aria-label="Sign out"
                className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign out
              </button>
            </div>
            <button
              type="button"
              onClick={logout}
              aria-label="Sign out mobile"
              className="sm:hidden rounded-full p-2 text-slate-300 hover:bg-white/10"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </nav>
        ) : (
          <nav aria-label="Auth navigation" className="flex items-center gap-2">
            <Link to="/login" className={navLinkClass('/login')}>
              Sign In
            </Link>
            <Link
              to="/register"
              className="rounded-full bg-gradient-to-r from-indigo-500 to-fuchsia-500 px-4 py-1.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 hover:opacity-95 transition-opacity"
            >
              Register
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
