import type {
  Booking,
  CheckoutScanSession,
  CheckoutScanStatus,
  BookingStatusCount,
  CreateBookingRequest,
  CreateRoomRequest,
  CreateManagedAccountRequest,
  LoginRequest,
  ManagedAccountRole,
  MonthlyBookingCount,
  RegisterRequest,
  Room,
  RoomAvailabilityInterval,
  StaffBookingDecision,
  TokenResponse,
  UpdateManagedAccountRequest,
  UpdateBookingRequest,
  UpdateOwnProfileRequest,
  UpdateRoomRequest,
  User,
} from './types'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(
  /\/+$/,
  '',
)
const UNAUTHORIZED_EVENT = 'room-booking:unauthorized'

export interface ApiErrorResponse {
  status: number
  message: string | string[]
  errorCode?: string
  timestamp?: string
  path?: string
}

export class ApiError extends Error {
  readonly status: number
  readonly errorCode?: string
  readonly timestamp?: string
  readonly path?: string

  constructor(response: ApiErrorResponse) {
    const message = Array.isArray(response.message)
      ? response.message.join('; ')
      : response.message
    super(message || `Request failed with status ${response.status}`)
    this.name = 'ApiError'
    this.status = response.status
    this.errorCode = response.errorCode
    this.timestamp = response.timestamp
    this.path = response.path
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  token?: string
  body?: unknown
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { token, body, headers, ...init } = options
  const requestHeaders = new Headers(headers)
  requestHeaders.set('Accept', 'application/json')

  if (body !== undefined) {
    requestHeaders.set('Content-Type', 'application/json')
  }
  if (token) {
    requestHeaders.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: requestHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  if (response.status === 401 && token) {
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
  }

  if (response.status === 204) {
    return undefined as T
  }

  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(toApiErrorResponse(payload, response.status))
  }

  if (payload === null) {
    throw new Error(`The API returned an empty or invalid response for ${path}.`)
  }

  return payload as T
}

function toApiErrorResponse(payload: unknown, status: number): ApiErrorResponse {
  if (typeof payload === 'object' && payload !== null) {
    const candidate = payload as Partial<ApiErrorResponse>
    return {
      status:
        typeof candidate.status === 'number' ? candidate.status : status,
      message:
        typeof candidate.message === 'string' ||
        (Array.isArray(candidate.message) &&
          candidate.message.every((item) => typeof item === 'string'))
          ? candidate.message
          : `Request failed with status ${status}`,
      errorCode:
        typeof candidate.errorCode === 'string'
          ? candidate.errorCode
          : undefined,
      timestamp:
        typeof candidate.timestamp === 'string'
          ? candidate.timestamp
          : undefined,
      path: typeof candidate.path === 'string' ? candidate.path : undefined,
    }
  }

  return { status, message: `Request failed with status ${status}` }
}

export const api = {
  login(credentials: LoginRequest) {
    return request<TokenResponse>('/auth/login', {
      method: 'POST',
      body: credentials,
    })
  },

  registerCustomer(account: RegisterRequest) {
    return request<User>('/users/register', {
      method: 'POST',
      body: account,
    })
  },

  getCurrentUser(token: string) {
    return request<User>('/users/me', { token })
  },

  getAccounts(
    token: string,
    role?: ManagedAccountRole,
    signal?: AbortSignal,
  ) {
    const query = role ? `?${new URLSearchParams({ role }).toString()}` : ''
    return request<User[]>(`/users/accounts${query}`, { token, signal })
  },

  createManagedAccount(token: string, account: CreateManagedAccountRequest) {
    return request<User>('/users/accounts', {
      method: 'POST',
      token,
      body: account,
    })
  },

  updateManagedAccount(
    token: string,
    accountId: number,
    changes: UpdateManagedAccountRequest,
  ) {
    return request<User>(`/users/accounts/${accountId}`, {
      method: 'PATCH',
      token,
      body: changes,
    })
  },

  deleteManagedAccount(token: string, accountId: number) {
    return request<void>(`/users/accounts/${accountId}`, {
      method: 'DELETE',
      token,
    })
  },

  updateOwnCustomerProfile(
    token: string,
    changes: UpdateOwnProfileRequest,
  ) {
    return request<User>('/users/customers/me', {
      method: 'PATCH',
      token,
      body: changes,
    })
  },

  updateOwnStaffProfile(token: string, changes: UpdateOwnProfileRequest) {
    return request<User>('/users/staff/me', {
      method: 'PATCH',
      token,
      body: changes,
    })
  },

  deleteOwnCustomerAccount(token: string) {
    return request<void>('/users/customers/me', {
      method: 'DELETE',
      token,
    })
  },

  deleteOwnStaffAccount(token: string) {
    return request<void>('/users/staff/me', {
      method: 'DELETE',
      token,
    })
  },

  getRooms(signal?: AbortSignal) {
    return request<Room[]>('/rooms', { signal })
  },

  getRoom(roomId: number, signal?: AbortSignal) {
    return request<Room>(`/rooms/${roomId}`, { signal })
  },

  createRoom(token: string, room: CreateRoomRequest) {
    return request<Room>('/rooms', { method: 'POST', token, body: room })
  },

  updateRoom(token: string, roomId: number, changes: UpdateRoomRequest) {
    return request<Room>(`/rooms/${roomId}`, {
      method: 'PATCH',
      token,
      body: changes,
    })
  },

  deleteRoom(token: string, roomId: number) {
    return request<void>(`/rooms/${roomId}`, { method: 'DELETE', token })
  },

  getRoomAvailability(
    roomId: number,
    date: string,
    signal?: AbortSignal,
  ) {
    const query = new URLSearchParams({ date })
    return request<RoomAvailabilityInterval[]>(
      `/rooms/${roomId}/availability?${query.toString()}`,
      { signal },
    )
  },

  getBookings(token: string, signal?: AbortSignal) {
    return request<Booking[]>('/bookings', { token, signal })
  },

  getBooking(token: string, bookingId: number, signal?: AbortSignal) {
    return request<Booking>(`/bookings/${bookingId}`, { token, signal })
  },

  createCheckoutScanSession(token: string, signal?: AbortSignal) {
    return request<CheckoutScanSession>('/checkout-scans', {
      method: 'POST',
      token,
      signal,
    })
  },

  getCheckoutScanStatus(
    token: string,
    scanToken: string,
    signal?: AbortSignal,
  ) {
    return request<CheckoutScanStatus>(
      `/checkout-scans/${encodeURIComponent(scanToken)}`,
      { token, signal },
    )
  },

  acknowledgeCheckoutScan(scanToken: string, signal?: AbortSignal) {
    return request<CheckoutScanStatus>(
      `/checkout-scans/${encodeURIComponent(scanToken)}/scan`,
      { method: 'POST', signal },
    )
  },

  cancelBooking(token: string, bookingId: number) {
    return request<Booking>(`/bookings/${bookingId}/cancel`, {
      method: 'PATCH',
      token,
    })
  },

  updateBookingStatus(
    token: string,
    bookingId: number,
    status: StaffBookingDecision,
  ) {
    return request<Booking>(`/bookings/${bookingId}/status`, {
      method: 'PATCH',
      token,
      body: { status },
    })
  },

  updateBooking(
    token: string,
    bookingId: number,
    changes: UpdateBookingRequest,
  ) {
    return request<Booking>(`/bookings/${bookingId}`, {
      method: 'PATCH',
      token,
      body: changes,
    })
  },

  createBooking(token: string, booking: CreateBookingRequest) {
    return request<Booking>('/bookings', {
      method: 'POST',
      token,
      body: booking,
    })
  },

  getBookingStatusCounts(token: string, signal?: AbortSignal) {
    return request<BookingStatusCount[]>('/bookings/reports/status-counts', {
      token,
      signal,
    })
  },

  getMonthlyBookingCounts(
    token: string,
    startDate: string,
    endDate: string,
    signal?: AbortSignal,
  ) {
    const query = new URLSearchParams({ startDate, endDate })
    return request<MonthlyBookingCount[]>(
      `/bookings/reports/monthly-counts?${query.toString()}`,
      { token, signal },
    )
  },
}

export function subscribeToUnauthorized(handler: () => void) {
  window.addEventListener(UNAUTHORIZED_EVENT, handler)
  return () => window.removeEventListener(UNAUTHORIZED_EVENT, handler)
}

export const apiBaseUrl = API_BASE_URL
