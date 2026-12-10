import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { AdminPage } from '../pages/AdminPage';
import { MyBookingsPage } from '../pages/MyBookingsPage';

const futureIso = new Date(Date.now() + 7 * 86400_000).toISOString();
const pastIso = new Date(Date.now() - 3600_000).toISOString();

function seedUser(role: 'USER' | 'ADMIN' = 'USER') {
  localStorage.setItem('stagepass_token', 'test-token');
  localStorage.setItem(
    'stagepass_user',
    JSON.stringify({ id: 'u1', name: 'Test User', email: 'test@example.com', role }),
  );
}

describe('MyBookingsPage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    seedUser('USER');
  });

  it('lists bookings, hides Cancel on cancelled/past bookings, and cancels active booking', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          bookings: [
            {
              id: 'b1',
              userId: 'u1',
              eventId: 'e1',
              tickets: 2,
              totalPricePaise: 100000,
              status: 'CONFIRMED',
              bookedAt: new Date().toISOString(),
              cancelledAt: null,
              event: {
                id: 'e1',
                eventCode: 'UP-1',
                name: 'Upcoming Concert',
                venue: 'Mumbai',
                category: 'CONCERT',
                dateTime: futureIso,
                ticketPricePaise: 50000,
                seatsAvailable: 10,
              },
            },
            {
              id: 'b2',
              userId: 'u1',
              eventId: 'e2',
              tickets: 1,
              totalPricePaise: 20000,
              status: 'CONFIRMED',
              bookedAt: new Date().toISOString(),
              cancelledAt: null,
              event: {
                id: 'e2',
                eventCode: 'PAST-1',
                name: 'Past Show',
                venue: 'Delhi',
                category: 'THEATRE',
                dateTime: pastIso,
                ticketPricePaise: 20000,
                seatsAvailable: 5,
              },
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          booking: {
            id: 'b1',
            status: 'CANCELLED',
            cancelledAt: new Date().toISOString(),
          },
        }),
      });

    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <AuthProvider>
          <MyBookingsPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Upcoming Concert')).toBeInTheDocument();
    expect(screen.getByText('Past Show')).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]!);

    expect(await screen.findByText(/are you sure you want to cancel/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /yes, cancel booking/i }));

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toHaveTextContent(/booking cancelled/i);
    });
    await user.click(screen.getByRole('button', { name: /done/i }));

    await waitFor(() => {
      expect(screen.getByText('CANCELLED')).toBeInTheDocument();
    });
  });
});

describe('AdminPage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    seedUser('ADMIN');
  });

  it('creates an event and adds seats', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          events: [
            {
              id: 'e1',
              eventCode: 'EVT-1',
              name: 'Existing Event',
              venue: 'Main Hall',
              category: 'CONFERENCE',
              dateTime: futureIso,
              ticketPricePaise: 50000,
              seatsAvailable: 20,
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          event: {
            id: 'e2',
            eventCode: 'NEW-1',
            name: 'New Event',
            venue: 'Arena',
            category: 'CONCERT',
            dateTime: futureIso,
            ticketPricePaise: 100000,
            seatsAvailable: 50,
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          event: {
            id: 'e1',
            eventCode: 'EVT-1',
            name: 'Existing Event',
            venue: 'Main Hall',
            category: 'CONFERENCE',
            dateTime: futureIso,
            ticketPricePaise: 50000,
            seatsAvailable: 45,
          },
        }),
      });

    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <AuthProvider>
          <AdminPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Existing Event')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/event code/i), 'NEW-1');
    await user.type(screen.getByLabelText(/event name/i), 'New Event');
    await user.type(screen.getByLabelText(/venue/i), 'Arena');
    await user.type(screen.getByLabelText(/date & time/i), '2027-08-01T18:00');
    await user.type(screen.getByLabelText(/ticket price/i), '1000');
    await user.type(screen.getByLabelText(/initial seats/i), '50');
    await user.click(screen.getByRole('button', { name: /create event/i }));

    expect(await screen.findByText('New Event')).toBeInTheDocument();

    const addSeatsInput = screen.getByLabelText(/add seats for existing event/i);
    await user.clear(addSeatsInput);
    await user.type(addSeatsInput, '25');
    await user.click(screen.getAllByRole('button', { name: /add seats/i })[0]!);

    await waitFor(() => {
      expect(screen.getByText(/45 seats/i)).toBeInTheDocument();
    });
  });

  it('edits and deletes an event', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          events: [
            {
              id: 'e1',
              eventCode: 'EVT-1',
              name: 'Old Event',
              venue: 'Old Venue',
              category: 'CONCERT',
              dateTime: futureIso,
              ticketPricePaise: 50000,
              seatsAvailable: 20,
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          event: {
            id: 'e1',
            eventCode: 'EVT-1',
            name: 'Renamed Event',
            venue: 'Old Venue',
            category: 'CONCERT',
            dateTime: futureIso,
            ticketPricePaise: 50000,
            seatsAvailable: 20,
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 204,
      });

    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <AuthProvider>
          <AdminPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Old Event')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /edit/i }));
    const editName = await screen.findByLabelText(/^name$/i);
    await user.clear(editName);
    await user.type(editName, 'Renamed Event');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    expect(await screen.findByText('Renamed Event')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /delete/i }));
    await waitFor(() => {
      expect(screen.queryByText('Renamed Event')).not.toBeInTheDocument();
    });
  });
});
