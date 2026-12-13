import { act, fireEvent, render, screen } from '@testing-library/react'
import { vi } from 'vitest'
import { ToastProvider, useToast } from './ToastContext'

function Probe({ message = 'Saved!', type }) {
  const { notify } = useToast()
  return (
    <button type="button" onClick={() => notify(message, type)}>
      fire
    </button>
  )
}

const setup = (props) => {
  render(
    <ToastProvider>
      <Probe {...props} />
    </ToastProvider>,
  )
  // fireEvent is synchronous, so it works with fake timers (userEvent waits on real ones).
  return { click: (element) => fireEvent.click(element) }
}

describe('ToastProvider', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('shows nothing until something is announced', () => {
    setup()
    expect(screen.queryByText('Saved!')).not.toBeInTheDocument()
  })

  it('shows the message inside a polite live region', () => {
    const user = setup()
    user.click(screen.getByRole('button', { name: 'fire' }))
    const toast = screen.getByText('Saved!')
    expect(toast.closest('[aria-live="polite"]')).not.toBeNull()
  })

  it('disappears by itself after a few seconds', () => {
    const user = setup()
    user.click(screen.getByRole('button', { name: 'fire' }))
    expect(screen.getByText('Saved!')).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(4500))
    expect(screen.queryByText('Saved!')).not.toBeInTheDocument()
  })

  it('can be dismissed with its close button', () => {
    const user = setup()
    user.click(screen.getByRole('button', { name: 'fire' }))
    user.click(screen.getByRole('button', { name: /dismiss notification/i }))
    expect(screen.queryByText('Saved!')).not.toBeInTheDocument()
  })

  it('stacks several toasts', () => {
    const user = setup()
    user.click(screen.getByRole('button', { name: 'fire' }))
    user.click(screen.getByRole('button', { name: 'fire' }))
    expect(screen.getAllByText('Saved!')).toHaveLength(2)
  })

  it('marks error toasts so they can be styled and announced as errors', () => {
    const user = setup({ message: 'Oops', type: 'error' })
    user.click(screen.getByRole('button', { name: 'fire' }))
    expect(screen.getByText('Oops').closest('[data-type]')).toHaveAttribute('data-type', 'error')
  })
})

describe('useToast', () => {
  it('fails clearly when used outside a ToastProvider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Probe />)).toThrow(/ToastProvider/)
    spy.mockRestore()
  })
})
