import { Calendar, Flame, MapPin, Mic2, Music, Sparkles, Theater, Trophy, Users } from 'lucide-react';
import type { EventCategory, EventItem } from '../types';
import { formatDateTime, formatPaise } from '../utils/format';

const CATEGORY_THEME: Record<
  EventCategory,
  { badge: string; bar: string; icon: typeof Music }
> = {
  CONCERT: {
    badge: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
    bar: 'from-violet-600 via-fuchsia-500 to-pink-500',
    icon: Music,
  },
  CONFERENCE: {
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
    bar: 'from-sky-500 via-indigo-500 to-blue-600',
    icon: Mic2,
  },
  SPORTS: {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    bar: 'from-emerald-500 via-teal-500 to-cyan-500',
    icon: Trophy,
  },
  THEATRE: {
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    bar: 'from-amber-500 via-orange-500 to-rose-500',
    icon: Theater,
  },
  OTHER: {
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    bar: 'from-slate-600 via-slate-500 to-indigo-500',
    icon: Sparkles,
  },
};

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const hasStarted = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const isLowSeats = !isSoldOut && !hasStarted && event.seatsAvailable <= 10;
  const disabled = hasStarted || isSoldOut;

  const buttonLabel = hasStarted ? 'Started' : isSoldOut ? 'Sold Out' : 'Book';
  const theme = CATEGORY_THEME[event.category];
  const CategoryIcon = theme.icon;

  return (
    <article className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-indigo-500/10">
      <div className={`h-2 w-full bg-gradient-to-r ${theme.bar}`} />

      <div className="p-6 pb-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${theme.badge}`}
          >
            <CategoryIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {event.category}
          </span>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-500">
            {event.eventCode}
          </span>
        </div>

        <h2 className="mb-3 text-lg font-bold tracking-tight text-slate-900 group-hover:text-indigo-700 transition-colors">
          {event.name}
        </h2>

        <dl className="space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-indigo-400" aria-hidden="true" />
            <dd className="truncate">{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-indigo-400" aria-hidden="true" />
            <dd>{formatDateTime(event.dateTime)}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 shrink-0 text-indigo-400" aria-hidden="true" />
              <dd className="tabular-nums font-medium text-slate-700">
                {event.seatsAvailable} seats left
              </dd>
            </div>
            {isLowSeats && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">
                <Flame className="h-3 w-3" aria-hidden="true" />
                Filling fast
              </span>
            )}
          </div>
        </dl>
      </div>

      {/* Perforated ticket stub divider */}
      <div className="relative flex items-center px-4">
        <span
          aria-hidden="true"
          className="absolute -left-2.5 h-5 w-5 rounded-full border-r border-slate-200 bg-slate-50"
        />
        <div className="w-full border-t border-dashed border-slate-200" />
        <span
          aria-hidden="true"
          className="absolute -right-2.5 h-5 w-5 rounded-full border-l border-slate-200 bg-slate-50"
        />
      </div>

      <div className="flex items-center justify-between bg-slate-50/60 px-6 py-4">
        <div>
          <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Pass Price
          </span>
          <span className="text-xl font-extrabold text-slate-900 tabular-nums">
            {formatPaise(event.ticketPricePaise)}
          </span>
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onBook(event)}
          className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/20 transition-all hover:from-indigo-700 hover:to-violet-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:from-slate-200 disabled:to-slate-200 disabled:text-slate-500 disabled:shadow-none"
        >
          {buttonLabel}
        </button>
      </div>
    </article>
  );
}
