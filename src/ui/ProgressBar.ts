import Phaser from 'phaser';
import { RACE_LENGTH_PX } from '../config';

export class ProgressBar {
  private bar: Phaser.GameObjects.Rectangle;
  private track: Phaser.GameObjects.Rectangle;

  constructor(scene: Phaser.Scene, x: number, y: number, width: number, color: number) {
    this.track = scene.add.rectangle(x + width / 2, y, width, 20, 0x444444).setOrigin(0.5, 0.5);
    this.bar = scene.add.rectangle(x, y, 0, 20, color).setOrigin(0, 0.5);
  }

  update(progress: number) {
    const ratio = Math.min(progress / RACE_LENGTH_PX, 1);
    this.bar.width = this.track.width * ratio;
  }
}
