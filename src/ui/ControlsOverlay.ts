import Phaser from 'phaser';
import { InputManager } from '../systems/InputManager';
import { formatKey } from './formatKey';

/**
 * Key-rebinding overlay rendered as a parallel Phaser scene on top of MenuScene.
 *
 * Architecture: this scene owns its own InputManager instance. Because bindings
 * persist in localStorage, any InputManager constructed after a save() will see
 * the updated values — including the one RaceScene creates when a new race starts.
 *
 * Launch from MenuScene via:  this.scene.launch('ControlsOverlay')
 * Close:                       this.scene.stop('ControlsOverlay')  (or the Close button)
 */
export class ControlsOverlay extends Phaser.Scene {
  private inputMgr!: InputManager;
  /** Text objects for the current binding labels — refreshed after every change. */
  private bindingLabels!: [Phaser.GameObjects.Text, Phaser.GameObjects.Text];
  /** Which slot (0=P1, 1=P2) is currently awaiting a key press, or null. */
  private listeningSlot: 0 | 1 | null = null;
  /** The keyboard listener added while waiting for a new key (cleaned up immediately). */
  private keyListener: ((e: KeyboardEvent) => void) | null = null;
  /** Timer for the "Already in use!" flash — cancelled if the user starts a new listen. */
  private alreadyInUseTimer?: Phaser.Time.TimerEvent;

  constructor() { super({ key: 'ControlsOverlay' }); }

  create() {
    this.inputMgr = new InputManager();
    this.listeningSlot = null;
    this.keyListener = null;

    const cx = 960, cy = 540;
    const panelW = 820, panelH = 440;

    // ── Background ───────────────────────────────────────────────────────────
    // Full-screen dim so MenuScene is still visible but de-emphasised.
    this.add.rectangle(cx, cy, 1920, 1080, 0x000000, 0.65);
    this.add.rectangle(cx, cy, panelW, panelH, 0x1a1a2e, 0.97)
      .setStrokeStyle(3, 0xffffff, 0.4);

    // ── Title ────────────────────────────────────────────────────────────────
    this.add.text(cx, cy - 165, 'CONTROLS', {
      fontSize: '52px', color: '#ffffff', fontStyle: 'bold',
    }).setOrigin(0.5);

    // ── Binding rows ─────────────────────────────────────────────────────────
    const rowY = [cy - 55, cy + 40];
    const labels = ['Player 1 Jump', 'Player 2 Jump'];
    this.bindingLabels = [null!, null!];

    for (let i = 0; i < 2; i++) {
      const slotIdx = i as 0 | 1;

      this.add.text(cx - 30, rowY[i], labels[i] + ':', {
        fontSize: '36px', color: '#cccccc',
      }).setOrigin(1, 0.5);

      // Clickable key-name badge
      const badge = this.add.text(cx + 30, rowY[i],
        formatKey(this.inputMgr.bindings[slotIdx === 0 ? 'p1Jump' : 'p2Jump']),
        {
          fontSize: '34px', color: '#ffdd00', fontStyle: 'bold',
          backgroundColor: '#333355',
          padding: { x: 16, y: 8 },
        })
        .setOrigin(0, 0.5)
        .setInteractive({ useHandCursor: true });

      badge.on('pointerover', () => {
        if (this.listeningSlot === null) badge.setColor('#ffffff');
      });
      badge.on('pointerout', () => {
        if (this.listeningSlot !== slotIdx) badge.setColor('#ffdd00');
      });
      badge.on('pointerdown', () => this.startListening(slotIdx, badge));

      this.bindingLabels[slotIdx] = badge;
    }

    // ── Hint ─────────────────────────────────────────────────────────────────
    this.add.text(cx, cy + 115, 'Click a binding then press any key to change it', {
      fontSize: '26px', color: '#888888',
    }).setOrigin(0.5);

    // ── Buttons ──────────────────────────────────────────────────────────────
    this.makeButton(cx - 130, cy + 175, 'Reset Defaults', 0x555566, () => {
      this.cancelListening();
      this.inputMgr.reset();
      this.refreshLabels();
    });

    this.makeButton(cx + 130, cy + 175, 'Close', 0x446644, () => {
      this.cancelListening();
      this.scene.stop();
    });

    // Explicit cleanup if the scene is stopped externally while listening.
    this.events.on('shutdown', () => this.cancelListening());
  }

  // ── Private helpers ─────────────────────────────────────────────────────────

  /** Begin waiting for the next key press to rebind the given slot. */
  private startListening(slot: 0 | 1, badge: Phaser.GameObjects.Text) {
    if (this.listeningSlot !== null) this.cancelListening();

    this.listeningSlot = slot;
    badge.setText('press a key…').setColor('#ff8800');

    this.keyListener = (e: KeyboardEvent) => {
      e.preventDefault();
      // Escape cancels the rebind without changing the binding.
      if (e.code === 'Escape') {
        this.cancelListening();
        return;
      }
      const key = slot === 0 ? 'p1Jump' : 'p2Jump';
      const otherKey = slot === 0 ? 'p2Jump' : 'p1Jump';
      // Reject if the other player already uses this key.
      if (this.inputMgr.bindings[otherKey] === e.code) {
        badge.setText('Already in use!').setColor('#ff4444');
        this.alreadyInUseTimer = this.time.delayedCall(900, () => this.cancelListening());
        return;
      }
      this.inputMgr.bindings[key] = e.code;
      this.inputMgr.save();
      this.listeningSlot = null;
      this.keyListener = null;
      this.refreshLabels();
    };
    this.input.keyboard!.once('keydown', this.keyListener);
  }

  /** Cancel any pending listen without changing bindings. */
  private cancelListening() {
    this.alreadyInUseTimer?.remove();
    this.alreadyInUseTimer = undefined;
    if (this.keyListener) {
      this.input.keyboard!.removeListener('keydown', this.keyListener);
      this.keyListener = null;
    }
    this.listeningSlot = null;
    this.refreshLabels();
  }

  /** Re-render both binding label texts from the current inputMgr state. */
  private refreshLabels() {
    this.bindingLabels[0]
      .setText(formatKey(this.inputMgr.bindings.p1Jump))
      .setColor('#ffdd00');
    this.bindingLabels[1]
      .setText(formatKey(this.inputMgr.bindings.p2Jump))
      .setColor('#ffdd00');
  }

  /** Create a simple styled text button. */
  private makeButton(
    x: number, y: number, label: string, bgColor: number,
    onClick: () => void,
  ): Phaser.GameObjects.Text {
    const btn = this.add.text(x, y, label, {
      fontSize: '32px', color: '#ffffff',
      backgroundColor: '#' + bgColor.toString(16).padStart(6, '0'),
      padding: { x: 20, y: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    btn.on('pointerover', () => btn.setAlpha(0.85));
    btn.on('pointerout',  () => btn.setAlpha(1));
    btn.on('pointerdown', onClick);
    return btn;
  }
}
