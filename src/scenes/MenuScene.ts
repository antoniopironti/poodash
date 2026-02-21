import Phaser from 'phaser';

export class MenuScene extends Phaser.Scene {
  constructor() { super({ key: 'MenuScene' }); }

  create() {
    const { width, height } = this.scale;

    this.add.text(width / 2, height / 2 - 80, '💩 Poo Dash!', {
      fontSize: '120px',
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    const btn = this.add.text(width / 2, height / 2 + 80, 'PLAY', {
      fontSize: '72px',
      color: '#ffdd00',
      fontStyle: 'bold',
      backgroundColor: '#333',
      padding: { x: 40, y: 20 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    btn.on('pointerdown', () => {
      this.scale.startFullscreen();       // user gesture → fullscreen
      this.scene.start('CountdownScene');
    });
  }
}
