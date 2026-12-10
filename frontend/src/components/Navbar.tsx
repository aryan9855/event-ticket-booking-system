import { Link, useLocation } from 'react-router-dom';
import { LogOut, ShieldCheck, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();

  const navLinkClass = (path: string) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
      location.pathname === path
        ? 'bg-indigo-50 text-indigo-700'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to="/" className="flex items-center gap-2 text-indigo-600">
          <Ticket className="h-6 w-6" aria-hidden="true" />
          <span className="text-lg font-bold tracking-tight text-slate-900">StagePass</span>
        </Link>

        {user ? (
          <nav aria-label="Main navigation" className="flex items-center gap-2 sm:gap-3">
            <Link to="/" className={navLinkClass('/')}>
              Events
            </Link>
            <Link to="/bookings" className={navLinkClass('/bookings')}>
              My Bookings
            </Link>
            {user.role === 'ADMIN' && (
              <Link to="/admin" className={navLinkClass('/admin')}>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Admin
                </span>
              </Link>
            )}
            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200">
              <span className="text-xs font-medium text-slate-500">{user.name}</span>
              <button
                type="button"
                onClick={logout}
                aria-label="Sign out"
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign out
              </button>
            </div>
            <button
              type="button"
              onClick={logout}
              aria-label="Sign out mobile"
              className="sm:hidden rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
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
              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Register
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
