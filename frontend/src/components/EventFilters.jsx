import { useState } from 'react'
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
 */
export default function EventFilters({ onSearch }) {
  const { values, handleChange, reset } = useFormValues(EMPTY_FILTERS)
  const [errors, setErrors] = useState({})

  function handleSubmit(event) {
    event.preventDefault()
    const found = validateFilters(values)
    setErrors(found)
    if (Object.keys(found).length === 0) onSearch(toActiveFilters(values))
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
      className="mb-8 space-y-4 rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={handleClear}>
          Clear
        </Button>
        <Button type="submit">Search</Button>
      </div>
    </form>
  )
}
