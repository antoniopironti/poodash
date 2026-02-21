import Phaser from 'phaser';

export class RaceScene extends Phaser.Scene {
  constructor() { super({ key: 'RaceScene' }); }

  create() {
    // Placeholder — implemented in Phase 2+
    this.add.text(960, 540, 'Race!', {
      fontSize: '72px', color: '#ffffff',
    }).setOrigin(0.5);
  }

  update() { /* implemented in Phase 2+ */ }
}
