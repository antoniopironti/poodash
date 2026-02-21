import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() { super({ key: 'BootScene' }); }

  preload() { /* assets added in Phase 2 */ }

  create() {
    this.createPooTexture();
    this.createConfettiTexture();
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
    // Generate texture from the drawn graphics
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
}
