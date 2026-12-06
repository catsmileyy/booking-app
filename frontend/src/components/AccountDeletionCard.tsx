import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { UserRole } from '../api/types'
import { api } from '../api/client'
import { useAuth } from '../auth/useAuth'
import { ErrorState } from './States'

type DeletableAccountRole = Extract<UserRole, 'CUSTOMER' | 'STAFF'>

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'An unexpected error occurred.'
}

export function AccountDeletionCard({
  role,
}: {
  role: DeletableAccountRole
}) {
  const { accessToken, logout, user } = useAuth()
  const navigate = useNavigate()
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  async function handleDelete() {
    if (!accessToken || !user || user.role !== role) {
      setDeleteError('Your session has expired. Please sign in again.')
      return
    }

    setIsDeleting(true)
    setDeleteError(null)
    try {
      if (role === 'STAFF') {
        await api.deleteOwnStaffAccount(accessToken)
      } else {
        await api.deleteOwnCustomerAccount(accessToken)
      }

      navigate('/customer', {
        replace: true,
        state: { accountDeleted: true },
      })
      logout()
    } catch (error: unknown) {
      setDeleteError(getErrorMessage(error))
    } finally {
      setIsDeleting(false)
    }
  }

  if (!user || user.role !== role) {
    return (
      <ErrorState message="Your session has expired. Please sign in again." />
    )
  }

  const accountType = role === 'STAFF' ? 'staff' : 'customer'

  return (
    <section
      className="customer-delete-card"
      aria-labelledby="delete-account-title"
    >
      <div>
        <p className="card-kicker">ACCOUNT REMOVAL</p>
        <h2 id="delete-account-title">Delete your account</h2>
        {/* <p>
          This permanently removes your {accountType} account. If related
          booking records prevent deletion, the server will explain why and
          your account will remain active.
        </p> */}
      </div>

      {!isConfirmingDelete ? (
        <button
          className="account-delete-button"
          type="button"
          onClick={() => {
            setDeleteError(null)
            setIsConfirmingDelete(true)
          }}
        >
          Delete account
        </button>
      ) : (
        <div className="account-delete-confirmation">
          <p>
            Are you sure you want to permanently delete this {accountType}
            account? You will be signed out.
          </p>
          {deleteError && (
            <p className="form-error" role="alert">
              {deleteError}
            </p>
          )}
          <div className="account-delete-actions">
            <button
              className="secondary-button"
              disabled={isDeleting}
              onClick={() => setIsConfirmingDelete(false)}
              type="button"
            >
              Keep account
            </button>
            <button
              className="account-delete-button"
              disabled={isDeleting}
              onClick={handleDelete}
              type="button"
            >
              {isDeleting ? 'Deleting account…' : 'Confirm deletion'}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
