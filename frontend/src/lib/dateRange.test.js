import { isInLocalDateRange, widenDateRange } from './dateRange'

// An ISO instant for a wall-clock time in the machine's own timezone, so these tests
// give the same answer on any computer.
const localInstant = (y, m, d, h = 12, min = 0) => new Date(y, m - 1, d, h, min).toISOString()

describe('widenDateRange', () => {
  it('asks the server for one extra day on each side', () => {
    expect(widenDateRange({ date_from: '2030-06-10', date_to: '2030-06-20' })).toEqual({
      date_from: '2030-06-09',
      date_to: '2030-06-21',
    })
  })

  it('crosses month and year boundaries correctly', () => {
    expect(widenDateRange({ date_from: '2030-03-01', date_to: '2030-12-31' })).toEqual({
      date_from: '2030-02-28',
      date_to: '2031-01-01',
    })
  })

  it('widens only the dates that are set and keeps every other filter', () => {
    expect(widenDateRange({ name: 'jazz', date_from: '2030-06-10' })).toEqual({
      name: 'jazz',
      date_from: '2030-06-09',
    })
  })

  it('returns the filters unchanged when there are no dates', () => {
    expect(widenDateRange({ name: 'jazz' })).toEqual({ name: 'jazz' })
  })
})

describe('isInLocalDateRange', () => {
  const range = { date_from: '2030-06-10', date_to: '2030-06-20' }

  it('includes events on the first and last day, even just after midnight or before it', () => {
    expect(isInLocalDateRange({ starts_at: localInstant(2030, 6, 10, 0, 30) }, range)).toBe(true)
    expect(isInLocalDateRange({ starts_at: localInstant(2030, 6, 20, 23, 30) }, range)).toBe(true)
  })

  it('excludes events whose local date is outside the range', () => {
    expect(isInLocalDateRange({ starts_at: localInstant(2030, 6, 9, 23, 30) }, range)).toBe(false)
    expect(isInLocalDateRange({ starts_at: localInstant(2030, 6, 21, 0, 30) }, range)).toBe(false)
  })

  it('works with only a start or only an end date', () => {
    const event = { starts_at: localInstant(2030, 6, 15) }
    expect(isInLocalDateRange(event, { date_from: '2030-06-16' })).toBe(false)
    expect(isInLocalDateRange(event, { date_from: '2030-06-15' })).toBe(true)
    expect(isInLocalDateRange(event, { date_to: '2030-06-14' })).toBe(false)
    expect(isInLocalDateRange(event, { date_to: '2030-06-15' })).toBe(true)
  })

  it('includes everything when no dates are given', () => {
    expect(isInLocalDateRange({ starts_at: localInstant(2030, 6, 15) }, { name: 'x' })).toBe(true)
  })
})
