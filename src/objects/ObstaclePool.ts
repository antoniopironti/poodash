import Phaser from 'phaser';

// Poo texture is 80 px tall. We sit it so its bottom touches the ground surface.
const POO_HALF_HEIGHT = 40;

/**
 * Object pool for poo obstacle sprites.
 *
 * Maintains a free list of inactive `Phaser.Physics.Arcade.Image` objects backed
 * by a single `StaticGroup`. Reusing sprites avoids per-frame allocation and keeps
 * GC pressure low throughout the race.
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
  private readonly group: Phaser.Physics.Arcade.StaticGroup;
  private readonly free: Phaser.Physics.Arcade.Image[] = [];
  private readonly pooY: number;

  /**
   * @param scene    The Phaser scene that owns this pool.
   * @param groundY  Y of the ground surface in this lane (canvas coordinates).
   */
  constructor(scene: Phaser.Scene, groundY: number) {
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
    } else {
      poo.setActive(true).setVisible(true);
      (poo.body as Phaser.Physics.Arcade.StaticBody).reset(screenX, this.pooY);
    }

    return poo;
  }

  /**
   * Deactivate a poo and return it to the free list for future reuse.
   * The static body is moved far off-screen to prevent ghost collisions.
   */
  recycle(poo: Phaser.Physics.Arcade.Image): void {
    poo.setActive(false).setVisible(false);
    // Park far off-screen so the static body can't ghost-collide with anything.
    (poo.body as Phaser.Physics.Arcade.StaticBody).reset(-9999, -9999);
    this.free.push(poo);
  }

  /** The underlying StaticGroup — pass to `physics.add.overlap()` for collision detection. */
  getGroup(): Phaser.Physics.Arcade.StaticGroup {
    return this.group;
  }
}
