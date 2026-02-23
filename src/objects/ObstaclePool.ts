import Phaser from 'phaser';

// Poo texture is 80 px tall. We sit it so its bottom touches the ground surface.
const POO_HALF_HEIGHT = 40;
/** Vertical offset from poo centre to the stink emitter origin. */
const STINK_OFFSET_Y = -60;

/**
 * Object pool for poo obstacle sprites.
 *
 * Maintains a free list of inactive `Phaser.Physics.Arcade.Image` objects backed
 * by a single `StaticGroup`. Reusing sprites avoids per-frame allocation and keeps
 * GC pressure low throughout the race.
 *
 * Each poo sprite has a dedicated stink-cloud particle emitter whose position is
 * synced manually each frame (Phaser 3.90 `startFollow` is unreliable for static-
 * body sprites, so we avoid it).
 *
 * Usage:
 * ```ts
 * const pool = new ObstaclePool(scene, P1_GROUND_Y);
 * const sprite = pool.spawn(screenX);   // grab or create
 * pool.recycle(sprite);                 // return when off-screen
 * scene.physics.add.overlap(player, pool.getGroup(), onHit);
 * ```
 */
export class ObstaclePool {
  private readonly scene: Phaser.Scene;
  private readonly group: Phaser.Physics.Arcade.StaticGroup;
  private readonly free: Phaser.Physics.Arcade.Image[] = [];
  private readonly pooY: number;
  /** Stink-cloud emitter associated with each poo sprite. */
  private readonly emitters: Map<
    Phaser.Physics.Arcade.Image,
    Phaser.GameObjects.Particles.ParticleEmitter
  > = new Map();

  /**
   * @param scene    The Phaser scene that owns this pool.
   * @param groundY  Y of the ground surface in this lane (canvas coordinates).
   */
  constructor(scene: Phaser.Scene, groundY: number) {
    this.scene = scene;
    this.group = scene.physics.add.staticGroup();
    this.pooY = groundY - POO_HALF_HEIGHT;
  }

  /**
   * Activate a poo at the given screen X position.
   * Returns a recycled sprite if one is available, otherwise creates a new one.
   */
  spawn(screenX: number): Phaser.Physics.Arcade.Image {
    let poo = this.free.pop();

    if (!poo) {
      poo = this.group.create(screenX, this.pooY, 'poo') as Phaser.Physics.Arcade.Image;
      // Shrink hitbox to be slightly forgiving — the sprite has decorative empty space.
      poo.setBodySize(52, 52).refreshBody();
      // Create a stink-cloud emitter for this sprite's lifetime.
      const emitter = this.scene.add.particles(screenX, this.pooY + STINK_OFFSET_Y, 'stink_dot', {
        speed: { min: 20, max: 60 },
        angle: { min: 250, max: 290 },    // shoot mostly upward
        gravityY: -80,                    // float upward
        scale: { start: 2.5, end: 0.5 },
        alpha: { start: 1, end: 0 },
        lifespan: 1400,
        quantity: 2,
        frequency: 200,
        // Sickly purple — classic cartoon "stink" colour, pops against blue/green sky
        tint: [0xbb44ff, 0x8822dd, 0xdd66ff],
      }).setDepth(5);
      this.emitters.set(poo, emitter);
    } else {
      poo.setActive(true).setVisible(true);
      (poo.body as Phaser.Physics.Arcade.StaticBody).reset(screenX, this.pooY);
      // Reposition and restart the existing emitter.
      const emitter = this.emitters.get(poo);
      if (emitter) {
        emitter.setPosition(screenX, this.pooY + STINK_OFFSET_Y);
        emitter.setVisible(true);
        emitter.start();
      }
    }

    return poo;
  }

  /**
   * Deactivate a poo and return it to the free list for future reuse.
   * The static body is moved far off-screen to prevent ghost collisions.
   */
  recycle(poo: Phaser.Physics.Arcade.Image): void {
    const emitter = this.emitters.get(poo);
    if (emitter) {
      emitter.stop();
      emitter.setVisible(false);
    }
    poo.setActive(false).setVisible(false);
    // Park far off-screen so the static body can't ghost-collide with anything.
    (poo.body as Phaser.Physics.Arcade.StaticBody).reset(-9999, -9999);
    this.free.push(poo);
  }

  /**
   * Sync every active emitter's position with its poo sprite.
   * Call once per frame from the scene's update loop.
   */
  syncEmitters(): void {
    for (const [poo, emitter] of this.emitters) {
      if (poo.active) {
        emitter.setPosition(poo.x, poo.y + STINK_OFFSET_Y);
      }
    }
  }

  /** The underlying StaticGroup — pass to `physics.add.overlap()` for collision detection. */
  getGroup(): Phaser.Physics.Arcade.StaticGroup {
    return this.group;
  }
}
