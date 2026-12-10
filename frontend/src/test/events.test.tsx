import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { EventsPage } from '../pages/EventsPage';

function seedAuth() {
  localStorage.setItem('stagepass_token', 'test-token');
  localStorage.setItem(
    'stagepass_user',
    JSON.stringify({ id: 'u1', name: 'Alice', email: 'alice@example.com', role: 'USER' }),
  );
}

const upcomingIso = new Date(Date.now() + 7 * 86400_000).toISOString();
const pastIso = new Date(Date.now() - 3600_000).toISOString();

describe('EventsPage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    seedAuth();
  });

  it('shows loading state then empty state when no events exist', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ events: [] }),
      }),
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <EventsPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText(/loading events/i)).toBeInTheDocument();
    expect(await screen.findByText(/no upcoming events found/i)).toBeInTheDocument();
  });

  it('shows error state when fetch fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({ error: { message: 'Server down' } }),
      }),
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <EventsPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('Server down');
  });

  it('disables Book button when sold out or started, and books tickets with quantity', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          events: [
            {
              id: 'e1',
              eventCode: 'CONC-1',
              name: 'Indie Night',
              venue: 'Mumbai Arena',
              category: 'CONCERT',
              dateTime: upcomingIso,
              ticketPricePaise: 50000,
              seatsAvailable: 10,
            },
            {
              id: 'e2',
              eventCode: 'SOLD-1',
              name: 'Sold Out Show',
              venue: 'Delhi Hall',
              category: 'THEATRE',
              dateTime: upcomingIso,
              ticketPricePaise: 30000,
              seatsAvailable: 0,
            },
            {
              id: 'e3',
              eventCode: 'PAST-1',
              name: 'Started Event',
              venue: 'Pune Club',
              category: 'SPORTS',
              dateTime: pastIso,
              ticketPricePaise: 20000,
              seatsAvailable: 5,
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          booking: {
            id: 'b1',
            tickets: 2,
            totalPricePaise: 100000,
            status: 'CONFIRMED',
          },
        }),
      });

    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <AuthProvider>
          <EventsPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Indie Night')).toBeInTheDocument();

    const bookButtons = screen.getAllByRole('button', { name: /book|sold out|started/i });
    expect(bookButtons[0]).toBeEnabled();
    expect(bookButtons[1]).toBeDisabled();
    expect(bookButtons[2]).toBeDisabled();

    await user.click(bookButtons[0]!);
    const qtyInput = await screen.findByLabelText(/number of tickets/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '2');
    await user.click(screen.getByRole('button', { name: /review booking/i }));
    expect(await screen.findByText(/are you sure you want to book/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      const dialog = screen.getByRole('dialog');
      expect(dialog).toHaveTextContent(/booking confirmed/i);
    });
    expect(screen.getByText(/8 seats left/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /done/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('calls /api/events/search with filters including rupees-to-paise conversion', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ events: [] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ events: [] }),
      });

    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <AuthProvider>
          <EventsPage />
        </AuthProvider>
      </MemoryRouter>,
    );

    await screen.findByText(/no upcoming events found/i);

    await user.type(screen.getByLabelText(/search name/i), 'Rock');
    await user.type(screen.getByLabelText(/min price/i), '500');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
    const secondUrl = fetchMock.mock.calls[1]![0] as string;
    expect(secondUrl).toContain('/events/search?');
    expect(secondUrl).toContain('name=Rock');
    expect(secondUrl).toContain('minPrice=50000');
  });
});
