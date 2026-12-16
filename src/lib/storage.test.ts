import { describe, expect, it } from 'vitest';
import { clearSeats, loadSeats, saveSeats, STORAGE_KEY } from './storage';

const seat = { id: 'A1', floor: 'ground' as const, section: 'A', row: 2, number: 1 };
describe('seat storage guards', () => {
  it('rejects structurally invalid JSON', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([{ id: 'bad' }]));
    expect(loadSeats()).toEqual([]);
  });
  it('survives unavailable get/set/remove', () => {
    const original = window.localStorage;
    Object.defineProperty(window, 'localStorage', { configurable: true, value: {
      getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }, removeItem: () => { throw new Error('blocked'); },
    }});
    expect(loadSeats()).toEqual([]); expect(() => saveSeats([seat])).not.toThrow(); expect(() => clearSeats()).not.toThrow();
    Object.defineProperty(window, 'localStorage', { configurable: true, value: original });
  });
  it('clears only the application key', () => {
    localStorage.setItem('other-key', 'keep'); localStorage.setItem(STORAGE_KEY, JSON.stringify([seat]));
    clearSeats(); expect(localStorage.getItem('other-key')).toBe('keep'); expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});
