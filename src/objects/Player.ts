import Phaser from 'phaser';
import { JUMP } from '../config';

type PlayerState = 'run' | 'jump' | 'squish' | 'celebrate';

export class Player extends Phaser.Physics.Arcade.Sprite {
  private playerState: PlayerState = 'run';
  private readonly colorKey: 'blue' | 'pink';

  constructor(scene: Phaser.Scene, x: number, y: number, color: 'blue' | 'pink') {
    super(scene, x, y, `${color}_walk0`);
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
      this.setPlayerState('jump');
    }
  }

  squish() {
    if (this.playerState === 'squish') return;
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
      onComplete: () => { if (this.playerState !== 'celebrate') this.setPlayerState('run'); },
    });
  }

  celebrate() {
    if (this.playerState === 'celebrate') return;
    this.setPlayerState('celebrate');
    // Freeze physics so the tween controls y freely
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
        this.setPlayerState('run');
      }
    }
  }

  getPlayerState(): PlayerState { return this.playerState; }
}
