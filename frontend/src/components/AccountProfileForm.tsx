import { useState, type FormEvent } from 'react'
import type { UpdateOwnProfileRequest } from '../api/types'
import { api } from '../api/client'
import { useAuth } from '../auth/useAuth'
import { ErrorState } from './States'

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'An unexpected error occurred.'
}

export function AccountProfileForm() {
  const { accessToken, updateUser, user } = useAuth()
  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [username, setUsername] = useState(user?.username ?? '')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isPasswordChangeOpen, setIsPasswordChangeOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null)

  const profileChanged =
    name.trim() !== (user?.name ?? '') ||
    email.trim() !== (user?.email ?? '') ||
    username.trim() !== (user?.username ?? '')
  const passwordEntered =
    newPassword.length > 0 || confirmPassword.length > 0

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaveError(null)
    setSaveSuccess(null)

    if (!accessToken || !user) {
      setSaveError('Your session has expired. Please sign in again.')
      return
    }

    if (user.role !== 'CUSTOMER' && user.role !== 'STAFF') {
      setSaveError('This profile form is available to customers and staff.')
      return
    }

    if (newPassword !== confirmPassword) {
      setSaveError('The new password and confirmation do not match.')
      return
    }

    const changes: UpdateOwnProfileRequest = {}
    if (name.trim() !== (user.name ?? '')) changes.name = name.trim()
    if (email.trim() !== (user.email ?? '')) changes.email = email.trim()
    if (username.trim() !== user.username) {
      changes.username = username.trim()
    }
    if (newPassword !== '') changes.password = newPassword

    if (Object.keys(changes).length === 0) {
      setSaveError('Make a change before saving your account.')
      return
    }

    setIsSaving(true)
    try {
      const updatedUser =
        user.role === 'STAFF'
          ? await api.updateOwnStaffProfile(accessToken, changes)
          : await api.updateOwnCustomerProfile(accessToken, changes)
      updateUser(updatedUser)
      setName(updatedUser.name ?? '')
      setEmail(updatedUser.email ?? '')
      setUsername(updatedUser.username)
      setNewPassword('')
      setConfirmPassword('')
      setIsPasswordChangeOpen(false)
      setSaveSuccess('Your account details have been updated.')
    } catch (error: unknown) {
      setSaveError(getErrorMessage(error))
    } finally {
      setIsSaving(false)
    }
  }

  if (!user) {
    return (
      <ErrorState message="Your session has expired. Please sign in again." />
    )
  }

  return (
    <section
      className="customer-account-card"
      aria-labelledby="account-details-title"
    >
      <div className="customer-account-card-heading">
        <div>
          <p className="card-kicker">PROFILE</p>
          <h2 id="account-details-title">Account details</h2>
        </div>
        <span className="account-role-badge">{user.role}</span>
      </div>

      <form className="customer-account-form" onSubmit={handleSave}>
        <label htmlFor="account-name">Full name</label>
        <input
          autoComplete="name"
          id="account-name"
          maxLength={150}
          onChange={(event) => setName(event.target.value)}
          required
          value={name}
        />

        <label htmlFor="account-email">Email</label>
        <input
          autoComplete="email"
          id="account-email"
          maxLength={255}
          onChange={(event) => setEmail(event.target.value)}
          required
          type="email"
          value={email}
        />

        <label htmlFor="account-username">Username</label>
        <input
          autoComplete="username"
          id="account-username"
          maxLength={100}
          onChange={(event) => setUsername(event.target.value)}
          required
          value={username}
        />

        <button
          className="secondary-button account-password-toggle"
          type="button"
          disabled={isSaving}
          aria-expanded={isPasswordChangeOpen}
          aria-controls="account-password-fields"
          onClick={() => {
            setSaveError(null)
            setSaveSuccess(null)
            if (isPasswordChangeOpen) {
              setNewPassword('')
              setConfirmPassword('')
            }
            setIsPasswordChangeOpen((open) => !open)
          }}
        >
          {isPasswordChangeOpen ? 'Cancel password change' : 'Change password'}
        </button>

        {isPasswordChangeOpen && (
          <div className="account-password-fields" id="account-password-fields">
            <p className="card-kicker">PASSWORD CHANGE</p>
            <label htmlFor="account-new-password">New password</label>
            <input
              autoComplete="new-password"
              id="account-new-password"
              minLength={8}
              onChange={(event) => setNewPassword(event.target.value)}
              pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[@$!%*?&])[A-Za-z0-9@$!%*?&]{8,}"
              title="Use at least 8 characters with uppercase and lowercase letters, a number, and one of @$!%*?&."
              type="password"
              value={newPassword}
            />
            <label htmlFor="account-confirm-password">
              Confirm new password
            </label>
            <input
              autoComplete="new-password"
              id="account-confirm-password"
              onChange={(event) => setConfirmPassword(event.target.value)}
              type="password"
              value={confirmPassword}
            />
            <small>
              Use at least 8 characters with uppercase and lowercase letters, a
              number, and a special character (@$!%*?&).
            </small>
          </div>
        )}

        {saveError && (
          <p className="form-error" role="alert">
            {saveError}
          </p>
        )}
        {saveSuccess && (
          <p className="account-success-message" role="status">
            {saveSuccess}
          </p>
        )}

        <button
          className="primary-button customer-account-save"
          disabled={isSaving || (!profileChanged && !passwordEntered)}
          type="submit"
        >
          {isSaving ? 'Saving changes…' : 'Save changes'}
        </button>
      </form>
    </section>
  )
}
