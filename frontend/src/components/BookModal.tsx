import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { ApiClientError, apiRequest } from '../api/client';
import type { BookingItem, EventItem } from '../types';
import { formatDateTime, formatPaise } from '../utils/format';

interface BookModalProps {
  event: EventItem;
  token: string;
  onClose: () => void;
  onBooked: (eventId: string, tickets: number, booking: BookingItem) => void;
}

export function BookModal({ event, token, onClose, onBooked }: BookModalProps) {
  const [ticketsInput, setTicketsInput] = useState('1');
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tickets = Math.max(1, Math.floor(Number(ticketsInput) || 0));

  function handleReview(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setConfirming(true);
  }

  async function handleConfirm() {
    setError(null);
    setSubmitting(true);
    try {
      const data = await apiRequest<{ booking: BookingItem }>(`/events/${event.id}/book`, {
        method: 'POST',
        token,
        body: JSON.stringify({ tickets }),
      });
      onBooked(event.id, tickets, data.booking);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Booking failed');
      setConfirming(false);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 id="book-modal-title" className="text-lg font-bold text-slate-900">
              {confirming ? 'Confirm Your Booking' : 'Book Tickets'}
            </h2>
            <p className="text-sm text-slate-500">{event.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p className="text-xs text-slate-500 mb-4">
          {event.venue} · {formatDateTime(event.dateTime)}
        </p>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        {!confirming ? (
          <form onSubmit={handleReview} className="space-y-4">
            <div>
              <label htmlFor="ticket-qty" className="block text-sm font-medium text-slate-700 mb-1">
                Number of tickets (max {event.seatsAvailable})
              </label>
              <input
                id="ticket-qty"
                type="number"
                min={1}
                max={event.seatsAvailable}
                required
                value={ticketsInput}
                onChange={(e) => setTicketsInput(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums focus:border-[#0D6E4E] focus:outline-none focus:ring-2 focus:ring-[#0D6E4E]/20"
              />
            </div>

            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3 text-sm">
              <span className="text-slate-600">Total amount</span>
              <span className="text-base font-bold text-slate-900 tabular-nums">
                {formatPaise(event.ticketPricePaise * tickets)}
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#0D6E4E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A5A40] transition-colors"
              >
                Review Booking
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-sm text-slate-700">
              <p className="font-semibold text-slate-900">
                Are you sure you want to book {tickets} ticket{tickets > 1 ? 's' : ''}?
              </p>
              <p className="mt-1 text-xs text-slate-600">
                Total payable:{' '}
                <span className="font-bold text-slate-900 tabular-nums">
                  {formatPaise(event.ticketPricePaise * tickets)}
                </span>
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirming(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Back
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleConfirm()}
                className="rounded-lg bg-[#0D6E4E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A5A40] disabled:opacity-60 transition-colors"
              >
                {submitting ? 'Booking...' : 'Confirm Booking'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
