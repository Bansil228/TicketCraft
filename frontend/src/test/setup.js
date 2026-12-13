import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Unmount rendered trees and wipe stored tokens between tests so they stay isolated.
afterEach(() => {
  cleanup()
  localStorage.clear()
})
