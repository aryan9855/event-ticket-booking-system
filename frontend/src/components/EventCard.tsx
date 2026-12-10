import { Calendar, MapPin, Users } from 'lucide-react';
import type { EventCategory, EventItem } from '../types';
import { formatDateTime, formatPaise } from '../utils/format';

const CATEGORY_STYLES: Record<EventCategory, string> = {
  CONCERT: 'bg-emerald-50 text-[#0D6E4E] border-emerald-200',
  CONFERENCE: 'bg-sky-50 text-sky-700 border-sky-200',
  SPORTS: 'bg-amber-50 text-amber-700 border-amber-200',
  THEATRE: 'bg-slate-100 text-slate-700 border-slate-200',
  OTHER: 'bg-slate-100 text-slate-600 border-slate-200',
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

  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${CATEGORY_STYLES[event.category]}`}
          >
            {event.category}
          </span>
          <span className="font-mono text-xs text-slate-400">{event.eventCode}</span>
        </div>

        <h2 className="mb-3 text-base font-bold text-slate-900">{event.name}</h2>

        <dl className="space-y-1.5 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <dd className="truncate">{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <dd>{formatDateTime(event.dateTime)}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              <dd className="tabular-nums">{event.seatsAvailable} seats left</dd>
            </div>
            {isLowSeats && (
              <span className="rounded bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                Low seats
              </span>
            )}
          </div>
        </dl>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <div>
          <span className="block text-[11px] font-medium uppercase tracking-wide text-slate-400">
            Ticket price
          </span>
          <span className="text-lg font-bold text-slate-900 tabular-nums">
            {formatPaise(event.ticketPricePaise)}
          </span>
        </div>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onBook(event)}
          className="rounded-lg bg-[#0D6E4E] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0A5A40] focus:outline-none focus:ring-2 focus:ring-[#0D6E4E] focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
        >
          {buttonLabel}
        </button>
      </div>
    </article>
  );
}
