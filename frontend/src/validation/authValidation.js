// Client-side checks that mirror the backend's rules, so users get instant feedback.
// The server stays the source of truth: it re-validates everything.

export const MIN_PASSWORD_LENGTH = 8
const MAX_PASSWORD_BYTES = 72 // bcrypt ignores everything past this, so the server refuses longer ones
const MAX_NAME_LENGTH = 100
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const tooManyBytes = (password) => new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES
const PASSWORD_TOO_LONG = `Password must be at most ${MAX_PASSWORD_BYTES} bytes`

/** Returns a { field: message } object; empty means the login form is valid. */
export function validateLogin({ email, password }) {
  const errors = {}
  if (!email.trim()) errors.email = 'Email is required'
  if (!password) errors.password = 'Password is required'
  else if (tooManyBytes(password)) errors.password = PASSWORD_TOO_LONG
  return errors
}

/** Returns a { field: message } object; empty means the registration form is valid. */
export function validateRegister({ name, email, password, confirmPassword }) {
  const errors = {}
  if (!name.trim()) errors.name = 'Name is required'
  else if (name.trim().length > MAX_NAME_LENGTH) errors.name = `Name must be ${MAX_NAME_LENGTH} characters or fewer`
  if (!email.trim()) errors.email = 'Email is required'
  else if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Enter a valid email address'
  if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters`
  } else if (tooManyBytes(password)) errors.password = PASSWORD_TOO_LONG
  if (confirmPassword !== password) errors.confirmPassword = 'Passwords do not match'
  return errors
}
