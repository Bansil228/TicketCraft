import { render, screen } from '@testing-library/react'
import App from './App'

// Smoke test: proves Vitest + jsdom + React Testing Library are wired up.
describe('App', () => {
  it('renders the TicketCraft brand', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: /ticketcraft/i })).toBeInTheDocument()
  })
})
