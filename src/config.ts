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
// Both characters start at x = 960 (screen centre) and drift right or left based
// on their progress RELATIVE TO their opponent. Character X encodes the gap between
// players — whoever is further right is winning. This ensures poo penalties are
// always visible regardless of absolute race progress.
export const CHAR_START_X = 960;
// Max visual position for the leading player.
export const CHAR_FINISH_X = CHAR_START_X + 300;
export const CHAR_RANGE = CHAR_FINISH_X - CHAR_START_X;  // 300 px

// World-space gap (px) that spans the full CHAR_RANGE visual range.
// When one player is CHAR_GAP_RANGE_PX/2 = 1500px ahead, they reach CHAR_FINISH_X;
// opponent reaches CHAR_START_X. Ties: both sit at the midpoint (1110px).
export const CHAR_GAP_RANGE_PX = 3000;

/**
 * Map a player's screen X from their progress *relative to their opponent*.
 * When tied: both at CHAR_START_X + CHAR_RANGE/2 (1110 px, screen centre-ish).
 * When CHAR_GAP_RANGE_PX/2 ahead: CHAR_FINISH_X. Behind: CHAR_START_X.
 */
export function charProgressX(myProgress: number, opponentProgress: number): number {
  const gap = myProgress - opponentProgress;
  const t = Math.max(0, Math.min(1, (gap + CHAR_GAP_RANGE_PX / 2) / CHAR_GAP_RANGE_PX));
  return CHAR_START_X + t * CHAR_RANGE;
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
