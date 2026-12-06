import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError, api } from '../api/client';
import type { Booking } from '../api/types';
import { useAuth } from '../auth/useAuth';
import { EmptyState, ErrorState, LoadingState } from '../components/States';

type BookingLoadState =
  | { key: string; status: 'success'; booking: Booking }
  | { key: string; status: 'not-found' }
  | { key: string; status: 'error'; message: string };

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'An unexpected error occurred.';
}

function formatCurrency(value: string) {
  return `$${Number(value).toFixed(2)}`;
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Bangkok',
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(new Date(value));
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Bangkok',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

function getStatusLabel(status: Booking['status']) {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

export function BookingDetailPage() {
  const { bookingId } = useParams();
  const { accessToken, user } = useAuth();
  const navigate = useNavigate();
  const parsedBookingId = Number(bookingId);
  const isValidBookingId =
    bookingId !== undefined &&
    /^[1-9]\d*$/.test(bookingId) &&
    Number.isSafeInteger(parsedBookingId);
  const isStaff = user?.role === 'STAFF' || user?.role === 'ADMIN';
  const [retry, setRetry] = useState(0);
  const [bookingState, setBookingState] = useState<BookingLoadState | null>(
    null,
  );
  const [isConfirmingCancellation, setIsConfirmingCancellation] =
    useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancellationError, setCancellationError] = useState<string | null>(
    null,
  );
  const requestKey = `${accessToken ?? ''}:${bookingId ?? ''}:${retry}`;
  const currentState = !isValidBookingId
    ? { status: 'not-found' as const }
    : bookingState?.key === requestKey
      ? bookingState
      : accessToken
        ? { status: 'loading' as const }
        : {
            status: 'error' as const,
            message: 'Your session has expired. Please sign in again.',
          };

  useEffect(() => {
    if (!isValidBookingId || !accessToken) return;

    const controller = new AbortController();
    let active = true;
    const key = requestKey;

    api
      .getBooking(accessToken, parsedBookingId, controller.signal)
      .then((booking) => {
        if (active) setBookingState({ key, status: 'success', booking });
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;

        setBookingState(
          error instanceof ApiError && error.status === 404
            ? { key, status: 'not-found' }
            : { key, status: 'error', message: getErrorMessage(error) },
        );
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [accessToken, isValidBookingId, parsedBookingId, requestKey]);

  const booking =
    currentState.status === 'success' ? currentState.booking : null;
  const isCancelable =
    booking?.status === 'PENDING' || booking?.status === 'CONFIRMED';
  const standardCancellationFee = booking
    ? (Math.round(Number(booking.subtotal) * 10) / 100).toFixed(2)
    : '0.00';
  const listPath = isStaff ? '/staff/bookings' : '/customer/bookings';

  async function cancelBooking() {
    if (!accessToken || !booking || !isCancelable) return;

    setIsCancelling(true);
    setCancellationError(null);
    try {
      const updatedBooking = await api.cancelBooking(
        accessToken,
        booking.id,
      );
      setBookingState({
        key: requestKey,
        status: 'success',
        booking: updatedBooking,
      });
      setIsConfirmingCancellation(false);
    } catch (error: unknown) {
      setCancellationError(getErrorMessage(error));
    } finally {
      setIsCancelling(false);
    }
  }

  function continueCancellation() {
    if (!booking || !isCancelable) return;

    if (!isStaff && Number(booking.cancellationFee) > 0) {
      navigate(`/customer/bookings/${booking.id}/checkout`);
      return;
    }

    void cancelBooking();
  }

  return (
    <div className="booking-detail-page">
      <Link className="room-detail-back" to={listPath}>
        <span aria-hidden="true">←</span> Back to {isStaff ? 'all' : 'my'} bookings
      </Link>

      {currentState.status === 'loading' && (
        <LoadingState label="Loading booking details" />
      )}

      {currentState.status === 'not-found' && (
        <div className="booking-detail-state">
          <EmptyState
            title="Booking not found"
            message="This booking may no longer be available, or you may not have permission to view it."
          />
        </div>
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

      {booking && (
        <article className="booking-detail-card">
          <header className="booking-detail-heading">
            <div>
              <p className="eyebrow">BOOKING #{booking.id}</p>
              <h1>{booking.room.name}</h1>
              <p>{formatDateTime(booking.startAt)}</p>
            </div>
            <span
              className={`booking-status booking-status-${booking.status.toLowerCase()}`}
            >
              {getStatusLabel(booking.status)}
            </span>
          </header>

          <div className="booking-detail-content">
            <section aria-labelledby="booking-summary-title">
              <p className="card-kicker">RESERVATION DETAILS</p>
              <h2 id="booking-summary-title">Your time, thoughtfully spent.</h2>
              <dl className="booking-detail-facts">
                {isStaff && (
                  <div>
                    <dt>Customer</dt>
                    <dd>{booking.customer.name || booking.customer.username}</dd>
                  </div>
                )}
                <div>
                  <dt>Date</dt>
                  <dd>
                    {new Intl.DateTimeFormat('en', {
                      timeZone: 'Asia/Bangkok',
                      dateStyle: 'long',
                    }).format(new Date(booking.startAt))}
                  </dd>
                </div>
                <div>
                  <dt>Time</dt>
                  <dd>
                    {formatTime(booking.startAt)} – {formatTime(booking.endAt)}{' '}
                    Bangkok time
                  </dd>
                </div>
                <div>
                  <dt>Guests</dt>
                  <dd>
                    {booking.guestCount}{' '}
                    {booking.guestCount === 1 ? 'guest' : 'guests'}
                  </dd>
                </div>
                <div>
                  <dt>Hourly rate</dt>
                  <dd>{formatCurrency(booking.room.hourlyRate)} / hour</dd>
                </div>
                <div>
                  <dt>Subtotal</dt>
                  <dd>{formatCurrency(booking.subtotal)}</dd>
                </div>
              </dl>
            </section>

            <aside className="booking-fee-card">
              <p className="card-kicker">CANCELLATION POLICY</p>
              <h2>Cancellation fee</h2>
              <p className="booking-current-fee">
                {formatCurrency(booking.cancellationFee)}
              </p>
              <p>
                The standard fee is 10% of the subtotal (
                {formatCurrency(standardCancellationFee)}). Staff may adjust
                this fee.
              </p>
              {booking.status === 'CANCELLED' && (
                <p className="booking-cancelled-note">
                  This booking has been cancelled. The fee shown is the amount
                  currently recorded for it.
                </p>
              )}
              {booking.cancellationReason && (
                <p className="booking-cancellation-reason">
                  <strong>Cancellation reason:</strong>{' '}
                  {booking.cancellationReason}
                </p>
              )}
            </aside>

            {isCancelable && (
              <section className="booking-cancel-section">
                {!isConfirmingCancellation ? (
                  <>
                    <p>
                      You can cancel this {booking.status.toLowerCase()} booking.
                      The fee currently set for it is{' '}
                      <strong>{formatCurrency(booking.cancellationFee)}</strong>.
                    </p>
                    <button
                      className="booking-cancel-button"
                      type="button"
                      onClick={() => {
                        setCancellationError(null);
                        setIsConfirmingCancellation(true);
                      }}
                    >
                      Cancel booking
                    </button>
                  </>
                ) : (
                  <div
                    className="booking-cancel-confirmation"
                    aria-labelledby="cancel-confirmation-title"
                  >
                    <p className="card-kicker">PLEASE CONFIRM</p>
                    <h2 id="cancel-confirmation-title">
                      {Number(booking.cancellationFee) > 0 && !isStaff
                        ? 'Review cancellation fee?'
                        : 'Cancel this reservation?'}
                    </h2>
                    <p>
                      {Number(booking.cancellationFee) > 0 && !isStaff
                        ? `You will review the cancellation fee of ${formatCurrency(booking.cancellationFee)} on the next screen. The booking will only be cancelled after you confirm checkout. No payment will be processed or recorded.`
                        : `This will mark the booking as cancelled. The cancellation fee is ${formatCurrency(booking.cancellationFee)}.`}
                    </p>
                    {cancellationError && (
                      <div className="booking-cancel-error" role="alert">
                        <p>{cancellationError}</p>
                        <button
                          className="secondary-button"
                          type="button"
                          onClick={() => {
                            setCancellationError(null);
                            setRetry((attempt) => attempt + 1);
                          }}
                        >
                          Reload booking
                        </button>
                      </div>
                    )}
                    <div className="booking-cancel-actions">
                      <button
                        className="secondary-button"
                        type="button"
                        disabled={isCancelling}
                        onClick={() => setIsConfirmingCancellation(false)}
                      >
                        Keep booking
                      </button>
                      <button
                        className="booking-cancel-button"
                        type="button"
                        disabled={isCancelling}
                        onClick={continueCancellation}
                      >
                        {isCancelling
                          ? 'Cancelling…'
                          : Number(booking.cancellationFee) > 0 && !isStaff
                            ? 'Continue to checkout'
                            : 'Confirm cancellation'}
                      </button>
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>
        </article>
      )}
    </div>
  );
}
