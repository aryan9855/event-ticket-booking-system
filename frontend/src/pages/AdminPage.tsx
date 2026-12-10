import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { ApiClientError, apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { EventCategory, EventItem } from '../types';
import { formatDateTime, formatPaise } from '../utils/format';

const CATEGORIES: EventCategory[] = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE', 'OTHER'];

function toLocalDateTimeInput(iso: string): string {
  const date = new Date(iso);
  const offsetMs = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

export function AdminPage() {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Create form state
  const [eventCode, setEventCode] = useState('');
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState<EventCategory>('CONCERT');
  const [dateTime, setDateTime] = useState('');
  const [priceRupees, setPriceRupees] = useState('');
  const [seatsAvailable, setSeatsAvailable] = useState('');

  // Add seats per event
  const [seatInputs, setSeatInputs] = useState<Record<string, string>>({});

  // Edit modal state
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editVenue, setEditVenue] = useState('');
  const [editCategory, setEditCategory] = useState<EventCategory>('CONCERT');
  const [editDateTime, setEditDateTime] = useState('');
  const [editPriceRupees, setEditPriceRupees] = useState('');

  const loadEvents = useCallback(async () => {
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
    void loadEvents();
  }, [loadEvents]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setStatusMsg(null);
    try {
      const data = await apiRequest<{ event: EventItem }>('/events', {
        method: 'POST',
        token,
        body: JSON.stringify({
          eventCode,
          name,
          venue,
          category,
          dateTime: new Date(dateTime).toISOString(),
          ticketPricePaise: Math.round(Number(priceRupees) * 100),
          seatsAvailable: Number(seatsAvailable),
        }),
      });
      setEvents((prev) => [...prev, data.event]);
      setEventCode('');
      setName('');
      setVenue('');
      setDateTime('');
      setPriceRupees('');
      setSeatsAvailable('');
      setStatusMsg(`Created event ${data.event.eventCode}`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to create event');
    }
  }

  async function handleAddSeats(eventId: string) {
    if (!token) return;
    const seats = Number(seatInputs[eventId] || 0);
    setError(null);
    setStatusMsg(null);
    try {
      const data = await apiRequest<{ event: EventItem }>(`/events/${eventId}/add-seats`, {
        method: 'POST',
        token,
        body: JSON.stringify({ seats }),
      });
      setEvents((prev) => prev.map((ev) => (ev.id === eventId ? data.event : ev)));
      setSeatInputs((prev) => ({ ...prev, [eventId]: '' }));
      setStatusMsg(`Added ${seats} seats to ${data.event.name}`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to add seats');
    }
  }

  async function handleDelete(eventId: string) {
    if (!token) return;
    setError(null);
    setStatusMsg(null);
    try {
      await apiRequest<void>(`/events/${eventId}`, {
        method: 'DELETE',
        token,
      });
      setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
      setStatusMsg('Event deleted');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to delete event');
    }
  }

  function startEdit(ev: EventItem) {
    setEditing(ev);
    setEditName(ev.name);
    setEditVenue(ev.venue);
    setEditCategory(ev.category);
    setEditDateTime(toLocalDateTimeInput(ev.dateTime));
    setEditPriceRupees(String(ev.ticketPricePaise / 100));
  }

  async function handleUpdate(e: FormEvent) {
    e.preventDefault();
    if (!token || !editing) return;
    setError(null);
    setStatusMsg(null);
    try {
      const data = await apiRequest<{ event: EventItem }>(`/events/${editing.id}`, {
        method: 'PUT',
        token,
        body: JSON.stringify({
          name: editName,
          venue: editVenue,
          category: editCategory,
          dateTime: new Date(editDateTime).toISOString(),
          ticketPricePaise: Math.round(Number(editPriceRupees) * 100),
        }),
      });
      setEvents((prev) => prev.map((ev) => (ev.id === editing.id ? data.event : ev)));
      setEditing(null);
      setStatusMsg(`Updated ${data.event.name}`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to update event');
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Admin Console</h1>
        <p className="mt-1 text-sm text-slate-500">Create, edit, delete events, and release seats.</p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {statusMsg && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {statusMsg}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
          <Plus className="h-5 w-5 text-indigo-600" aria-hidden="true" />
          Create New Event
        </h2>

        <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="admin-code" className="block text-xs font-medium text-slate-600 mb-1">
              Event Code
            </label>
            <input
              id="admin-code"
              type="text"
              required
              value={eventCode}
              onChange={(e) => setEventCode(e.target.value)}
              placeholder="CONC-2027"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="admin-name" className="block text-xs font-medium text-slate-600 mb-1">
              Event Name
            </label>
            <input
              id="admin-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Summer Music Fest"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="admin-venue" className="block text-xs font-medium text-slate-600 mb-1">
              Venue
            </label>
            <input
              id="admin-venue"
              type="text"
              required
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Mumbai Arena"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="admin-category" className="block text-xs font-medium text-slate-600 mb-1">
              Category
            </label>
            <select
              id="admin-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as EventCategory)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="admin-datetime" className="block text-xs font-medium text-slate-600 mb-1">
              Date &amp; Time
            </label>
            <input
              id="admin-datetime"
              type="datetime-local"
              required
              value={dateTime}
              onChange={(e) => setDateTime(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="admin-price" className="block text-xs font-medium text-slate-600 mb-1">
                Ticket Price (₹)
              </label>
              <input
                id="admin-price"
                type="number"
                min={0}
                step="0.01"
                required
                value={priceRupees}
                onChange={(e) => setPriceRupees(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="admin-seats" className="block text-xs font-medium text-slate-600 mb-1">
                Initial Seats
              </label>
              <input
                id="admin-seats"
                type="number"
                min={0}
                required
                value={seatsAvailable}
                onChange={(e) => setSeatsAvailable(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Create Event
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Manage Upcoming Events</h2>

        {loading ? (
          <p className="text-sm text-slate-500">Loading events...</p>
        ) : events.length === 0 ? (
          <p className="text-sm text-slate-500">No upcoming events to manage.</p>
        ) : (
          <div className="divide-y divide-slate-200">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-col gap-4 py-4 lg:flex-row lg:items-center lg:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-400">{ev.eventCode}</span>
                    <span className="text-xs font-semibold text-indigo-600">{ev.category}</span>
                  </div>
                  <h3 className="font-bold text-slate-900">{ev.name}</h3>
                  <p className="text-xs text-slate-500">
                    {ev.venue} · {formatDateTime(ev.dateTime)} · {formatPaise(ev.ticketPricePaise)}{' '}
                    · <span className="font-semibold">{ev.seatsAvailable} seats</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      aria-label={`Add seats for ${ev.name}`}
                      placeholder="+ seats"
                      value={seatInputs[ev.id] ?? ''}
                      onChange={(e) =>
                        setSeatInputs((prev) => ({ ...prev, [ev.id]: e.target.value }))
                      }
                      className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => void handleAddSeats(ev.id)}
                      className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      Add Seats
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => startEdit(ev)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDelete(ev.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-event-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 id="edit-event-title" className="text-lg font-bold text-slate-900 mb-4">
              Edit Event ({editing.eventCode})
            </h2>
            <form onSubmit={handleUpdate} className="space-y-3">
              <div>
                <label htmlFor="edit-name" className="block text-xs font-medium text-slate-600 mb-1">
                  Name
                </label>
                <input
                  id="edit-name"
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="edit-venue" className="block text-xs font-medium text-slate-600 mb-1">
                  Venue
                </label>
                <input
                  id="edit-venue"
                  type="text"
                  required
                  value={editVenue}
                  onChange={(e) => setEditVenue(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="edit-category"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Category
                </label>
                <select
                  id="edit-category"
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value as EventCategory)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="edit-dt" className="block text-xs font-medium text-slate-600 mb-1">
                  Date &amp; Time
                </label>
                <input
                  id="edit-dt"
                  type="datetime-local"
                  required
                  value={editDateTime}
                  onChange={(e) => setEditDateTime(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="edit-price" className="block text-xs font-medium text-slate-600 mb-1">
                  Ticket Price (₹)
                </label>
                <input
                  id="edit-price"
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={editPriceRupees}
                  onChange={(e) => setEditPriceRupees(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
