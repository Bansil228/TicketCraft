import { formatPrice, plural } from './format'

describe('plural', () => {
  it('uses the singular only for exactly one', () => {
    expect(plural(1, 'ticket')).toBe('1 ticket')
    expect(plural(0, 'ticket')).toBe('0 tickets')
    expect(plural(2, 'ticket')).toBe('2 tickets')
  })
})

describe('formatPrice', () => {
  it('shows rupees with two decimals', () => {
    expect(formatPrice(100)).toBe('₹100.00')
    expect(formatPrice(249.5)).toBe('₹249.50')
  })

  it('uses Indian digit grouping', () => {
    expect(formatPrice(150000)).toBe('₹1,50,000.00')
  })
})
