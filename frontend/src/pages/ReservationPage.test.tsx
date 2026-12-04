import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '../api/client'
import type { Room } from '../api/types'
import { ReservationPage } from './ReservationPage'

vi.mock('../auth/useAuth', () => ({
  useAuth: () => ({ accessToken: 'customer-token' }),
}))

const room: Room = {
  id: 3,
  name: 'Cedar Meeting Room',
  description: 'A meeting room.',
  capacity: 8,
  hourlyRate: '25.00',
  amenities: ['Whiteboard'],
  createdAt: '2030-01-01T00:00:00.000Z',
  updatedAt: '2030-01-01T00:00:00.000Z',
}

function getTomorrowInBangkok() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const values = new Map(parts.map(({ type, value }) => [type, value]))
  const tomorrow = new Date(
    Date.UTC(
      Number(values.get('year')),
      Number(values.get('month')) - 1,
      Number(values.get('day')) + 1,
    ),
  )
  return tomorrow.toISOString().slice(0, 10)
}

describe('reservation form', () => {
  beforeEach(() => {
    vi.spyOn(api, 'getRoom').mockResolvedValue(room)
    vi.spyOn(api, 'getRoomAvailability').mockImplementation(
      async (_roomId, date) => [
        {
          startAt: new Date(`${date}T10:00:00+07:00`).toISOString(),
          endAt: new Date(`${date}T12:00:00+07:00`).toISOString(),
        },
      ],
    )
  })

  it('refreshes available starts by duration and excludes starts outside room hours', async () => {
    render(
      <MemoryRouter initialEntries={['/rooms/3/reserve']}>
        <Routes>
          <Route path="/rooms/:roomId/reserve" element={<ReservationPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(
      await screen.findByRole('heading', {
        name: 'Reserve Cedar Meeting Room',
      }),
    ).toBeInTheDocument()

    const date = getTomorrowInBangkok()
    fireEvent.change(screen.getByLabelText('Booking date'), {
      target: { value: date },
    })
    await waitFor(() =>
      expect(api.getRoomAvailability).toHaveBeenLastCalledWith(
        room.id,
        date,
        expect.any(AbortSignal),
      ),
    )

    const oneHourStart = screen.getByRole('button', {
      name: /09:00\s*until 10:00/,
    })
    expect(oneHourStart).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /10:00\s*until 11:00/ }),
    ).not.toBeInTheDocument()
    fireEvent.click(oneHourStart)
    expect(oneHourStart).toHaveAttribute('aria-pressed', 'true')

    fireEvent.change(screen.getByLabelText('Duration'), {
      target: { value: '2' },
    })
    expect(
      await screen.findByRole('heading', { name: 'Choose a 2-hour block' }),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(api.getRoomAvailability).toHaveBeenLastCalledWith(
        room.id,
        date,
        expect.any(AbortSignal),
      ),
    )
    expect(
      screen.queryByRole('button', { name: /09:00\s*until 11:00/ }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /20:00\s*until 22:00/ }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /21:00\s*until 23:00/ }),
    ).not.toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Duration'), {
      target: { value: '8' },
    })
    expect(
      await screen.findByRole('heading', { name: 'Choose a 8-hour block' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /14:00\s*until 22:00/ }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /15:00\s*until 23:00/ }),
    ).not.toBeInTheDocument()
  })
})
