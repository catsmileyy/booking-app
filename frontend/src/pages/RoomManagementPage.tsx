import { useEffect, useState, type FormEvent } from 'react'
import type { CreateRoomRequest, Room } from '../api/types'
import { api } from '../api/client'
import { useAuth } from '../auth/useAuth'
import { EmptyState, ErrorState, LoadingState } from '../components/States'

interface RoomFormValues {
  name: string
  description: string
  capacity: string
  hourlyRate: string
  amenities: string
}

type RoomLoadState =
  | { key: string; status: 'success'; rooms: Room[] }
  | { key: string; status: 'error'; message: string }

const EMPTY_FORM: RoomFormValues = {
  name: '',
  description: '',
  capacity: '',
  hourlyRate: '',
  amenities: '',
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'An unexpected error occurred.'
}

function toFormValues(room: Room): RoomFormValues {
  return {
    name: room.name,
    description: room.description,
    capacity: String(room.capacity),
    hourlyRate: room.hourlyRate,
    amenities: room.amenities.join('\n'),
  }
}

function matchesSearch(room: Room, search: string) {
  const query = search.trim().toLocaleLowerCase()
  if (!query) return true

  return [
    room.name,
    room.description,
    ...room.amenities,
    String(room.capacity),
  ].some((value) => value.toLocaleLowerCase().includes(query))
}

export function RoomManagementPage() {
  const { accessToken, user } = useAuth()
  const [retry, setRetry] = useState(0)
  const [roomLoadState, setRoomLoadState] = useState<RoomLoadState | null>(null)
  const [search, setSearch] = useState('')
  const [form, setForm] = useState<RoomFormValues>(EMPTY_FORM)
  const [editingRoomId, setEditingRoomId] = useState<number | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [pendingDeleteRoomId, setPendingDeleteRoomId] = useState<number | null>(
    null,
  )
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deletingRoomId, setDeletingRoomId] = useState<number | null>(null)

  const requestKey = `${accessToken ?? ''}:${retry}`
  const currentLoadState =
    roomLoadState?.key === requestKey
      ? roomLoadState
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

    api
      .getRooms(controller.signal)
      .then((rooms) => {
        if (active) {
          setRoomLoadState({ key, status: 'success', rooms })
        }
      })
      .catch((error: unknown) => {
        if (active && !controller.signal.aborted) {
          setRoomLoadState({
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
  }, [accessToken, requestKey])

  const visibleRooms =
    currentLoadState.status === 'success'
      ? currentLoadState.rooms.filter((room) => matchesSearch(room, search))
      : []

  function updateForm(field: keyof RoomFormValues, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  function resetForm() {
    setForm(EMPTY_FORM)
    setEditingRoomId(null)
    setFormError(null)
  }

  function replaceLoadedRooms(update: (rooms: Room[]) => Room[]) {
    if (currentLoadState.status === 'success') {
      setRoomLoadState({
        key: requestKey,
        status: 'success',
        rooms: update(currentLoadState.rooms),
      })
    } else {
      setRetry((attempt) => attempt + 1)
    }
  }

  function editRoom(room: Room) {
    setEditingRoomId(room.id)
    setForm(toFormValues(room))
    setFormError(null)
    setNotice(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setNotice(null)

    if (!accessToken) {
      setFormError('Your session has expired. Please sign in again.')
      return
    }

    const capacity = Number(form.capacity)
    const hourlyRate = Number(form.hourlyRate)
    const amenities = form.amenities
      .split(/\r?\n/)
      .map((amenity) => amenity.trim())
      .filter(Boolean)

    if (!form.name.trim() || !form.description.trim()) {
      setFormError('Enter a room name and description.')
      return
    }
    if (!Number.isInteger(capacity) || capacity < 1) {
      setFormError('Capacity must be a whole number greater than zero.')
      return
    }
    if (
      !Number.isFinite(hourlyRate) ||
      hourlyRate < 0 ||
      hourlyRate > 9999999999.99
    ) {
      setFormError('Enter a valid hourly rate.')
      return
    }
    if (new Set(amenities).size !== amenities.length) {
      setFormError('Remove duplicate amenities before saving.')
      return
    }
    if (amenities.length > 30) {
      setFormError('A room can have at most 30 amenities.')
      return
    }
    if (amenities.some((amenity) => amenity.length > 100)) {
      setFormError('Each amenity must be 100 characters or fewer.')
      return
    }

    const room: CreateRoomRequest = {
      name: form.name.trim(),
      description: form.description.trim(),
      capacity,
      hourlyRate,
      amenities,
    }

    setIsSaving(true)
    try {
      if (editingRoomId === null) {
        const createdRoom = await api.createRoom(accessToken, room)
        replaceLoadedRooms((rooms) =>
          [...rooms, createdRoom].sort((a, b) => a.id - b.id),
        )
        setNotice(`${createdRoom.name} has been added.`)
      } else {
        const updatedRoom = await api.updateRoom(
          accessToken,
          editingRoomId,
          room,
        )
        replaceLoadedRooms((rooms) =>
          rooms.map((existing) =>
            existing.id === updatedRoom.id ? updatedRoom : existing,
          ),
        )
        setNotice(`${updatedRoom.name} has been updated.`)
      }
      resetForm()
    } catch (error: unknown) {
      setFormError(getErrorMessage(error))
    } finally {
      setIsSaving(false)
    }
  }

  async function deleteRoom(roomId: number) {
    if (!accessToken) {
      setDeleteError('Your session has expired. Please sign in again.')
      return
    }

    setDeletingRoomId(roomId)
    setDeleteError(null)
    setNotice(null)
    try {
      await api.deleteRoom(accessToken, roomId)
      replaceLoadedRooms((rooms) => rooms.filter((room) => room.id !== roomId))
      setPendingDeleteRoomId(null)
      setNotice('The room has been deleted.')
      if (editingRoomId === roomId) resetForm()
    } catch (error: unknown) {
      setDeleteError(getErrorMessage(error))
    } finally {
      setDeletingRoomId(null)
    }
  }

  return (
    <div className="room-management-page">
      <header className="room-management-heading">
        <div>
          <p className="eyebrow">{user?.role} WORKSPACE</p>
          <h1>Room management</h1>
          <p>
            Add and maintain the rooms customers can browse and reserve.
          </p>
        </div>
        <span className="room-management-count">
          {currentLoadState.status === 'success'
            ? `${currentLoadState.rooms.length} ${
                currentLoadState.rooms.length === 1 ? 'room' : 'rooms'
              }`
            : 'ROOMS'}
        </span>
      </header>

      {notice && (
        <p className="room-management-notice" role="status">
          {notice}
        </p>
      )}

      <div className="room-management-layout">
        <section
          className="room-management-card room-table-card"
          aria-labelledby="room-table-title"
        >
          <div className="room-management-card-heading">
            <div>
              <p className="card-kicker">ROOM DIRECTORY</p>
              <h2 id="room-table-title">All rooms</h2>
            </div>
            <label className="room-search">
              <input
                aria-label="Search rooms"
                type="search"
                placeholder="Search rooms"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
          </div>

          {currentLoadState.status === 'loading' && (
            <LoadingState label="Loading rooms" />
          )}
          {currentLoadState.status === 'error' && (
            <ErrorState message={currentLoadState.message}>
              <button
                className="secondary-button"
                type="button"
                onClick={() => setRetry((attempt) => attempt + 1)}
              >
                Try again
              </button>
            </ErrorState>
          )}
          {currentLoadState.status === 'success' &&
            currentLoadState.rooms.length === 0 && (
              <EmptyState
                title="No rooms yet"
                message="Create the first room with the form to make it available in the customer directory."
              />
            )}
          {currentLoadState.status === 'success' &&
            currentLoadState.rooms.length > 0 &&
            visibleRooms.length === 0 && (
              <EmptyState
                title="No matching rooms"
                message="Try a different room name, description, capacity, or amenity."
              />
            )}
          {currentLoadState.status === 'success' && visibleRooms.length > 0 && (
            <div className="room-table-scroll">
              <table className="room-management-table">
                <thead>
                  <tr>
                    <th scope="col">Room</th>
                    <th scope="col">Capacity</th>
                    <th scope="col">Rate / hour</th>
                    <th scope="col">Amenities</th>
                    <th scope="col">
                      <span className="visually-hidden">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRooms.map((room) => (
                    <tr key={room.id}>
                      <th className="room-table-name" scope="row">
                        <strong>{room.name}</strong>
                        <span>{room.description}</span>
                      </th>
                      <td>{room.capacity}</td>
                      <td>${Number(room.hourlyRate).toFixed(2)}</td>
                      <td>
                        {room.amenities.length > 0
                          ? room.amenities.join(', ')
                          : '—'}
                      </td>
                      <td className="room-table-actions">
                        {pendingDeleteRoomId === room.id ? (
                          <div className="room-delete-confirm">
                            <span>
                              Delete this room? Rooms with booking history
                              cannot be deleted.
                            </span>
                            {deleteError && (
                              <span className="form-error" role="alert">
                                {deleteError}
                              </span>
                            )}
                            <div>
                              <button
                                className="room-action-button"
                                type="button"
                                disabled={deletingRoomId === room.id}
                                onClick={() => {
                                  setPendingDeleteRoomId(null)
                                  setDeleteError(null)
                                }}
                              >
                                Keep
                              </button>
                              <button
                                className="room-action-button room-action-danger"
                                type="button"
                                disabled={deletingRoomId === room.id}
                                onClick={() => void deleteRoom(room.id)}
                              >
                                {deletingRoomId === room.id
                                  ? 'Deleting…'
                                  : 'Confirm delete'}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="room-action-group">
                            <button
                              className="room-action-button"
                              type="button"
                              disabled={isSaving || deletingRoomId !== null}
                              onClick={() => editRoom(room)}
                            >
                              Edit
                            </button>
                            <button
                              className="room-action-button room-action-danger"
                              type="button"
                              disabled={isSaving || deletingRoomId !== null}
                              onClick={() => {
                                setPendingDeleteRoomId(room.id)
                                setDeleteError(null)
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section
          className="room-management-card room-form-card"
          aria-labelledby="room-form-title"
        >
          <div className="room-management-card-heading">
            <div>
              <p className="card-kicker">
                {editingRoomId === null ? 'NEW ROOM' : `EDITING ROOM #${editingRoomId}`}
              </p>
              <h2 id="room-form-title">
                {editingRoomId === null ? 'Add a room' : 'Update room details'}
              </h2>
            </div>
            {editingRoomId !== null && (
              <button
                className="room-action-button"
                type="button"
                disabled={isSaving}
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>

          <form className="room-management-form" onSubmit={handleSubmit}>
            <label htmlFor="room-name">Room name</label>
            <input
              id="room-name"
              maxLength={150}
              required
              value={form.name}
              onChange={(event) => updateForm('name', event.target.value)}
            />

            <label htmlFor="room-description">Description</label>
            <textarea
              id="room-description"
              maxLength={5000}
              required
              rows={4}
              value={form.description}
              onChange={(event) =>
                updateForm('description', event.target.value)
              }
            />

            <div className="room-form-number-fields">
              <div>
                <label htmlFor="room-capacity">Capacity</label>
                <input
                  id="room-capacity"
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={form.capacity}
                  onChange={(event) =>
                    updateForm('capacity', event.target.value)
                  }
                />
              </div>
              <div>
                <label htmlFor="room-hourly-rate">Hourly rate ($)</label>
                <input
                  id="room-hourly-rate"
                  type="number"
                  min="0"
                  max="9999999999.99"
                  step="0.01"
                  required
                  value={form.hourlyRate}
                  onChange={(event) =>
                    updateForm('hourlyRate', event.target.value)
                  }
                />
              </div>
            </div>

            <label htmlFor="room-amenities">Amenities</label>
            <textarea
              id="room-amenities"
              maxLength={3029}
              placeholder={'One amenity per line, for example:\nWhiteboard\nProjector'}
              rows={4}
              value={form.amenities}
              onChange={(event) => updateForm('amenities', event.target.value)}
            />
            <small>Enter up to 30 amenities, one per line.</small>

            {formError && (
              <p className="form-error" role="alert">
                {formError}
              </p>
            )}

            <button
              className="primary-button room-form-submit"
              type="submit"
              disabled={isSaving || !accessToken}
            >
              {isSaving
                ? 'Saving room…'
                : editingRoomId === null
                  ? 'Create room'
                  : 'Save room changes'}
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}
