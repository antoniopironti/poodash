import { describe, it, expect } from 'vitest';
import {
  charProgressX,
  CHAR_START_X, CHAR_FINISH_X,
  RACE_LENGTH_PX,
} from './config';

describe('charProgressX', () => {
  it('returns CHAR_START_X at progress = 0', () => {
    expect(charProgressX(0)).toBe(CHAR_START_X);
  });

  it('returns CHAR_FINISH_X at progress = RACE_LENGTH_PX', () => {
    expect(charProgressX(RACE_LENGTH_PX)).toBe(CHAR_FINISH_X);
  });

  it('caps at CHAR_FINISH_X beyond RACE_LENGTH_PX', () => {
    expect(charProgressX(RACE_LENGTH_PX * 2)).toBe(CHAR_FINISH_X);
    expect(charProgressX(RACE_LENGTH_PX + 1)).toBe(CHAR_FINISH_X);
  });

  it('returns a value strictly between START and FINISH early in the race', () => {
    // With CHAR_DRIFT_MULTIPLIER > 1 the cap is hit before the mid-race point,
    // so we test at 10% progress where the character is still in the drifting range.
    const early = charProgressX(RACE_LENGTH_PX / 10);
    expect(early).toBeGreaterThan(CHAR_START_X);
    expect(early).toBeLessThan(CHAR_FINISH_X);
  });

  it('is monotonically non-decreasing within the race', () => {
    const steps = 20;
    let prev = charProgressX(0);
    for (let i = 1; i <= steps; i++) {
      const cur = charProgressX((RACE_LENGTH_PX / steps) * i);
      expect(cur).toBeGreaterThanOrEqual(prev);
      prev = cur;
    }
  });
});
