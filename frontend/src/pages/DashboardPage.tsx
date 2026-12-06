import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type {
  BookingStatusCount,
  MonthlyBookingCount,
} from '../api/types'
import { api } from '../api/client'
import { useAuth } from '../auth/useAuth'
import { ErrorState, LoadingState } from '../components/States'
import { getBangkokDate } from '../utils/dates'

type DashboardData = {
  statusCounts: BookingStatusCount[]
  monthlyCounts: MonthlyBookingCount[]
  revenueAvailable: boolean
}

type DashboardLoadState =
  | { key: string; status: 'success'; data: DashboardData }
  | { key: string; status: 'error'; message: string }

const statusLabels: Record<BookingStatusCount['status'], string> = {
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
  COMPLETED: 'Completed',
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'An unexpected error occurred.'
}

function formatMonth(month: string) {
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(`${month}-01T00:00:00Z`))
}

function toCents(amount: string) {
  const [whole = '0', fraction = ''] = amount.split('.')
  return (
    BigInt(whole) * 100n +
    BigInt(fraction.padEnd(2, '0').slice(0, 2))
  )
}

function hasRevenueValues(monthlyCounts: MonthlyBookingCount[]) {
  return monthlyCounts.every(
    ({ revenue }) =>
      typeof revenue === 'string' && /^\d+\.\d{2}$/.test(revenue),
  )
}

function formatCurrencyCents(amount: bigint) {
  const dollars = amount / 100n
  const cents = String(amount % 100n).padStart(2, '0')
  return `$${dollars.toLocaleString('en-US')}.${cents}`
}

export function DashboardPage() {
  const { accessToken, user } = useAuth()
  const [year, setYear] = useState(() =>
    Number(getBangkokDate().slice(0, 4)),
  )
  const [retry, setRetry] = useState(0)
  const [dashboardState, setDashboardState] =
    useState<DashboardLoadState | null>(null)
  const requestKey = `${accessToken ?? ''}:${year}:${retry}`
  const currentState =
    dashboardState?.key === requestKey
      ? dashboardState
      : accessToken
        ? { status: 'loading' as const }
        : {
            status: 'error' as const,
            message: 'Your session has expired. Please sign in again.',
          }

  useEffect(() => {
    if (!accessToken) return

    const controller = new AbortController()
    let active = true
    const key = requestKey
    const yearString = String(year).padStart(4, '0')
    const startDate = `${yearString}-01-01`
    const endDate = `${yearString}-12-31`

    Promise.all([
      api.getBookingStatusCounts(accessToken, controller.signal),
      api.getMonthlyBookingCounts(
        accessToken,
        startDate,
        endDate,
        controller.signal,
      ),
    ])
      .then(([statusCounts, monthlyCounts]) => {
        if (active) {
          setDashboardState({
            key,
            status: 'success',
            data: {
              statusCounts,
              monthlyCounts,
              revenueAvailable: hasRevenueValues(monthlyCounts),
            },
          })
        }
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          setDashboardState({
            key,
            status: 'error',
            message: getErrorMessage(error),
          })
        }
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [accessToken, requestKey, year])

  const totalBookings =
    currentState.status === 'success'
      ? currentState.data.statusCounts.reduce(
          (total, { count }) => total + count,
          0,
        )
      : 0
  const maxMonthlyCount =
    currentState.status === 'success'
      ? currentState.data.monthlyCounts.reduce(
          (max, { count }) => Math.max(max, count),
          0,
        )
      : 0
  const annualRevenueCents =
    currentState.status === 'success' &&
    currentState.data.revenueAvailable
      ? currentState.data.monthlyCounts.reduce(
          (total, { revenue }) => total + toCents(revenue),
          0n,
        )
      : null
  const maxMonthlyRevenueCents =
    currentState.status === 'success' &&
    currentState.data.revenueAvailable
      ? currentState.data.monthlyCounts.reduce(
          (max, { revenue }) => {
            const amount = toCents(revenue)
            return amount > max ? amount : max
          },
          0n,
        )
      : 0n

  return (
    <div className="dashboard-page">
      <header className="dashboard-heading">
        <div>
          <p className="eyebrow">STAFF WORKSPACE</p>
          <h1>
            Good to have you,{' '}
            {user?.name?.split(' ')[0] || user?.username || 'team'}.
          </h1>
          <p>Booking activity across all rooms and customers.</p>
        </div>
        <Link className="secondary-button dashboard-bookings-link" to="/staff/bookings">
          View all bookings <span aria-hidden="true">→</span>
        </Link>
      </header>

      <div className="dashboard-year-control">
        <p className="card-kicker">REPORTING YEAR</p>
        <div>
          <button
            type="button"
            aria-label="Previous year"
            disabled={year <= 1}
            onClick={() => setYear((value) => Math.max(1, value - 1))}
          >
            ‹
          </button>
          <strong>{year}</strong>
          <button
            type="button"
            aria-label="Next year"
            disabled={year >= 9999}
            onClick={() => setYear((value) => Math.min(9999, value + 1))}
          >
            ›
          </button>
        </div>
      </div>
      {/* <p className="dashboard-report-scope">
        The monthly report uses this year. Status totals include all booking
        dates.
      </p> */}

      {currentState.status === 'loading' && (
        <LoadingState label={`Loading ${year} booking reports`} />
      )}

      {currentState.status === 'error' && (
        <ErrorState message={currentState.message}>
          <button
            className="secondary-button"
            onClick={() => setRetry((attempt) => attempt + 1)}
            type="button"
          >
            Try again
          </button>
        </ErrorState>
      )}

      {currentState.status === 'success' && (
        <>
          <section
            className="dashboard-status-section"
            aria-labelledby="dashboard-status-title"
          >
            <div className="dashboard-section-heading">
              <div>
                <p className="card-kicker">BOOKING OVERVIEW</p>
                <h2 id="dashboard-status-title">Bookings by status</h2>
              </div>
              <span>{totalBookings} total</span>
            </div>
            <dl className="dashboard-status-grid">
              <div className="dashboard-status-card dashboard-status-total">
                <dt>All bookings</dt>
                <dd>{totalBookings}</dd>
              </div>
              {currentState.data.statusCounts.map(({ status, count }) => (
                <div
                  className={`dashboard-status-card dashboard-status-${status.toLowerCase()}`}
                  key={status}
                >
                  <dt>{statusLabels[status]}</dt>
                  <dd>{count}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section
            className="dashboard-revenue-section"
            aria-labelledby="dashboard-revenue-title"
          >
            <div className="dashboard-section-heading">
              <div>
                <p className="card-kicker">REVENUE OVERVIEW</p>
                <h2 id="dashboard-revenue-title">Revenue in {year}</h2>
              </div>
              <span>By booking start date</span>
            </div>
            {annualRevenueCents === null ? (
              <p className="dashboard-revenue-warning" role="status">
                Revenue data is unavailable from the server. Restart the
                backend to load the updated report.
              </p>
            ) : (
              <>
                <p className="dashboard-annual-revenue">
                  {formatCurrencyCents(annualRevenueCents)}
                </p>
                {/* <p className="dashboard-revenue-note">
                  Includes confirmed and completed booking subtotals plus
                  cancellation fees for cancelled bookings. Pending and
                  rejected bookings are excluded. This is a booking-value
                  estimate, not a record of verified payments received.
                </p> */}
              </>
            )}
          </section>

          <section
            className="dashboard-monthly-section"
            aria-labelledby="dashboard-monthly-title"
          >
            <div className="dashboard-section-heading">
              <div>
                <p className="card-kicker">YEAR AT A GLANCE</p>
                <h2 id="dashboard-monthly-title">
                  Monthly bookings in {year}
                </h2>
              </div>
              <span>By booking start date</span>
            </div>

            {totalBookings === 0 && (
              <p className="dashboard-no-bookings">
                No bookings have been recorded for {year}.
              </p>
            )}

            <ol className="dashboard-monthly-chart">
              {currentState.data.monthlyCounts.map(({ month, count }) => {
                const barWidth =
                  maxMonthlyCount > 0
                    ? (count / maxMonthlyCount) * 100
                    : 0

                return (
                  <li key={month}>
                    <span className="dashboard-month-label">
                      {formatMonth(month)}
                    </span>
                    <span
                      className="dashboard-month-track"
                      aria-hidden="true"
                    >
                      <span
                        className="dashboard-month-bar"
                        style={{ width: `${barWidth}%` }}
                      />
                    </span>
                    <span className="dashboard-month-count">{count}</span>
                  </li>
                )
              })}
            </ol>
          </section>

          {annualRevenueCents !== null && (
            <section
              className="dashboard-monthly-section"
              aria-labelledby="dashboard-monthly-revenue-title"
            >
            <div className="dashboard-section-heading">
              <div>
                <p className="card-kicker">REVENUE BY MONTH</p>
                <h2 id="dashboard-monthly-revenue-title">
                  Monthly revenue in {year}
                </h2>
              </div>
              <span>By booking start date</span>
            </div>

            {annualRevenueCents === 0n && (
              <p className="dashboard-no-bookings">
                No qualifying booking values or cancellation fees for {year}.
              </p>
            )}

            <ol className="dashboard-monthly-chart dashboard-revenue-chart">
              {currentState.data.monthlyCounts.map(({ month, revenue }) => {
                const revenueCents = toCents(revenue)
                const barWidth =
                  maxMonthlyRevenueCents > 0n
                    ? Number(
                        (revenueCents * 10_000n) / maxMonthlyRevenueCents,
                      ) / 100
                    : 0

                return (
                  <li key={month}>
                    <span className="dashboard-month-label">
                      {formatMonth(month)}
                    </span>
                    <span
                      className="dashboard-month-track"
                      aria-hidden="true"
                    >
                      <span
                        className="dashboard-month-bar"
                        style={{ width: `${barWidth}%` }}
                      />
                    </span>
                    <span className="dashboard-month-count">
                      {formatCurrencyCents(revenueCents)}
                    </span>
                  </li>
                )
              })}
            </ol>
            </section>
          )}
        </>
      )}
    </div>
  )
}
