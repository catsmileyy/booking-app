import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import QRCode from 'qrcode'
import { ApiError, api } from '../api/client'
import type { Booking } from '../api/types'
import { useAuth } from '../auth/useAuth'
import { ErrorState, LoadingState } from '../components/States'
import { isReservationCheckoutIntent } from './checkout-intent'

type BookingLoadState =
  | { key: string; status: 'success'; booking: Booking }
  | { key: string; status: 'error'; message: string }

type CheckoutResult =
  | { kind: 'reservation'; booking: Booking }
  | { kind: 'cancellation'; booking: Booking }

type CheckoutScanState =
  | {
      key: string
      token: string
      expiresAt: string
      dataUrl: string
      status: 'pending' | 'scanned'
    }
  | { key: string; status: 'expired' }
  | { key: string; status: 'error'; message: string }

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'An unexpected error occurred.'
}

function formatCurrency(value: number | string) {
  return `$${Number(value).toFixed(2)}`
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Bangkok',
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(new Date(value))
}

function isCancelable(booking: Booking) {
  return booking.status === 'PENDING' || booking.status === 'CONFIRMED'
}

export function PaymentPage() {
  const { accessToken } = useAuth()
  const location = useLocation()
  const { bookingId } = useParams()
  const intent = isReservationCheckoutIntent(location.state)
    ? location.state
    : null
  const parsedBookingId = Number(bookingId)
  const isCancellation = bookingId !== undefined
  const isValidBookingId =
    bookingId !== undefined &&
    /^[1-9]\d*$/.test(bookingId) &&
    Number.isSafeInteger(parsedBookingId)
  const [bookingState, setBookingState] = useState<BookingLoadState | null>(
    null,
  )
  const [result, setResult] = useState<CheckoutResult | null>(null)
  const [checkoutError, setCheckoutError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [scanState, setScanState] = useState<CheckoutScanState | null>(null)
  const [scanRetry, setScanRetry] = useState(0)

  const bookingRequestKey = `${accessToken ?? ''}:${bookingId ?? ''}`
  const currentBookingState =
    bookingState?.key === bookingRequestKey
      ? bookingState
      : { status: 'loading' as const }

  useEffect(() => {
    if (!isCancellation || !isValidBookingId || !accessToken) return

    const controller = new AbortController()
    let active = true
    const key = bookingRequestKey

    api
      .getBooking(accessToken, parsedBookingId, controller.signal)
      .then((booking) => {
        if (active) setBookingState({ key, status: 'success', booking })
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          setBookingState({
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
  }, [
    accessToken,
    bookingRequestKey,
    isCancellation,
    isValidBookingId,
    parsedBookingId,
  ])

  const cancellationBooking =
    currentBookingState.status === 'success'
      ? currentBookingState.booking
      : null
  const cancellationFee = cancellationBooking
    ? Number(cancellationBooking.cancellationFee)
    : 0
  const isReadyToCancel =
    cancellationBooking !== null &&
    isCancelable(cancellationBooking) &&
    Number.isFinite(cancellationFee)
  const requiresScan = Boolean(intent) || (isCancellation && cancellationFee > 0)
  const checkoutScanKey = intent
    ? `reservation:${intent.room.id}:${intent.date}:${intent.startHour}:${intent.durationHours}:${intent.guestCount}:${intent.subtotal}`
    : cancellationBooking && isReadyToCancel && cancellationFee > 0
      ? `cancellation:${cancellationBooking.id}:${cancellationFee}`
      : null
  const scanSessionKey = checkoutScanKey
    ? `${checkoutScanKey}:${scanRetry}`
    : null
  const currentScanState =
    scanState?.key === scanSessionKey ? scanState : null
  const isScanConfirmed = currentScanState?.status === 'scanned'

  const completeCheckout = useCallback(
    async (scanConfirmed = false) => {
      if (requiresScan && !scanConfirmed) {
        setCheckoutError(
          'Scan the QR code using another device before continuing.',
        )
        return
      }

      if (!accessToken) {
        setCheckoutError('Your session has expired. Please sign in again.')
        return
      }

      setCheckoutError(null)
      setIsSubmitting(true)
      try {
        if (intent) {
          const booking = await api.createBooking(accessToken, intent.booking)
          setResult({ kind: 'reservation', booking })
          return
        }

        if (!cancellationBooking || !isReadyToCancel) {
          setCheckoutError(
            'This booking can no longer be cancelled. Reload its details and try again.',
          )
          return
        }

        const booking = await api.cancelBooking(
          accessToken,
          cancellationBooking.id,
        )
        setResult({ kind: 'cancellation', booking })
      } catch (error: unknown) {
        setCheckoutError(
          intent && error instanceof ApiError && error.status === 409
            ? 'That time was booked while you were checking out. No booking was created. Return to choose another time.'
            : getErrorMessage(error),
        )
      } finally {
        setIsSubmitting(false)
      }
    },
    [
      accessToken,
      cancellationBooking,
      intent,
      isReadyToCancel,
      requiresScan,
    ],
  )

  useEffect(() => {
    if (!scanSessionKey || !accessToken) return

    const scanKey = scanSessionKey
    const checkoutAccessToken = accessToken
    let active = true
    const controller = new AbortController()
    let pollTimer: number | undefined

    async function startScanSession() {
      try {
        const session = await api.createCheckoutScanSession(
          checkoutAccessToken,
          controller.signal,
        )
        const scanHostname =
          import.meta.env.VITE_CHECKOUT_SCAN_HOSTNAME?.trim()
        const configuredScanBaseUrl =
          import.meta.env.VITE_CHECKOUT_SCAN_BASE_URL?.trim()
        const scanBaseUrl =
          configuredScanBaseUrl ||
          (scanHostname
            ? `http://${scanHostname}.local:${window.location.port || '5173'}`
            : window.location.origin)
        const scanUrl = new URL(
          `/checkout/scan/${session.token}`,
          scanBaseUrl,
        )
        if (scanUrl.protocol !== 'http:' && scanUrl.protocol !== 'https:') {
          throw new Error('The checkout scan URL must use HTTP or HTTPS.')
        }

        const dataUrl = await QRCode.toDataURL(scanUrl.toString(), {
          errorCorrectionLevel: 'Q',
          margin: 2,
          width: 220,
        })
        if (!active) return

        setScanState({
          key: scanKey,
          token: session.token,
          expiresAt: session.expiresAt,
          dataUrl,
          status: 'pending',
        })

        async function pollForScan() {
          try {
            const status = await api.getCheckoutScanStatus(
              checkoutAccessToken,
              session.token,
              controller.signal,
            )
            if (!active) return
            if (status.status === 'scanned') {
              setScanState({
                key: scanKey,
                token: session.token,
                expiresAt: session.expiresAt,
                dataUrl,
                status: 'scanned',
              })
              void completeCheckout(true)
              return
            }
            if (Date.parse(status.expiresAt) <= Date.now()) {
              setScanState({ key: scanKey, status: 'expired' })
              return
            }
            pollTimer = window.setTimeout(() => void pollForScan(), 1000)
          } catch (error: unknown) {
            if (!active || controller.signal.aborted) return
            setScanState(
              error instanceof ApiError && error.status === 410
                ? { key: scanKey, status: 'expired' }
                : {
                    key: scanKey,
                    status: 'error',
                    message: getErrorMessage(error),
                  },
            )
          }
        }

        void pollForScan()
      } catch (error: unknown) {
        if (active && !controller.signal.aborted) {
          setScanState({
            key: scanKey,
            status: 'error',
            message: getErrorMessage(error),
          })
        }
      }
    }

    void startScanSession()
    return () => {
      active = false
      controller.abort()
      if (pollTimer !== undefined) window.clearTimeout(pollTimer)
    }
  }, [accessToken, completeCheckout, scanSessionKey])

  if (result) {
    return (
      <div className="payment-page">
        <section className="payment-card payment-result" role="status">
          <p className="card-kicker">
            {result.kind === 'reservation'
              ? 'RESERVATION REQUESTED'
              : 'CANCELLATION COMPLETE'}
          </p>
          <h1>
            {result.kind === 'reservation'
              ? 'Your room is requested.'
              : 'Your reservation is cancelled.'}
          </h1>
          <p>
            {result.kind === 'reservation'
              ? `Booking #${result.booking.id} for ${result.booking.room.name} is ${result.booking.status.toLowerCase()}.`
              : `Booking #${result.booking.id} has been cancelled. The recorded cancellation fee is ${formatCurrency(result.booking.cancellationFee)}.`}
          </p>
          {/* <p className="payment-demo-note">
            This demo checkout did not process or record a payment or charge
            any money.
          </p> */}
          <div className="payment-actions">
            <Link
              className="primary-button"
              to={`/customer/bookings/${result.booking.id}`}
            >
              View booking
            </Link>
            <Link className="payment-secondary-action" to="/customer/bookings">
              My bookings
            </Link>
          </div>
        </section>
      </div>
    )
  }

  if (isCancellation && !isValidBookingId) {
    return (
      <div className="payment-page">
        <ErrorState message="This checkout link is not valid. Return to your booking and try again.">
          <Link className="secondary-button" to="/customer/bookings">
            My bookings
          </Link>
        </ErrorState>
      </div>
    )
  }

  if (isCancellation && currentBookingState.status === 'loading') {
    return (
      <div className="payment-page">
        <LoadingState label="Loading cancellation details" />
      </div>
    )
  }

  if (isCancellation && currentBookingState.status === 'error') {
    return (
      <div className="payment-page">
        <ErrorState message={currentBookingState.message}>
          <Link
            className="secondary-button"
            to={`/customer/bookings/${parsedBookingId}`}
          >
            Back to booking
          </Link>
        </ErrorState>
      </div>
    )
  }

  if (!intent && !isCancellation) {
    return (
      <div className="payment-page">
        <section className="payment-card">
          <p className="card-kicker">CHECKOUT UNAVAILABLE</p>
          <h1>Reservation details not found.</h1>
          <p>
            Return to the room reservation form and choose your time again.
            No booking has been created.
          </p>
          <Link className="primary-button" to="/customer">
            Browse rooms
          </Link>
        </section>
      </div>
    )
  }

  if (isCancellation && (!cancellationBooking || !isReadyToCancel)) {
    return (
      <div className="payment-page">
        <section className="payment-card">
          <p className="card-kicker">CANCELLATION UNAVAILABLE</p>
          <h1>This booking can no longer be cancelled.</h1>
          <p>
            It may already be cancelled or completed. No payment was processed.
          </p>
          <Link
            className="primary-button"
            to={`/customer/bookings/${parsedBookingId}`}
          >
            Back to booking
          </Link>
        </section>
      </div>
    )
  }

  const isReservation = intent !== null
  const amountDue = intent ? intent.subtotal : cancellationFee

  return (
    <div className="payment-page">
      <Link
        className="room-detail-back"
        to={
          intent
            ? `/customer/rooms/${intent.room.id}/reserve`
            : `/customer/bookings/${parsedBookingId}`
        }
        state={intent ? { reservationDraft: intent } : undefined}
      >
        <span aria-hidden="true">←</span>{' '}
        {intent ? 'Back to reservation' : 'Back to booking'}
      </Link>

      <section className="payment-card">
        <header className="payment-heading">
          <p className="eyebrow">ROOMFOLK CHECKOUT</p>
          <h1>{isReservation ? 'Review your reservation' : 'Review cancellation'}</h1>
          {/* <p>
            {isReservation
              ? 'Review and confirm checkout to submit your booking request. No payment will be processed or recorded.'
              : 'Review and confirm checkout to finish cancelling this booking. No payment will be processed or recorded.'}
          </p> */}
        </header>

        <div className="payment-content">
          <section className="payment-summary">
            <p className="card-kicker">
              {isReservation ? 'RESERVATION SUMMARY' : 'CANCELLATION SUMMARY'}
            </p>
            <h2>
              {isReservation ? intent.room.name : cancellationBooking?.room.name}
            </h2>
            {isReservation ? (
              <dl className="payment-facts">
                <div>
                  <dt>Date and time</dt>
                  <dd>
                    {formatDateTime(
                      `${intent.date}T${String(intent.startHour).padStart(2, '0')}:00:00+07:00`,
                    )}
                  </dd>
                </div>
                <div>
                  <dt>Duration</dt>
                  <dd>
                    {intent.durationHours}{' '}
                    {intent.durationHours === 1 ? 'hour' : 'hours'}
                  </dd>
                </div>
                <div>
                  <dt>Guests</dt>
                  <dd>
                    {intent.guestCount}{' '}
                    {intent.guestCount === 1 ? 'guest' : 'guests'}
                  </dd>
                </div>
                <div>
                  <dt>Hourly rate</dt>
                  <dd>{formatCurrency(intent.room.hourlyRate)} / hour</dd>
                </div>
              </dl>
            ) : (
              <p className="payment-description">
                {cancellationBooking
                  ? `Booking #${cancellationBooking.id} · ${formatDateTime(cancellationBooking.startAt)}`
                  : ''}
              </p>
            )}
          </section>

          <aside className="payment-method">
            <p className="card-kicker">
              {requiresScan ? 'SCAN TO UNLOCK CHECKOUT' : 'NO SCAN REQUIRED'}
            </p>
            <div className="payment-qr-frame">
              {!requiresScan ? (
                <p className="payment-qr-loading">
                  No cancellation fee is due.
                </p>
              ) : currentScanState?.status === 'pending' ||
                currentScanState?.status === 'scanned' ? (
                <img
                  className="payment-qr-image"
                  src={currentScanState.dataUrl}
                  alt="Demo checkout scan code. Scan it with another device to unlock checkout."
                />
              ) : currentScanState?.status === 'expired' ? (
                <p className="payment-qr-error" role="alert">
                  This QR code expired. Create a new code to continue.
                </p>
              ) : currentScanState?.status === 'error' ? (
                <p className="payment-qr-error" role="alert">
                  Could not prepare the checkout QR code:{' '}
                  {currentScanState.message}
                </p>
              ) : (
                <p className="payment-qr-loading" role="status">
                  Preparing scan code…
                </p>
              )}
            </div>
            <div>
              <h2>
                {isScanConfirmed ? 'Scan confirmed' : 'Scan with another device'}
              </h2>
              {/* <p>
                Scan this code with another device on the same network. It will
                open a confirmation page and continue checkout on this device. Scanning
                does not transfer or verify a payment.
              </p> */}
              {currentScanState?.status === 'pending' && (
                <p className="payment-qr-status" role="status">
                  Waiting for the QR scan…
                </p>
              )}
              {currentScanState?.status === 'scanned' && (
                <p className="payment-qr-status" role="status">
                  {checkoutError
                    ? 'Scan confirmed. Retry checkout below.'
                    : 'Scan confirmed. Completing checkout…'}
                </p>
              )}
              {(currentScanState?.status === 'expired' ||
                currentScanState?.status === 'error') && (
                <button
                  className="payment-secondary-action"
                  type="button"
                  onClick={() => setScanRetry((retry) => retry + 1)}
                >
                  Create a new QR code
                </button>
              )}
            </div>
          </aside>

          <div className="payment-total">
            <div>
              <span>
                {isReservation ? 'Reservation subtotal' : 'Cancellation fee'}
              </span>
              <strong>{formatCurrency(amountDue)}</strong>
            </div>
            {checkoutError && (
              <div className="payment-error" role="alert">
                <p>{checkoutError}</p>
                {intent &&
                  checkoutError.startsWith('That time was booked') && (
                    <Link
                      className="payment-secondary-action"
                      to={`/customer/rooms/${intent.room.id}/reserve`}
                      state={{ reservationDraft: intent }}
                    >
                      Choose another time
                    </Link>
                  )}
              </div>
            )}
            {isCancellation && cancellationFee === 0 && (
              <p className="payment-demo-note">
                No cancellation fee is due. Confirm to cancel this booking.
              </p>
            )}
            {/* <p className="payment-demo-note">
              No payment is processed or recorded. Confirmation is enabled only
              after the QR scan is acknowledged.
            </p> */}
            {(!requiresScan || (isScanConfirmed && checkoutError)) && (
              <button
                className="primary-button payment-submit"
                type="button"
                disabled={isSubmitting}
                onClick={() => void completeCheckout(isScanConfirmed)}
              >
                {isSubmitting
                  ? 'Processing…'
                  : requiresScan
                    ? 'Retry checkout'
                    : 'Confirm cancellation'}
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
