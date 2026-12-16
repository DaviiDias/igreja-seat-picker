export type Seat = { id: string; floor: 'ground' | 'upper'; section: string; row: number; number: number };

export const STORAGE_KEY = 'igreja-seat-picker-selection';

export function loadSeats(): Seat[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.every(isSeat) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSeats(seats: Seat[]): void {
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seats)); } catch { /* unavailable */ }
}

export function clearSeats(): void {
  try { window.localStorage.removeItem(STORAGE_KEY); } catch { /* unavailable */ }
}

function isSeat(value: unknown): value is Seat {
  if (!value || typeof value !== 'object') return false;
  const seat = value as Record<string, unknown>;
  return typeof seat.id === 'string' && (seat.floor === 'ground' || seat.floor === 'upper') &&
    typeof seat.section === 'string' && Number.isInteger(seat.row) && Number.isInteger(seat.number);
}
