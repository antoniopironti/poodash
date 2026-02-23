import Phaser from 'phaser';

/**
 * A bouncing crown emoji that follows the leading player.
 *
 * Position is driven by a sine-wave bob computed each frame in update(time),
 * rather than a yoyo tween. This avoids the conflict between tween-driven y
 * and the setPosition() call needed to track the player's x position.
 */
export class Crown {
  private sprite: Phaser.GameObjects.Text;
  private currentLeader: Phaser.GameObjects.Sprite | null = null;
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.sprite = scene.add.text(0, 0, '👑', { fontSize: '48px' })
      .setOrigin(0.5)
      .setVisible(false)
      .setDepth(10);
  }

  /**
   * Set the current leading player. Pass null when tied (no leader).
   * Triggers a scale-pop tween whenever the leader changes.
   */
  setLeader(player: Phaser.GameObjects.Sprite | null) {
    if (player === this.currentLeader) return;
    this.currentLeader = player;
    if (!player) {
      this.sprite.setVisible(false);
      return;
    }
    this.sprite.setVisible(true);
    // Pop tween: scale from 2× down to 1× with a bouncy ease to celebrate the new leader
    this.sprite.setScale(2);
    this.scene.tweens.add({
      targets: this.sprite,
      scaleX: 1,
      scaleY: 1,
      duration: 300,
      ease: 'Back.Out',
    });
  }

  /**
   * Call once per frame. Positions the crown above the leader with a gentle bob.
   * @param time - Phaser game time in milliseconds (from update(time, delta)).
   */
  update(time: number) {
    if (!this.currentLeader) return;
    // ~1 cycle/second sine wave, ±6 px vertical displacement
    const bob = Math.sin(time * 0.006) * 6;
    // Player origin is bottom-center, so y is at the feet. Use displayHeight
    // to track the visual head — this keeps the crown aligned during scale tweens.
    this.sprite.setPosition(
      this.currentLeader.x,
      this.currentLeader.y - this.currentLeader.displayHeight - 16 + bob,
    );
  }
}
