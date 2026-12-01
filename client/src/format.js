export const MONTHS = [
  'Janar', 'Shkurt', 'Mars', 'Prill', 'Maj', 'Qershor',
  'Korrik', 'Gusht', 'Shtator', 'Tetor', 'Nëntor', 'Dhjetor',
];

export function formatMoney(value) {
  const number = Number(value || 0);
  return number.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
}

// Dates come from the server as ISO strings, e.g. "2026-03-05T00:00:00.000Z"
export function formatDate(value) {
  if (!value) return '-';
  const [year, month, day] = String(value).slice(0, 10).split('-');
  return `${day}.${month}.${year}`;
}

export function formatDateTime(value) {
  if (!value) return '-';
  const date = new Date(value);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatPeriod(month, year) {
  return `${MONTHS[month - 1]} ${year}`;
}

export function toInputDate(value) {
  return value ? String(value).slice(0, 10) : '';
}

export function todayInput() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export const LABELS = {
  apartment: { AVAILABLE: 'E lirë', OCCUPIED: 'E zënë', MAINTENANCE: 'Në mirëmbajtje' },
  contract: { ACTIVE: 'Aktive', ENDED: 'E përfunduar', CANCELLED: 'E anuluar' },
  payment: { PAID: 'E paguar', PENDING: 'Në pritje', OVERDUE: 'E vonuar', PARTIAL: 'E paguar pjesërisht' },
  method: { CASH: 'Para në dorë', BANK_TRANSFER: 'Transfertë bankare', CARD: 'Kartë' },
  priority: { LOW: 'E ulët', MEDIUM: 'Mesatare', HIGH: 'E lartë', URGENT: 'Urgjente' },
  maintenance: { REPORTED: 'Raportuar', IN_PROGRESS: 'Në proces', RESOLVED: 'E zgjidhur' },
};
