import { request } from './client'

/** Logs in and resolves with the JWT access token. */
export async function login({ email, password }) {
  const { access_token: token } = await request('/api/auth/login', {
    method: 'POST',
    body: { email, password },
  })
  return token
}

/** Creates a regular-user account and resolves with the new user. */
export function register({ name, email, password }) {
  return request('/api/auth/register', { method: 'POST', body: { name, email, password } })
}
