import Phaser from 'phaser';

export class MenuScene extends Phaser.Scene {
  constructor() { super({ key: 'MenuScene' }); }

  create() {
    const { width, height } = this.scale;

    this.add.image(width / 2, height / 2, 'splashscreen').setDisplaySize(width, height);

    // Full-screen click zone starts the race (Play).
    // Stop the overlay if it was open — Phaser silently ignores stop() for inactive scenes.
    this.add.zone(width / 2, height / 2, width, height)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        this.scene.stop('ControlsOverlay');
        this.scale.startFullscreen();
        this.scene.start('CountdownScene');
      });

    // Small controls button in the bottom-right corner — launches the overlay in
    // parallel so MenuScene stays visible behind it.
    this.add.text(width - 20, height - 20, '⚙ Controls', {
      fontSize: '32px', color: '#cccccc',
      backgroundColor: '#222233',
      padding: { x: 16, y: 8 },
    })
      .setOrigin(1, 1)
      .setDepth(1)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        // Stop propagation to the full-screen zone beneath
        pointer.event.stopPropagation();
        if (!this.scene.isActive('ControlsOverlay')) {
          this.scene.launch('ControlsOverlay');
        }
      });
  }
}
