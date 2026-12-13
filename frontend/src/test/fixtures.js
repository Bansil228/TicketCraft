// Shared test data shaped like the backend's responses.

export const regularUser = { id: 1, name: 'Ann Lee', email: 'ann@example.com', role: 'user' }
export const adminUser = { id: 2, name: 'Ada Admin', email: 'admin@example.com', role: 'admin' }

/** An upcoming event as returned by /api/events; override any field per test. */
export const makeEvent = (overrides = {}) => ({
  id: 1,
  event_code: 'ROCK-001',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert',
  starts_at: '2030-06-15T18:00:00Z',
  ticket_price: 100,
  seats_available: 50,
  ...overrides,
})

/** A booking as returned by /api/bookings/me; override any field per test. */
export const makeBooking = (overrides = {}) => ({
  id: 1,
  event: {
    id: 1,
    event_code: 'ROCK-001',
    name: 'Rock Night',
    venue: 'City Arena',
    category: 'concert',
    starts_at: '2030-06-15T18:00:00Z',
  },
  tickets: 2,
  total_price: 200,
  status: 'confirmed',
  booked_at: '2030-01-01T10:00:00Z',
  can_cancel: true,
  ...overrides,
})
