import Phaser from 'phaser';
import { JUMP } from '../config';

type PlayerState = 'run' | 'jump' | 'squish' | 'celebrate';

export class Player extends Phaser.Physics.Arcade.Sprite {
  private playerState: PlayerState = 'run';
  private readonly colorKey: 'blue' | 'pink';

  /**
   * Tracks whether a stretch or squash scale tween is currently animating.
   * The proud bounce is deferred until this is false to avoid fighting tweens.
   */
  private scaleTweenActive = false;
  /** Currently active proud-bounce tween, or null when not leading. */
  private proudTween: Phaser.Tweens.Tween | null = null;

  constructor(scene: Phaser.Scene, x: number, y: number, color: 'blue' | 'pink') {
    super(scene, x, y, `${color}_walk0`);
    // Bottom-center origin so scale tweens expand upward from the feet.
    // This prevents the physics body from losing ground contact when scaleY
    // changes — the body bottom stays anchored at sprite.y regardless of scale.
    this.setOrigin(0.5, 1);
    this.colorKey = color;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setCollideWorldBounds(false);
    this.registerAnimations();
    this.setPlayerState('run');
  }

  private registerAnimations() {
    const c = this.colorKey;
    if (!this.scene.anims.exists(`${c}_run`)) {
      this.scene.anims.create({
        key: `${c}_run`,
        frames: [
          { key: `${c}_walk0` },
          { key: `${c}_walk1` },
          { key: `${c}_walk2` },
        ],
        frameRate: 10,
        repeat: -1,
      });
    }
  }

  jump() {
    if (this.playerState === 'squish' || this.playerState === 'celebrate') return;
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (body.blocked.down) {
      body.setVelocityY(JUMP.VELOCITY_Y);
      this.scene.sound.play('jump', { volume: 0.6 });
      // Kill any in-flight scale tweens before starting the stretch.
      this.stopAllTweens();
      this.setPlayerState('jump');
      // Stretch upward: elongate vertically, narrow horizontally over 80ms,
      // then ease back to normal proportions over 200ms.
      this.scaleTweenActive = true;
      this.scene.tweens.add({
        targets: this,
        scaleX: 0.8, scaleY: 1.3,
        duration: 80,
        onComplete: () => {
          this.scene.tweens.add({
            targets: this,
            scaleX: 1, scaleY: 1,
            duration: 200,
            onComplete: () => { this.scaleTweenActive = false; },
          });
        },
      });
    }
  }

  squish() {
    if (this.playerState === 'squish') return;
    // Kill any active tweens (proud, stretch, land) before the squish takes over.
    this.stopAllTweens();
    this.setPlayerState('squish');
    this.scene.sound.play('squish', { volume: 0.7 });
    this.scene.tweens.add({
      targets: this,
      scaleX: 1.6, scaleY: 0.3,
      duration: 100,
      onComplete: () => this.wobbleRecover(),
    });
  }

  private wobbleRecover() {
    this.scene.tweens.add({
      targets: this,
      scaleX: { from: 1.6, to: 1 },
      scaleY: { from: 0.3, to: 1 },
      duration: 600,
      onComplete: () => {
        if (this.playerState !== 'celebrate') {
          const body = this.body as Phaser.Physics.Arcade.Body;
          // If squished while airborne, return to jump state so tick() can handle landing.
          this.setPlayerState(body.blocked.down ? 'run' : 'jump');
        }
      },
    });
  }

  celebrate() {
    if (this.playerState === 'celebrate') return;
    this.stopAllTweens();
    this.setPlayerState('celebrate');
    // Freeze physics so the bounce tween controls y freely.
    this.startCelebrate();
  }

  /**
   * Signal whether this player is currently the race leader.
   * When leading and in a stable run state, starts a gentle proud bounce tween.
   * Stops the tween immediately when the lead is lost.
   *
   * Call once per frame from RaceScene.
   */
  setLeading(isLeading: boolean) {
    if (isLeading && this.playerState === 'run' && !this.proudTween && !this.scaleTweenActive) {
      this.startProudBounce();
    } else if (!isLeading && this.proudTween) {
      this.stopProudBounce();
      // Reset to neutral scale if still in run state.
      if (this.playerState === 'run' && !this.scaleTweenActive) {
        this.setScale(1, 1);
      }
    }
  }

  private setPlayerState(s: PlayerState) {
    this.playerState = s;
    const c = this.colorKey;
    switch (s) {
      case 'run':
        this.setScale(1, 1);
        this.anims.play(`${c}_run`, true);
        break;
      case 'jump':
      case 'celebrate':
        this.setTexture(`${c}_jump`);
        break;
      case 'squish':
        this.setTexture(`${c}_hurt`);
        break;
    }
  }

  /** Call once per frame from RaceScene.update() to handle landing. */
  tick() {
    if (this.playerState === 'jump') {
      const body = this.body as Phaser.Physics.Arcade.Body;
      if (body.blocked.down) {
        // Kill any in-flight stretch/recover tweens before the land squash.
        this.scene.tweens.killTweensOf(this);
        this.setPlayerState('run'); // resets scale to (1, 1)
        // Land squash: briefly widen and flatten, then spring back to normal.
        this.scaleTweenActive = true;
        this.scene.tweens.add({
          targets: this,
          scaleX: 1.3, scaleY: 0.75,
          duration: 80,
          onComplete: () => {
            this.scene.tweens.add({
              targets: this,
              scaleX: 1, scaleY: 1,
              duration: 120,
              ease: 'Back.Out',
              onComplete: () => { this.scaleTweenActive = false; },
            });
          },
        });
      }
    }
  }

  getPlayerState(): PlayerState { return this.playerState; }

  // ── Private helpers ──────────────────────────────────────────────────────────

  private startProudBounce() {
    // Gentle vertical scale pulse — subtle enough to not compete with run animation.
    this.proudTween = this.scene.tweens.add({
      targets: this,
      scaleY: 1.08,
      duration: 400,
      ease: 'Sine.InOut',
      yoyo: true,
      repeat: -1,
    });
  }

  /** Stop and null the proud-bounce tween reference. */
  private stopProudBounce() {
    if (this.proudTween) {
      this.proudTween.stop();
      this.proudTween = null;
    }
  }

  private startCelebrate() {
    (this.body as Phaser.Physics.Arcade.Body).setEnable(false);
    this.scene.tweens.add({
      targets: this,
      y: '-=50',
      duration: 400,
      ease: 'Sine.Out',
      yoyo: true,
      repeat: -1,
    });
  }

  /**
   * Kill all active tweens on this sprite and reset the proud-tween reference.
   * Call before starting a new tween-driven state (jump, squish, celebrate) to
   * avoid scale conflicts between overlapping tween chains.
   */
  private stopAllTweens() {
    this.stopProudBounce();
    this.scene.tweens.killTweensOf(this);
    this.scaleTweenActive = false;
  }
}
