import { useCallback } from 'react'
import { listEvents, searchEvents } from '../api/events'
import { isInLocalDateRange, widenDateRange } from '../lib/dateRange'
import { useRemoteData } from './useRemoteData'

const NO_FILTERS = {}

/**
 * The upcoming events: all of them, or only those matching `filters` (see searchEvents).
 * Date filters are applied to the user's local days (see lib/dateRange).
 * Returns { events, error, loading, reload }.
 */
export function useEvents(filters = NO_FILTERS) {
  // A string key, so a new-but-equal filters object doesn't trigger a refetch.
  const filtersKey = JSON.stringify(filters)
  const load = useCallback(
    (token) => {
      const activeFilters = JSON.parse(filtersKey)
      if (Object.keys(activeFilters).length === 0) return listEvents(token)
      // The server counts UTC days: ask for a margin, then keep the user's local days only.
      return searchEvents(token, widenDateRange(activeFilters)).then((found) =>
        found.filter((event) => isInLocalDateRange(event, activeFilters)),
      )
    },
    [filtersKey],
  )

  const { data, ...rest } = useRemoteData(load)
  return { events: data, ...rest }
}
