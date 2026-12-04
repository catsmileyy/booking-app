import type { ReactNode } from 'react'

export function LoadingState({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="state-card loading-state" role="status">
      <span className="spinner" aria-hidden="true" />
      <p>{label}</p>
    </div>
  )
}

export function EmptyState({
  title,
  message,
}: {
  title: string
  message: string
}) {
  return (
    <div className="state-card empty-state">
      <span className="state-icon" aria-hidden="true">○</span>
      <h2>{title}</h2>
      <p>{message}</p>
    </div>
  )
}

export function ErrorState({
  message,
  children,
}: {
  message: string
  children?: ReactNode
}) {
  return (
    <div className="state-card error-state" role="alert">
      <span className="state-icon" aria-hidden="true">!</span>
      <h2>Something needs attention</h2>
      <p>{message}</p>
      {children && <div className="state-actions">{children}</div>}
    </div>
  )
}

