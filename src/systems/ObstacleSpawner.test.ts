import { describe, it, expect } from 'vitest';
import { ObstacleSpawner } from './ObstacleSpawner';
import { RACE_LENGTH_PX } from '../config';

const MIN_GAP   = 600;
const FIRST_X   = 1_000;
const CLEAR_END = RACE_LENGTH_PX - 500; // 19_500

describe('ObstacleSpawner — sequence properties', () => {
  it('produces at least one obstacle', () => {
    const s = new ObstacleSpawner(42);
    expect(s.events.length).toBeGreaterThan(0);
  });

  it('first obstacle is at or beyond the clear runway start', () => {
    const s = new ObstacleSpawner(42);
    expect(s.events[0].worldX).toBeGreaterThanOrEqual(FIRST_X);
  });

  it('last obstacle is before the clear runway at the finish', () => {
    const s = new ObstacleSpawner(42);
    const last = s.events[s.events.length - 1];
    expect(last.worldX).toBeLessThan(CLEAR_END);
  });

  it('events are sorted in ascending worldX order', () => {
    const s = new ObstacleSpawner(42);
    for (let i = 1; i < s.events.length; i++) {
      expect(s.events[i].worldX).toBeGreaterThan(s.events[i - 1].worldX);
    }
  });

  it('every gap between consecutive events is at least MIN_GAP', () => {
    const s = new ObstacleSpawner(42);
    for (let i = 1; i < s.events.length; i++) {
      const gap = s.events[i].worldX - s.events[i - 1].worldX;
      expect(gap).toBeGreaterThanOrEqual(MIN_GAP);
    }
  });

  it('every gap between consecutive events is at most 1200px', () => {
    const s = new ObstacleSpawner(42);
    for (let i = 1; i < s.events.length; i++) {
      const gap = s.events[i].worldX - s.events[i - 1].worldX;
      expect(gap).toBeLessThanOrEqual(1200);
    }
  });
});

describe('ObstacleSpawner — determinism', () => {
  it('produces identical sequences for the same seed', () => {
    const a = new ObstacleSpawner(12345);
    const b = new ObstacleSpawner(12345);
    expect(a.events).toEqual(b.events);
  });

  it('produces different sequences for different seeds', () => {
    const a = new ObstacleSpawner(1);
    const b = new ObstacleSpawner(2);
    // events[0].worldX is always the constant 1000px start position (before the
    // RNG is called), so compare events[1] which is the first RNG-derived gap.
    expect(a.events[1].worldX).not.toBe(b.events[1].worldX);
  });
});
