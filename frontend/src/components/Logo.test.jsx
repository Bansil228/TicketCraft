import { render, screen } from '@testing-library/react'
import Logo from './Logo'

describe('Logo', () => {
  it('shows the brand icon next to the TicketCraft wordmark', () => {
    render(<Logo />)
    expect(screen.getByText('TicketCraft')).toBeInTheDocument()
    expect(document.querySelector('img[src="/logo.svg"]')).toBeInTheDocument()
  })
})
