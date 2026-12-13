/** Error thrown for any failed API call. `status` is 0 when the server was unreachable. */
export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

// Called when a request that carried a token is rejected with 401 (the session is no
// longer valid). The auth context registers it; the client itself knows nothing about auth.
let unauthorizedHandler = null

/** Registers (or, with null, removes) the function to call with the token that was rejected. */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

/** "ticket_price" from a validation error location -> "Ticket price"; '' when it names no field. */
function fieldLabel(loc) {
  const field = Array.isArray(loc) ? loc[loc.length - 1] : undefined
  if (typeof field !== 'string' || ['body', 'query', 'path'].includes(field)) return ''
  const words = field.replace(/_/g, ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/**
 * Turns the backend's `detail` into one display string. FastAPI sends either a plain
 * string (our domain errors) or a list of validation problems (request schema errors),
 * each of which is shown with the name of the field it is about.
 */
function messageFromDetail(detail) {
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map((problem) => {
        const label = fieldLabel(problem.loc)
        return label ? `${label}: ${problem.msg}` : problem.msg
      })
      .join('. ')
  }
  return 'Something went wrong. Please try again.'
}

/**
 * Full address for an API path. In development the paths stay relative, because the Vite
 * dev server proxies /api to the backend. In production the frontend and backend are on
 * different hosts, so VITE_API_BASE_URL (set at build time) supplies the backend's address.
 * It is read on every call so tests can change it.
 */
export function apiUrl(path) {
  const base = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '')
  return `${base}${path}`
}

/**
 * Sends a JSON request to the backend and returns the parsed JSON body
 * (null when the server answers 204 No Content). Pass `token` for protected endpoints.
 */
export async function request(path, { method = 'GET', body, token } = {}) {
  let response
  try {
    response = await fetch(apiUrl(path), {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0)
  }

  if (response.status === 204) return null

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401 && token) unauthorizedHandler?.(token)
    throw new ApiError(messageFromDetail(data?.detail), response.status)
  }
  return data
}
