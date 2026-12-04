import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import type {
  Booking,
  RoomAvailabilityInterval,
} from '../api/types';
import { ApiError, api } from '../api/client';
import { useAuth } from '../auth/useAuth';
import { CalendarDatePicker } from '../components/CalendarDatePicker';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { useRoom } from '../hooks/useRoom';
import { getBangkokDate } from '../utils/dates';

type AvailabilityState =
  | {
      key: string;
      status: 'success';
      intervals: RoomAvailabilityInterval[];
    }
  | { key: string; status: 'error'; message: string };

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'An unexpected error occurred.';
}

function getAvailableStartHours(
  date: string,
  durationHours: number,
  intervals: RoomAvailabilityInterval[],
  now: number,
) {
  const availableHours: number[] = [];

  for (let hour = 8; hour + durationHours <= 22; hour += 1) {
    const startAt =
      Date.parse(`${date}T00:00:00+07:00`) + hour * 60 * 60 * 1000;
    const endAt = startAt + durationHours * 60 * 60 * 1000;
    const overlapsBooking = intervals.some(
      (interval) =>
        Date.parse(interval.startAt) < endAt &&
        Date.parse(interval.endAt) > startAt,
    );

    if (startAt > now && !overlapsBooking) availableHours.push(hour);
  }

  return availableHours;
}

export function ReservationPage() {
  const { roomId } = useParams();
  const { accessToken } = useAuth();
  const { state: roomState, retry: retryRoom } = useRoom(roomId);
  const today = getBangkokDate();
  const [now, setNow] = useState(() => Date.now());
  const [selectedDate, setSelectedDate] = useState(today);
  const [durationHours, setDurationHours] = useState(1);
  const [guestCount, setGuestCount] = useState('1');
  const [selectedStartHour, setSelectedStartHour] = useState<number | null>(
    null,
  );
  const [availabilityRetry, setAvailabilityRetry] = useState(0);
  const [availabilityState, setAvailabilityState] =
    useState<AvailabilityState | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<{
    startHour?: string;
    guestCount?: string;
  }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(null);

  useEffect(() => {
    const intervalId = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(intervalId);
  }, []);

  const room = roomState.status === 'success' ? roomState.room : null;
  const roomIdForAvailability = room?.id ?? null;
  const availabilityKey =
    roomIdForAvailability === null
      ? null
      : `${roomIdForAvailability}:${selectedDate}:${availabilityRetry}`;
  const currentAvailability =
    availabilityKey && availabilityState?.key === availabilityKey
      ? availabilityState
      : null;

  useEffect(() => {
    if (roomIdForAvailability === null || availabilityKey === null) return;

    const controller = new AbortController();
    let active = true;
    const key = availabilityKey;

    api
      .getRoomAvailability(roomIdForAvailability, selectedDate, controller.signal)
      .then((intervals) => {
        if (active) {
          setAvailabilityState({ key, status: 'success', intervals });
        }
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          setAvailabilityState({
            key,
            status: 'error',
            message: getErrorMessage(error),
          });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    availabilityKey,
    roomIdForAvailability,
    selectedDate,
  ]);

  const availableStartHours =
    currentAvailability?.status === 'success'
      ? getAvailableStartHours(
          selectedDate,
          durationHours,
          currentAvailability.intervals,
          now,
        )
      : [];
  const numericGuestCount = Number(guestCount);
  const guestCountIsValid =
    Number.isInteger(numericGuestCount) &&
    numericGuestCount >= 1 &&
    room !== null &&
    numericGuestCount <= room.capacity;
  const guestCountError =
    formErrors.guestCount ??
    (room && guestCount !== '' && !guestCountIsValid
      ? `This room can host up to ${room.capacity} guests. Enter a number from 1 to ${room.capacity}.`
      : undefined);
  const subtotal =
    room === null ? 0 : Number(room.hourlyRate) * durationHours;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    const nextErrors: typeof formErrors = {};

    if (!room || currentAvailability?.status !== 'success') {
      setSubmitError('Availability is not ready yet. Please try again.');
      return;
    }
    const currentlyAvailableStartHours = getAvailableStartHours(
      selectedDate,
      durationHours,
      currentAvailability.intervals,
      Date.now(),
    );
    if (
      selectedStartHour === null ||
      !currentlyAvailableStartHours.includes(selectedStartHour)
    ) {
      nextErrors.startHour = 'Choose an available start time.';
    }
    if (!guestCountIsValid) {
      nextErrors.guestCount = `Enter a whole number from 1 to ${room.capacity}.`;
    }

    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    if (!accessToken) {
      setSubmitError('Your session has expired. Please sign in again.');
      return;
    }

    setIsSubmitting(true);
    try {
      const createdBooking = await api.createBooking(accessToken, {
        roomId: room.id,
        startAt: `${selectedDate}T${String(selectedStartHour).padStart(2, '0')}:00:00+07:00`,
        durationHours,
        guestCount: numericGuestCount,
      });
      setBooking(createdBooking);
    } catch (error: unknown) {
      if (error instanceof ApiError && error.status === 409) {
        setSelectedStartHour(null);
        setFormErrors({});
        setAvailabilityRetry((attempt) => attempt + 1);
        setSubmitError(
          'That time was just booked by someone else. Availability is refreshing; choose another time once it loads.',
        );
      } else {
        setSubmitError(getErrorMessage(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (booking && room) {
    return (
      <div className="reservation-page">
        <section className="reservation-confirmation" role="status">
          <p className="card-kicker">REQUEST RECEIVED</p>
          <h1>Your room is requested.</h1>
          <p>
            Booking #{booking.id} for {room.name} on {selectedDate} at{' '}
            {String(selectedStartHour).padStart(2, '0')}:00 Bangkok time has
            been submitted. Its current status is {booking.status.toLowerCase()}.
          </p>
          <div className="reservation-confirmation-actions">
            <Link className="primary-button" to="/customer/bookings">
              View my bookings
            </Link>
            <Link className="secondary-button" to="/customer">
              Browse more rooms
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="reservation-page">
      <Link
        className="room-detail-back"
        to={room ? `/customer/rooms/${room.id}` : '/customer'}
      >
        <span aria-hidden="true">←</span> Back to room details
      </Link>

      {roomState.status === 'loading' && (
        <LoadingState label="Loading room details" />
      )}
      {roomState.status === 'not-found' && (
        <EmptyState
          title="Room not found"
          message="This room may have been removed or the address may be incorrect."
        />
      )}
      {roomState.status === 'error' && (
        <ErrorState message={roomState.message}>
          <button className="secondary-button" onClick={retryRoom} type="button">
            Try again
          </button>
        </ErrorState>
      )}

      {room && (
        <section className="reservation-card">
          <header className="reservation-heading">
            <p className="eyebrow">MAKE IT YOURS</p>
            <h1>Reserve {room.name}</h1>
            <p>
              Pick a date and an available time. Rooms are open 08:00-22:00
              Bangkok time.
            </p>
          </header>

          <form
            className="reservation-form"
            noValidate
            onSubmit={handleSubmit}
          >
            <div className="reservation-fields">
              <CalendarDatePicker
                id="reservation-date"
                label="Booking date"
                minDate={today}
                disabled={isSubmitting}
                value={selectedDate}
                onChange={(date) => {
                  setSelectedDate(date);
                  setSelectedStartHour(null);
                  setFormErrors({});
                  setSubmitError(null);
                }}
              />

              <label className="reservation-field" htmlFor="reservation-duration">
                <span>Duration</span>
                <select
                  disabled={isSubmitting}
                  id="reservation-duration"
                  value={durationHours}
                  onChange={(event) => {
                    setDurationHours(Number(event.target.value));
                    setSelectedStartHour(null);
                    setFormErrors({});
                    setSubmitError(null);
                  }}
                >
                  {Array.from({ length: 8 }, (_, index) => index + 1).map(
                    (hours) => (
                      <option key={hours} value={hours}>
                        {hours} {hours === 1 ? 'hour' : 'hours'}
                      </option>
                    ),
                  )}
                </select>
              </label>

              <label className="reservation-field" htmlFor="reservation-guests">
                <span>Number of guests</span>
                <input
                  disabled={isSubmitting}
                  id="reservation-guests"
                  type="number"
                  min="1"
                  max={room.capacity}
                  step="1"
                  inputMode="numeric"
                  required
                  value={guestCount}
                  aria-invalid={Boolean(guestCountError)}
                  aria-describedby={
                    guestCountError ? 'guest-count-error' : undefined
                  }
                  onChange={(event) => {
                    setGuestCount(event.target.value);
                    setFormErrors((errors) => ({
                      ...errors,
                      guestCount: undefined,
                    }));
                    setSubmitError(null);
                  }}
                />
                {guestCountError && (
                  <small
                    className="reservation-field-warning"
                    id="guest-count-error"
                    role="status"
                  >
                    <span aria-hidden="true">!</span>
                    {guestCountError}
                  </small>
                )}
              </label>
            </div>

            <section
              className="reservation-availability"
              aria-labelledby="reservation-times-title"
            >
              <div className="reservation-section-heading">
                <div>
                  <p className="card-kicker">AVAILABLE START TIMES</p>
                  <h2 id="reservation-times-title">
                    Choose a {durationHours}-hour block
                  </h2>
                </div>
                {currentAvailability?.status === 'success' && (
                  <span>{availableStartHours.length} available</span>
                )}
              </div>

              {!currentAvailability ? (
                <LoadingState label="Checking room availability" />
              ) : currentAvailability.status === 'error' ? (
                <ErrorState message={currentAvailability.message}>
                  <button
                    className="secondary-button"
                    onClick={() =>
                      setAvailabilityRetry((attempt) => attempt + 1)
                    }
                    type="button"
                  >
                    Try again
                  </button>
                </ErrorState>
              ) : availableStartHours.length === 0 ? (
                <EmptyState
                  title="No available times"
                  message="There are no start times that fit this duration on the selected date. Try another date or a shorter booking."
                />
              ) : (
                <div
                  className="reservation-time-options"
                  role="group"
                  aria-label="Available booking start times"
                  aria-describedby={
                    formErrors.startHour ? 'start-time-error' : undefined
                  }
                >
                  {availableStartHours.map((hour) => (
                    <button
                      className={
                        selectedStartHour === hour
                          ? 'reservation-time-selected'
                          : ''
                      }
                      key={hour}
                      type="button"
                      disabled={isSubmitting}
                      aria-pressed={selectedStartHour === hour}
                      onClick={() => {
                        setSelectedStartHour(hour);
                        setFormErrors((errors) => ({
                          ...errors,
                          startHour: undefined,
                        }));
                        setSubmitError(null);
                      }}
                    >
                      {String(hour).padStart(2, '0')}:00
                      <span>
                        until {String(hour + durationHours).padStart(2, '0')}:00
                      </span>
                    </button>
                  ))}
                </div>
              )}
              {formErrors.startHour && (
                <p className="reservation-field-error" id="start-time-error">
                  {formErrors.startHour}
                </p>
              )}
            </section>

            <aside className="reservation-summary">
              <div>
                <span>Hourly rate</span>
                <strong>${Number(room.hourlyRate).toFixed(2)} / hour</strong>
              </div>
              <div>
                <span>Duration</span>
                <strong>
                  {durationHours} {durationHours === 1 ? 'hour' : 'hours'}
                </strong>
              </div>
              <div className="reservation-subtotal">
                <span>Estimated subtotal</span>
                <strong>${subtotal.toFixed(2)}</strong>
              </div>
            </aside>

            <p className="reservation-policy">
              New bookings are submitted as pending. If you cancel, the
              cancellation fee is 10% of the booking subtotal.
            </p>

            {submitError && (
              <p className="reservation-submit-error" role="alert">
                {submitError}
              </p>
            )}

            <button
              className="primary-button reservation-submit"
              type="submit"
              disabled={
                isSubmitting ||
                currentAvailability?.status !== 'success' ||
                availableStartHours.length === 0
              }
            >
              {isSubmitting ? 'Submitting request…' : 'Request reservation'}
            </button>
          </form>
        </section>
      )}
    </div>
  );
}
