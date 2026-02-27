const DISPLAY_NAMES: Record<string, string> = {
  ShiftLeft: 'L-Shift', ShiftRight: 'R-Shift',
  AltLeft: 'L-Alt', AltRight: 'R-Alt',
  ControlLeft: 'L-Ctrl', ControlRight: 'R-Ctrl',
  MetaLeft: 'L-Meta', MetaRight: 'R-Meta',
  Space: 'Space', Enter: 'Enter', Tab: 'Tab',
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
};

/**
 * Convert a raw KeyboardEvent.code to a display-friendly string.
 * e.g. 'ShiftLeft' → 'L-Shift', 'KeyA' → 'A', 'Space' → 'Space'
 */
export function formatKey(code: string): string {
  if (DISPLAY_NAMES[code]) return DISPLAY_NAMES[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return 'Num-' + code.slice(6);
  return code; // fallback: show raw code
}
