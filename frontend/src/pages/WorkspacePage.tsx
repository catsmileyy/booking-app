import { Link } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { EmptyState } from '../components/States'

type Area = 'customer' | 'staff'
type Section = 'overview' | 'bookings' | 'rooms' | 'accounts'

const sectionCopy: Record<Section, { title: string; description: string }> = {
  overview: {
    title: 'A little more room to do great things.',
    description:
      'Your room-booking workspace is ready. We’re building out the tools for finding and managing spaces.',
  },
  bookings: {
    title: 'Bookings',
    description: 'Your booking activity will live here.',
  },
  rooms: {
    title: 'Room management',
    description: 'Manage the spaces available to your customers.',
  },
  accounts: {
    title: 'Account management',
    description: 'Manage staff and customer access to Roomfolk.',
  },
}

export function WorkspacePage({
  area,
  section,
}: {
  area: Area
  section: Section
}) {
  const { user } = useAuth()
  const content = sectionCopy[section]
  const isCustomer = area === 'customer'

  return (
    <div className={`workspace-page ${isCustomer ? 'customer-workspace' : 'staff-workspace'}`}>
      <div className="workspace-heading">
        <p className="eyebrow">
          {isCustomer ? 'YOUR ROOMFOLK' : `${user?.role} WORKSPACE`}
        </p>
        <h1>{section === 'overview' ? `Good to have you, ${user?.name?.split(' ')[0] || user?.username}.` : content.title}</h1>
        <p>{content.description}</p>
      </div>

      {section === 'overview' ? (
        <section className="welcome-card">
          <div className="welcome-copy">
            <span className="card-kicker">{isCustomer ? 'YOUR NEXT GOOD IDEA STARTS HERE' : 'THE SPACE BEHIND THE WORK'}</span>
            <h2>{content.title}</h2>
            <p>{content.description}</p>
            {isCustomer ? (
              <Link className="secondary-button" to="/customer/bookings">
                View my bookings <span aria-hidden="true">→</span>
              </Link>
            ) : (
              <Link className="secondary-button" to="/staff/bookings">
                Open bookings <span aria-hidden="true">→</span>
              </Link>
            )}
          </div>
          <div className="welcome-art" aria-hidden="true">
            <div className="art-sun" />
            <div className="art-room">
              <div className="art-window" />
              <div className="art-table" />
              <div className="art-chair art-chair-left" />
              <div className="art-chair art-chair-right" />
              <div className="art-plant"><i /><i /><i /></div>
            </div>
            <span className="art-label">ROOM 01 · READY WHEN YOU ARE</span>
          </div>
        </section>
      ) : (
        <EmptyState
          title={section === 'bookings' ? 'No booking data yet' : `No ${section} to show yet`}
          message="This screen is part of the shared app foundation. The related booking and management flows are coming in the next implementation steps."
        />
      )}

      <section className="foundation-note">
        <span className="foundation-number">01</span>
        <div>
          <strong>Foundation in place</strong>
          <p>Sign-in, role-aware navigation, protected pages, and API error handling are ready for the next flows.</p>
        </div>
        <span className="foundation-status">READY TO BUILD</span>
      </section>
    </div>
  )
}
