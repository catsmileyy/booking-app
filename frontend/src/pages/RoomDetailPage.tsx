import { Link, useParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '../components/States';
import { useRoom } from '../hooks/useRoom';

export function RoomDetailPage() {
  const { roomId } = useParams();
  const { state, retry } = useRoom(roomId);

  return (
    <div className="room-detail-page">
      <Link className="room-detail-back" to="/customer">
        <span aria-hidden="true">←</span> Back to all rooms
      </Link>

      {state.status === 'loading' && (
        <LoadingState label="Loading room details" />
      )}

      {state.status === 'not-found' && (
        <div className="room-detail-state">
          <EmptyState
            title="Room not found"
            message="This room may have been removed or the address may be incorrect."
          />
        </div>
      )}

      {state.status === 'error' && (
        <ErrorState message={state.message}>
          <button className="secondary-button" onClick={retry} type="button">
            Try again
          </button>
        </ErrorState>
      )}

      {state.status === 'success' && (
        <article className="room-detail-card">
          <header className="room-detail-banner">
            <p className="room-detail-number">
              ROOM {String(state.room.id).padStart(2, '0')}
            </p>
            <h1>{state.room.name}</h1>
          </header>

          <div className="room-detail-content">
            <section aria-labelledby="room-description-title">
              <p className="card-kicker">ABOUT THIS SPACE</p>
              <h2
                className="room-detail-section-title"
                id="room-description-title"
              >
                A room for your next good idea.
              </h2>
              <p className="room-detail-description">{state.room.description}</p>
            </section>

            <dl className="room-detail-facts">
              <div>
                <dt>Capacity</dt>
                <dd>Up to {state.room.capacity} people</dd>
              </div>
              <div>
                <dt>Hourly rate</dt>
                <dd>
                  ${state.room.hourlyRate}
                  <span> / hour</span>
                </dd>
              </div>
            </dl>

            <section
              className="room-detail-amenities"
              aria-labelledby="room-amenities-title"
            >
              <div>
                <p className="card-kicker">WHAT'S INCLUDED</p>
                <h2
                  className="room-detail-section-title"
                  id="room-amenities-title"
                >
                  Amenities
                </h2>
              </div>
              {state.room.amenities.length > 0 ? (
                <ul className="room-detail-amenity-list">
                  {state.room.amenities.map((amenity) => (
                    <li className="amenity-tag" key={amenity}>
                      {amenity}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="room-detail-empty-amenities">
                  No amenities are listed for this room yet.
                </p>
              )}
            </section>

            <Link
              className="primary-button room-reserve-link"
              to={`/customer/rooms/${state.room.id}/reserve`}
            >
              Reserve this room <span aria-hidden="true">→</span>
            </Link>
          </div>
        </article>
      )}
    </div>
  );
}
