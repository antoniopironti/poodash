import { describe, it, expect, vi } from 'vitest';
import { ObstaclePool } from './ObstaclePool';

// ── Phaser stub ───────────────────────────────────────────────────────────────
// ObstaclePool touches these Phaser API surfaces:
//   - scene.physics.add.staticGroup()          → construction
//   - scene.add.particles(x, y, key, config)   → stink emitter creation
//   - group.create(x, y, key)                  → new sprite
//   - sprite.setBodySize / refreshBody         → body setup (new sprite only)
//   - sprite.setActive / setVisible            → activation state (chainable)
//   - (sprite.body as StaticBody).reset(x, y)  → body repositioning
//   - emitter.setPosition / setVisible / start / stop / setDepth

function makeEmitter() {
  const emitter: any = {
    setPosition:  vi.fn().mockReturnThis(),
    setVisible:   vi.fn().mockReturnThis(),
    start:        vi.fn().mockReturnThis(),
    stop:         vi.fn().mockReturnThis(),
    setDepth:     vi.fn().mockReturnThis(),
  };
  return emitter;
}

function makeSprite() {
  const body = { reset: vi.fn() };
  const sprite: any = {
    body,
    x: 0,
    y: 0,
    active: true,
    setActive:   vi.fn().mockImplementation(function(this: any, v: boolean) { this.active = v; return this; }),
    setVisible:  vi.fn().mockReturnThis(),
    setBodySize: vi.fn().mockReturnThis(),
    refreshBody: vi.fn().mockReturnThis(),
  };
  return sprite;
}

function makeScene() {
  const sprites: ReturnType<typeof makeSprite>[] = [];
  const emitters: ReturnType<typeof makeEmitter>[] = [];

  const group: any = {
    create: vi.fn().mockImplementation((_x: number, _y: number) => {
      const s = makeSprite();
      s.x = _x;
      s.y = _y;
      sprites.push(s);
      return s;
    }),
  };

  const scene: any = {
    physics: { add: { staticGroup: vi.fn().mockReturnValue(group) } },
    add: {
      particles: vi.fn().mockImplementation(() => {
        const e = makeEmitter();
        emitters.push(e);
        return e;
      }),
    },
    // Expose internals for test inspection
    _group: group,
    _sprites: sprites,
    _emitters: emitters,
  };

  return scene;
}

// ── Shared fixture ────────────────────────────────────────────────────────────
const GROUND_Y    = 500;
const POO_HALF_H  = 40;          // matches the private constant in ObstaclePool.ts
const EXPECTED_Y  = GROUND_Y - POO_HALF_H;
const STINK_OFFSET_Y = -30;      // matches STINK_OFFSET_Y in ObstaclePool.ts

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

  it('creates a stink particle emitter for each new sprite', () => {
    const scene = makeScene();
    const pool = new ObstaclePool(scene, GROUND_Y);
    pool.spawn(100);
    expect(scene.add.particles).toHaveBeenCalledOnce();
    // Emitter uses the stink_dot texture
    expect(scene.add.particles.mock.calls[0][2]).toBe('stink_dot');
  });

  it('creates emitter at the poo position with vertical offset', () => {
    const scene = makeScene();
    const pool = new ObstaclePool(scene, GROUND_Y);
    pool.spawn(100);
    // First two args: x, y
    expect(scene.add.particles.mock.calls[0][0]).toBe(100);
    expect(scene.add.particles.mock.calls[0][1]).toBe(EXPECTED_Y + STINK_OFFSET_Y);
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

  it('stops and hides the stink emitter on recycle', () => {
    const scene = makeScene();
    const pool = new ObstaclePool(scene, GROUND_Y);
    const sprite = pool.spawn(100);
    pool.recycle(sprite);
    expect(scene._emitters[0].stop).toHaveBeenCalledOnce();
    expect(scene._emitters[0].setVisible).toHaveBeenCalledWith(false);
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

  it('does not create a new emitter when re-spawning a recycled sprite', () => {
    const scene = makeScene();
    const pool = new ObstaclePool(scene, GROUND_Y);
    const sprite = pool.spawn(100);
    pool.recycle(sprite);
    pool.spawn(200);
    // Only one particles() call for the initial creation
    expect(scene.add.particles).toHaveBeenCalledOnce();
  });

  it('repositions, shows, and restarts the emitter when re-spawning', () => {
    const scene = makeScene();
    const pool = new ObstaclePool(scene, GROUND_Y);
    const sprite = pool.spawn(100);
    pool.recycle(sprite);
    pool.spawn(200);
    const emitter = scene._emitters[0];
    expect(emitter.setPosition).toHaveBeenCalledWith(200, EXPECTED_Y + STINK_OFFSET_Y);
    expect(emitter.setVisible).toHaveBeenCalledWith(true);
    expect(emitter.start).toHaveBeenCalledOnce();
  });
});

describe('ObstaclePool — syncEmitters', () => {
  it('updates active emitter positions to match their poo sprites', () => {
    const scene = makeScene();
    const pool = new ObstaclePool(scene, GROUND_Y);
    const sprite: any = pool.spawn(100);
    // Simulate the poo being repositioned by RaceScene.updateObstacles
    sprite.x = 400;
    sprite.y = EXPECTED_Y;
    pool.syncEmitters();
    const emitter = scene._emitters[0];
    expect(emitter.setPosition).toHaveBeenCalledWith(400, EXPECTED_Y + STINK_OFFSET_Y);
  });

  it('does not update emitters for recycled (inactive) poos', () => {
    const scene = makeScene();
    const pool = new ObstaclePool(scene, GROUND_Y);
    pool.spawn(100);
    pool.recycle(scene._sprites[0]);
    const emitter = scene._emitters[0];
    emitter.setPosition.mockClear();
    pool.syncEmitters();
    expect(emitter.setPosition).not.toHaveBeenCalled();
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
