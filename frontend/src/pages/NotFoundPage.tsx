import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <main className="standalone-page">
      <div className="state-card not-found-card">
        <p className="eyebrow">404 · NOT FOUND</p>
        <h1>This room doesn’t exist.</h1>
        <p>The page may have moved, or the link may be incorrect.</p>
        <Link className="primary-button" to="/">Back to my workspace</Link>
      </div>
    </main>
  )
}
