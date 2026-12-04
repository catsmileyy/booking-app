import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { User } from './api/types'
import { useAuth } from './auth/useAuth'
import App from './App'

vi.mock('./auth/useAuth', () => ({ useAuth: vi.fn() }))
vi.mock('./pages/LoginPage', () => ({
  LoginPage: () => <h1>Sign in page</h1>,
}))
vi.mock('./pages/RoomsPage', () => ({
  RoomsPage: () => <h1>Customer rooms page</h1>,
}))
vi.mock('./pages/DashboardPage', () => ({
  DashboardPage: () => <h1>Staff dashboard page</h1>,
}))
vi.mock('./pages/AdminAccountsPage', () => ({
  AdminAccountsPage: () => <h1>Admin accounts page</h1>,
}))
vi.mock('./pages/RoomManagementPage', () => ({
  RoomManagementPage: () => <h1>Room management page</h1>,
}))
vi.mock('./pages/CustomerAccountPage', () => ({
  CustomerAccountPage: () => <h1>Customer account page</h1>,
}))
vi.mock('./pages/StaffAccountPage', () => ({
  StaffAccountPage: () => <h1>Staff account page</h1>,
}))

const mockedUseAuth = vi.mocked(useAuth)

function mockUser(role: User['role']): User {
  return {
    id: 1,
    username: `test.${role.toLowerCase()}`,
    name: 'Test User',
    email: 'test@example.com',
    role,
  }
}

function renderRoute(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('protected frontend routes', () => {
  beforeEach(() => {
    mockedUseAuth.mockReturnValue({
      status: 'anonymous',
      user: null,
      accessToken: null,
      error: null,
      login: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
      retrySession: vi.fn(),
    })
  })

  it('redirects an anonymous visitor to sign in for protected customer pages', () => {
    renderRoute('/customer/bookings')

    expect(
      screen.getByRole('heading', { name: 'Sign in page' }),
    ).toBeInTheDocument()
  })

  it('allows customers into customer pages and redirects them away from staff routes', () => {
    mockedUseAuth.mockReturnValue({
      status: 'authenticated',
      user: mockUser('CUSTOMER'),
      accessToken: 'customer-token',
      error: null,
      login: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
      retrySession: vi.fn(),
    })

    const customerView = renderRoute('/customer/account')
    expect(
      screen.getByRole('heading', { name: 'Customer account page' }),
    ).toBeInTheDocument()

    customerView.unmount()
    renderRoute('/staff/accounts')
    expect(
      screen.getByRole('heading', { name: 'Customer rooms page' }),
    ).toBeInTheDocument()
  })

  it('allows staff room management but redirects staff from admin-only routes', () => {
    mockedUseAuth.mockReturnValue({
      status: 'authenticated',
      user: mockUser('STAFF'),
      accessToken: 'staff-token',
      error: null,
      login: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
      retrySession: vi.fn(),
    })

    const staffView = renderRoute('/staff/rooms')
    expect(
      screen.getByRole('heading', { name: 'Room management page' }),
    ).toBeInTheDocument()

    staffView.unmount()
    renderRoute('/staff/accounts')
    expect(
      screen.getByRole('heading', { name: 'Staff dashboard page' }),
    ).toBeInTheDocument()
  })

  it('allows admins into account management', () => {
    mockedUseAuth.mockReturnValue({
      status: 'authenticated',
      user: mockUser('ADMIN'),
      accessToken: 'admin-token',
      error: null,
      login: vi.fn(),
      logout: vi.fn(),
      updateUser: vi.fn(),
      retrySession: vi.fn(),
    })

    renderRoute('/staff/accounts')

    expect(
      screen.getByRole('heading', { name: 'Admin accounts page' }),
    ).toBeInTheDocument()
  })
})
