import { beforeEach, describe, expect, it } from 'vitest';
import { InputManager } from './InputManager';

const STORAGE_KEY = 'poodash_keybindings';
const DEFAULTS = { p1Jump: 'ShiftLeft', p2Jump: 'ShiftRight' };

beforeEach(() => {
  localStorage.clear();
});

describe('InputManager constructor', () => {
  it('loads default bindings when localStorage is empty', () => {
    const mgr = new InputManager();
    expect(mgr.bindings).toEqual(DEFAULTS);
  });

  it('loads saved bindings from localStorage', () => {
    const custom = { p1Jump: 'Space', p2Jump: 'Enter' };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
    const mgr = new InputManager();
    expect(mgr.bindings).toEqual(custom);
  });

  it('falls back to defaults when localStorage contains invalid JSON', () => {
    localStorage.setItem(STORAGE_KEY, '{ not valid json }}');
    const mgr = new InputManager();
    expect(mgr.bindings).toEqual(DEFAULTS);
  });
});

describe('InputManager.save()', () => {
  it('persists current bindings to localStorage', () => {
    const mgr = new InputManager();
    mgr.bindings = { p1Jump: 'KeyA', p2Jump: 'KeyL' };
    mgr.save();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(
      JSON.stringify({ p1Jump: 'KeyA', p2Jump: 'KeyL' }),
    );
  });
});

describe('InputManager.reset()', () => {
  it('restores default bindings in memory', () => {
    const mgr = new InputManager();
    mgr.bindings = { p1Jump: 'KeyA', p2Jump: 'KeyL' };
    mgr.reset();
    expect(mgr.bindings).toEqual(DEFAULTS);
  });

  it('persists restored defaults to localStorage', () => {
    const mgr = new InputManager();
    mgr.bindings = { p1Jump: 'KeyA', p2Jump: 'KeyL' };
    mgr.reset();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(JSON.stringify(DEFAULTS));
  });
});
