import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import type { Room, RoomAvailabilityInterval } from '../api/types';
import { api } from '../api/client';
import { CalendarDatePicker } from '../components/CalendarDatePicker';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { getBangkokDate } from '../utils/dates';

type LoadState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };

type KeyedLoadState<T> =
  | { key: string; status: 'success'; data: T; checkedAt: number }
  | { key: string; status: 'error'; message: string };
type HourState = 'available' | 'booked' | 'past' | 'closed';
const EMPTY_ROOMS: Room[] = [];

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'An unexpected error occurred.';
}

function getHourState(
  date: string,
  hour: number,
  intervals: RoomAvailabilityInterval[],
  now: number,
): HourState {
  if (hour < 8 || hour >= 22) return 'closed';

  const hourStart =
    Date.parse(`${date}T00:00:00+07:00`) + hour * 60 * 60 * 1000;
  const hourEnd = hourStart + 60 * 60 * 1000;
  const isBooked = intervals.some(
    (interval) =>
      Date.parse(interval.startAt) < hourEnd &&
      Date.parse(interval.endAt) > hourStart,
  );

  if (isBooked) return 'booked';
  if (hourStart < now) return 'past';
  return 'available';
}

export function RoomsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [roomsState, setRoomsState] = useState<LoadState<Room[]>>({
    status: 'loading',
  });
  const [roomsRetry, setRoomsRetry] = useState(0);
  const [search, setSearch] = useState('');
  const [minCapacity, setMinCapacity] = useState('');
  const [maxHourlyRate, setMaxHourlyRate] = useState('');
  const [amenity, setAmenity] = useState('');
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState(getBangkokDate);
  const [availabilityRetry, setAvailabilityRetry] = useState(0);
  const [availabilityState, setAvailabilityState] = useState<KeyedLoadState<
    RoomAvailabilityInterval[]
  > | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    api
      .getRooms(controller.signal)
      .then((rooms) => {
        if (active) setRoomsState({ status: 'success', data: rooms });
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          setRoomsState({ status: 'error', message: getErrorMessage(error) });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [roomsRetry]);

  const rooms = roomsState.status === 'success' ? roomsState.data : EMPTY_ROOMS;
  const amenities = useMemo(
    () =>
      [...new Set(rooms.flatMap((room) => room.amenities))].sort((a, b) =>
        a.localeCompare(b),
      ),
    [rooms],
  );

  const filteredRooms = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    const capacityLimit = minCapacity === '' ? null : Number(minCapacity);
    const rateLimit = maxHourlyRate === '' ? null : Number(maxHourlyRate);

    return rooms.filter((room) => {
      const matchesSearch =
        normalizedSearch === '' ||
        room.name.toLocaleLowerCase().includes(normalizedSearch) ||
        room.description.toLocaleLowerCase().includes(normalizedSearch);
      const matchesCapacity =
        capacityLimit === null || room.capacity >= capacityLimit;
      const matchesRate =
        rateLimit === null || Number(room.hourlyRate) <= rateLimit;
      const matchesAmenity = amenity === '' || room.amenities.includes(amenity);

      return matchesSearch && matchesCapacity && matchesRate && matchesAmenity;
    });
  }, [rooms, search, minCapacity, maxHourlyRate, amenity]);

  const selectedRoom =
    filteredRooms.find((room) => room.id === selectedRoomId) ?? null;
  const selectedRoomIdForAvailability = selectedRoom?.id ?? null;
  const availabilityKey =
    selectedRoom && selectedDate
      ? `${selectedRoom.id}:${selectedDate}:${availabilityRetry}`
      : null;
  const currentAvailability =
    availabilityKey && availabilityState?.key === availabilityKey
      ? availabilityState
      : null;

  useEffect(() => {
    if (
      selectedRoomIdForAvailability === null ||
      !selectedDate ||
      !availabilityKey
    ) {
      return;
    }

    const controller = new AbortController();
    let active = true;
    const key = availabilityKey;
    const roomId = selectedRoomIdForAvailability;

    api
      .getRoomAvailability(roomId, selectedDate, controller.signal)
      .then((intervals) => {
        if (active) {
          setAvailabilityState({
            key,
            status: 'success',
            data: intervals,
            checkedAt: Date.now(),
          });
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
  }, [selectedRoomIdForAvailability, selectedDate, availabilityKey]);

  function clearFilters() {
    setSearch('');
    setMinCapacity('');
    setMaxHourlyRate('');
    setAmenity('');
  }

  const hasFilters =
    search !== '' ||
    minCapacity !== '' ||
    maxHourlyRate !== '' ||
    amenity !== '';
  const locationState = location.state;
  const showAccountDeletedNotice =
    typeof locationState === 'object' &&
    locationState !== null &&
    'accountDeleted' in locationState &&
    locationState.accountDeleted === true;

  return (
    <div className="room-list-page">
      {showAccountDeletedNotice && (
        <div className="account-deleted-notice" role="status">
          <p>Your account has been deleted.</p>
          <button
            type="button"
            onClick={() =>
              navigate(
                {
                  pathname: location.pathname,
                  search: location.search,
                  hash: location.hash,
                },
                { replace: true, state: null },
              )
            }
          >
            Dismiss
          </button>
        </div>
      )}
      <header className="room-list-heading">
        <p className="eyebrow">YOUR ROOMFOLK</p>
        <h1>Find your room to think.</h1>
        <p>
          Explore the spaces, find the right fit, and check the day’s available
          hours.
        </p>
      </header>

      <section className="room-filters" aria-label="Filter rooms">
        <label className="room-search-field" htmlFor="room-search">
          <span>Search rooms</span>
          <input
            id="room-search"
            type="search"
            placeholder="Name or description"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label htmlFor="minimum-capacity">
          <span>Minimum capacity</span>
          <input
            id="minimum-capacity"
            type="number"
            min="1"
            step="1"
            inputMode="numeric"
            placeholder="Any"
            value={minCapacity}
            onChange={(event) => setMinCapacity(event.target.value)}
          />
        </label>
        <label htmlFor="maximum-hourly-rate">
          <span>Max hourly rate</span>
          <input
            id="maximum-hourly-rate"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            placeholder="Any"
            value={maxHourlyRate}
            onChange={(event) => setMaxHourlyRate(event.target.value)}
          />
        </label>
        <label htmlFor="room-amenity">
          <span>Amenity</span>
          <select
            id="room-amenity"
            value={amenity}
            onChange={(event) => setAmenity(event.target.value)}
          >
            <option value="">All amenities</option>
            {amenities.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        {hasFilters && (
          <button
            className="clear-filters-button"
            onClick={clearFilters}
            type="button"
          >
            Clear filters
          </button>
        )}
      </section>

      <div className="room-results-heading" aria-live="polite">
        <span>
          {roomsState.status === 'success'
            ? `${filteredRooms.length} ${filteredRooms.length === 1 ? 'room' : 'rooms'}`
            : 'Room directory'}
        </span>
        <span>Listed by room ID</span>
      </div>

      {roomsState.status === 'loading' && (
        <LoadingState label="Loading rooms" />
      )}

      {roomsState.status === 'error' && (
        <ErrorState message={roomsState.message}>
          <button
            className="secondary-button"
            onClick={() => setRoomsRetry((attempt) => attempt + 1)}
            type="button"
          >
            Try again
          </button>
        </ErrorState>
      )}

      {roomsState.status === 'success' && rooms.length === 0 && (
        <EmptyState
          title="No rooms available"
          message="There are no rooms in the directory yet. Please check back later."
        />
      )}

      {roomsState.status === 'success' &&
        rooms.length > 0 &&
        filteredRooms.length === 0 && (
          <div className="room-empty-results">
            <EmptyState
              title="No rooms match those filters"
              message="Try a different search or clear some filters to see more rooms."
            />
            <button
              className="secondary-button"
              onClick={clearFilters}
              type="button"
            >
              Clear filters
            </button>
          </div>
        )}

      {roomsState.status === 'success' && filteredRooms.length > 0 && (
        <div className="room-grid">
          {filteredRooms.map((room) => {
            const isSelected = selectedRoomId === room.id;

            return (
              <article
                className={`room-card ${isSelected ? 'room-card-selected' : ''}`}
                key={room.id}
              >
                <div className="room-card-topline">
                  <span className="room-number">
                    ROOM {String(room.id).padStart(2, '0')}
                  </span>
                  <span className="room-capacity">
                    Up to {room.capacity} people
                  </span>
                </div>
                <h2>{room.name}</h2>
                <p className="room-description">{room.description}</p>
                <div className="room-amenities" aria-label="Room amenities">
                  {room.amenities.length > 0 ? (
                    room.amenities.map((item) => (
                      <span className="amenity-tag" key={item}>
                        {item}
                      </span>
                    ))
                  ) : (
                    <span className="amenity-empty">No listed amenities</span>
                  )}
                </div>
                <Link
                  className="room-detail-link"
                  to={`/customer/rooms/${room.id}`}
                >
                  View room details <span aria-hidden="true">→</span>
                </Link>
                <div className="room-card-footer">
                  <p className="room-rate">
                    <strong>${room.hourlyRate}</strong>
                    <span>per hour</span>
                  </p>
                  <button
                    className="availability-toggle"
                    type="button"
                    aria-expanded={isSelected}
                    onClick={() =>
                      setSelectedRoomId(isSelected ? null : room.id)
                    }
                  >
                    {isSelected ? 'Hide hours' : 'Check availability'}
                    <span aria-hidden="true">{isSelected ? '−' : '↗'}</span>
                  </button>
                </div>

                {isSelected && selectedRoom && (
                  <section
                    className="room-availability"
                    aria-labelledby={`availability-title-${room.id}`}
                  >
                    <div className="availability-heading">
                      <div>
                        <p className="card-kicker">DAY AVAILABILITY</p>
                        <h3 id={`availability-title-${room.id}`}>
                          Available start hours
                        </h3>
                        <p className="availability-caption">
                          Rooms are open 08:00-22:00 Bangkok time. Each open
                          hour can start a one-hour booking.
                        </p>
                      </div>
                      <CalendarDatePicker
                        id={`availability-date-${room.id}`}
                        minDate={getBangkokDate()}
                        value={selectedDate}
                        onChange={setSelectedDate}
                      />
                    </div>

                    {!currentAvailability ? (
                      <LoadingState label="Checking booked hours" />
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
                    ) : (
                      <AvailabilityTimeline
                        checkedAt={currentAvailability.checkedAt}
                        date={selectedDate}
                        intervals={currentAvailability.data}
                      />
                    )}
                  </section>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function AvailabilityTimeline({
  date,
  intervals,
  checkedAt,
}: {
  date: string;
  intervals: RoomAvailabilityInterval[];
  checkedAt: number;
}) {
  return (
    <div className="availability-timeline">
      <div
        className="timeline-scroll"
        tabIndex={0}
        aria-label="Hourly availability timeline"
      >
        <ol className="timeline-hours">
          {Array.from({ length: 24 }, (_, hour) => {
            const state = getHourState(date, hour, intervals, checkedAt);
            const hourLabel = `${String(hour).padStart(2, '0')}:00`;
            const nextHour = `${String((hour + 1) % 24).padStart(2, '0')}:00`;
            const description =
              state === 'closed'
                ? 'Outside room hours (08:00-22:00)'
                : state === 'available'
                  ? 'Available for a one-hour booking'
                  : state === 'booked'
                    ? 'Overlaps a booked interval'
                    : 'This hour has already passed';

            return (
              <li
                className={`timeline-hour timeline-hour-${state}`}
                key={hour}
                title={`${hourLabel}–${nextHour}: ${description}`}
                aria-label={`${hourLabel} to ${nextHour}, ${description}`}
              >
                <span className="timeline-hour-bar" aria-hidden="true" />
                <span className="timeline-hour-label">
                  {String(hour).padStart(2, '0')}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="timeline-legend" aria-label="Availability legend">
        <span>
          <i className="legend-available" />
          Available start
        </span>
        <span>
          <i className="legend-booked" />
          Booked
        </span>
        <span>
          <i className="legend-past" />
          Past hour
        </span>
        <span>
          <i className="legend-closed" />
          Closed
        </span>
      </div>
    </div>
  );
}
