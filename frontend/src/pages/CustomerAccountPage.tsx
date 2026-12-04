import { Link } from 'react-router-dom'
import { AccountDeletionCard } from '../components/AccountDeletionCard'
import { AccountProfileForm } from '../components/AccountProfileForm'

export function CustomerAccountPage() {
  return (
    <div className="customer-account-page">
      <Link className="room-detail-back" to="/customer">
        <span aria-hidden="true">←</span> Back to room directory
      </Link>

      <header className="customer-account-heading">
        <p className="eyebrow">CUSTOMER SETTINGS</p>
        <h1>My account</h1>
        <p>Update your profile and sign-in details, or delete your account.</p>
      </header>

      <AccountProfileForm />
      <AccountDeletionCard role="CUSTOMER" />
    </div>
  )
}
