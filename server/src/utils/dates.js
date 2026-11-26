// All "date only" values (contract dates, due dates, payment dates) are stored
// in PostgreSQL as DATE and handled in JavaScript as UTC midnight.

export function todayUTC() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

export function parseDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const date = new Date(value + 'T00:00:00Z');
  if (isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    return null;
  }
  return date;
}

export function toDateString(date) {
  return date.toISOString().slice(0, 10);
}

export function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function firstDayOfMonth(year, month) {
  return new Date(Date.UTC(year, month - 1, 1));
}

export function lastDayOfMonth(year, month) {
  return new Date(Date.UTC(year, month - 1, daysInMonth(year, month)));
}

// If the due day is 31 and the month has 30 days, the last day of the month is used.
export function dueDateFor(year, month, dueDay) {
  const day = Math.min(dueDay, daysInMonth(year, month));
  return new Date(Date.UTC(year, month - 1, day));
}

export function addDays(date, days) {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
}
