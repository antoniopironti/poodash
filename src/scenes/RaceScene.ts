import Phaser from 'phaser';
import { Player } from '../objects/Player';
import { InputManager } from '../systems/InputManager';
import { ObstacleSpawner, ObstacleEvent } from '../systems/ObstacleSpawner';
import { ObstaclePool } from '../objects/ObstaclePool';
import { RaceController } from '../systems/RaceController';
import {
  P1_LANE_TOP, P2_LANE_TOP,
  P1_GROUND_Y, P2_GROUND_Y,
  GROUND_Y_IN_LANE,
  CHAR_START_X, charProgressX,
} from '../config';

// How far ahead (world px) of the player's current position we spawn the next obstacle.
const SPAWN_AHEAD = 960;
// How long a lane stays frozen after a poo hit.
const FREEZE_TIMER_SECONDS = 1;

interface ActiveObstacle {
  event: ObstacleEvent;
  sprite: Phaser.Physics.Arcade.Image;
}

/** All mutable state that belongs to one player's lane. */
interface LaneState {
  /** Player index (0 = P1, 1 = P2) — used to query RaceController. */
  idx: 0 | 1;
  player: Player;
  pool: ObstaclePool;
  /** Scrolling sky/cloud background. */
  bg: Phaser.GameObjects.TileSprite;
  /** Scrolling ground-tile strip. */
  ground: Phaser.GameObjects.TileSprite;
  /** Live obstacles paired with their world-space event. */
  active: ActiveObstacle[];
  /** Index into spawner.events of the next un-spawned obstacle. */
  nextIdx: number;
  /** World-space pixels scrolled. Synced from RaceController each frame. */
  progress: number;
  /** Seconds left in the post-poo freeze. 0 = moving normally. */
  freezeTimer: number;
  /**
   * Poos that have already triggered a hit this pass.
   * Prevents the overlap from re-firing every frame while the player is
   * standing on or passing over the same poo. Entries are removed when the
   * poo scrolls off-screen and is recycled.
   */
  hitPoos: Set<Phaser.Physics.Arcade.Image>;
}

export class RaceScene extends Phaser.Scene {
  private lanes!: [LaneState, LaneState];
  private spawner!: ObstacleSpawner;
  private inputMgr!: InputManager;
  private raceController!: RaceController;

  constructor() { super({ key: 'RaceScene' }); }

  // ── Lifecycle ─────────────────────────────────────────────────────────────

  create() {
    this.spawner        = new ObstacleSpawner();
    this.inputMgr       = new InputManager();
    this.raceController = new RaceController();

    this.lanes = [
      this.createLane(P1_LANE_TOP, P1_GROUND_Y, 'blue', 0),
      this.createLane(P2_LANE_TOP, P2_GROUND_Y, 'pink', 1),
    ];

    this.setupInput();
  }

  update(_time: number, delta: number) {
    const dt = delta / 1000;

    // Tick freeze timers first so RaceController sees the up-to-date frozen state.
    for (const lane of this.lanes) {
      if (lane.freezeTimer > 0) lane.freezeTimer = Math.max(0, lane.freezeTimer - dt);
    }

    // Advance race state: penalty recovery, soft cap, progress.
    const frozen: [boolean, boolean] = [
      this.lanes[0].freezeTimer > 0,
      this.lanes[1].freezeTimer > 0,
    ];
    this.raceController.update(dt, frozen);

    for (const lane of this.lanes) {
      // Sync progress from authoritative source before rendering this lane.
      lane.progress = this.raceController.getProgress(lane.idx);
      this.tickLane(lane, dt);
    }
  }

  // ── Setup ─────────────────────────────────────────────────────────────────

  /**
   * Construct all Phaser objects for one lane and return its initial state.
   * Each call produces a fully independent lane — no state is shared.
   */
  private createLane(laneTop: number, groundY: number, color: 'blue' | 'pink', idx: 0 | 1): LaneState {
    // Sky background — scaled to fill the area above the ground line
    const skyH = GROUND_Y_IN_LANE;
    const bg = this.add.tileSprite(960, laneTop + skyH / 2, 1920, skyH, 'background');
    bg.setTileScale(1, skyH / 256); // source tile is 256 px tall

    // Ground visual strip
    const ground = this.add.tileSprite(960, groundY + 32, 1920, 64, 'ground_tile');

    // Invisible wide static body that the player lands on
    const groundGroup = this.physics.add.staticGroup();
    const gBody = groundGroup.create(960, groundY + 280, 'ground_tile') as Phaser.Physics.Arcade.Image;
    gBody.setDisplaySize(1920, 560).refreshBody().setVisible(false);

    const player = new Player(this, CHAR_START_X, groundY - 64, color);
    this.physics.add.collider(player, groundGroup);

    const pool = new ObstaclePool(this, groundY);
    const hitPoos = new Set<Phaser.Physics.Arcade.Image>();

    // lane is captured by the overlap closure below, so define it before returning
    const lane: LaneState = {
      idx, player, pool, bg, ground,
      active: [], nextIdx: 0,
      progress: 0, freezeTimer: 0, hitPoos,
    };

    // Poo collision: squish + freeze + penalty. The poo stays active so the
    // player visually passes over it; it is recycled when it scrolls off-screen.
    // hitPoos guards against re-triggering on every frame while the bodies overlap.
    this.physics.add.overlap(player, pool.getGroup(), (_p, poo) => {
      const img = poo as Phaser.Physics.Arcade.Image;
      if (!img.active || hitPoos.has(img)) return;
      hitPoos.add(img);
      player.squish();
      lane.freezeTimer = FREEZE_TIMER_SECONDS;
      this.raceController.applyPenalty(idx);
    });

    return lane;
  }

  private setupInput() {
    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => {
      if (e.code === this.inputMgr.bindings.p1Jump) this.lanes[0].player.jump();
      if (e.code === this.inputMgr.bindings.p2Jump) this.lanes[1].player.jump();
    });
  }

  // ── Per-frame update ──────────────────────────────────────────────────────

  private tickLane(lane: LaneState, dt: number) {
    // While frozen, pause tile scrolling so the world visibly halts.
    // Progress is already withheld by RaceController when frozen[idx] is true.
    if (lane.freezeTimer <= 0) {
      const speed = this.raceController.getSpeed(lane.idx);
      lane.ground.tilePositionX += speed * dt;
      lane.bg.tilePositionX    += speed * 0.3 * dt; // parallax at 30%
    }

    // Character X encodes race progress — whoever is further right is winning.
    this.setCharacterX(lane.player, lane.progress);

    // Reposition live obstacles; recycle those that have scrolled off-screen
    this.updateObstacles(lane);

    // Spawn the next obstacle(s) now inside the look-ahead window
    lane.nextIdx = this.advanceSpawnIdx(lane);

    // Per-frame player logic (landing detection)
    lane.player.tick();
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  /** Pin a character's physics body to their progress-derived screen X. */
  private setCharacterX(player: Player, progress: number) {
    const body = player.body as Phaser.Physics.Arcade.Body;
    body.position.x = charProgressX(progress) - body.halfWidth;
  }

  /**
   * Recompute screen X for every live obstacle and reset its static body there.
   * Recycles anything that has scrolled past the left edge of the screen.
   *
   * screenX = (worldX − progress) + charProgressX(progress)
   * This formula keeps obstacle approach speed equal to lane speed regardless
   * of the character's slow rightward drift.
   */
  private updateObstacles(lane: LaneState) {
    const charX = charProgressX(lane.progress);
    // Once the player finishes the race, progress stops advancing and charProgressX is
    // already capped, so the last few obstacles (near the finish line) can never reach
    // screenX < -100 via the normal path. Force-recycle everything on race completion.
    const raceOver = this.raceController.finished[lane.idx];
    for (let i = lane.active.length - 1; i >= 0; i--) {
      const { event, sprite } = lane.active[i];
      const screenX = (event.worldX - lane.progress) + charX;
      if (screenX < -100 || raceOver) {
        lane.hitPoos.delete(sprite); // clear hit record so the sprite can be reused cleanly
        lane.pool.recycle(sprite);
        lane.active.splice(i, 1);
      } else {
        (sprite.body as Phaser.Physics.Arcade.StaticBody).reset(screenX, sprite.y);
      }
    }
  }

  /** Spawn the next obstacle(s) whose world X has entered the look-ahead window. */
  private advanceSpawnIdx(lane: LaneState): number {
    let { nextIdx } = lane;
    while (nextIdx < this.spawner.events.length) {
      const event = this.spawner.events[nextIdx];
      if (event.worldX - lane.progress > SPAWN_AHEAD) break;
      const screenX = (event.worldX - lane.progress) + charProgressX(lane.progress);
      lane.active.push({ event, sprite: lane.pool.spawn(screenX) });
      nextIdx++;
    }
    return nextIdx;
  }
}
