// Client-side checks that mirror the backend's rules, so users get instant feedback.
// The server stays the source of truth: it re-validates everything.

export const MIN_PASSWORD_LENGTH = 8

/** Returns a { field: message } object; empty means the login form is valid. */
export function validateLogin({ email, password }) {
  const errors = {}
  if (!email.trim()) errors.email = 'Email is required'
  if (!password) errors.password = 'Password is required'
  return errors
}

/** Returns a { field: message } object; empty means the registration form is valid. */
export function validateRegister({ name, email, password, confirmPassword }) {
  const errors = {}
  if (!name.trim()) errors.name = 'Name is required'
  if (!email.trim()) errors.email = 'Email is required'
  if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters`
  }
  if (confirmPassword !== password) errors.confirmPassword = 'Passwords do not match'
  return errors
}
