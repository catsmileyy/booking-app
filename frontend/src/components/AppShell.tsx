import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

export function AppShell() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const isCustomer = user?.role === 'CUSTOMER'
  const isGuest = !user
  const home = isCustomer || isGuest ? '/customer' : '/staff'
  const initials = (user?.name || user?.username || 'U')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

  function handleLogout() {
    logout()
    navigate('/customer', { replace: true })
  }

  return (
    <div
      className={`app-shell ${isCustomer || isGuest ? 'customer-theme' : 'staff-theme'}`}
    >
      <header className="topbar">
        <NavLink className="brand" to={home} aria-label="Roomfolk home">
          <span className="brand-mark" aria-hidden="true">R</span>
          <span>roomfolk</span>
        </NavLink>

        <nav className="primary-nav" aria-label="Main navigation">
          <span className="nav-section-label">
            {isGuest
              ? 'EXPLORE ROOMFOLK'
              : isCustomer
                ? 'CUSTOMER SPACE'
                : 'STAFF CONSOLE'}
          </span>
          {isGuest ? (
            <NavLink to="/customer" end>
              Discover
            </NavLink>
          ) : isCustomer ? (
            <>
              <NavLink to="/customer" end>
                Discover
              </NavLink>
              <NavLink to="/customer/bookings">My bookings</NavLink>
              <NavLink to="/customer/account">My account</NavLink>
            </>
          ) : (
            <>
              <NavLink to="/staff" end>
                Overview
              </NavLink>
              <NavLink to="/staff/bookings">Bookings</NavLink>
              <NavLink to="/staff/rooms">Rooms</NavLink>
              {user?.role === 'STAFF' && (
                <NavLink to="/staff/account">My account</NavLink>
              )}
              {user?.role === 'ADMIN' && (
                <NavLink to="/staff/accounts">Accounts</NavLink>
              )}
            </>
          )}
        </nav>

        <div className="account-menu">
          {user ? (
            <>
              <span className="account-avatar" aria-hidden="true">
                {initials}
              </span>
              <span className="account-identity">
                <strong>{user.name || user.username}</strong>
                <span>{user.role}</span>
              </span>
              <button
                className="text-button"
                type="button"
                onClick={handleLogout}
              >
                Log out
              </button>
            </>
          ) : (
            <div className="guest-account-actions">
              <Link className="guest-sign-in" to="/login">
                Sign in
              </Link>
              <Link className="guest-register" to="/register">
                Create account
              </Link>
            </div>
          )}
        </div>
      </header>
      <main className="page-content">
        <Outlet />
      </main>
      <footer className="app-footer">
        <span>ROOMFOLK · ROOM BOOKING</span>
        <span>Thoughtful spaces, made simple.</span>
      </footer>
    </div>
  )
}
