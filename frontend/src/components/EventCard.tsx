import { Calendar, MapPin, Users } from 'lucide-react';
import type { EventCategory, EventItem } from '../types';
import { formatDateTime, formatPaise } from '../utils/format';

const CATEGORY_STYLES: Record<EventCategory, string> = {
  CONCERT: 'bg-purple-50 text-purple-700 border-purple-200',
  CONFERENCE: 'bg-sky-50 text-sky-700 border-sky-200',
  SPORTS: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  THEATRE: 'bg-amber-50 text-amber-700 border-amber-200',
  OTHER: 'bg-slate-100 text-slate-700 border-slate-200',
};

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const hasStarted = new Date(event.dateTime).getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const disabled = hasStarted || isSoldOut;

  const buttonLabel = hasStarted ? 'Started' : isSoldOut ? 'Sold Out' : 'Book';

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${CATEGORY_STYLES[event.category]}`}
          >
            {event.category}
          </span>
          <span className="font-mono text-xs text-slate-400">{event.eventCode}</span>
        </div>

        <h2 className="text-lg font-bold text-slate-900 mb-2">{event.name}</h2>

        <dl className="space-y-1.5 text-sm text-slate-600 mb-5">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
            <dd>{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
            <dd>{formatDateTime(event.dateTime)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
            <dd className="tabular-nums">{event.seatsAvailable} seats left</dd>
          </div>
        </dl>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-slate-100">
        <div>
          <span className="block text-xs text-slate-400">Ticket price</span>
          <span className="text-lg font-bold text-slate-900 tabular-nums">
            {formatPaise(event.ticketPricePaise)}
          </span>
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onBook(event)}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
        >
          {buttonLabel}
        </button>
      </div>
    </article>
  );
}
