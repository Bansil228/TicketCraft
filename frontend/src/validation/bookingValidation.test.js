import { validateTickets } from './bookingValidation'

describe('validateTickets', () => {
  it('accepts a whole number from 1 up to the seats available', () => {
    expect(validateTickets('1', 5)).toBe('')
    expect(validateTickets('5', 5)).toBe('')
  })

  it.each(['', '0', '-1', '1.5', 'abc'])('rejects %j as not a whole number of at least 1', (value) => {
    expect(validateTickets(value, 5)).toBe('Tickets must be a whole number of at least 1')
  })

  it('rejects more tickets than there are seats', () => {
    expect(validateTickets('4', 3)).toBe('Only 3 seats available')
  })

  it('uses the singular when one seat is left', () => {
    expect(validateTickets('2', 1)).toBe('Only 1 seat available')
  })
})
