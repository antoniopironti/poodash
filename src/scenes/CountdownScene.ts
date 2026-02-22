import Phaser from 'phaser';

export class CountdownScene extends Phaser.Scene {
  constructor() { super({ key: 'CountdownScene' }); }

  create() {
    const cx = 960, cy = 540;
    const counts = ['3', '2', '1', 'GO!'];
    let i = 0;

    // Dark overlay so the countdown is readable over the background
    this.add.rectangle(cx, cy, 1920, 1080, 0x000000, 0.5);

    const label = this.add.text(cx, cy, counts[0], {
      fontSize: '240px',
      color: '#ffdd00',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 12,
    }).setOrigin(0.5).setScale(0);

    const next = () => {
      if (i >= counts.length) {
        this.scene.start('RaceScene');
        return;
      }
      label.setText(counts[i]).setScale(0);
      // Beep on 3/2/1; fanfare on GO!
      this.sound.play(i < 3 ? 'beep' : 'go', { volume: 0.8 });
      this.tweens.add({
        targets: label,
        scaleX: 1,
        scaleY: 1,
        duration: 200,
        ease: 'Back.Out',
        onComplete: () => {
          // Hold each digit for 700ms; hold GO! for 400ms then proceed
          const holdMs = i < 3 ? 700 : 400;
          this.time.delayedCall(holdMs, () => {
            i++;
            next();
          });
        },
      });
    };
    next();
  }
}
