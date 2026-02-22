export const RACE_LENGTH_PX = 20_000;

// ── Layout ────────────────────────────────────────────────────────────────────
// Screen is split horizontally: P1 top half, P2 bottom half.
export const LANE_HEIGHT = 540;                          // px per player lane
export const P1_LANE_TOP = 0;
export const P2_LANE_TOP = 540;

// Ground surface Y within the full 1080px canvas
export const GROUND_Y_IN_LANE = 490;                     // from top of each lane
export const P1_GROUND_Y = P1_LANE_TOP + GROUND_Y_IN_LANE;   // 490
export const P2_GROUND_Y = P2_LANE_TOP + GROUND_Y_IN_LANE;   // 1030

// ── Character X ───────────────────────────────────────────────────────────────
// Both characters start at x = 960 (screen centre) and drift right as they
// progress. Their screen X position IS the race progress indicator — whoever
// is further right is winning.
export const CHAR_START_X = 960;
// Max visual gap between characters — keeps comebacks always possible.
export const CHAR_FINISH_X = CHAR_START_X + 300;
export const CHAR_RANGE = CHAR_FINISH_X - CHAR_START_X;  // 300 px

// Multiplier that makes the character drift faster than raw progress fraction suggests.
// At 4×: drift = (300 * 4 / 20000) * 500 = 30 px/s — character reaches CHAR_FINISH_X
// after ~10 s of clean running, then stays pinned there until frozen by a poo hit.
export const CHAR_DRIFT_MULTIPLIER = 3;

/** Map a player's world progress to their screen X position, capped at CHAR_FINISH_X. */
export function charProgressX(progress: number): number {
  return Math.min(
    CHAR_START_X + (progress / RACE_LENGTH_PX) * CHAR_RANGE * CHAR_DRIFT_MULTIPLIER,
    CHAR_FINISH_X,
  );
}

// ── Speed ─────────────────────────────────────────────────────────────────────
export const SPEED = {
  BASE: 500,           // px/s normal scroll speed
  PENALTY: 200,        // px/s after squishing a poo
  RECOVERY_S: 3,       // seconds to recover back to BASE
  SOFT_CAP_AHEAD: 0.60,   // dampen leader when 60%+ ahead in progress
  SOFT_CAP_DAMPEN: 0.80,  // multiply leader speed by this factor while capped
  SOFT_CAP_RELEASE: 0.40, // release dampening when gap drops below 40%
} as const;

export const JUMP = {
  VELOCITY_Y: -1300,  // tuned with gravity 3500 → ~0.74 s air time
} as const;

export const KEYS = {
  P1_JUMP_DEFAULT: 'ShiftLeft',
  P2_JUMP_DEFAULT: 'ShiftRight',
} as const;
