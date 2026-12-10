import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Calendar, CheckCircle2, MapPin, QrCode, Ticket } from 'lucide-react';
import { ApiClientError, apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { BookingItem } from '../types';
import { formatDateTime, formatPaise } from '../utils/format';

export function MyBookingsPage() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<BookingItem | null>(null);
  const [cancelledBooking, setCancelledBooking] = useState<BookingItem | null>(null);

  const fetchBookings = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ bookings: BookingItem[] }>('/bookings/me', { token });
      setBookings(data.bookings);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void fetchBookings();
  }, [fetchBookings]);

  async function handleConfirmCancel() {
    if (!token || !confirmTarget) return;
    const target = confirmTarget;
    setCancellingId(target.id);
    setError(null);
    try {
      const data = await apiRequest<{ booking: BookingItem }>(`/bookings/${target.id}/cancel`, {
        method: 'POST',
        token,
      });
      setBookings((prev) =>
        prev.map((b) =>
          b.id === target.id
            ? { ...b, status: data.booking.status, cancelledAt: data.booking.cancelledAt }
            : b,
        ),
      );
      setConfirmTarget(null);
      setCancelledBooking(target);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to cancel booking');
      setConfirmTarget(null);
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Bookings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Your digital event passes and cancellation controls.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {loading && (
        <div className="py-12 text-center text-sm text-slate-500" role="status">
          Loading your bookings...
        </div>
      )}

      {!loading && bookings.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Ticket className="mx-auto h-9 w-9 text-[#0D6E4E] mb-3" aria-hidden="true" />
          <p className="text-base font-semibold text-slate-700">No passes yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Browse upcoming events to reserve your first tickets.
          </p>
        </div>
      )}

      {!loading && bookings.length > 0 && (
        <ul className="space-y-4">
          {bookings.map((booking) => {
            const isConfirmed = booking.status === 'CONFIRMED';
            const canCancel =
              isConfirmed && new Date(booking.event.dateTime).getTime() > Date.now();

            return (
              <li
                key={booking.id}
                className="relative flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white sm:flex-row"
              >
                {/* Left status stripe */}
                <div
                  className={`h-2 w-full sm:h-auto sm:w-1.5 ${
                    isConfirmed ? 'bg-[#0D6E4E]' : 'bg-rose-500'
                  }`}
                />

                <div className="flex-1 p-6">
                  <div className="mb-2 flex items-center gap-2.5">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        isConfirmed
                          ? 'bg-emerald-50 text-[#0D6E4E] border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {booking.status}
                    </span>
                    <span className="font-mono text-xs text-slate-400">
                      {booking.event.eventCode}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-slate-900">{booking.event.name}</h2>

                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      {booking.event.venue}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      {formatDateTime(booking.event.dateTime)}
                    </span>
                  </div>

                  <p className="mt-3 text-xs text-slate-500">
                    Booked {formatDateTime(booking.bookedAt)}
                  </p>
                </div>

                {/* Right pass stub */}
                <div className="flex items-center justify-between gap-4 border-t border-dashed border-slate-200 bg-slate-50/70 px-6 py-4 sm:w-56 sm:flex-col sm:items-end sm:justify-center sm:border-l sm:border-t-0">
                  <div className="flex items-center gap-2 sm:flex-col sm:items-end">
                    <div className="flex items-center gap-1.5 text-slate-400">
                      <QrCode className="h-5 w-5" aria-hidden="true" />
                      <span className="font-mono text-[11px]">#{booking.id.slice(0, 8)}</span>
                    </div>
                    <div className="text-right">
                      <span className="block text-xs text-slate-500">
                        {booking.tickets} ticket{booking.tickets > 1 ? 's' : ''}
                      </span>
                      <span className="text-lg font-bold text-slate-900 tabular-nums">
                        {formatPaise(booking.totalPricePaise)}
                      </span>
                    </div>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => setConfirmTarget(booking)}
                      className="shrink-0 rounded-lg border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60 transition-colors"
                    >
                      Cancel Booking
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Centered "Are you sure you want to cancel?" dialog */}
      {confirmTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 id="cancel-confirm-title" className="text-lg font-bold text-slate-900">
              Are you sure you want to cancel?
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              This will cancel your {confirmTarget.tickets} ticket
              {confirmTarget.tickets > 1 ? 's' : ''} for{' '}
              <span className="font-semibold text-slate-800">{confirmTarget.event.name}</span> and
              release them back to available seats.
            </p>

            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={cancellingId === confirmTarget.id}
                onClick={() => setConfirmTarget(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={cancellingId === confirmTarget.id}
                onClick={() => void handleConfirmCancel()}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60 transition-colors"
              >
                {cancellingId === confirmTarget.id ? 'Cancelling...' : 'Yes, Cancel Booking'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Centered "Booking Cancelled" confirmation dialog */}
      {cancelledBooking && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-done-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-[#0D6E4E]">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 id="cancel-done-title" className="text-xl font-bold text-slate-900">
              Booking Cancelled
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Your reservation for{' '}
              <span className="font-semibold text-slate-800">{cancelledBooking.event.name}</span>{' '}
              has been cancelled and {cancelledBooking.tickets} seat
              {cancelledBooking.tickets > 1 ? 's' : ''} returned.
            </p>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600 flex justify-between">
              <span>Booking ID</span>
              <span className="font-mono font-semibold text-slate-800">
                #{cancelledBooking.id.slice(0, 8)}
              </span>
            </div>

            <div className="mt-6">
              <button
                type="button"
                onClick={() => setCancelledBooking(null)}
                className="rounded-lg bg-[#0D6E4E] px-6 py-2 text-sm font-semibold text-white hover:bg-[#0A5A40] transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
