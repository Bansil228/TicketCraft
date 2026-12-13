import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import Modal from './Modal'

describe('Modal', () => {
  it('moves focus to the first field so the user can type straight away', () => {
    render(
      <Modal title="Add seats" onClose={() => {}}>
        <label htmlFor="n">Seats</label>
        <input id="n" />
        <button type="button">Save</button>
      </Modal>,
    )
    expect(screen.getByLabelText('Seats')).toHaveFocus()
  })

  it('focuses the first button when the dialog has no field', () => {
    render(
      <Modal title="Delete?" onClose={() => {}}>
        <button type="button">Keep</button>
        <button type="button">Delete</button>
      </Modal>,
    )
    expect(screen.getByRole('button', { name: 'Keep' })).toHaveFocus()
  })

  it('closes on Escape', async () => {
    const onClose = vi.fn()
    render(
      <Modal title="Delete?" onClose={onClose}>
        <button type="button">Keep</button>
      </Modal>,
    )
    await userEvent.setup().keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('gives focus back to the element that opened it when it closes', () => {
    const opener = document.createElement('button')
    document.body.append(opener)
    opener.focus()
    const { unmount } = render(
      <Modal title="Delete?" onClose={() => {}}>
        <button type="button">Keep</button>
      </Modal>,
    )
    expect(opener).not.toHaveFocus()
    unmount()
    expect(opener).toHaveFocus()
    opener.remove()
  })
})
