import { describe, it, expect } from 'vitest';
import {
  charProgressX,
  CHAR_START_X, CHAR_FINISH_X, CHAR_RANGE,
  CHAR_GAP_RANGE_PX,
} from './config';

// Midpoint: when both players are tied, each sits at CHAR_START_X + CHAR_RANGE/2.
const MID_X = CHAR_START_X + CHAR_RANGE / 2;

describe('charProgressX', () => {
  it('returns midpoint when both players are at the same progress', () => {
    expect(charProgressX(0, 0)).toBe(MID_X);
    expect(charProgressX(5000, 5000)).toBe(MID_X);
    expect(charProgressX(20000, 20000)).toBe(MID_X);
  });

  it('returns CHAR_FINISH_X when leading by exactly CHAR_GAP_RANGE_PX/2', () => {
    expect(charProgressX(CHAR_GAP_RANGE_PX / 2, 0)).toBe(CHAR_FINISH_X);
    expect(charProgressX(CHAR_GAP_RANGE_PX / 2 + 1000, 1000)).toBe(CHAR_FINISH_X);
  });

  it('returns CHAR_START_X when trailing by exactly CHAR_GAP_RANGE_PX/2', () => {
    expect(charProgressX(0, CHAR_GAP_RANGE_PX / 2)).toBe(CHAR_START_X);
    expect(charProgressX(1000, 1000 + CHAR_GAP_RANGE_PX / 2)).toBe(CHAR_START_X);
  });

  it('clamps at CHAR_FINISH_X beyond CHAR_GAP_RANGE_PX/2 lead', () => {
    expect(charProgressX(CHAR_GAP_RANGE_PX, 0)).toBe(CHAR_FINISH_X);
    expect(charProgressX(CHAR_GAP_RANGE_PX * 2, 0)).toBe(CHAR_FINISH_X);
  });

  it('clamps at CHAR_START_X beyond CHAR_GAP_RANGE_PX/2 trail', () => {
    expect(charProgressX(0, CHAR_GAP_RANGE_PX)).toBe(CHAR_START_X);
    expect(charProgressX(0, CHAR_GAP_RANGE_PX * 2)).toBe(CHAR_START_X);
  });

  it('returns a value strictly between CHAR_START_X and CHAR_FINISH_X for a small lead', () => {
    const x = charProgressX(100, 0);
    expect(x).toBeGreaterThan(CHAR_START_X);
    expect(x).toBeLessThan(CHAR_FINISH_X);
  });

  it('is symmetric: swapping players mirrors the result around MID_X', () => {
    const a = charProgressX(3000, 1000);
    const b = charProgressX(1000, 3000);
    expect(a + b).toBeCloseTo(2 * MID_X, 5);
  });
});
