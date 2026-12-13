import * as authApi from '../api/auth'
import { TOKEN_STORAGE_KEY } from '../context/AuthContext'

export const TEST_TOKEN = 'jwt'

/**
 * Starts a test already logged in as `user`: a token is stored and /me returns the user.
 * The test file must call vi.mock('<path>/api/auth') so getCurrentUser is a mock.
 */
export function loginAs(user) {
  localStorage.setItem(TOKEN_STORAGE_KEY, TEST_TOKEN)
  authApi.getCurrentUser.mockResolvedValue(user)
}
