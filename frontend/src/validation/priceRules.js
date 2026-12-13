// Price rules shared by the admin form and the search filters. They mirror the backend,
// which stores prices with at most 8 digits before and 2 after the decimal point.

const MAX_WHOLE_DIGITS = 8
const MAX_DECIMAL_PLACES = 2

/**
 * Describes what is wrong with a typed price, or returns null when it is fine.
 * Possible problems: 'invalid' (not a number, or negative), 'decimals', 'too-large'.
 */
export function priceProblem(value) {
  const number = Number(value)
  if (Number.isNaN(number) || number < 0) return 'invalid'
  const text = String(value).trim()
  if (!/^\d*\.?\d*$/.test(text)) return null // exponent forms and the like: let the server decide
  const [whole, fraction = ''] = text.split('.')
  if (fraction.length > MAX_DECIMAL_PLACES) return 'decimals'
  if (whole.replace(/^0+/, '').length > MAX_WHOLE_DIGITS) return 'too-large'
  return null
}
