import { validateLogin, validateRegister } from './authValidation'
import { validateEvent, validateSeatsToAdd } from './eventValidation'
import { validateFilters } from './filterValidation'

// These limits mirror the backend schemas, so users see the problem next to the field
// instead of a vague message after submitting.

const event = (overrides = {}) => ({
  event_code: 'ROCK-001',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert',
  starts_at: '2099-01-01T10:00',
  ticket_price: '100',
  seats_available: '50',
  ...overrides,
})
const errorsFor = (overrides) => validateEvent(event(overrides), { requireSeats: true })

describe('validateEvent: server limits', () => {
  it('limits the event code to 30 characters', () => {
    expect(errorsFor({ event_code: 'C'.repeat(31) }).event_code).toBe('Event code must be 30 characters or fewer')
    expect(errorsFor({ event_code: 'C'.repeat(30) }).event_code).toBeUndefined()
  })

  it('limits name and venue to 200 characters', () => {
    expect(errorsFor({ name: 'a'.repeat(201) }).name).toBe('Name must be 200 characters or fewer')
    expect(errorsFor({ venue: 'a'.repeat(201) }).venue).toBe('Venue must be 200 characters or fewer')
    expect(errorsFor({ name: 'a'.repeat(200), venue: 'a'.repeat(200) })).toEqual({})
  })

  it('allows at most 2 decimal places in the price', () => {
    expect(errorsFor({ ticket_price: '10.999' }).ticket_price).toBe('Ticket price can have at most 2 decimal places')
    expect(errorsFor({ ticket_price: '10.5' })).toEqual({})
    expect(errorsFor({ ticket_price: '10.50' })).toEqual({})
  })

  it('rejects a price with more than 10 digits', () => {
    expect(errorsFor({ ticket_price: '100000000' }).ticket_price).toBe('Ticket price is too large')
    expect(errorsFor({ ticket_price: '99999999.99' })).toEqual({})
  })

  it('rejects a price that is not a number', () => {
    expect(errorsFor({ ticket_price: 'abc' }).ticket_price).toBe('Ticket price must be 0 or more')
  })

  it('rejects an absurd number of seats', () => {
    expect(errorsFor({ seats_available: '2147483648' }).seats_available).toBe('Seats number is too large')
    expect(errorsFor({ seats_available: '2147483647' })).toEqual({})
  })
})

describe('validateSeatsToAdd: server limits', () => {
  it('allows at most 1,000,000 seats at a time', () => {
    expect(validateSeatsToAdd('1000001')).toBe('You can add at most 1,000,000 seats at a time')
    expect(validateSeatsToAdd('1000000')).toBe('')
  })
})

describe('validateRegister: server limits', () => {
  const user = (overrides = {}) => ({
    name: 'Ann Lee',
    email: 'ann@example.com',
    password: 'secret123',
    confirmPassword: 'secret123',
    ...overrides,
  })

  it('limits the name to 100 characters', () => {
    expect(validateRegister(user({ name: 'a'.repeat(101) })).name).toBe('Name must be 100 characters or fewer')
    expect(validateRegister(user({ name: 'a'.repeat(100) }))).toEqual({})
  })

  it('limits the password to 72 bytes, counting multi-byte characters', () => {
    const tooLong = 'p'.repeat(73)
    expect(validateRegister(user({ password: tooLong, confirmPassword: tooLong })).password).toBe(
      'Password must be at most 72 bytes',
    )
    const multiByte = 'é'.repeat(40) // 40 characters but 80 bytes
    expect(validateRegister(user({ password: multiByte, confirmPassword: multiByte })).password).toBe(
      'Password must be at most 72 bytes',
    )
    const exactly72 = 'p'.repeat(72)
    expect(validateRegister(user({ password: exactly72, confirmPassword: exactly72 }))).toEqual({})
  })

  it('requires an email with a real domain', () => {
    for (const email of ['ann', 'ann@', 'ann@example', '@example.com', 'a nn@example.com']) {
      expect(validateRegister(user({ email })).email).toBe('Enter a valid email address')
    }
    expect(validateRegister(user({ email: 'ann+tag@mail.example.co.uk' }))).toEqual({})
  })

  it('keeps asking for a missing email with the original message', () => {
    expect(validateRegister(user({ email: '' })).email).toBe('Email is required')
  })
})

describe('validateLogin: server limits', () => {
  it('stops a password the server cannot process before it is sent', () => {
    expect(validateLogin({ email: 'ann@example.com', password: 'p'.repeat(73) }).password).toBe(
      'Password must be at most 72 bytes',
    )
    expect(validateLogin({ email: 'ann@example.com', password: 'p'.repeat(72) })).toEqual({})
  })
})

describe('validateFilters: server limits', () => {
  it('allows at most 2 decimal places in a price filter', () => {
    expect(validateFilters({ min_price: '10.999' }).min_price).toBe('Min price can have at most 2 decimal places')
    expect(validateFilters({ max_price: '10.999' }).max_price).toBe('Max price can have at most 2 decimal places')
    expect(validateFilters({ min_price: '10.99' })).toEqual({})
  })

  it('rejects a price filter that is not a number', () => {
    expect(validateFilters({ min_price: 'abc' }).min_price).toBe('Min price must be a number')
  })
})
