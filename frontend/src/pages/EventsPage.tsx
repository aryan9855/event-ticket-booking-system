import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Search, SlidersHorizontal } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ApiClientError, apiRequest } from '../api/client';
import { BookModal } from '../components/BookModal';
import { EventCard } from '../components/EventCard';
import { useAuth } from '../context/AuthContext';
import type { BookingItem, EventCategory, EventItem } from '../types';
import { formatDateTime, formatPaise } from '../utils/format';

const CATEGORIES: EventCategory[] = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE', 'OTHER'];

export function EventsPage() {
  const { token, user } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<{
    event: EventItem;
    booking: BookingItem;
  } | null>(null);

  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [minPriceRupees, setMinPriceRupees] = useState('');
  const [maxPriceRupees, setMaxPriceRupees] = useState('');

  const fetchAllEvents = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<{ events: EventItem[] }>('/events', { token });
      setEvents(data.events);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void fetchAllEvents();
  }, [fetchAllEvents]);

  async function runSearch(overrideCategory?: string) {
    if (!token) return;
    setLoading(true);
    setError(null);

    const activeCategory = overrideCategory !== undefined ? overrideCategory : category;
    const params = new URLSearchParams();
    if (name.trim()) params.set('name', name.trim());
    if (venue.trim()) params.set('venue', venue.trim());
    if (activeCategory) params.set('category', activeCategory);
    if (dateFrom) params.set('dateFrom', dateFrom);
    if (dateTo) params.set('dateTo', dateTo);
    if (minPriceRupees.trim() !== '') {
      params.set('minPrice', String(Math.round(Number(minPriceRupees) * 100)));
    }
    if (maxPriceRupees.trim() !== '') {
      params.set('maxPrice', String(Math.round(Number(maxPriceRupees) * 100)));
    }

    const query = params.toString();
    const path = query ? `/events/search?${query}` : '/events';

    try {
      const data = await apiRequest<{ events: EventItem[] }>(path, { token });
      setEvents(data.events);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleSearch(e: FormEvent) {
    e.preventDefault();
    await runSearch();
  }

  function handleQuickCategory(cat: string) {
    setCategory(cat);
    void runSearch(cat);
  }

  function handleClear() {
    setName('');
    setVenue('');
    setCategory('');
    setDateFrom('');
    setDateTo('');
    setMinPriceRupees('');
    setMaxPriceRupees('');
    void fetchAllEvents();
  }

  function handleBooked(eventId: string, tickets: number, booking: BookingItem) {
    const bookedEvent = events.find((ev) => ev.id === eventId) ?? selectedEvent;
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === eventId ? { ...ev, seatsAvailable: ev.seatsAvailable - tickets } : ev,
      ),
    );
    setSelectedEvent(null);
    if (bookedEvent) {
      setConfirmedBooking({ event: bookedEvent, booking });
    }
  }

  const totalSeats = events.reduce((sum, ev) => sum + ev.seatsAvailable, 0);
  const soldOutCount = events.filter((ev) => ev.seatsAvailable === 0).length;
  const minPricePaise =
    events.length > 0 ? Math.min(...events.map((ev) => ev.ticketPricePaise)) : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-7 sm:px-8 space-y-6">
      {/* Header row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Upcoming Events Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time seat availability, IST-aware search, and atomic ticket reservations.
          </p>
        </div>
        <Link
          to={user?.role === 'ADMIN' ? '/admin' : '/bookings'}
          className="inline-flex items-center gap-1.5 self-start rounded-lg bg-[#0D6E4E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A5A40] transition-colors"
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          {user?.role === 'ADMIN' ? 'Manage events' : 'Open passes'}
        </Link>
      </div>

      {/* Category pill strip */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <span className="mr-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Categories
        </span>
        <button
          type="button"
          onClick={() => handleQuickCategory('')}
          className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
            category === ''
              ? 'bg-[#0D6E4E] text-white'
              : 'bg-emerald-50 text-[#0D6E4E] hover:bg-emerald-100'
          }`}
        >
          ALL
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => handleQuickCategory(cat)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              category === cat
                ? 'bg-[#0D6E4E] text-white'
                : 'bg-emerald-50 text-[#0D6E4E] hover:bg-emerald-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Executive KPI summary row */}
      <div className="grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="p-4">
          <span className="block text-xs font-medium text-slate-500">Upcoming events</span>
          <span className="mt-1 block text-2xl font-bold text-slate-900 tabular-nums">
            {events.length}
          </span>
          <span className="text-xs text-slate-400">Active schedule</span>
        </div>
        <div className="p-4">
          <span className="block text-xs font-medium text-slate-500">Available seats</span>
          <span className="mt-1 block text-2xl font-bold text-[#0D6E4E] tabular-nums">
            {totalSeats}
          </span>
          <span className="text-xs text-slate-400">Across listed events</span>
        </div>
        <div className="p-4">
          <span className="block text-xs font-medium text-slate-500">Sold out</span>
          <span className="mt-1 block text-2xl font-bold text-amber-600 tabular-nums">
            {soldOutCount}
          </span>
          <span className="text-xs text-slate-400">Zero seats remaining</span>
        </div>
        <div className="p-4">
          <span className="block text-xs font-medium text-slate-500">Starting from</span>
          <span className="mt-1 block text-2xl font-bold text-slate-900 tabular-nums">
            {minPricePaise !== null ? formatPaise(minPricePaise) : '—'}
          </span>
          <span className="text-xs text-slate-400">Lowest pass price</span>
        </div>
      </div>

      {/* Search & Filters */}
      <form
        onSubmit={handleSearch}
        aria-label="Search and filter events"
        className="rounded-xl border border-slate-200 bg-white p-5"
      >
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-700">
          <SlidersHorizontal className="h-4 w-4 text-[#0D6E4E]" aria-hidden="true" />
          <span>Search &amp; Filters</span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="filter-name" className="block text-xs font-medium text-slate-600 mb-1">
              Search name
            </label>
            <input
              id="filter-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rock Night"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0D6E4E] focus:outline-none focus:ring-2 focus:ring-[#0D6E4E]/20"
            />
          </div>

          <div>
            <label htmlFor="filter-venue" className="block text-xs font-medium text-slate-600 mb-1">
              Venue
            </label>
            <input
              id="filter-venue"
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g. Mumbai"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0D6E4E] focus:outline-none focus:ring-2 focus:ring-[#0D6E4E]/20"
            />
          </div>

          <div>
            <label
              htmlFor="filter-category"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Category
            </label>
            <select
              id="filter-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0D6E4E] focus:outline-none focus:ring-2 focus:ring-[#0D6E4E]/20"
            >
              <option value="">All categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="filter-min-price"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Min price (₹)
              </label>
              <input
                id="filter-min-price"
                type="number"
                min={0}
                value={minPriceRupees}
                onChange={(e) => setMinPriceRupees(e.target.value)}
                placeholder="0"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0D6E4E] focus:outline-none focus:ring-2 focus:ring-[#0D6E4E]/20"
              />
            </div>
            <div>
              <label
                htmlFor="filter-max-price"
                className="block text-xs font-medium text-slate-600 mb-1"
              >
                Max price (₹)
              </label>
              <input
                id="filter-max-price"
                type="number"
                min={0}
                value={maxPriceRupees}
                onChange={(e) => setMaxPriceRupees(e.target.value)}
                placeholder="5000"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0D6E4E] focus:outline-none focus:ring-2 focus:ring-[#0D6E4E]/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="filter-date-from"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              From date
            </label>
            <input
              id="filter-date-from"
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0D6E4E] focus:outline-none focus:ring-2 focus:ring-[#0D6E4E]/20"
            />
          </div>

          <div>
            <label
              htmlFor="filter-date-to"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              To date
            </label>
            <input
              id="filter-date-to"
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#0D6E4E] focus:outline-none focus:ring-2 focus:ring-[#0D6E4E]/20"
            />
          </div>

          <div className="sm:col-span-2 flex items-end gap-2">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D6E4E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A5A40] transition-colors"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              Apply Filters
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Clear
            </button>
          </div>
        </div>
      </form>

      {loading && (
        <div className="py-12 text-center text-sm text-slate-500" role="status">
          Loading events...
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-700"
        >
          <p className="mb-3 font-medium">{error}</p>
          <button
            type="button"
            onClick={() => void fetchAllEvents()}
            className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && events.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-base font-semibold text-slate-700">No upcoming events found</p>
          <p className="mt-1 text-sm text-slate-500">
            Try adjusting your search filters or check back later.
          </p>
        </div>
      )}

      {!loading && !error && events.length > 0 && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBook={setSelectedEvent} />
          ))}
        </div>
      )}

      {selectedEvent && token && (
        <BookModal
          event={selectedEvent}
          token={token}
          onClose={() => setSelectedEvent(null)}
          onBooked={handleBooked}
        />
      )}

      {confirmedBooking && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-confirmed-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xl">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-[#0D6E4E]">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 id="booking-confirmed-title" className="text-xl font-bold text-slate-900">
              Booking Confirmed!
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Your seats for <span className="font-semibold text-slate-800">{confirmedBooking.event.name}</span> are locked in.
            </p>

            <div className="mt-5 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Booking ID</span>
                <span className="font-mono font-semibold text-slate-800">
                  #{confirmedBooking.booking.id.slice(0, 8)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Venue</span>
                <span className="font-medium text-slate-800">{confirmedBooking.event.venue}</span>
              </div>
              <div className="flex justify-between">
                <span>Date &amp; Time</span>
                <span className="font-medium text-slate-800">
                  {formatDateTime(confirmedBooking.event.dateTime)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Tickets</span>
                <span className="font-semibold text-slate-800 tabular-nums">
                  {confirmedBooking.booking.tickets}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                <span>Total Paid</span>
                <span className="tabular-nums">
                  {formatPaise(confirmedBooking.booking.totalPricePaise)}
                </span>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-center gap-3">
              <Link
                to="/bookings"
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                View My Bookings
              </Link>
              <button
                type="button"
                onClick={() => setConfirmedBooking(null)}
                className="rounded-lg bg-[#0D6E4E] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0A5A40] transition-colors"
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
