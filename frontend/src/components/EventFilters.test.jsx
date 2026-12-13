import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import EventFilters from './EventFilters'

const setup = () => {
  const onSearch = vi.fn()
  render(<EventFilters onSearch={onSearch} />)
  return { onSearch, user: userEvent.setup() }
}

const search = (user) => user.click(screen.getByRole('button', { name: /^search$/i }))

describe('EventFilters', () => {
  it('offers a field for every backend filter', () => {
    setup()
    for (const label of [/event name/i, /venue/i, /category/i, /from date/i, /to date/i, /min price/i, /max price/i]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument()
    }
  })

  it('lets the user pick any category or all of them', () => {
    setup()
    const options = screen.getAllByRole('option').map((option) => [option.value, option.textContent])
    expect(options).toEqual([
      ['', 'All categories'],
      ['concert', 'Concert'],
      ['conference', 'Conference'],
      ['sports', 'Sports'],
      ['theatre', 'Theatre'],
    ])
  })

  it('searches with only the filters that were filled in', async () => {
    const { onSearch, user } = setup()

    await user.type(screen.getByLabelText(/event name/i), 'rock')
    await user.selectOptions(screen.getByLabelText(/category/i), 'concert')
    await user.type(screen.getByLabelText(/min price/i), '50')
    await user.type(screen.getByLabelText(/max price/i), '500')
    await search(user)

    expect(onSearch).toHaveBeenCalledWith({
      name: 'rock',
      category: 'concert',
      min_price: '50',
      max_price: '500',
    })
  })

  it('sends the date range and venue as typed', async () => {
    const { onSearch, user } = setup()

    await user.type(screen.getByLabelText(/venue/i), 'City Arena')
    fireEvent.change(screen.getByLabelText(/from date/i), { target: { value: '2030-06-01' } })
    fireEvent.change(screen.getByLabelText(/to date/i), { target: { value: '2030-06-30' } })
    await search(user)

    expect(onSearch).toHaveBeenCalledWith({
      venue: 'City Arena',
      date_from: '2030-06-01',
      date_to: '2030-06-30',
    })
  })

  it('trims the text and ignores whitespace-only fields', async () => {
    const { onSearch, user } = setup()

    await user.type(screen.getByLabelText(/event name/i), '  rock  ')
    await user.type(screen.getByLabelText(/venue/i), '   ')
    await search(user)

    expect(onSearch).toHaveBeenCalledWith({ name: 'rock' })
  })

  it('searches when Enter is pressed in a field', async () => {
    const { onSearch, user } = setup()

    await user.type(screen.getByLabelText(/event name/i), 'jazz{Enter}')

    expect(onSearch).toHaveBeenCalledWith({ name: 'jazz' })
  })

  it('rejects a minimum price above the maximum', async () => {
    const { onSearch, user } = setup()

    await user.type(screen.getByLabelText(/min price/i), '500')
    await user.type(screen.getByLabelText(/max price/i), '50')
    await search(user)

    expect(screen.getByText(/min price must not be above max price/i)).toBeInTheDocument()
    expect(onSearch).not.toHaveBeenCalled()
  })

  it('rejects a start date after the end date', async () => {
    const { onSearch, user } = setup()

    fireEvent.change(screen.getByLabelText(/from date/i), { target: { value: '2030-07-01' } })
    fireEvent.change(screen.getByLabelText(/to date/i), { target: { value: '2030-06-01' } })
    await search(user)

    expect(screen.getByText(/from date must not be after to date/i)).toBeInTheDocument()
    expect(onSearch).not.toHaveBeenCalled()
  })

  it('rejects a negative price', async () => {
    const { onSearch, user } = setup()

    await user.type(screen.getByLabelText(/min price/i), '-1')
    await search(user)

    expect(screen.getByText(/price must be 0 or more/i)).toBeInTheDocument()
    expect(onSearch).not.toHaveBeenCalled()
  })

  it('Clear empties every field and searches with no filters', async () => {
    const { onSearch, user } = setup()
    await user.type(screen.getByLabelText(/event name/i), 'rock')
    await user.selectOptions(screen.getByLabelText(/category/i), 'sports')

    await user.click(screen.getByRole('button', { name: /clear/i }))

    expect(screen.getByLabelText(/event name/i)).toHaveValue('')
    expect(screen.getByLabelText(/category/i)).toHaveValue('')
    expect(onSearch).toHaveBeenCalledWith({})
  })
})

describe('EventFilters on small screens', () => {
  // The panel is collapsed behind a "Filters" button on phones so the events are visible
  // straight away (on large screens it is a sidebar and the button is hidden by CSS).
  // The fields always stay in the document, so every other test can use them directly.
  it('starts collapsed, with a button that says so', () => {
    render(<EventFilters onSearch={() => {}} />)

    const toggle = screen.getByRole('button', { name: /^filters$/i })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  it('opens and closes the panel with the button', async () => {
    const user = userEvent.setup()
    render(<EventFilters onSearch={() => {}} />)
    const toggle = screen.getByRole('button', { name: /^filters$/i })

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
  })

  it('points the button at the panel it controls', () => {
    render(<EventFilters onSearch={() => {}} />)
    const toggle = screen.getByRole('button', { name: /^filters$/i })

    const panel = document.getElementById(toggle.getAttribute('aria-controls'))
    expect(panel).not.toBeNull()
    expect(panel).toContainElement(screen.getByLabelText(/event name/i))
  })

  it('reopens by itself when a search has a mistake, so the error is visible', async () => {
    const user = userEvent.setup()
    render(<EventFilters onSearch={() => {}} />)
    const toggle = screen.getByRole('button', { name: /^filters$/i })

    await user.type(screen.getByLabelText(/min price/i), '500')
    await user.type(screen.getByLabelText(/max price/i), '50')
    await user.click(screen.getByRole('button', { name: /^search$/i }))

    expect(toggle).toHaveAttribute('aria-expanded', 'true')
  })
})
