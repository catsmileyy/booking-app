import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/useAuth'
import { getRequestedLocation } from '../auth/return-location'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)

    try {
      await login({ username: username.trim(), password })
      navigate(getRequestedLocation(location.state) ?? '/', { replace: true })
    } catch (cause) {
      setError(
        cause instanceof ApiError
          ? cause.message
          : cause instanceof Error
            ? cause.message
            : 'Unable to sign in. Please try again.',
      )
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
          <p className="eyebrow">WELCOME BACK</p>
          <h2>Sign in to Roomfolk</h2>
          <p className="form-intro">Use your account to continue to your space.</p>

          <form className="login-form" onSubmit={handleSubmit}>
            <label htmlFor="username">Username</label>
            <input
              autoComplete="username"
              id="username"
              name="username"
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Your username"
              required
              value={username}
            />

            <div className="label-row">
              <label htmlFor="password">Password</label>
            </div>
            <input
              autoComplete="current-password"
              id="password"
              name="password"
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Your password"
              required
              type="password"
              value={password}
            />

            {error && <p className="form-error" role="alert">{error}</p>}

            <button className="primary-button login-submit" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in…' : 'Sign in'}
              {!isSubmitting && <span aria-hidden="true">↗</span>}
            </button>
          </form>

          <p className="login-note">
            New here?{' '}
            <Link to="/register" state={location.state}>
              Create a customer account
            </Link>
          </p>
        </div>
        <p className="panel-footer">SECURE ACCESS · ROOMFOLK</p>
      </section>
    </main>
  )
}
