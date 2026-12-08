import { afterEach, describe, expect, it, vi } from 'vitest';
import { H, W } from '../src/angles';
import { parseMapPin } from '../src/config';
import { Round } from '../src/engine';
import { MAPS, selectMap } from '../src/maps';

describe('maps', () => {
  it('keeps the original yard geometry, shapes and colours', () => {
    expect(MAPS.yard.id).toBe('yard');
    expect(MAPS.yard.name).toBe('Halcyon Yard');
    expect(MAPS.yard.angles).toEqual([
      {
        id: 'arch', label: 'ARCH', shape: 'arch', color: '#2ee6ff',
        open: { x: 140, y: 330, w: 190, h: 330 }, head: { x: 235, y: 468 },
        headR: 32, hitR: 46, bodyW: 120, bodyH: 190, peekFrom: 1, sign: { x: 235, y: 296 },
      },
      {
        id: 'crate', label: 'CRATE', shape: 'slot', color: '#ffd24a',
        open: { x: 395, y: 500, w: 230, h: 150 }, head: { x: 510, y: 556 },
        headR: 26, hitR: 38, bodyW: 100, bodyH: 100, peekFrom: -1, sign: { x: 510, y: 470 },
      },
      {
        id: 'spire', label: 'SPIRE', shape: 'slit', color: '#b78bff',
        open: { x: 762, y: 290, w: 76, h: 290 }, head: { x: 800, y: 360 },
        headR: 17, hitR: 30, bodyW: 60, bodyH: 170, peekFrom: 1, sign: { x: 800, y: 256 },
      },
      {
        id: 'pipe', label: 'PIPE', shape: 'round', color: '#5dffa6',
        open: { x: 1044, y: 434, w: 172, h: 172 }, head: { x: 1130, y: 498 },
        headR: 26, hitR: 40, bodyW: 90, bodyH: 110, peekFrom: -1, sign: { x: 1130, y: 406 },
      },
      {
        id: 'dock', label: 'DOCK', shape: 'gate', color: '#ff8a4a',
        open: { x: 1320, y: 410, w: 220, h: 240 }, head: { x: 1430, y: 500 },
        headR: 30, hitR: 44, bodyW: 110, bodyH: 150, peekFrom: -1, sign: { x: 1430, y: 376 },
      },
    ]);
  });

  it('uses the planned quay geometry, shapes and colours', () => {
    expect(MAPS.quay.id).toBe('quay');
    expect(MAPS.quay.name).toBe('Night Quay');
    expect(MAPS.quay.angles.map(({ id, label, shape, color, open, head }) => ({ id, label, shape, color, open, head }))).toEqual([
      { id: 'lamp', label: 'LAMP', shape: 'round', color: '#ffd24a', open: { x: 135, y: 415, w: 170, h: 170 }, head: { x: 220, y: 500 } },
      { id: 'cratewalk', label: 'CRATEWALK', shape: 'slot', color: '#5dffa6', open: { x: 380, y: 555, w: 240, h: 130 }, head: { x: 500, y: 620 } },
      { id: 'hoist', label: 'HOIST', shape: 'slit', color: '#b78bff', open: { x: 765, y: 270, w: 70, h: 300 }, head: { x: 800, y: 340 } },
      { id: 'gangway', label: 'GANGWAY', shape: 'arch', color: '#2ee6ff', open: { x: 1020, y: 342, w: 200, h: 320 }, head: { x: 1120, y: 480 } },
      { id: 'stern', label: 'STERN', shape: 'gate', color: '#ff8a4a', open: { x: 1315, y: 420, w: 210, h: 230 }, head: { x: 1420, y: 510 } },
    ]);
  });

  it('has five unique, playable original angles per map', () => {
    const ids: string[] = [];
    const labels: string[] = [];
    for (const map of [MAPS.yard, MAPS.quay]) {
      expect(map.angles).toHaveLength(5);
      for (const a of map.angles) {
        ids.push(a.id);
        labels.push(a.label);
        expect(a.open.x).toBeGreaterThanOrEqual(0);
        expect(a.open.y).toBeGreaterThanOrEqual(0);
        expect(a.open.x + a.open.w).toBeLessThanOrEqual(W);
        expect(a.open.y + a.open.h).toBeLessThanOrEqual(H);
        expect(a.head.x).toBeGreaterThanOrEqual(a.open.x);
        expect(a.head.x).toBeLessThanOrEqual(a.open.x + a.open.w);
        expect(a.head.y).toBeGreaterThanOrEqual(a.open.y);
        expect(a.head.y).toBeLessThanOrEqual(a.open.y + a.open.h);
        expect(a.headR).toBeGreaterThan(0);
        expect(a.hitR).toBeGreaterThanOrEqual(a.headR);
        expect(a.bodyW).toBeGreaterThan(0);
        expect(a.bodyH).toBeGreaterThan(0);
        expect([-1, 1]).toContain(a.peekFrom);
      }
    }
    expect(new Set(ids).size).toBe(10);
    expect(new Set(labels).size).toBe(10);
  });

  it('selects by seed parity unless a map is pinned', () => {
    for (const seed of [0, 1, 2, 3, 42, 99, -1, -2, 2147483647]) {
      const expected = seed & 1 ? MAPS.quay : MAPS.yard;
      expect(selectMap(seed, null)).toBe(expected);
      expect(selectMap(seed, null)).toBe(selectMap(seed, null));
      expect(selectMap(seed, 'yard')).toBe(MAPS.yard);
      expect(selectMap(seed, 'quay')).toBe(MAPS.quay);
      expect(new Round({ duration: 30, seed }).map).toBe(expected);
      expect(new Round({ duration: 30, seed, map: MAPS.yard }).map).toBe(MAPS.yard);
      expect(new Round({ duration: 30, seed, map: MAPS.quay }).map).toBe(MAPS.quay);
    }
  });
});

describe('map URL option', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it.each([
    [null, null], ['', null], ['yard', 'yard'], ['quay', 'quay'],
    ['random', null], ['unknown', null], ['yard,quay', null],
  ])('parses %s as %s', (value, expected) => {
    expect(parseMapPin(value)).toBe(expected);
  });

  it.each([
    ['', null], ['?map=yard', 'yard'], ['?map=quay', 'quay'],
    ['?map=', null], ['?map=unknown', null], ['?map=yard%2Cquay', null],
  ])('reads %s into CFG.map', async (search, expected) => {
    vi.stubGlobal('location', new URL(`https://example.test/${search}`));
    vi.resetModules();
    const { CFG } = await import('../src/config');
    expect(CFG.map).toBe(expected);
  });
});