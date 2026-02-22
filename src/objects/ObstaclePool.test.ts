import { describe, it, expect, vi } from 'vitest';
import { ObstaclePool } from './ObstaclePool';

// ── Phaser stub ───────────────────────────────────────────────────────────────
// ObstaclePool touches exactly four parts of the Phaser API:
//   - scene.physics.add.staticGroup()  → construction
//   - group.create(x, y, key)          → new sprite
//   - sprite.setBodySize / refreshBody → body setup (new sprite only)
//   - sprite.setActive / setVisible    → activation state (chainable)
//   - (sprite.body as StaticBody).reset(x, y) → body repositioning

function makeSprite() {
  const body = { reset: vi.fn() };
  const sprite: any = {
    body,
    setActive:   vi.fn().mockReturnThis(),
    setVisible:  vi.fn().mockReturnThis(),
    setBodySize: vi.fn().mockReturnThis(),
    refreshBody: vi.fn().mockReturnThis(),
  };
  return sprite;
}

function makeScene() {
  const sprites: ReturnType<typeof makeSprite>[] = [];

  const group: any = {
    create: vi.fn().mockImplementation(() => {
      const s = makeSprite();
      sprites.push(s);
      return s;
    }),
  };

  const scene: any = {
    physics: { add: { staticGroup: vi.fn().mockReturnValue(group) } },
    // Expose group and sprites for test inspection
    _group: group,
    _sprites: sprites,
  };

  return scene;
}

// ── Shared fixture ────────────────────────────────────────────────────────────
const GROUND_Y    = 500;
const POO_HALF_H  = 40;          // matches the private constant in ObstaclePool.ts
const EXPECTED_Y  = GROUND_Y - POO_HALF_H;

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('ObstaclePool — construction', () => {
  it('creates a StaticGroup during construction', () => {
    const scene = makeScene();
    new ObstaclePool(scene, GROUND_Y);
    expect(scene.physics.add.staticGroup).toHaveBeenCalledOnce();
  });

  it('getGroup returns the group created at construction', () => {
    const scene = makeScene();
    const pool = new ObstaclePool(scene, GROUND_Y);
    expect(pool.getGroup()).toBe(scene._group);
  });
});

describe('ObstaclePool — spawn (empty pool)', () => {
  it('calls group.create with the correct key and Y', () => {
    const scene = makeScene();
    const pool = new ObstaclePool(scene, GROUND_Y);
    pool.spawn(100);
    expect(scene._group.create).toHaveBeenCalledOnce();
    expect(scene._group.create).toHaveBeenCalledWith(100, EXPECTED_Y, 'poo');
  });

  it('sets hitbox to 52×52 on a freshly created sprite', () => {
    const scene = makeScene();
    const pool = new ObstaclePool(scene, GROUND_Y);
    const sprite = pool.spawn(100);
    expect(sprite.setBodySize).toHaveBeenCalledWith(52, 52);
    expect(sprite.refreshBody).toHaveBeenCalled();
  });

  it('returns the newly created sprite', () => {
    const scene = makeScene();
    const pool = new ObstaclePool(scene, GROUND_Y);
    const sprite = pool.spawn(100);
    expect(sprite).toBe(scene._sprites[0]);
  });
});

describe('ObstaclePool — recycle', () => {
  it('sets the sprite inactive and invisible', () => {
    const scene = makeScene();
    const pool = new ObstaclePool(scene, GROUND_Y);
    const sprite = pool.spawn(100);
    pool.recycle(sprite);
    expect(sprite.setActive).toHaveBeenCalledWith(false);
    expect(sprite.setVisible).toHaveBeenCalledWith(false);
  });

  it('parks the body at (-9999, -9999) to prevent ghost collisions', () => {
    const scene = makeScene();
    const pool = new ObstaclePool(scene, GROUND_Y);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sprite: any = pool.spawn(100);
    pool.recycle(sprite);
    expect(sprite.body.reset).toHaveBeenCalledWith(-9999, -9999);
  });
});

describe('ObstaclePool — spawn (pool has recycled sprites)', () => {
  it('returns the recycled sprite without calling group.create again', () => {
    const scene = makeScene();
    const pool = new ObstaclePool(scene, GROUND_Y);
    const original = pool.spawn(100);
    pool.recycle(original);
    const reused = pool.spawn(200);
    expect(reused).toBe(original);
    expect(scene._group.create).toHaveBeenCalledOnce(); // still only the first call
  });

  it('reactivates the recycled sprite', () => {
    const scene = makeScene();
    const pool = new ObstaclePool(scene, GROUND_Y);
    const sprite = pool.spawn(100);
    pool.recycle(sprite);
    pool.spawn(200);
    expect(sprite.setActive).toHaveBeenCalledWith(true);
    expect(sprite.setVisible).toHaveBeenCalledWith(true);
  });

  it('resets the body to the new screen X and the correct Y', () => {
    const scene = makeScene();
    const pool = new ObstaclePool(scene, GROUND_Y);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sprite: any = pool.spawn(100);
    pool.recycle(sprite);
    pool.spawn(300);
    // body.reset is called twice: once by recycle (-9999,-9999), once by spawn (300, pooY)
    expect(sprite.body.reset).toHaveBeenLastCalledWith(300, EXPECTED_Y);
  });

  it('does not call setBodySize/refreshBody on a recycled sprite', () => {
    const scene = makeScene();
    const pool = new ObstaclePool(scene, GROUND_Y);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sprite: any = pool.spawn(100);
    pool.recycle(sprite);
    sprite.setBodySize.mockClear();
    sprite.refreshBody.mockClear();
    pool.spawn(200);
    expect(sprite.setBodySize).not.toHaveBeenCalled();
    expect(sprite.refreshBody).not.toHaveBeenCalled();
  });
});

describe('ObstaclePool — free list behaviour', () => {
  it('free list is a stack: last recycled is first reused', () => {
    const scene = makeScene();
    const pool = new ObstaclePool(scene, GROUND_Y);
    const a = pool.spawn(100);
    const b = pool.spawn(200);
    pool.recycle(a);
    pool.recycle(b);
    expect(pool.spawn(300)).toBe(b); // b was pushed last → popped first
    expect(pool.spawn(400)).toBe(a);
  });

  it('creates new sprites once the free list is exhausted', () => {
    const scene = makeScene();
    const pool = new ObstaclePool(scene, GROUND_Y);
    const a = pool.spawn(100); // create #1
    const b = pool.spawn(200); // create #2
    pool.recycle(a);
    pool.spawn(300); // reuses a — no new create
    pool.recycle(b);
    pool.spawn(400); // reuses b — no new create
    pool.spawn(500); // free list empty → create #3
    expect(scene._group.create).toHaveBeenCalledTimes(3);
  });
});
