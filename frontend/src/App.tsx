import { Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import type { UserRole } from './api/types'
import { useAuth } from './auth/useAuth'
import { AppShell } from './components/AppShell'
import { ErrorState, LoadingState } from './components/States'
import { getRequestedLocation } from './auth/return-location'
import { LoginPage } from './pages/LoginPage'
import { RegistrationPage } from './pages/RegistrationPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { BookingsPage } from './pages/BookingsPage'
import { BookingDetailPage } from './pages/BookingDetailPage'
import { DashboardPage } from './pages/DashboardPage'
import { AdminAccountsPage } from './pages/AdminAccountsPage'
import { CustomerAccountPage } from './pages/CustomerAccountPage'
import { RoomDetailPage } from './pages/RoomDetailPage'
import { RoomManagementPage } from './pages/RoomManagementPage'
import { ReservationPage } from './pages/ReservationPage'
import { PaymentPage } from './pages/PaymentPage'
import { CheckoutScanPage } from './pages/CheckoutScanPage'
import { RoomsPage } from './pages/RoomsPage'
import { StaffAccountPage } from './pages/StaffAccountPage'
import './App.css'

function RequireAuth() {
  const { status, user, error, retrySession } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return <LoadingState label="Restoring your session" />
  }

  if (status === 'error') {
    return (
      <main className="standalone-page">
        <ErrorState message={error ?? 'Unable to restore your session.'}>
          <button className="secondary-button" onClick={retrySession} type="button">
            Try again
          </button>
          <Link
            className="secondary-button"
            to="/login"
            state={{ from: location }}
          >
            Continue to sign in
          </Link>
        </ErrorState>
      </main>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}

function RequireRole({ allowedRoles }: { allowedRoles: UserRole[] }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (!allowedRoles.includes(user.role)) {
    return (
      <Navigate
        to={user.role === 'CUSTOMER' ? '/customer' : '/staff'}
        replace
      />
    )
  }
  return <Outlet />
}

function HomeRedirect() {
  const { status, user } = useAuth()
  if (status === 'loading') {
    return <LoadingState label="Restoring your session" />
  }
  return (
    <Navigate
      to={user ? getRoleHome(user.role) : '/customer'}
      replace
    />
  )
}

function getRoleHome(role: UserRole) {
  return role === 'CUSTOMER' ? '/customer' : '/staff'
}

function LoginRoute() {
  const { status, user } = useAuth()
  const location = useLocation()
  const destination = getRequestedLocation(location.state)

  if (status === 'loading') {
    return <LoadingState label="Restoring your session" />
  }
  if (user) {
    return (
      <Navigate to={destination ?? getRoleHome(user.role)} replace />
    )
  }
  return <LoginPage />
}

function RegistrationRoute() {
  const { status, user } = useAuth()
  const location = useLocation()
  const destination = getRequestedLocation(location.state)

  if (status === 'loading') {
    return <LoadingState label="Restoring your session" />
  }
  if (user) {
    return (
      <Navigate to={destination ?? getRoleHome(user.role)} replace />
    )
  }
  return <RegistrationPage />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginRoute />} />
      <Route path="/register" element={<RegistrationRoute />} />
      <Route path="/checkout/scan/:token" element={<CheckoutScanPage />} />
      <Route element={<AppShell />}>
        <Route index element={<HomeRedirect />} />
        <Route path="customer" element={<RoomsPage />} />
        <Route path="customer/rooms/:roomId" element={<RoomDetailPage />} />
      </Route>
      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route element={<RequireRole allowedRoles={['CUSTOMER']} />}>
            <Route
              path="customer/rooms/:roomId/reserve"
              element={<ReservationPage />}
            />
            <Route
              path="customer/checkout"
              element={<PaymentPage />}
            />
            <Route
              path="customer/bookings"
              element={<BookingsPage />}
            />
            <Route
              path="customer/bookings/:bookingId/checkout"
              element={<PaymentPage />}
            />
            <Route
              path="customer/bookings/:bookingId"
              element={<BookingDetailPage />}
            />
            <Route
              path="customer/account"
              element={<CustomerAccountPage />}
            />
          </Route>
          <Route element={<RequireRole allowedRoles={['STAFF', 'ADMIN']} />}>
            <Route
              path="staff"
              element={<DashboardPage />}
            />
            <Route
              path="staff/bookings"
              element={<BookingsPage />}
            />
            <Route
              path="staff/bookings/:bookingId"
              element={<BookingDetailPage />}
            />
            <Route
              path="staff/rooms"
              element={<RoomManagementPage />}
            />
            <Route element={<RequireRole allowedRoles={['STAFF']} />}>
              <Route
                path="staff/account"
                element={<StaffAccountPage />}
              />
            </Route>
          </Route>
          <Route element={<RequireRole allowedRoles={['ADMIN']} />}>
            <Route
              path="staff/accounts"
              element={<AdminAccountsPage />}
            />
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
