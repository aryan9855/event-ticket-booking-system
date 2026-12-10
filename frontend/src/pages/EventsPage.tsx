import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import { ApiClientError, apiRequest } from '../api/client';
import { BookModal } from '../components/BookModal';
import { EventCard } from '../components/EventCard';
import { useAuth } from '../context/AuthContext';
import type { EventCategory, EventItem } from '../types';

const CATEGORIES: EventCategory[] = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE', 'OTHER'];

export function EventsPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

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

  function handleBooked(eventId: string, tickets: number) {
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === eventId ? { ...ev, seatsAvailable: ev.seatsAvailable - tickets } : ev,
      ),
    );
    setSelectedEvent(null);
    setSuccessMessage(`Booking confirmed for ${tickets} ticket${tickets > 1 ? 's' : ''}!`);
  }

  return (
    <div>
      {/* Atmospheric Hero Banner */}
      <section className="relative overflow-hidden bg-slate-950 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-500/25 via-fuchsia-500/10 to-transparent"
        />
        <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-200 mb-3">
            <Sparkles className="h-3.5 w-3.5 text-fuchsia-300" aria-hidden="true" />
            Instant digital passes · Zero double-booking
          </div>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                Upcoming Events
              </h1>
              <p className="mt-1.5 max-w-xl text-sm text-slate-300">
                Discover concerts, conferences, sports, and theatre near you—and lock in your seats
                in seconds.
              </p>
            </div>
            {!loading && !error && (
              <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs text-slate-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
                <span className="font-semibold text-white tabular-nums">{events.length}</span>{' '}
                upcoming {events.length === 1 ? 'event' : 'events'}
              </div>
            )}
          </div>

          {/* Quick category pills */}
          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Quick category filter">
            <button
              type="button"
              onClick={() => handleQuickCategory('')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                category === ''
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              All Events
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleQuickCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  category === cat
                    ? 'bg-gradient-to-r from-indigo-500 to-fuchsia-500 text-white shadow-sm'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {successMessage && (
          <div
            role="status"
            className="mb-6 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 shadow-sm"
          >
            <span>{successMessage}</span>
            <button
              type="button"
              onClick={() => setSuccessMessage(null)}
              className="text-xs font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <form
          onSubmit={handleSearch}
          aria-label="Search and filter events"
          className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-700">
            <SlidersHorizontal className="h-4 w-4 text-indigo-600" aria-hidden="true" />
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="sm:col-span-2 flex items-end gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 transition-colors"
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
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <p className="text-base font-semibold text-slate-700">No upcoming events found</p>
            <p className="mt-1 text-sm text-slate-500">
              Try adjusting your search filters or check back later.
            </p>
          </div>
        )}

        {!loading && !error && events.length > 0 && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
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
      </div>
    </div>
  );
}
