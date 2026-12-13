import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'
import { useNow } from './useNow'

describe('useNow', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2030-01-01T10:00:00Z'))
  })
  afterEach(() => vi.useRealTimers())

  it('starts at the current time', () => {
    const { result } = renderHook(() => useNow())
    expect(result.current).toBe(new Date('2030-01-01T10:00:00Z').getTime())
  })

  it('moves forward as time passes, so time-based UI stays current', () => {
    const { result } = renderHook(() => useNow(1000))

    act(() => vi.advanceTimersByTime(3000))

    expect(result.current).toBe(new Date('2030-01-01T10:00:03Z').getTime())
  })

  it('stops ticking when the component unmounts', () => {
    const { unmount } = renderHook(() => useNow(1000))

    unmount()

    expect(vi.getTimerCount()).toBe(0)
  })
})
