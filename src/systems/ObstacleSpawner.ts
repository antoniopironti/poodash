import { RACE_LENGTH_PX } from '../config';

// Mulberry32 — a fast, good-quality 32-bit seeded PRNG
function mulberry32(seed: number): () => number {
  return function () {
    seed |= 0;
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ObstacleEvent {
  /** World-space X at which the obstacle lives (distance from race start). */
  worldX: number;
}

/**
 * Pre-generates the full obstacle sequence for a race using a seeded PRNG.
 *
 * The sequence is computed once at construction and stored as an array of
 * `ObstacleEvent` objects sorted by ascending `worldX`. Both player lanes
 * consume the same instance with the same seed, guaranteeing identical obstacle
 * placement — the race is decided by reaction time, not luck.
 *
 * `RaceScene` walks `events` with a per-lane index, spawning each entry when the
 * player's progress brings it into view and recycling it when it scrolls off-screen.
 */
export class ObstacleSpawner {
  /** Sorted list of obstacle positions in world space. Treat as read-only. */
  readonly events: ObstacleEvent[];

  /**
   * @param seed  Random seed — both lanes share the same seed so obstacle
   *              placement is identical, making the race purely about reaction.
   */
  constructor(seed: number = Date.now()) {
    const rng = mulberry32(seed);
    this.events = [];

    // Start well past the starting line; leave clear runway at the finish.
    let x = 1_000;
    while (x < RACE_LENGTH_PX - 500) {
      this.events.push({ worldX: x });
      x += 600 + rng() * 600; // random gap: 600–1200 px
    }
  }
}
