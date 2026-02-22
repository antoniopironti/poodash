import { SPEED, RACE_LENGTH_PX } from '../config';

/**
 * Manages per-player race state: scroll speed (with penalty/recovery), soft cap,
 * progress tracking, and finish detection.
 *
 * Both players are indexed 0 (P1) and 1 (P2). The controller is intentionally free
 * of Phaser dependencies so it can be unit-tested in isolation.
 */
export class RaceController {
  private readonly speeds: [number, number]       = [SPEED.BASE, SPEED.BASE];
  private readonly progress: [number, number]      = [0, 0];
  private readonly penaltyTimers: [number, number] = [0, 0];
  /** Whether the soft cap is currently active (uses hysteresis to avoid oscillation). */
  private softCapActive                            = false;
  readonly finished: [boolean, boolean]            = [false, false];

  /**
   * Immediately drop the given player's speed to SPEED.PENALTY and start the
   * recovery timer. Calling this while a penalty is already in progress resets
   * the recovery window — consecutive hits are punished fully.
   */
  applyPenalty(playerIndex: 0 | 1): void {
    this.speeds[playerIndex]       = SPEED.PENALTY;
    this.penaltyTimers[playerIndex] = SPEED.RECOVERY_S;
  }

  /**
   * Advance race state by one tick.
   *
   * @param dt     Seconds elapsed since last frame.
   * @param frozen Per-player freeze flag. When true, that player's progress is not
   *               advanced (visual world-halt after a poo hit). Penalty timers
   *               continue ticking during a freeze so recovery is already partially
   *               complete when the world resumes.
   */
  update(dt: number, frozen: [boolean, boolean]): void {
    // Step 1: elastic speed recovery
    for (let i = 0; i < 2; i++) {
      const idx = i as 0 | 1;
      if (this.penaltyTimers[idx] > 0) {
        this.penaltyTimers[idx] = Math.max(0, this.penaltyTimers[idx] - dt);
        const t = 1 - this.penaltyTimers[idx] / SPEED.RECOVERY_S; // 0 → 1 over RECOVERY_S
        this.speeds[idx] = SPEED.PENALTY + (SPEED.BASE - SPEED.PENALTY) * t;
      } else {
        this.speeds[idx] = SPEED.BASE;
      }
    }

    // Step 2: soft cap with hysteresis — prevent runaway wins while keeping
    //         comebacks always possible. Activates above SOFT_CAP_AHEAD (60%),
    //         releases only after gap drops below SOFT_CAP_RELEASE (40%).
    const gap = Math.abs(this.progress[0] - this.progress[1]) / RACE_LENGTH_PX;
    if (!this.softCapActive && gap > SPEED.SOFT_CAP_AHEAD) {
      this.softCapActive = true;
    } else if (this.softCapActive && gap < SPEED.SOFT_CAP_RELEASE) {
      this.softCapActive = false;
    }
    if (this.softCapActive) {
      const leader: 0 | 1 = this.progress[0] >= this.progress[1] ? 0 : 1;
      // Use Math.min so a penalised leader (already slow) isn't reduced further.
      this.speeds[leader] = Math.min(this.speeds[leader], SPEED.BASE * SPEED.SOFT_CAP_DAMPEN);
    }

    // Step 3: advance progress for non-frozen, unfinished players
    for (let i = 0; i < 2; i++) {
      const idx = i as 0 | 1;
      if (!this.finished[idx] && !frozen[idx]) {
        this.progress[idx] += this.speeds[idx] * dt;
        if (this.progress[idx] >= RACE_LENGTH_PX) {
          this.progress[idx] = RACE_LENGTH_PX;
          this.finished[idx] = true;
        }
      }
    }
  }

  getSpeed(playerIndex: 0 | 1): number {
    return this.speeds[playerIndex];
  }

  getProgress(playerIndex: 0 | 1): number {
    return this.progress[playerIndex];
  }

  /** Returns the index of the leading player, or null if tied. */
  getLeader(): 0 | 1 | null {
    if (this.progress[0] === this.progress[1]) return null;
    return this.progress[0] > this.progress[1] ? 0 : 1;
  }
}
