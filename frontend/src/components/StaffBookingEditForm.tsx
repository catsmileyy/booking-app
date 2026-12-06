import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Booking, Room, UpdateBookingRequest } from '../api/types';

type BookingEditValues = {
  roomId: string;
  startAt: string;
  durationHours: string;
  guestCount: string;
  subtotal: string;
  cancellationFee: string;
};

type BookingEditRoom = Pick<
  Room,
  'id' | 'name' | 'capacity' | 'hourlyRate' | 'amenities'
>;

function getDurationHours(booking: Booking) {
  return (
    (Date.parse(booking.endAt) - Date.parse(booking.startAt)) /
    (60 * 60 * 1000)
  );
}

function toBangkokDateTimeInput(value: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(value));
  const values = new Map(parts.map(({ type, value: part }) => [type, part]));
  const year = values.get('year');
  const month = values.get('month');
  const day = values.get('day');
  const hour = values.get('hour');
  const minute = values.get('minute');
  const second = values.get('second');

  if (!year || !month || !day || !hour || !minute || !second) {
    throw new Error('Could not format the booking start time.');
  }

  return `${year}-${month}-${day}T${hour}:${minute}:${second}`;
}

function createInitialValues(booking: Booking): BookingEditValues {
  return {
    roomId: String(booking.room.id),
    startAt: toBangkokDateTimeInput(booking.startAt),
    durationHours: String(getDurationHours(booking)),
    guestCount: String(booking.guestCount),
    subtotal: booking.subtotal,
    cancellationFee: booking.cancellationFee,
  };
}

function calculateAmounts(room: BookingEditRoom, durationHours: number) {
  const subtotal = Number(room.hourlyRate) * durationHours;
  return {
    subtotal: subtotal.toFixed(2),
    cancellationFee: (Math.round(subtotal * 10) / 100).toFixed(2),
  };
}

export function StaffBookingEditForm({
  booking,
  rooms,
  roomsError,
  saving,
  onCancel,
  onSave,
}: {
  booking: Booking;
  rooms: Room[];
  roomsError: string | null;
  saving: boolean;
  onCancel: () => void;
  onSave: (changes: UpdateBookingRequest) => Promise<void>;
}) {
  const [values, setValues] = useState(() => createInitialValues(booking));
  const [error, setError] = useState<string | null>(null);
  const roomOptions: BookingEditRoom[] = [
    booking.room,
    ...rooms.filter((room) => room.id !== booking.room.id),
  ];
  const selectedRoom = roomOptions.find(
    (room) => String(room.id) === values.roomId,
  );

  function updateValues(changes: Partial<BookingEditValues>) {
    setValues((current) => ({ ...current, ...changes }));
  }

  function updateCalculatedAmounts(roomId: string, durationHours: string) {
    updateValues({ roomId, durationHours });
    const room = roomOptions.find(
      (option) => String(option.id) === roomId,
    );
    const duration = Number(durationHours);
    if (!room || !Number.isFinite(duration) || duration < 1 || duration > 8) {
      return;
    }

    updateValues(calculateAmounts(room, duration));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const startAt = new Date(`${values.startAt}+07:00`);
    if (Number.isNaN(startAt.getTime())) {
      setError('Enter a valid booking date and time.');
      return;
    }

    const changes: UpdateBookingRequest = {
      subtotal: Number(values.subtotal),
      cancellationFee: Number(values.cancellationFee),
    };
    const durationHours = Number(values.durationHours);
    const guestCount = Number(values.guestCount);
    if (Number(values.roomId) !== booking.room.id) {
      changes.roomId = Number(values.roomId);
    }
    if (startAt.toISOString() !== new Date(booking.startAt).toISOString()) {
      changes.startAt = startAt.toISOString();
    }
    if (durationHours !== getDurationHours(booking)) {
      changes.durationHours = durationHours;
    }
    if (guestCount !== booking.guestCount) {
      changes.guestCount = guestCount;
    }

    try {
      await onSave(changes);
      onCancel();
    } catch (saveError: unknown) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : 'Could not update this booking.',
      );
    }
  }

  return (
    <form className="staff-booking-edit" onSubmit={submit}>
      <div className="staff-booking-edit-heading">
        <div>
          <p className="card-kicker">EDIT BOOKING</p>
          <h3>Booking #{booking.id}</h3>
        </div>
        {/* <p>
          Status is not editable here. Room or duration changes recalculate the
          subtotal and default cancellation fee; you can adjust either amount
          before saving.
        </p> */}
      </div>

      <div className="staff-booking-edit-fields">
        <label>
          Room
          <select
            required
            disabled={saving}
            value={values.roomId}
            onChange={(event) =>
              updateCalculatedAmounts(event.target.value, values.durationHours)
            }
          >
            {roomOptions.map((room) => (
              <option key={room.id} value={room.id}>
                {room.name} · capacity {room.capacity}
              </option>
            ))}
          </select>
        </label>
        {roomsError && (
          <p className="staff-booking-edit-room-error" role="status">
            Room list could not be refreshed: {roomsError} Only this booking’s
            current room is available.
          </p>
        )}
        <label>
          Date and start time (Bangkok)
          <input
            required
            disabled={saving}
            type="datetime-local"
            step="1"
            value={values.startAt}
            onChange={(event) => updateValues({ startAt: event.target.value })}
          />
        </label>
        <label>
          Duration (hours)
          <input
            required
            disabled={saving}
            type="number"
            min="1"
            max="8"
            step="1"
            value={values.durationHours}
            onChange={(event) =>
              updateCalculatedAmounts(values.roomId, event.target.value)
            }
          />
        </label>
        <label>
          Guest count
          <input
            required
            disabled={saving}
            type="number"
            min="1"
            max={selectedRoom?.capacity}
            step="1"
            value={values.guestCount}
            onChange={(event) =>
              updateValues({ guestCount: event.target.value })
            }
          />
        </label>
        <label>
          Subtotal
          <input
            required
            disabled={saving}
            type="number"
            min="0"
            max="999999999999.99"
            step="0.01"
            value={values.subtotal}
            onChange={(event) =>
              updateValues({ subtotal: event.target.value })
            }
          />
        </label>
        <label>
          Cancellation fee
          <input
            required
            disabled={saving}
            type="number"
            min="0"
            max="999999999999.99"
            step="0.01"
            value={values.cancellationFee}
            onChange={(event) =>
              updateValues({ cancellationFee: event.target.value })
            }
          />
        </label>
      </div>

      {error && (
        <p className="staff-booking-edit-error" role="alert">
          {error}
        </p>
      )}
      <div className="staff-booking-edit-actions">
        <button
          className="staff-booking-action"
          type="button"
          disabled={saving}
          onClick={onCancel}
        >
          Close
        </button>
        <button
          className="staff-booking-action staff-booking-action-confirm"
          type="submit"
          disabled={saving}
        >
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}
