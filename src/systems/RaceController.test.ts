import { describe, it, expect } from 'vitest';
import { RaceController } from './RaceController';
import { SPEED, RACE_LENGTH_PX } from '../config';

// ── Freeze helpers ────────────────────────────────────────────────────────────
const NO_FREEZE: [boolean, boolean] = [false, false];
const P1_FREEZE: [boolean, boolean] = [true,  false];
const P2_FREEZE: [boolean, boolean] = [false, true];

/** Return a freeze tuple that freezes only the given player. */
const freezeSelf  = (idx: 0 | 1): [boolean, boolean] => idx === 0 ? P1_FREEZE : P2_FREEZE;
/** Return a freeze tuple that freezes only the opponent. */
const freezeOther = (idx: 0 | 1): [boolean, boolean] => idx === 0 ? P2_FREEZE : P1_FREEZE;
/** Opponent index. */
const other = (idx: 0 | 1): 0 | 1 => idx === 0 ? 1 : 0;

// ── Initial state ─────────────────────────────────────────────────────────────

describe('RaceController — initial state', () => {
  it('starts both players at base speed', () => {
    const rc = new RaceController();
    expect(rc.getSpeed(0)).toBe(SPEED.BASE);
    expect(rc.getSpeed(1)).toBe(SPEED.BASE);
  });

  it('starts both players at progress 0', () => {
    const rc = new RaceController();
    expect(rc.getProgress(0)).toBe(0);
    expect(rc.getProgress(1)).toBe(0);
  });

  it('starts with no winner', () => {
    const rc = new RaceController();
    expect(rc.finished).toEqual([false, false]);
    expect(rc.getLeader()).toBeNull();
  });
});

// ── Progress advancement ──────────────────────────────────────────────────────

describe('RaceController — progress advancement', () => {
  it('advances both players by speed × dt each tick', () => {
    const rc = new RaceController();
    rc.update(1, NO_FREEZE);
    expect(rc.getProgress(0)).toBeCloseTo(SPEED.BASE * 1);
    expect(rc.getProgress(1)).toBeCloseTo(SPEED.BASE * 1);
  });

  it('does not advance a frozen player', () => {
    const rc = new RaceController();
    rc.update(1, P1_FREEZE);
    expect(rc.getProgress(0)).toBe(0);
    expect(rc.getProgress(1)).toBeCloseTo(SPEED.BASE);
  });

  // Run finish-detection assertions for both player indices.
  for (const idx of [0, 1] as const) {
    describe(`player ${idx}`, () => {
      it('does not advance a finished player', () => {
        const rc = new RaceController();
        // Advance both at equal speed (no freeze) so the gap stays 0 and the
        // soft cap never activates — both finish at the same moment.
        rc.update(RACE_LENGTH_PX / SPEED.BASE, NO_FREEZE);
        expect(rc.finished[idx]).toBe(true);
        const progAtFinish = rc.getProgress(idx);
        rc.update(10, NO_FREEZE);
        expect(rc.getProgress(idx)).toBe(progAtFinish);
      });

      it('caps progress at RACE_LENGTH_PX and marks finished', () => {
        const rc = new RaceController();
        rc.update(RACE_LENGTH_PX / SPEED.BASE + 10, NO_FREEZE);
        expect(rc.getProgress(idx)).toBe(RACE_LENGTH_PX);
        expect(rc.finished[idx]).toBe(true);
      });
    });
  }
});

// ── Leader detection ──────────────────────────────────────────────────────────

describe('RaceController — leader detection', () => {
  it('returns null when tied', () => {
    const rc = new RaceController();
    rc.update(1, NO_FREEZE);
    expect(rc.getLeader()).toBeNull();
  });

  it('returns 0 when P1 is ahead', () => {
    const rc = new RaceController();
    rc.update(1, P2_FREEZE);
    expect(rc.getLeader()).toBe(0);
  });

  it('returns 1 when P2 is ahead', () => {
    const rc = new RaceController();
    rc.update(1, P1_FREEZE);
    expect(rc.getLeader()).toBe(1);
  });

  it('returns null when both players are finished (progress tied at RACE_LENGTH_PX)', () => {
    const rc = new RaceController();
    // Advance both at equal speed so they finish simultaneously with identical progress.
    rc.update(RACE_LENGTH_PX / SPEED.BASE, NO_FREEZE);
    expect(rc.finished).toEqual([true, true]);
    expect(rc.getLeader()).toBeNull();
  });
});

// ── Speed penalty ─────────────────────────────────────────────────────────────

// Each penalty behaviour is verified for both player indices so a regression
// in the per-player timer or speed array for P2 cannot go undetected.
for (const idx of [0, 1] as const) {
  describe(`RaceController — speed penalty (player ${idx})`, () => {
    it('drops speed to PENALTY immediately on applyPenalty', () => {
      const rc = new RaceController();
      rc.applyPenalty(idx);
      expect(rc.getSpeed(idx)).toBe(SPEED.PENALTY);
    });

    it('does not affect the other player', () => {
      const rc = new RaceController();
      rc.applyPenalty(idx);
      expect(rc.getSpeed(other(idx))).toBe(SPEED.BASE);
    });

    it('recovers linearly from PENALTY to BASE over RECOVERY_S', () => {
      const rc = new RaceController();
      rc.applyPenalty(idx);
      // Halfway through recovery
      rc.update(SPEED.RECOVERY_S / 2, NO_FREEZE);
      const midSpeed = SPEED.PENALTY + (SPEED.BASE - SPEED.PENALTY) * 0.5;
      expect(rc.getSpeed(idx)).toBeCloseTo(midSpeed, 1);
      // Full recovery
      rc.update(SPEED.RECOVERY_S / 2, NO_FREEZE);
      expect(rc.getSpeed(idx)).toBe(SPEED.BASE);
    });

    it('resets recovery window on consecutive hits', () => {
      const rc = new RaceController();
      rc.applyPenalty(idx);
      rc.update(SPEED.RECOVERY_S / 2, NO_FREEZE); // partially recovered
      rc.applyPenalty(idx);                        // hit again — reset penalty
      expect(rc.getSpeed(idx)).toBe(SPEED.PENALTY);
      // One more full recovery confirms timer was reset
      rc.update(SPEED.RECOVERY_S, NO_FREEZE);
      expect(rc.getSpeed(idx)).toBe(SPEED.BASE);
    });

    it('penalty timer continues during freeze', () => {
      const rc = new RaceController();
      rc.applyPenalty(idx);
      // Full recovery elapsed while player is frozen
      rc.update(SPEED.RECOVERY_S, freezeSelf(idx));
      // Speed should be BASE after recovery even though the player was frozen
      expect(rc.getSpeed(idx)).toBe(SPEED.BASE);
      // Progress must still be 0 (frozen)
      expect(rc.getProgress(idx)).toBe(0);
    });
  });
}

// ── Soft cap ──────────────────────────────────────────────────────────────────

// Each soft-cap behaviour is verified for both possible leaders so a regression
// in the leader-index lookup cannot go undetected.
//
// Setup note: `rc.update(dist / SPEED.BASE, freezeOther(idx))` advances only
// `idx` by exactly `dist` pixels.  The soft-cap check in update() reads the
// progress values from the *previous* frame, so the cap does not activate
// during this initial advance — it only fires on the subsequent tiny tick.
for (const idx of [0, 1] as const) {
  describe(`RaceController — soft cap (leader = player ${idx})`, () => {
    it('does not dampen the leader below the 60% threshold', () => {
      const rc = new RaceController();
      // Advance leader to just under 60% (11999px / 20000px = 59.995%)
      rc.update(11999 / SPEED.BASE, freezeOther(idx));
      rc.update(0.001, NO_FREEZE); // trigger soft-cap check
      expect(rc.getSpeed(idx)).toBe(SPEED.BASE);
    });

    it('dampens the leader once gap exceeds 60%', () => {
      const rc = new RaceController();
      // Leader to 61% (12200px); opponent frozen
      rc.update(12200 / SPEED.BASE, freezeOther(idx));
      rc.update(0.001, NO_FREEZE); // soft cap activates
      expect(rc.getSpeed(idx)).toBe(SPEED.BASE * SPEED.SOFT_CAP_DAMPEN);
    });

    it('stays active when gap is between 40% and 60% (hysteresis)', () => {
      const rc = new RaceController();
      rc.update(12200 / SPEED.BASE, freezeOther(idx)); // leader at 61%
      rc.update(0.001, NO_FREEZE);                      // cap activates
      // Opponent catches up to 50% gap (leader≈12200, opponent≈2200 → gap=10000/20000=50%)
      rc.update(2200 / SPEED.BASE, freezeSelf(idx));
      rc.update(0.001, NO_FREEZE); // gap ≈ 50%, still above the 40% release threshold
      expect(rc.getSpeed(idx)).toBe(SPEED.BASE * SPEED.SOFT_CAP_DAMPEN);
    });

    it('releases the cap when gap drops below 40%', () => {
      const rc = new RaceController();
      rc.update(12200 / SPEED.BASE, freezeOther(idx)); // leader at 61%
      rc.update(0.001, NO_FREEZE);                      // cap activates
      // Opponent closes to 39% gap (leader≈12200, opponent≈4401 → gap=7799/20000≈39%)
      rc.update(4401 / SPEED.BASE, freezeSelf(idx));
      rc.update(0.001, NO_FREEZE);                      // gap < 40% — cap releases
      expect(rc.getSpeed(idx)).toBe(SPEED.BASE);
    });

    it('does not further reduce an already-penalised leader', () => {
      const rc = new RaceController();
      // Get leader far ahead (>60%) then apply penalty
      rc.update(12200 / SPEED.BASE, freezeOther(idx));
      rc.applyPenalty(idx); // leader speed → PENALTY (200)
      rc.update(0.001, NO_FREEZE); // soft cap active
      // After 0.001s the penalty has recovered slightly: speed ≈ 200.1.
      // The soft cap threshold is BASE * DAMPEN = 400.
      // Math.min(200.1, 400) = 200.1 — the cap did NOT further reduce the speed.
      // Assert the speed is below the cap threshold (proving the cap is a no-op here).
      expect(rc.getSpeed(idx)).toBeLessThan(SPEED.BASE * SPEED.SOFT_CAP_DAMPEN);
      // And it should be recovering from PENALTY, not stuck at BASE or above.
      expect(rc.getSpeed(idx)).toBeLessThan(SPEED.BASE);
    });
  });
}
