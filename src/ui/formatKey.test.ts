import { describe, it, expect } from 'vitest';
import { formatKey } from './formatKey';

describe('formatKey', () => {
  it('maps named modifier keys', () => {
    expect(formatKey('ShiftLeft')).toBe('L-Shift');
    expect(formatKey('ShiftRight')).toBe('R-Shift');
    expect(formatKey('AltLeft')).toBe('L-Alt');
    expect(formatKey('AltRight')).toBe('R-Alt');
    expect(formatKey('ControlLeft')).toBe('L-Ctrl');
    expect(formatKey('ControlRight')).toBe('R-Ctrl');
    expect(formatKey('MetaLeft')).toBe('L-Meta');
    expect(formatKey('MetaRight')).toBe('R-Meta');
  });

  it('maps named special keys', () => {
    expect(formatKey('Space')).toBe('Space');
    expect(formatKey('Enter')).toBe('Enter');
    expect(formatKey('Tab')).toBe('Tab');
  });

  it('maps arrow keys to symbols', () => {
    expect(formatKey('ArrowUp')).toBe('↑');
    expect(formatKey('ArrowDown')).toBe('↓');
    expect(formatKey('ArrowLeft')).toBe('←');
    expect(formatKey('ArrowRight')).toBe('→');
  });

  it('strips "Key" prefix for letter keys', () => {
    expect(formatKey('KeyA')).toBe('A');
    expect(formatKey('KeyZ')).toBe('Z');
  });

  it('strips "Digit" prefix for number keys', () => {
    expect(formatKey('Digit1')).toBe('1');
    expect(formatKey('Digit0')).toBe('0');
  });

  it('formats numpad keys with "Num-" prefix', () => {
    expect(formatKey('Numpad0')).toBe('Num-0');
    expect(formatKey('Numpad9')).toBe('Num-9');
    expect(formatKey('NumpadAdd')).toBe('Num-Add');
  });

  it('returns raw code for unknown keys', () => {
    expect(formatKey('Backquote')).toBe('Backquote');
    expect(formatKey('IntlBackslash')).toBe('IntlBackslash');
  });
});
