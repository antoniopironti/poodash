export interface KeyBindings {
  p1Jump: string;  // KeyboardEvent.code, e.g. 'ShiftLeft'
  p2Jump: string;  // e.g. 'ShiftRight'
}

const DEFAULTS: KeyBindings = { p1Jump: 'ShiftLeft', p2Jump: 'ShiftRight' };
const STORAGE_KEY = 'poodash_keybindings';

export class InputManager {
  bindings: KeyBindings;

  constructor() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        this.bindings = JSON.parse(saved) as KeyBindings;
      } catch {
        this.bindings = { ...DEFAULTS };
      }
    } else {
      this.bindings = { ...DEFAULTS };
    }
  }

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.bindings));
  }

  reset() {
    this.bindings = { ...DEFAULTS };
    this.save();
  }
}
