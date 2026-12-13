import { useCallback } from 'react'
import { listEvents, searchEvents } from '../api/events'
import { useRemoteData } from './useRemoteData'

const NO_FILTERS = {}

/**
 * The upcoming events: all of them, or only those matching `filters` (see searchEvents).
 * Returns { events, error, loading, reload }.
 */
export function useEvents(filters = NO_FILTERS) {
  // A string key, so a new-but-equal filters object doesn't trigger a refetch.
  const filtersKey = JSON.stringify(filters)
  const load = useCallback(
    (token) => {
      const activeFilters = JSON.parse(filtersKey)
      return Object.keys(activeFilters).length > 0 ? searchEvents(token, activeFilters) : listEvents(token)
    },
    [filtersKey],
  )

  const { data, ...rest } = useRemoteData(load)
  return { events: data, ...rest }
}
