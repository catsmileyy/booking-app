import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ApiError, api } from '../api/client'
import { getRequestedLocation } from '../auth/return-location'
import {
  meetsPasswordPolicy,
  PASSWORD_POLICY_MESSAGE,
} from '../auth/password-policy'
import { useAuth } from '../auth/useAuth'

function getErrorMessage(error: unknown) {
  return error instanceof ApiError || error instanceof Error
    ? error.message
    : 'Unable to create your account. Please try again.'
}

export function RegistrationPage() {
  const { login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [accountCreated, setAccountCreated] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setValidationError(null)

    const account = {
      name: name.trim(),
      email: email.trim(),
      username: username.trim(),
      password,
    }

    if (!account.name) {
      setValidationError('Enter your full name.')
      return
    }
    if (!account.email) {
      setValidationError('Enter an email address.')
      return
    }
    const emailInput =
      event.currentTarget.querySelector<HTMLInputElement>('#register-email')
    if (emailInput?.validity.typeMismatch) {
      setValidationError('Enter a valid email address.')
      return
    }
    if (!account.username) {
      setValidationError('Enter a username.')
      return
    }
    if (!account.password) {
      setValidationError('Enter a password.')
      return
    }
    if (!meetsPasswordPolicy(account.password)) {
      setValidationError(PASSWORD_POLICY_MESSAGE)
      return
    }

    setIsSubmitting(true)
    try {
      await api.registerCustomer(account)

      try {
        await login({ username: account.username, password })
        navigate(getRequestedLocation(location.state) ?? '/', {
          replace: true,
        })
      } catch (cause: unknown) {
        setAccountCreated(true)
        setError(
          `Your account was created, but automatic sign-in failed: ${getErrorMessage(cause)}`,
        )
      }
    } catch (cause: unknown) {
      setError(getErrorMessage(cause))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-story" aria-label="Roomfolk">
        <Link className="brand login-brand" to="/" aria-label="Roomfolk home">
          <span className="brand-mark" aria-hidden="true">R</span>
          <span>roomfolk</span>
        </Link>
        <div className="story-content">
          <p className="eyebrow">A BETTER PLACE TO MEET</p>
          <h1>Make room<br />for good work.</h1>
          <p className="story-copy">
            Find a space that brings people together. Thoughtfully designed
            rooms for the work worth doing.
          </p>
          <div className="story-stat">
            <span className="stat-rule" />
            <span>Gather well. Get more done.</span>
          </div>
        </div>
        <p className="story-footnote">FIND YOUR ROOM TO THINK.</p>
      </section>

      <section className="login-panel">
        <div className="login-form-wrap">
          <p className="eyebrow">A PLACE OF YOUR OWN</p>
          <h2>Create your account</h2>
          <p className="form-intro">
            Sign up as a customer to find and book your next room.
          </p>

          {accountCreated ? (
            <div className="registration-success" role="status">
              <p>Your customer account has been created.</p>
              <p>Please sign in to continue.</p>
              {error && <p className="form-error" role="alert">{error}</p>}
              <Link
                className="primary-button registration-sign-in"
                to="/login"
                state={location.state}
              >
                Continue to sign in
              </Link>
            </div>
          ) : (
            <form
              className="login-form"
              noValidate
              onSubmit={handleSubmit}
            >
              <label htmlFor="register-name">Full name</label>
              <input
                autoComplete="name"
                id="register-name"
                maxLength={150}
                onChange={(event) => {
                  setName(event.target.value)
                  setValidationError(null)
                }}
                required
                value={name}
              />

              <label htmlFor="register-email">Email</label>
              <input
                autoComplete="email"
                id="register-email"
                maxLength={255}
                onChange={(event) => {
                  setEmail(event.target.value)
                  setValidationError(null)
                }}
                required
                type="email"
                value={email}
              />

              <label htmlFor="register-username">Username</label>
              <input
                autoComplete="username"
                id="register-username"
                maxLength={100}
                onChange={(event) => {
                  setUsername(event.target.value)
                  setValidationError(null)
                }}
                required
                value={username}
              />

              <label htmlFor="register-password">Password</label>
              <input
                autoComplete="new-password"
                aria-required="true"
                id="register-password"
                onChange={(event) => {
                  setPassword(event.target.value)
                  setValidationError(null)
                }}
                type="password"
                value={password}
              />

              {validationError && (
                <p
                  className="account-validation-alert"
                  id="register-validation-error"
                  role="alert"
                >
                  {validationError}
                </p>
              )}

              {error && <p className="form-error" role="alert">{error}</p>}

              <button
                className="primary-button login-submit"
                disabled={isSubmitting}
                type="submit"
              >
                {isSubmitting ? 'Creating account…' : 'Create account'}
                {!isSubmitting && <span aria-hidden="true">↗</span>}
              </button>
            </form>
          )}

          {!accountCreated && (
            <p className="login-note">
              Already have an account?{' '}
              <Link to="/login" state={location.state}>
                Sign in
              </Link>
            </p>
          )}
        </div>
        <p className="panel-footer">CUSTOMER ACCOUNT · ROOMFOLK</p>
      </section>
    </main>
  )
}
