import { useId, useState } from 'react'
import { useFormValues } from '../hooks/useFormValues'
import { categoryLabel } from '../lib/format'
import { toActiveFilters, validateFilters } from '../validation/filterValidation'
import Button from './Button'
import FormField from './FormField'

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre']
const EMPTY_FILTERS = {
  name: '',
  venue: '',
  category: '',
  date_from: '',
  date_to: '',
  min_price: '',
  max_price: '',
}

/**
 * Search form for the dashboard. `onSearch` receives only the filters the user filled in
 * (an empty object means "show everything"); invalid ranges never reach it.
 * On large screens it is a sidebar; on phones the fields sit behind a "Filters" button so
 * the events stay in view. The fields are always rendered, CSS only hides them.
 */
export default function EventFilters({ onSearch }) {
  const { values, handleChange, reset } = useFormValues(EMPTY_FILTERS)
  const [errors, setErrors] = useState({})
  const [open, setOpen] = useState(false) // phones only: the panel is collapsed until asked for
  const panelId = useId()

  function handleSubmit(event) {
    event.preventDefault()
    const found = validateFilters(values)
    setErrors(found)
    if (Object.keys(found).length === 0) onSearch(toActiveFilters(values))
    else setOpen(true) // make sure the mistake is visible
  }

  function handleClear() {
    reset()
    setErrors({})
    onSearch({})
  }

  const field = (name) => ({ name, value: values[name], onChange: handleChange, error: errors[name] })

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label="Search events"
      className="mb-6 space-y-4 rounded-2xl border border-slate-200 bg-surface p-4 shadow-sm sm:p-5 lg:sticky lg:top-24 lg:mb-0"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between font-semibold text-ink lg:hidden"
      >
        Filters
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className={`h-5 w-5 text-gold transition-transform ${open ? 'rotate-180' : ''}`}>
          <path fillRule="evenodd" d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4Z" clipRule="evenodd" />
        </svg>
      </button>
      <div id={panelId} className={`${open ? 'space-y-4' : 'hidden'} lg:block lg:space-y-4`}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        <FormField id="filter-name" type="search" label="Event name" placeholder="Rock, jazz, summit…" {...field('name')} />
        <FormField id="filter-venue" label="Venue" placeholder="City Arena" {...field('venue')} />
        <FormField id="filter-category" label="Category" as="select" {...field('category')}>
          <option value="">All categories</option>
          {CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {categoryLabel(category)}
            </option>
          ))}
        </FormField>
        <FormField id="filter-date-from" type="date" label="From date" {...field('date_from')} />
        <FormField id="filter-date-to" type="date" label="To date" {...field('date_to')} />
        <div className="grid grid-cols-2 gap-4">
          <FormField id="filter-min-price" type="number" min="0" label="Min price (₹)" {...field('min_price')} />
          <FormField id="filter-max-price" type="number" min="0" label="Max price (₹)" {...field('max_price')} />
        </div>
      </div>
      <div className="flex justify-end gap-3 lg:grid lg:grid-cols-2">
        <Button variant="secondary" onClick={handleClear}>
          Clear
        </Button>
        <Button type="submit">Search</Button>
      </div>
      </div>
    </form>
  )
}
