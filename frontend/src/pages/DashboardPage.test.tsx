import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../api/client'
import { DashboardPage } from './DashboardPage'

vi.mock('../auth/useAuth', () => ({
  useAuth: () => ({
    accessToken: 'staff-token',
    user: { name: 'Sam Staff', username: 'sam' },
  }),
}))

describe('staff dashboard revenue', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('shows annual and monthly booking revenue with its calculation scope', async () => {
    const year = new Date().toLocaleDateString('en-CA', {
      timeZone: 'Asia/Bangkok',
      year: 'numeric',
    })
    vi.spyOn(api, 'getBookingStatusCounts').mockResolvedValue([
      { status: 'PENDING', count: 1 },
      { status: 'CONFIRMED', count: 1 },
      { status: 'REJECTED', count: 0 },
      { status: 'CANCELLED', count: 1 },
      { status: 'COMPLETED', count: 0 },
    ])
    vi.spyOn(api, 'getMonthlyBookingCounts').mockResolvedValue([
      { month: `${year}-01`, count: 2, revenue: '100.05' },
      { month: `${year}-02`, count: 1, revenue: '40.25' },
    ])

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    )

    expect(
      await screen.findByRole('heading', { name: `Revenue in ${year}` }),
    ).toBeInTheDocument()
    expect(screen.getByText('$140.30')).toBeInTheDocument()
    expect(screen.getByText('$100.05')).toBeInTheDocument()
    expect(screen.getByText('$40.25')).toBeInTheDocument()
    expect(
      screen.getByText(/not a record of verified payments received/i),
    ).toBeInTheDocument()
  })

  it('keeps the dashboard visible when the server omits revenue values', async () => {
    const year = new Date().toLocaleDateString('en-CA', {
      timeZone: 'Asia/Bangkok',
      year: 'numeric',
    })
    vi.spyOn(api, 'getBookingStatusCounts').mockResolvedValue([
      { status: 'PENDING', count: 2 },
      { status: 'CONFIRMED', count: 0 },
      { status: 'REJECTED', count: 0 },
      { status: 'CANCELLED', count: 0 },
      { status: 'COMPLETED', count: 0 },
    ])
    vi.spyOn(api, 'getMonthlyBookingCounts').mockImplementation(async () =>
      JSON.parse(`[{"month":"${year}-01","count":2}]`),
    )

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    )

    expect(
      await screen.findByText(
      'Revenue data is unavailable from the server. Restart the backend to load the updated report.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Bookings by status' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('$0.00')).not.toBeInTheDocument()
  })
})
