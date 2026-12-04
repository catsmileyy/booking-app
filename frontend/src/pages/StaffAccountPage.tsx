import { Link } from 'react-router-dom'
import { AccountDeletionCard } from '../components/AccountDeletionCard'
import { AccountProfileForm } from '../components/AccountProfileForm'

export function StaffAccountPage() {
  return (
    <div className="customer-account-page">
      <Link className="room-detail-back" to="/staff">
        <span aria-hidden="true">←</span> Back to staff overview
      </Link>

      <header className="customer-account-heading">
        <p className="eyebrow">STAFF SETTINGS</p>
        <h1>My account</h1>
        <p>Update your profile and sign-in details.</p>
      </header>

      <AccountProfileForm />
      <AccountDeletionCard role="STAFF" />
    </div>
  )
}
