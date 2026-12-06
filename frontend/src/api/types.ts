export type UserRole = 'CUSTOMER' | 'STAFF' | 'ADMIN'

export interface User {
  id: number
  username: string
  email: string | null
  name: string | null
  role: UserRole
}

export type ManagedAccountRole = UserRole

export interface CreateManagedAccountRequest {
  email: string
  name: string
  password: string
  role: ManagedAccountRole
  username: string
}

export type UpdateManagedAccountRequest = Partial<CreateManagedAccountRequest>

export interface LoginRequest {
  username: string
  password: string
}

export interface RegisterRequest extends LoginRequest {
  email: string
  name: string
}

export interface UpdateOwnProfileRequest {
  email?: string
  name?: string
  password?: string
  username?: string
}

export interface TokenResponse {
  accessToken: string
  expiresIn: number
}

export interface CheckoutScanSession {
  token: string
  expiresAt: string
}

export interface CheckoutScanStatus {
  status: 'pending' | 'scanned'
  expiresAt: string
}

export interface Room {
  id: number
  name: string
  description: string
  capacity: number
  amenities: string[]
  hourlyRate: string
  createdAt: string
  updatedAt: string
}

export interface CreateRoomRequest {
  name: string
  description: string
  capacity: number
  amenities: string[]
  hourlyRate: number
}

export type UpdateRoomRequest = Partial<CreateRoomRequest>

export interface RoomAvailabilityInterval {
  startAt: string
  endAt: string
}

export type BookingStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'COMPLETED'

export type StaffBookingDecision = Extract<
  BookingStatus,
  'CONFIRMED' | 'REJECTED'
>

export interface Booking {
  id: number
  customer: {
    id: number
    username: string
    name: string | null
  }
  room: {
    id: number
    name: string
    capacity: number
    hourlyRate: string
    amenities: string[]
  }
  startAt: string
  endAt: string
  guestCount: number
  status: BookingStatus
  subtotal: string
  cancellationFee: string
  cancellationReason: string | null
  createdAt: string
  updatedAt: string
}

export interface CreateBookingRequest {
  roomId: number
  startAt: string
  durationHours: number
  guestCount: number
}

export type UpdateBookingRequest = Partial<CreateBookingRequest> & {
  subtotal?: number
  cancellationFee?: number
}

export interface MonthlyBookingCount {
  month: string
  count: number
  revenue: string
}

export interface BookingStatusCount {
  status: BookingStatus
  count: number
}
