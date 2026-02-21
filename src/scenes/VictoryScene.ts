import Phaser from 'phaser';

export class VictoryScene extends Phaser.Scene {
  constructor() { super({ key: 'VictoryScene' }); }

  create(_data: { winner: 0 | 1 }) {
    // Placeholder — implemented in Phase 6
    this.add.text(960, 540, 'Victory!', {
      fontSize: '72px', color: '#ffdd00',
    }).setOrigin(0.5);
  }
}
