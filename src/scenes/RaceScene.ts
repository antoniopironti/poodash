import Phaser from 'phaser';
import { Player } from '../objects/Player';
import { Crown } from '../objects/Crown';
import { InputManager } from '../systems/InputManager';
import { ObstacleSpawner, ObstacleEvent } from '../systems/ObstacleSpawner';
import { ObstaclePool } from '../objects/ObstaclePool';
import { RaceController } from '../systems/RaceController';
import { ProgressBar } from '../ui/ProgressBar';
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
  private crown!: Crown;
  private progressBars!: [ProgressBar, ProgressBar];
  /** Guard: prevents scene.start from being called more than once after a finish. */
  private raceOver = false;

  constructor() { super({ key: 'RaceScene' }); }

  // ── Lifecycle ─────────────────────────────────────────────────────────────

  create() {
    this.spawner        = new ObstacleSpawner();
    this.inputMgr       = new InputManager();
    this.raceController = new RaceController();
    this.raceOver       = false;

    this.lanes = [
      this.createLane(P1_LANE_TOP, P1_GROUND_Y, 'blue', 0),
      this.createLane(P2_LANE_TOP, P2_GROUND_Y, 'pink', 1),
    ];

    this.crown = new Crown(this);

    this.progressBars = [
      new ProgressBar(this, 10, P1_LANE_TOP + 15, 1900, 0x4488ff),
      new ProgressBar(this, 10, P2_LANE_TOP + 15, 1900, 0xff66aa),
    ];

    this.setupInput();
  }

  update(time: number, delta: number) {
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

    // Sync all progress values first so tickLane reads a consistent snapshot
    // for both players when it accesses opponentProgress.
    for (const lane of this.lanes) {
      lane.progress = this.raceController.getProgress(lane.idx);
    }

    for (const lane of this.lanes) {
      this.tickLane(lane, dt);
    }

    if (!this.raceOver) {
      // Update per-lane progress bars.
      this.progressBars[0].update(this.lanes[0].progress);
      this.progressBars[1].update(this.lanes[1].progress);

      // Lock in the leading player so the crown sticks to the winner during celebration.
      const leader = this.raceController.getLeader();
      this.crown.setLeader(leader !== null ? this.lanes[leader].player : null);

      // Proud bounce: signal each player whether they are currently the leader.
      this.lanes[0].player.setLeading(leader === 0);
      this.lanes[1].player.setLeading(leader === 1);

      // Finish detection — celebrate in place once any player crosses.
      const w0 = this.raceController.finished[0];
      const w1 = this.raceController.finished[1];
      if (w0 || w1) {
        this.raceOver = true;
        const winner: 0 | 1 | 'tie' = (w0 && w1) ? 'tie' : w0 ? 0 : 1;
        this.showVictory(winner);
      }
    }

    // Crown tracks the leader's y every frame, including during the post-race celebration
    // bounce — must run unconditionally so it follows the tween-driven y movement.
    this.crown.update(time);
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

    // Player origin is (0.5, 1) — y sits at the feet, right on the ground surface.
    const player = new Player(this, CHAR_START_X, groundY, color);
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
    const opponentIdx = (1 - lane.idx) as 0 | 1;
    const opponentProgress = this.lanes[opponentIdx].progress;

    // While frozen, pause tile scrolling so the world visibly halts.
    // Progress is already withheld by RaceController when frozen[idx] is true.
    if (lane.freezeTimer <= 0) {
      const speed = this.raceController.getSpeed(lane.idx);
      lane.ground.tilePositionX += speed * dt;
      lane.bg.tilePositionX    += speed * 0.3 * dt; // parallax at 30%
    }

    // Character X encodes race progress relative to opponent — whoever is further
    // right is winning; a poo hit causes the penalised player to drift left.
    this.setCharacterX(lane.player, lane.progress, opponentProgress);

    // Reposition live obstacles; recycle those that have scrolled off-screen
    this.updateObstacles(lane, opponentProgress);

    // Spawn the next obstacle(s) now inside the look-ahead window
    lane.nextIdx = this.advanceSpawnIdx(lane, opponentProgress);

    // Sync stink emitter positions after obstacles have been repositioned.
    lane.pool.syncEmitters();

    // Per-frame player logic (landing detection)
    lane.player.tick();
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  /** Pin a character's physics body to their progress-derived screen X. */
  private setCharacterX(player: Player, progress: number, opponentProgress: number) {
    const body = player.body as Phaser.Physics.Arcade.Body;
    body.position.x = charProgressX(progress, opponentProgress) - body.halfWidth;
  }

  /**
   * Recompute screen X for every live obstacle and reset its static body there.
   * Recycles anything that has scrolled past the left edge of the screen.
   *
   * screenX = (worldX − progress) + charProgressX(progress, opponentProgress)
   * This formula keeps obstacle approach speed equal to lane speed regardless
   * of the character's slow rightward drift.
   */
  private updateObstacles(lane: LaneState, opponentProgress: number) {
    const charX = charProgressX(lane.progress, opponentProgress);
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
  private advanceSpawnIdx(lane: LaneState, opponentProgress: number): number {
    let { nextIdx } = lane;
    while (nextIdx < this.spawner.events.length) {
      const event = this.spawner.events[nextIdx];
      if (event.worldX - lane.progress > SPAWN_AHEAD) break;
      const screenX = (event.worldX - lane.progress) + charProgressX(lane.progress, opponentProgress);
      lane.active.push({ event, sprite: lane.pool.spawn(screenX) });
      nextIdx++;
    }
    return nextIdx;
  }

  // ── Victory ───────────────────────────────────────────────────────────────

  /**
   * Called once when the race ends. Keeps the race world visible:
   * winning player(s) bounce, confetti rains, a text overlay prompts restart.
   */
  private showVictory(winner: 0 | 1 | 'tie') {
    this.sound.play('victory', { volume: 0.7 });

    // Celebrate: winning player(s) bounce with the jump sprite
    if (winner === 'tie') {
      this.lanes[0].player.celebrate();
      this.lanes[1].player.celebrate();
    } else {
      this.lanes[winner].player.celebrate();
    }

    // Confetti across the full screen, rendered above all game objects
    const emitter = this.add.particles(0, 0, 'confetti_dot', {
      x: { min: 0, max: 1920 },
      y: -20,
      speedX: { min: -40, max: 40 },
      speedY: { min: 150, max: 500 },
      scale: { min: 0.5, max: 1.5 },
      lifespan: 4000,
      quantity: 4,
      frequency: 40,
      gravityY: 100,
      tint: [0xff4444, 0x44ff44, 0x4444ff, 0xffff44, 0xff44ff, 0x44ffff],
    }).setDepth(20);
    // Stop emitting after 2.5s; live particles fade out naturally
    this.time.delayedCall(2500, () => emitter.stop());

    // Text overlay centred between the two lanes
    const cx = 960, cy = 540;
    const { text, color } = this.winnerLabel(winner);
    this.add.rectangle(cx, cy, 1200, 200, 0x000000, 0.75).setOrigin(0.5).setDepth(21);
    this.add.text(cx, cy - 35, text, {
      fontSize: '80px', color, fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 8,
    }).setOrigin(0.5).setDepth(21);
    this.add.text(cx, cy + 55, 'Press any key to start a new race', {
      fontSize: '38px', color: '#ffffff',
    }).setOrigin(0.5).setDepth(21);

    // Brief delay before accepting input to avoid an accidental instant restart.
    this.time.delayedCall(500, () => {
      this.input.keyboard!.once('keydown', () => this.scene.start('CountdownScene'));
    });
  }

  private winnerLabel(winner: 0 | 1 | 'tie'): { text: string; color: string } {
    if (winner === 'tie') return { text: "IT'S A TIE!", color: '#ffdd00' };
    if (winner === 0)     return { text: '🔵 Player 1 WINS!', color: '#4488ff' };
    return                       { text: '🩷 Player 2 WINS!', color: '#ff66aa' };
  }
}
