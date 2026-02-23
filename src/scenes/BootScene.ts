import Phaser from 'phaser';
import blueWalk0 from '../assets/sprites/blue_walk0.png';
import blueWalk1 from '../assets/sprites/blue_walk1.png';
import blueWalk2 from '../assets/sprites/blue_walk2.png';
import blueJump from '../assets/sprites/blue_jump.png';
import blueHurt from '../assets/sprites/blue_hurt.png';
import pinkWalk0 from '../assets/sprites/pink_walk0.png';
import pinkWalk1 from '../assets/sprites/pink_walk1.png';
import pinkWalk2 from '../assets/sprites/pink_walk2.png';
import pinkJump from '../assets/sprites/pink_jump.png';
import pinkHurt from '../assets/sprites/pink_hurt.png';
import groundTile from '../assets/sprites/ground_tile.png';
import background from '../assets/sprites/background.png';
import splashscreen from '../assets/splashscreen.png';
// Audio — all CC0 from Kenney:
//   jump    : Impact Sounds → impactGeneric_light_000 (springy boing)
//   squish  : Impact Sounds → impactSoft_heavy_000    (muffled splat)
//   beep    : Interface Sounds → tick_001             (countdown tick)
//   go      : Interface Sounds → confirmation_002     (start fanfare)
//   victory : Music Jingles → jingles_PIZZI07  (1.32s celebratory sting)
import jumpAudio from '../assets/audio/jump.ogg';
import squishAudio from '../assets/audio/squish.ogg';
import beepAudio from '../assets/audio/beep.ogg';
import goAudio from '../assets/audio/go.ogg';
import victoryAudio from '../assets/audio/victory.ogg';

export class BootScene extends Phaser.Scene {
  constructor() { super({ key: 'BootScene' }); }

  preload() {
    this.load.image('blue_walk0', blueWalk0);
    this.load.image('blue_walk1', blueWalk1);
    this.load.image('blue_walk2', blueWalk2);
    this.load.image('blue_jump', blueJump);
    this.load.image('blue_hurt', blueHurt);
    this.load.image('pink_walk0', pinkWalk0);
    this.load.image('pink_walk1', pinkWalk1);
    this.load.image('pink_walk2', pinkWalk2);
    this.load.image('pink_jump', pinkJump);
    this.load.image('pink_hurt', pinkHurt);
    this.load.image('ground_tile', groundTile);
    this.load.image('background', background);
    this.load.image('splashscreen', splashscreen);
    this.load.audio('jump', jumpAudio);
    this.load.audio('squish', squishAudio);
    this.load.audio('beep', beepAudio);
    this.load.audio('go', goAudio);
    this.load.audio('victory', victoryAudio);
  }

  create() {
    this.createPooTexture();
    this.createConfettiTexture();
    this.createStinkTexture();
    this.scene.start('MenuScene');
  }

  private createPooTexture() {
    const g = this.add.graphics();
    // Main brown blob — stacked ellipses for the classic poop swirl
    g.fillStyle(0x8B4513);
    g.fillEllipse(40, 55, 64, 50);
    g.fillEllipse(40, 32, 48, 42);
    g.fillEllipse(40, 14, 30, 28);
    // Shine highlight
    g.fillStyle(0xaa6633, 0.5);
    g.fillEllipse(30, 20, 12, 10);
    g.generateTexture('poo', 80, 80);
    g.destroy();
  }

  private createConfettiTexture() {
    const g = this.add.graphics();
    g.fillStyle(0xffffff);
    g.fillRect(0, 0, 10, 10);
    g.generateTexture('confetti_dot', 10, 10);
    g.destroy();
  }

  private createStinkTexture() {
    const g = this.add.graphics();
    // White circle — actual colour is driven by the emitter tint
    g.fillStyle(0xffffff, 0.9);
    g.fillCircle(6, 6, 6);
    g.generateTexture('stink_dot', 12, 12);
    g.destroy();
  }
}
