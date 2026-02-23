import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { CountdownScene } from './scenes/CountdownScene';
import { RaceScene } from './scenes/RaceScene';
import { ControlsOverlay } from './ui/ControlsOverlay';
const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  backgroundColor: '#1a1a2e',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: 1920,
    height: 1080,
  },
  physics: {
    default: 'arcade',
    // gravity moved to config.ts in Phase 4; 3500 gives ~0.74s air time (snappy feel)
    arcade: { gravity: { x: 0, y: 3500 }, debug: false },
  },
  scene: [BootScene, MenuScene, CountdownScene, RaceScene, ControlsOverlay],
};

new Phaser.Game(config);
