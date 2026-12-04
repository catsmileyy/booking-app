import { Fragment, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type {
  Booking,
  BookingStatus,
  Room,
  StaffBookingDecision,
  UpdateBookingRequest,
} from '../api/types';
import { api } from '../api/client';
import { useAuth } from '../auth/useAuth';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { StaffBookingEditForm } from '../components/StaffBookingEditForm';

type BookingsState =
  | { key: string; status: 'success'; bookings: Booking[] }
  | { key: string; status: 'error'; message: string };

const dateTimeFormatter = new Intl.DateTimeFormat('en', {
  timeZone: 'Asia/Bangkok',
  dateStyle: 'medium',
  timeStyle: 'short',
});

const dateFormatter = new Intl.DateTimeFormat('en', {
  timeZone: 'Asia/Bangkok',
  dateStyle: 'medium',
});

function formatDateTime(value: string) {
  return dateTimeFormatter.format(new Date(value));
}

function formatDate(value: string) {
  return dateFormatter.format(new Date(value));
}

function getStatusLabel(status: Booking['status']) {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'An unexpected error occurred.';
}

type StaffBookingAction = StaffBookingDecision | 'CANCELLED';
type BookingStatusFilter = 'ALL' | BookingStatus;

function StaffBookingsTable({
  bookings,
  actionError,
  actionNotice,
  updatingBookingId,
  onAction,
  onUpdateBooking,
}: {
  bookings: Booking[];
  actionError: { bookingId: number; message: string } | null;
  actionNotice: string | null;
  updatingBookingId: number | null;
  onAction: (bookingId: number, status: StaffBookingAction) => Promise<boolean>;
  onUpdateBooking: (
    bookingId: number,
    changes: UpdateBookingRequest,
  ) => Promise<void>;
}) {
  const [search, setSearch] = useState('');
  const [availableRooms, setAvailableRooms] = useState<Room[]>([]);
  const [roomsError, setRoomsError] = useState<string | null>(null);
  const [editingBookingId, setEditingBookingId] = useState<number | null>(null);
  const [statusFilter, setStatusFilter] =
    useState<BookingStatusFilter>('ALL');
  const [roomFilter, setRoomFilter] = useState('ALL');
  const [pendingAction, setPendingAction] = useState<{
    bookingId: number;
    status: Exclude<StaffBookingAction, 'CONFIRMED'>;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    api
      .getRooms(controller.signal)
      .then((loadedRooms) => {
        if (active) setAvailableRooms(loadedRooms);
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          setRoomsError(getErrorMessage(error));
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const searchTerm = search.trim().toLocaleLowerCase();
  const filteredBookings = bookings.filter((booking) => {
    const matchesSearch =
      !searchTerm ||
      [
        String(booking.id),
        booking.customer.name ?? '',
        booking.customer.username,
        booking.room.name,
      ].some((value) => value.toLocaleLowerCase().includes(searchTerm));

    return (
      matchesSearch &&
      (statusFilter === 'ALL' || booking.status === statusFilter) &&
      (roomFilter === 'ALL' || String(booking.room.id) === roomFilter)
    );
  });
  const roomFilterOptions = [
    ...new Map(
      bookings.map((booking) => [booking.room.id, booking.room.name]),
    ).entries(),
  ].sort((first, second) => first[1].localeCompare(second[1]));

  async function confirmPendingAction() {
    if (!pendingAction) return;
    const succeeded = await onAction(
      pendingAction.bookingId,
      pendingAction.status,
    );
    if (succeeded) setPendingAction(null);
  }

  return (
    <section className="staff-bookings-management" aria-label="Booking management">
      <div className="staff-bookings-toolbar">
        <div>
          <p className="card-kicker">BOOKING MANAGEMENT</p>
          <h2>All reservations</h2>
          <p className="staff-bookings-count" aria-live="polite">
            Showing {filteredBookings.length} of {bookings.length} bookings
          </p>
        </div>
        <div className="staff-booking-filters">
          <label>
            Search bookings
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="ID, customer, or room"
            />
          </label>
          <label>
            Status
            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as BookingStatusFilter)
              }
            >
              <option value="ALL">All statuses</option>
              <option value="PENDING">Pending</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="REJECTED">Rejected</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </label>
          <label>
            Room
            <select
              value={roomFilter}
              onChange={(event) => setRoomFilter(event.target.value)}
            >
              <option value="ALL">All rooms</option>
              {roomFilterOptions.map(([roomId, roomName]) => (
                <option key={roomId} value={String(roomId)}>
                  {roomName}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {actionNotice && (
        <p className="staff-booking-notice" role="status">
          {actionNotice}
        </p>
      )}

      {filteredBookings.length === 0 ? (
        <EmptyState
          title={bookings.length === 0 ? 'No bookings yet' : 'No matching bookings'}
          message={
            bookings.length === 0
              ? 'Bookings from customers will appear here.'
              : 'Try changing or clearing the search and filters.'
          }
        />
      ) : (
        <div className="staff-booking-table-scroll">
          <table className="staff-booking-table">
            <thead>
              <tr>
                <th scope="col">Booking</th>
                <th scope="col">Customer</th>
                <th scope="col">Room</th>
                <th scope="col">Schedule</th>
                <th scope="col">Guests</th>
                <th scope="col">Subtotal</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.map((booking) => {
                const isBusy = updatingBookingId !== null;
                const isPendingAction =
                  pendingAction?.bookingId === booking.id;
                const rowError =
                  actionError?.bookingId === booking.id
                    ? actionError.message
                    : null;

                return (
                  <Fragment key={booking.id}>
                    <tr>
                      <td>
                        <Link
                          className="staff-booking-id"
                          to={`/staff/bookings/${booking.id}`}
                        >
                          #{booking.id}
                        </Link>
                      </td>
                      <td>
                        <strong>
                          {booking.customer.name || booking.customer.username}
                        </strong>
                        <span className="staff-booking-secondary">
                          @{booking.customer.username}
                        </span>
                      </td>
                      <td>{booking.room.name}</td>
                      <td>
                        <strong>{formatDateTime(booking.startAt)}</strong>
                        <span className="staff-booking-secondary">
                          to {formatDateTime(booking.endAt)}
                        </span>
                      </td>
                      <td>{booking.guestCount}</td>
                      <td>${Number(booking.subtotal).toFixed(2)}</td>
                      <td>
                        <span
                          className={`booking-status booking-status-${booking.status.toLowerCase()}`}
                        >
                          {getStatusLabel(booking.status)}
                        </span>
                      </td>
                      <td className="staff-booking-action-cell">
                        {isPendingAction && pendingAction ? (
                          <div className="staff-booking-confirmation">
                            <span>
                              {pendingAction.status === 'REJECTED'
                                ? 'Reject this booking?'
                                : 'Cancel this booking?'}
                            </span>
                            {rowError && (
                              <span className="form-error" role="alert">
                                {rowError}
                              </span>
                            )}
                            <div>
                              <button
                                className="staff-booking-action"
                                type="button"
                                disabled={isBusy}
                                onClick={() => setPendingAction(null)}
                              >
                                Keep
                              </button>
                              <button
                                className="staff-booking-action staff-booking-action-danger"
                                type="button"
                                disabled={isBusy}
                                onClick={() => void confirmPendingAction()}
                              >
                                {isBusy ? 'Updating…' : 'Confirm'}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            {rowError && (
                              <p
                                className="staff-booking-action-error"
                                role="alert"
                              >
                                {rowError}
                              </p>
                            )}
                            <div className="staff-booking-action-group">
                              <button
                                className="staff-booking-action"
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setPendingAction(null);
                                  setEditingBookingId((current) =>
                                    current === booking.id ? null : booking.id,
                                  );
                                }}
                              >
                                {editingBookingId === booking.id
                                  ? 'Close edit'
                                  : 'Edit'}
                              </button>
                              {booking.status === 'PENDING' && (
                                <>
                                  <button
                                    className="staff-booking-action staff-booking-action-confirm"
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() =>
                                      void onAction(booking.id, 'CONFIRMED')
                                    }
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    className="staff-booking-action"
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => {
                                      setEditingBookingId(null);
                                      setPendingAction({
                                        bookingId: booking.id,
                                        status: 'REJECTED',
                                      });
                                    }}
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                              {(booking.status === 'PENDING' ||
                                booking.status === 'CONFIRMED') && (
                                <button
                                  className="staff-booking-action staff-booking-action-danger"
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => {
                                    setEditingBookingId(null);
                                    setPendingAction({
                                      bookingId: booking.id,
                                      status: 'CANCELLED',
                                    });
                                  }}
                                >
                                  Cancel
                                </button>
                              )}
                            </div>
                          </>
                        )}
                      </td>
                    </tr>
                    {editingBookingId === booking.id && (
                      <tr>
                        <td colSpan={8}>
                          <StaffBookingEditForm
                            booking={booking}
                            rooms={availableRooms}
                            roomsError={roomsError}
                            saving={isBusy}
                            onCancel={() => setEditingBookingId(null)}
                            onSave={(changes) =>
                              onUpdateBooking(booking.id, changes)
                            }
                          />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function BookingsPage() {
  const { accessToken, user } = useAuth();
  const isStaff = user?.role === 'STAFF' || user?.role === 'ADMIN';
  const [retry, setRetry] = useState(0);
  const [bookingsState, setBookingsState] = useState<BookingsState | null>(
    null,
  );
  const [updatingBookingId, setUpdatingBookingId] = useState<number | null>(
    null,
  );
  const [actionError, setActionError] = useState<{
    bookingId: number;
    message: string;
  } | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const requestKey = `${accessToken ?? ''}:${retry}`;
  const currentState =
    bookingsState?.key === requestKey
      ? bookingsState
      : accessToken
        ? { status: 'loading' as const }
        : {
            status: 'error' as const,
            message: 'Your session has expired. Please sign in again.',
          };

  useEffect(() => {
    if (!accessToken) return;

    const controller = new AbortController();
    let active = true;
    const key = requestKey;

    api
      .getBookings(accessToken, controller.signal)
      .then((bookings) => {
        if (active) {
          setBookingsState({ key, status: 'success', bookings });
        }
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          setBookingsState({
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
  }, [accessToken, requestKey]);

  const bookings =
    currentState.status === 'success'
      ? [...currentState.bookings].sort(
          (first, second) =>
            Date.parse(second.startAt) - Date.parse(first.startAt),
        )
      : [];

  async function handleStaffAction(
    bookingId: number,
    status: StaffBookingAction,
  ): Promise<boolean> {
    if (!accessToken) {
      setActionError({
        bookingId,
        message: 'Your session has expired. Please sign in again.',
      });
      return false;
    }

    setUpdatingBookingId(bookingId);
    setActionError(null);
    setActionNotice(null);
    try {
      const updatedBooking =
        status === 'CANCELLED'
          ? await api.cancelBooking(accessToken, bookingId)
          : await api.updateBookingStatus(accessToken, bookingId, status);
      setBookingsState((state) =>
        state?.key === requestKey && state.status === 'success'
          ? {
              ...state,
              bookings: state.bookings.map((booking) =>
                booking.id === updatedBooking.id ? updatedBooking : booking,
              ),
            }
          : state,
      );
      setActionNotice(
        `Booking #${bookingId} ${getStatusLabel(updatedBooking.status).toLowerCase()}.`,
      );
      return true;
    } catch (error: unknown) {
      setActionError({ bookingId, message: getErrorMessage(error) });
      return false;
    } finally {
      setUpdatingBookingId(null);
    }
  }

  async function handleBookingUpdate(
    bookingId: number,
    changes: UpdateBookingRequest,
  ) {
    if (!accessToken) {
      throw new Error('Your session has expired. Please sign in again.');
    }

    setUpdatingBookingId(bookingId);
    setActionError(null);
    setActionNotice(null);
    try {
      const updatedBooking = await api.updateBooking(
        accessToken,
        bookingId,
        changes,
      );
      setBookingsState((state) =>
        state?.key === requestKey && state.status === 'success'
          ? {
              ...state,
              bookings: state.bookings.map((booking) =>
                booking.id === updatedBooking.id ? updatedBooking : booking,
              ),
            }
          : state,
      );
      setActionNotice(`Booking #${bookingId} updated.`);
    } finally {
      setUpdatingBookingId(null);
    }
  }

  return (
    <div className="bookings-page">
      <header className="bookings-heading">
        <p className="eyebrow">{isStaff ? 'STAFF WORKSPACE' : 'YOUR ROOMFOLK'}</p>
        <h1>{isStaff ? 'All bookings' : 'My bookings'}</h1>
        <p>
          {isStaff
            ? 'Review room requests and reservations across all customers.'
            : 'Keep track of your room requests, upcoming reservations, and past visits.'}
        </p>
      </header>

      {currentState.status === 'loading' && (
        <LoadingState label="Loading your bookings" />
      )}

      {currentState.status === 'error' && (
        <ErrorState message={currentState.message}>
          {accessToken && (
            <button
              className="secondary-button"
              onClick={() => setRetry((attempt) => attempt + 1)}
              type="button"
            >
              Try again
            </button>
          )}
        </ErrorState>
      )}

      {currentState.status === 'success' && isStaff && (
        <StaffBookingsTable
          bookings={bookings}
          actionError={actionError}
          actionNotice={actionNotice}
          updatingBookingId={updatingBookingId}
          onAction={handleStaffAction}
          onUpdateBooking={handleBookingUpdate}
        />
      )}

      {currentState.status === 'success' &&
        !isStaff &&
        bookings.length === 0 && (
        <section className="bookings-empty">
          <EmptyState
            title="No bookings yet"
            message={
              isStaff
                ? 'Bookings from customers will appear here.'
                : 'When you request a room, its date, status, and booking details will appear here.'
            }
          />
          {!isStaff && (
            <Link className="primary-button" to="/customer">
              Browse rooms <span aria-hidden="true">→</span>
            </Link>
          )}
        </section>
      )}

      {currentState.status === 'success' &&
        !isStaff &&
        bookings.length > 0 && (
        <section className="booking-history" aria-label="Your booking history">
          <p className="booking-history-count" aria-live="polite">
            {bookings.length} {bookings.length === 1 ? 'booking' : 'bookings'}
          </p>
          <ol className="booking-list">
            {bookings.map((booking) => {
              const start = new Date(booking.startAt);
              const end = new Date(booking.endAt);
              const durationHours =
                (end.getTime() - start.getTime()) / (60 * 60 * 1000);

              return (
                <li className="booking-card" key={booking.id}>
                  <div className="booking-card-heading">
                    <div>
                      <p className="booking-reference">
                        BOOKING #{booking.id}
                      </p>
                      <h2>{booking.room.name}</h2>
                      <Link
                        className="booking-detail-link"
                        to={`${isStaff ? '/staff' : '/customer'}/bookings/${booking.id}`}
                      >
                        View booking details <span aria-hidden="true">→</span>
                      </Link>
                    </div>
                    <span
                      className={`booking-status booking-status-${booking.status.toLowerCase()}`}
                    >
                      {getStatusLabel(booking.status)}
                    </span>
                  </div>

                  <dl className="booking-details">
                    {isStaff && (
                      <div>
                        <dt>Customer</dt>
                        <dd>{booking.customer.name || booking.customer.username}</dd>
                      </div>
                    )}
                    <div>
                      <dt>Date</dt>
                      <dd>{formatDate(booking.startAt)}</dd>
                    </div>
                    <div>
                      <dt>Time</dt>
                      <dd>
                        {formatDateTime(booking.startAt)} –{' '}
                        {new Intl.DateTimeFormat('en', {
                          timeZone: 'Asia/Bangkok',
                          hour: 'numeric',
                          minute: '2-digit',
                        }).format(end)}
                      </dd>
                    </div>
                    <div>
                      <dt>Duration</dt>
                      <dd>
                        {durationHours} {durationHours === 1 ? 'hour' : 'hours'}
                      </dd>
                    </div>
                    <div>
                      <dt>Guests</dt>
                      <dd>{booking.guestCount}</dd>
                    </div>
                    <div>
                      <dt>Hourly rate</dt>
                      <dd>${booking.room.hourlyRate} / hour</dd>
                    </div>
                    <div>
                      <dt>Subtotal</dt>
                      <dd>${booking.subtotal}</dd>
                    </div>
                  </dl>

                  {(booking.status === 'CANCELLED' ||
                    booking.status === 'REJECTED') && (
                    <div className="booking-resolution">
                      {booking.cancellationReason && (
                        <p>
                          <strong>Reason:</strong> {booking.cancellationReason}
                        </p>
                      )}
                      {booking.status === 'CANCELLED' && (
                        <p>
                          <strong>Cancellation fee:</strong> $
                          {booking.cancellationFee}
                        </p>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </div>
  );
}
