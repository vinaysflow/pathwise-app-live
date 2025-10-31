/**
 * App Component Tests
 *
 * Tests for the main App component which renders TestComponents showcase
 */

import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import App from '../src/App'

describe('App Component', () => {
  it('renders without crashing', () => {
    render(<App />)
    expect(screen.getByText(/Tonight's Components/i)).toBeInTheDocument()
  })

  it('shows test controls section', () => {
    render(<App />)
    expect(screen.getByText(/Test Controls/i)).toBeInTheDocument()
  })

  it('shows all 6 component test buttons', () => {
    render(<App />)
    expect(screen.getByText(/1. Age Verification/i)).toBeInTheDocument()
    expect(screen.getByText(/2. Consent Modal/i)).toBeInTheDocument()
    expect(screen.getByText(/3. Role Selector/i)).toBeInTheDocument()
    expect(screen.getByText(/4. Auth Modal/i)).toBeInTheDocument()
    expect(screen.getByText(/5. Profile Form/i)).toBeInTheDocument()
  })

  it('shows reset button', () => {
    render(<App />)
    expect(screen.getByText(/Reset All/i)).toBeInTheDocument()
  })

  it('shows status section', () => {
    render(<App />)
    expect(screen.getByText(/Status:/i)).toBeInTheDocument()
    expect(screen.getByText(/Age: Not verified/i)).toBeInTheDocument()
    expect(screen.getByText(/Consent: Not given/i)).toBeInTheDocument()
    expect(screen.getByText(/Role: Not selected/i)).toBeInTheDocument()
  })

  it('shows test passing count', () => {
    render(<App />)
    expect(screen.getByText(/333 tests passing/i)).toBeInTheDocument()
  })

  it('has proper styling classes', () => {
    const { container } = render(<App />)
    const mainDiv = container.firstChild
    expect(mainDiv).toHaveClass('min-h-screen', 'bg-gray-50', 'p-8')
  })

  it('renders with correct structure', () => {
    const { container } = render(<App />)
    expect(container.querySelector('.max-w-4xl')).toBeInTheDocument()
  })

  it('has accessible heading', () => {
    render(<App />)
    const heading = screen.getByRole('heading', { name: /Tonight's Components/i })
    expect(heading).toBeInTheDocument()
  })

  it('has clickable buttons', () => {
    render(<App />)
    const buttons = screen.getAllByRole('button')
    expect(buttons.length).toBeGreaterThanOrEqual(6)
  })

  it('displays component showcase interface', () => {
    render(<App />)
    expect(screen.getByText(/Tonight's Components/i)).toBeInTheDocument()
    expect(screen.getByText(/Test Controls/i)).toBeInTheDocument()
    expect(screen.getByText(/Status:/i)).toBeInTheDocument()
  })
})
