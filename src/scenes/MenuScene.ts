import Phaser from 'phaser';

export class MenuScene extends Phaser.Scene {
  constructor() { super({ key: 'MenuScene' }); }

  create() {
    const { width, height } = this.scale;

    this.add.image(width / 2, height / 2, 'splashscreen').setDisplaySize(width, height);

    this.add.zone(width / 2, height / 2, width, height)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        this.scale.startFullscreen();
        this.scene.start('CountdownScene');
      });
  }
}
