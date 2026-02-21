import Phaser from 'phaser';

export class CountdownScene extends Phaser.Scene {
  constructor() { super({ key: 'CountdownScene' }); }

  create() {
    // Placeholder — implemented in Phase 6
    this.scene.start('RaceScene');
  }
}
