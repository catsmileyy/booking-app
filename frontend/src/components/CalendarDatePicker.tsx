import { useState } from 'react';
import { MAX_BOOKING_DATE } from '../utils/dates';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MAX_CALENDAR_MONTH = '9999-12';

function getMonthKey(date: string) {
  return date.slice(0, 7);
}

function shiftMonth(monthKey: string, offset: number) {
  const [year, month] = monthKey.split('-').map(Number);
  const shifted = new Date(Date.UTC(year, month - 1 + offset, 1));
  if (shifted.getUTCFullYear() > 9999) return MAX_CALENDAR_MONTH;

  return `${shifted.getUTCFullYear()}-${String(
    shifted.getUTCMonth() + 1,
  ).padStart(2, '0')}`;
}

function formatMonth(monthKey: string) {
  return new Intl.DateTimeFormat('en', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${monthKey}-01T00:00:00Z`));
}

export function CalendarDatePicker({
  id,
  label = 'Choose date',
  value,
  minDate,
  disabled = false,
  onChange,
}: {
  id: string;
  label?: string;
  value: string;
  minDate: string;
  disabled?: boolean;
  onChange: (date: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => getMonthKey(value));
  const [dateDraft, setDateDraft] = useState<string | null>(null);
  const [year, month] = visibleMonth.split('-').map(Number);
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
  const minMonth = getMonthKey(minDate);

  function toggleCalendar() {
    if (!isOpen) {
      setVisibleMonth(getMonthKey(value < minDate ? minDate : value));
    }
    setIsOpen((open) => !open);
  }

  function selectDay(day: number) {
    const date = `${visibleMonth}-${String(day).padStart(2, '0')}`;
    if (date >= minDate && date <= MAX_BOOKING_DATE) {
      setDateDraft(null);
      onChange(date);
      setIsOpen(false);
    }
  }

  return (
    <div className="date-picker">
      <label className="date-picker-field" htmlFor={id}>
        <span>{label}</span>
        <input
          disabled={disabled}
          id={id}
          type="date"
          min={minDate}
          max={MAX_BOOKING_DATE}
          required
          value={dateDraft ?? value}
          onChange={(event) => {
            const date = event.target.value;
            setDateDraft(date);
            if (date && date >= minDate && date <= MAX_BOOKING_DATE) {
              onChange(date);
              setDateDraft(null);
            }
          }}
          onBlur={() => {
            if (
              !dateDraft ||
              dateDraft < minDate ||
              dateDraft > MAX_BOOKING_DATE
            ) {
              setDateDraft(null);
            }
          }}
        />
      </label>
      <button
        className="calendar-toggle"
        type="button"
        disabled={disabled}
        aria-expanded={isOpen}
        aria-controls={`${id}-calendar`}
        onClick={toggleCalendar}
      >
        {isOpen ? 'Hide calendar' : 'Choose on calendar'}
      </button>
      {isOpen && (
        <div className="calendar-popover" id={`${id}-calendar`}>
          <div className="calendar-navigation">
            <button
              type="button"
              aria-label="Previous month"
              disabled={disabled || visibleMonth <= minMonth}
              onClick={() =>
                setVisibleMonth((monthKey) => shiftMonth(monthKey, -1))
              }
            >
              ‹
            </button>
            <strong>{formatMonth(visibleMonth)}</strong>
            <button
              type="button"
              aria-label="Next month"
              disabled={disabled || visibleMonth >= MAX_CALENDAR_MONTH}
              onClick={() =>
                setVisibleMonth((monthKey) => shiftMonth(monthKey, 1))
              }
            >
              ›
            </button>
          </div>
          <div className="calendar-weekdays" aria-hidden="true">
            {WEEKDAYS.map((weekday) => (
              <span key={weekday}>{weekday}</span>
            ))}
          </div>
          <div className="calendar-days">
            {Array.from({ length: cellCount }, (_, index) => {
              const day = index - firstWeekday + 1;
              if (day < 1 || day > daysInMonth) {
                return <span className="calendar-day-empty" key={index} />;
              }

              const date = `${visibleMonth}-${String(day).padStart(2, '0')}`;
              const isToday = date === minDate;
              const isSelected = date === value;
              const weekday = new Intl.DateTimeFormat('en', {
                weekday: 'long',
                timeZone: 'UTC',
              }).format(new Date(`${date}T00:00:00Z`));

              return (
                <button
                  className={isSelected ? 'calendar-day-selected' : ''}
                  key={date}
                  type="button"
                  disabled={
                    disabled || date < minDate || date > MAX_BOOKING_DATE
                  }
                  aria-label={`${weekday}, ${formatMonth(visibleMonth).split(' ')[0]} ${day}, ${year}`}
                  aria-pressed={isSelected}
                  aria-current={isToday ? 'date' : undefined}
                  onClick={() => selectDay(day)}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
