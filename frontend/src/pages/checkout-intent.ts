import type { CreateBookingRequest, Room } from '../api/types'

export interface ReservationCheckoutIntent {
  kind: 'reservation'
  booking: CreateBookingRequest
  room: Pick<Room, 'id' | 'name' | 'hourlyRate'>
  date: string
  startHour: number
  durationHours: number
  guestCount: number
  subtotal: number
}

export function isReservationCheckoutIntent(
  value: unknown,
): value is ReservationCheckoutIntent {
  if (typeof value !== 'object' || value === null) return false

  const intent = value as Partial<ReservationCheckoutIntent>
  const booking = intent.booking
  const room = intent.room
  const hourlyRate =
    typeof room === 'object' && room !== null
      ? Number(room.hourlyRate)
      : Number.NaN

  return (
    intent.kind === 'reservation' &&
    typeof intent.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(intent.date) &&
    !Number.isNaN(Date.parse(`${intent.date}T00:00:00+07:00`)) &&
    typeof intent.startHour === 'number' &&
    Number.isInteger(intent.startHour) &&
    intent.startHour >= 8 &&
    typeof intent.durationHours === 'number' &&
    Number.isInteger(intent.durationHours) &&
    intent.durationHours >= 1 &&
    intent.durationHours <= 8 &&
    intent.startHour + intent.durationHours <= 22 &&
    typeof intent.guestCount === 'number' &&
    Number.isInteger(intent.guestCount) &&
    intent.guestCount >= 1 &&
    typeof intent.subtotal === 'number' &&
    Number.isFinite(intent.subtotal) &&
    intent.subtotal >= 0 &&
    typeof room === 'object' &&
    room !== null &&
    Number.isSafeInteger(room.id) &&
    typeof room.name === 'string' &&
    typeof room.hourlyRate === 'string' &&
    Number.isFinite(hourlyRate) &&
    hourlyRate >= 0 &&
    typeof booking === 'object' &&
    booking !== null &&
    booking.roomId === room.id &&
    booking.startAt ===
      `${intent.date}T${String(intent.startHour).padStart(2, '0')}:00:00+07:00` &&
    booking.durationHours === intent.durationHours &&
    booking.guestCount === intent.guestCount
  )
}

export function getReservationDraft(value: unknown) {
  if (typeof value !== 'object' || value === null) return null

  const draft = (value as { reservationDraft?: unknown }).reservationDraft
  return isReservationCheckoutIntent(draft) ? draft : null
}
