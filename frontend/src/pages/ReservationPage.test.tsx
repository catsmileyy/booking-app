import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import QRCode from 'qrcode'
import { ApiError, api } from '../api/client'
import type { Booking, Room } from '../api/types'
import { ReservationPage } from './ReservationPage'
import { PaymentPage } from './PaymentPage'
import { BookingDetailPage } from './BookingDetailPage'
import { CheckoutScanPage } from './CheckoutScanPage'

vi.mock('../auth/useAuth', () => ({
  useAuth: () => ({ accessToken: 'customer-token' }),
}))

vi.mock('qrcode', () => ({
  default: {
    toDataURL: vi.fn().mockResolvedValue('data:image/png;base64,demo-qr'),
  },
}))

afterEach(() => {
  vi.unstubAllEnvs()
})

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

const booking: Booking = {
  id: 44,
  customer: { id: 5, username: 'customer', name: 'Customer' },
  room: {
    id: room.id,
    name: room.name,
    capacity: room.capacity,
    hourlyRate: room.hourlyRate,
    amenities: room.amenities,
  },
  startAt: '2035-06-15T02:00:00.000Z',
  endAt: '2035-06-15T03:00:00.000Z',
  guestCount: 2,
  status: 'PENDING',
  subtotal: '25.00',
  cancellationFee: '2.50',
  cancellationReason: null,
  createdAt: '2035-01-01T00:00:00.000Z',
  updatedAt: '2035-01-01T00:00:00.000Z',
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

function configureCheckoutScan() {
  const token = 'f04de6f8-0eec-47dc-8ba3-c473548f288f'
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString()
  let scanned = false

  vi.spyOn(api, 'createCheckoutScanSession').mockResolvedValue({
    token,
    expiresAt,
  })
  vi.spyOn(api, 'getCheckoutScanStatus').mockImplementation(async () => ({
    status: scanned ? 'scanned' : 'pending',
    expiresAt,
  }))
  vi.spyOn(api, 'acknowledgeCheckoutScan').mockImplementation(async () => {
    scanned = true
    return { status: 'scanned', expiresAt }
  })

  return async function scanFromSecondDevice() {
    const scanPage = render(
      <MemoryRouter initialEntries={[`/checkout/scan/${token}`]}>
        <Routes>
          <Route
            path="/checkout/scan/:token"
            element={<CheckoutScanPage />}
          />
        </Routes>
      </MemoryRouter>,
    )
    expect(
      await within(scanPage.container).findByText(
        /checkout is continuing on your other device/i,
      ),
    ).toBeInTheDocument()
  }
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

  it('uses the computer mDNS hostname for QR scans when configured', async () => {
    vi.stubEnv('VITE_CHECKOUT_SCAN_HOSTNAME', 'roomfolk-host')
    vi.spyOn(api, 'createCheckoutScanSession').mockResolvedValue({
      token: 'f04de6f8-0eec-47dc-8ba3-c473548f288f',
      expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    })
    vi.spyOn(api, 'getCheckoutScanStatus').mockResolvedValue({
      status: 'pending',
      expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    })

    render(
      <MemoryRouter
        initialEntries={[
          {
            pathname: '/customer/checkout',
            state: {
              kind: 'reservation',
              booking: {
                roomId: room.id,
                startAt: '2035-06-15T08:00:00+07:00',
                durationHours: 1,
                guestCount: 1,
              },
              room: {
                id: room.id,
                name: room.name,
                hourlyRate: room.hourlyRate,
              },
              date: '2035-06-15',
              startHour: 8,
              durationHours: 1,
              guestCount: 1,
              subtotal: 25,
            },
          },
        ]}
      >
        <Routes>
          <Route path="/customer/checkout" element={<PaymentPage />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByRole('img')).toBeInTheDocument()
    expect(QRCode.toDataURL).toHaveBeenCalledWith(
      `http://roomfolk-host.local:${window.location.port || '5173'}/checkout/scan/f04de6f8-0eec-47dc-8ba3-c473548f288f`,
      expect.any(Object),
    )
  })

  it('creates a pending booking only after reservation checkout is confirmed', async () => {
    const scanFromSecondDevice = configureCheckoutScan()
    vi.spyOn(api, 'createBooking').mockResolvedValue(booking)
    render(
      <MemoryRouter initialEntries={['/customer/rooms/3/reserve']}>
        <Routes>
          <Route
            path="/customer/rooms/:roomId/reserve"
            element={<ReservationPage />}
          />
          <Route path="/customer/checkout" element={<PaymentPage />} />
        </Routes>
      </MemoryRouter>,
    )

    await screen.findByRole('heading', { name: 'Reserve Cedar Meeting Room' })
    const date = getTomorrowInBangkok()
    fireEvent.change(screen.getByLabelText('Booking date'), {
      target: { value: date },
    })
    const availableStart = await screen.findByRole('button', {
      name: /08:00\s*until 09:00/,
    })
    fireEvent.click(availableStart)
    fireEvent.click(
      screen.getByRole('button', { name: 'Request reservation' }),
    )

    expect(
      await screen.findByRole('heading', { name: 'Review your reservation' }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('img', {
        name: 'Demo checkout scan code. Scan it with another device to unlock checkout.',
      }),
    ).toHaveAttribute('src', 'data:image/png;base64,demo-qr')
    expect(api.createBooking).not.toHaveBeenCalled()
    expect(screen.getByText('$25.00')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Scan QR to continue' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Confirm reservation' }),
    ).not.toBeInTheDocument()

    await scanFromSecondDevice()

    expect(
      await screen.findByRole('heading', { name: 'Your room is requested.' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/is pending/)).toBeInTheDocument()
    expect(api.createBooking).toHaveBeenCalledWith(
      'customer-token',
      expect.objectContaining({
        roomId: room.id,
        startAt: `${date}T08:00:00+07:00`,
        durationHours: 1,
        guestCount: 1,
      }),
    )
  })

  it('returns to reservation selection when the server reports a checkout conflict', async () => {
    const scanFromSecondDevice = configureCheckoutScan()
    vi.spyOn(api, 'createBooking').mockRejectedValue(
      new ApiError({
        status: 409,
        message: 'This room is no longer available for the selected time.',
      }),
    )
    render(
      <MemoryRouter initialEntries={['/customer/rooms/3/reserve']}>
        <Routes>
          <Route
            path="/customer/rooms/:roomId/reserve"
            element={<ReservationPage />}
          />
          <Route path="/customer/checkout" element={<PaymentPage />} />
        </Routes>
      </MemoryRouter>,
    )

    await screen.findByRole('heading', { name: 'Reserve Cedar Meeting Room' })
    const date = getTomorrowInBangkok()
    fireEvent.change(screen.getByLabelText('Booking date'), {
      target: { value: date },
    })
    fireEvent.click(
      await screen.findByRole('button', { name: /08:00\s*until 09:00/ }),
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Request reservation' }),
    )
    await screen.findByRole('heading', { name: 'Review your reservation' })
    await scanFromSecondDevice()

    expect(
      await screen.findByRole('alert', {}, { timeout: 5000 }),
    ).toHaveTextContent(
      'That time was booked while you were checking out. No booking was created.',
    )
    fireEvent.click(screen.getByRole('link', { name: 'Choose another time' }))
    expect(
      await screen.findByRole('heading', { name: 'Reserve Cedar Meeting Room' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Booking date')).toHaveValue(date)
  })

  it('cancels a booking only after the cancellation checkout is confirmed', async () => {
    const scanFromSecondDevice = configureCheckoutScan()
    vi.spyOn(api, 'getBooking').mockResolvedValue(booking)
    vi.spyOn(api, 'cancelBooking').mockResolvedValue({
      ...booking,
      status: 'CANCELLED',
    })
    render(
      <MemoryRouter initialEntries={['/customer/bookings/44']}>
        <Routes>
          <Route
            path="/customer/bookings/:bookingId"
            element={<BookingDetailPage />}
          />
          <Route
            path="/customer/bookings/:bookingId/checkout"
            element={<PaymentPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    await screen.findByRole('heading', { name: 'Cedar Meeting Room' })
    fireEvent.click(screen.getByRole('button', { name: 'Cancel booking' }))
    fireEvent.click(
      screen.getByRole('button', { name: 'Continue to checkout' }),
    )

    expect(
      await screen.findByRole('heading', { name: 'Review cancellation' }),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('img', {
        name: 'Demo checkout scan code. Scan it with another device to unlock checkout.',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText('$2.50')).toBeInTheDocument()
    expect(api.cancelBooking).not.toHaveBeenCalled()
    expect(
      screen.queryByRole('button', { name: 'Scan QR to continue' }),
    ).not.toBeInTheDocument()

    await scanFromSecondDevice()

    expect(
      await screen.findByRole('heading', {
        name: 'Your reservation is cancelled.',
      }),
    ).toBeInTheDocument()
    expect(api.cancelBooking).toHaveBeenCalledWith('customer-token', 44)
  })

  it('cancels a zero-fee booking without opening checkout', async () => {
    vi.spyOn(api, 'getBooking').mockResolvedValue({
      ...booking,
      cancellationFee: '0.00',
    })
    vi.spyOn(api, 'cancelBooking').mockResolvedValue({
      ...booking,
      cancellationFee: '0.00',
      status: 'CANCELLED',
    })
    render(
      <MemoryRouter initialEntries={['/customer/bookings/44']}>
        <Routes>
          <Route
            path="/customer/bookings/:bookingId"
            element={<BookingDetailPage />}
          />
          <Route
            path="/customer/bookings/:bookingId/checkout"
            element={<PaymentPage />}
          />
        </Routes>
      </MemoryRouter>,
    )

    await screen.findByRole('heading', { name: 'Cedar Meeting Room' })
    fireEvent.click(screen.getByRole('button', { name: 'Cancel booking' }))
    fireEvent.click(
      screen.getByRole('button', { name: 'Confirm cancellation' }),
    )

    await waitFor(() =>
      expect(api.cancelBooking).toHaveBeenCalledWith('customer-token', 44),
    )
    expect(
      screen.queryByRole('heading', { name: 'Review cancellation' }),
    ).not.toBeInTheDocument()
  })
})
