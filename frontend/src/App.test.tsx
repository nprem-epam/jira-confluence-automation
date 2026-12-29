import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('starter application shell', () => {
  it('renders and responds to the example interaction', () => {
    render(<App />)

    expect(
      screen.getByRole('heading', { name: 'Get started' }),
    ).toBeTruthy()

    const counter = screen.getByRole('button', { name: 'Count is 0' })
    fireEvent.click(counter)
    expect(
      screen.getByRole('button', { name: 'Count is 1' }),
    ).toBeTruthy()
  })
})
