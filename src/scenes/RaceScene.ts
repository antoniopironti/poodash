import Phaser from 'phaser';
import { Player } from '../objects/Player';
import { InputManager } from '../systems/InputManager';

// Y coordinate of the ground surface (top of the ground collision strip).
// Moves to config.ts in Phase 4.
const GROUND_Y = 840;
// Placeholder scroll speed; replaced by RaceController.getSpeed() in Phase 3.
const SCROLL_SPEED = 400; // px/s

export class RaceScene extends Phaser.Scene {
  private p1!: Player;
  private p2!: Player;
  // Named inputMgr to avoid shadowing Phaser's built-in this.input (InputPlugin)
  private inputMgr!: InputManager;
  // Scrolling tile sprites — give players a sense of forward motion
  private bgL!: Phaser.GameObjects.TileSprite;
  private bgR!: Phaser.GameObjects.TileSprite;
  private groundL!: Phaser.GameObjects.TileSprite;
  private groundR!: Phaser.GameObjects.TileSprite;

  constructor() { super({ key: 'RaceScene' }); }

  create() {
    this.inputMgr = new InputManager();

    const laneW = 960;
    const skyH = GROUND_Y; // height of the sky area above the ground

    // Scrolling sky/hills background (parallax at 30% of scroll speed).
    // tileScaleY stretches the tile to fill the sky height exactly once — no vertical repeating.
    const bgTileH = 256; // background.png natural height
    const bgScaleY = skyH / bgTileH;
    this.bgL = this.add.tileSprite(laneW / 2, skyH / 2, laneW, skyH, 'background');
    this.bgL.setTileScale(1, bgScaleY);
    this.bgR = this.add.tileSprite(laneW + laneW / 2, skyH / 2, laneW, skyH, 'background');
    this.bgR.setTileScale(1, bgScaleY);

    // Lane divider (rendered above backgrounds)
    this.add.rectangle(960, 540, 4, 1080, 0xffffff);

    // Scrolling ground strip
    this.groundL = this.add.tileSprite(laneW / 2, GROUND_Y + 32, laneW, 64, 'ground_tile');
    this.groundR = this.add.tileSprite(laneW + laneW / 2, GROUND_Y + 32, laneW, 64, 'ground_tile');

    // Ground physics body — invisible static strip covering both lanes.
    // Center is placed below the surface so the body top aligns with GROUND_Y.
    const groundGroup = this.physics.add.staticGroup();
    const g = groundGroup.create(960, GROUND_Y + 280, 'ground_tile') as Phaser.Physics.Arcade.Image;
    g.setDisplaySize(1920, 560).refreshBody().setVisible(false);

    // Players spawn with feet at GROUND_Y
    this.p1 = new Player(this, 240, GROUND_Y - 64, 'blue');
    this.p2 = new Player(this, 1200, GROUND_Y - 64, 'pink');

    this.physics.add.collider(this.p1, groundGroup);
    this.physics.add.collider(this.p2, groundGroup);

    // Jump input — using keydown event to correctly distinguish ShiftLeft vs ShiftRight
    this.input.keyboard!.on('keydown', (e: KeyboardEvent) => {
      if (e.code === this.inputMgr.bindings.p1Jump) this.p1.jump();
      if (e.code === this.inputMgr.bindings.p2Jump) this.p2.jump();
    });
  }

  update(_time: number, delta: number) {
    this.p1.tick();
    this.p2.tick();

    // Scroll ground and background to the left — replaced by per-player speed in Phase 3
    const scrollPx = SCROLL_SPEED * (delta / 1000);
    this.groundL.tilePositionX += scrollPx;
    this.groundR.tilePositionX += scrollPx;
    this.bgL.tilePositionX += scrollPx * 0.3; // parallax at 30%
    this.bgR.tilePositionX += scrollPx * 0.3;
  }
}
