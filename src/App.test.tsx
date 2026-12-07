import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from './App'

const heroBalance = () => screen.getByTestId('hero-balance').textContent

describe('App', () => {
  it('shows a projection for the default plan', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: /401\(k\) retirement planner/i })).toBeInTheDocument()
    expect(heroBalance()).toMatch(/^\$[\d,]+$/)
    expect(screen.getByTestId('tax-verdict')).toHaveTextContent(/ahead|even/)
  })

  it('raises the projected balance when the contribution rate goes up', async () => {
    const user = userEvent.setup()
    render(<App />)
    const before = Number(heroBalance()!.replace(/[$,]/g, ''))

    const contribution = screen.getByLabelText('Your contribution')
    await user.clear(contribution)
    await user.type(contribution, '15')

    const after = Number(heroBalance()!.replace(/[$,]/g, ''))
    expect(after).toBeGreaterThan(before)
  })

  it('hides results and explains the problem for invalid ages', async () => {
    const user = userEvent.setup()
    render(<App />)

    const currentAge = screen.getByLabelText('Current age')
    await user.clear(currentAge)
    await user.type(currentAge, '50')
    const retirementAge = screen.getByLabelText('Retirement age')
    await user.clear(retirementAge)
    await user.type(retirementAge, '45')

    expect(screen.getByText('Retirement age must be after your current age.')).toBeInTheDocument()
    expect(screen.queryByTestId('hero-balance')).not.toBeInTheDocument()
  })

  it('restores defaults on reset', async () => {
    const user = userEvent.setup()
    render(<App />)
    const original = heroBalance()

    const salary = screen.getByLabelText('Salary')
    await user.clear(salary)
    await user.type(salary, '150000')
    expect(heroBalance()).not.toBe(original)

    await user.click(screen.getByRole('button', { name: /reset to defaults/i }))
    expect(heroBalance()).toBe(original)
    expect(screen.getByLabelText('Salary')).toHaveValue(75000)
  })
})
