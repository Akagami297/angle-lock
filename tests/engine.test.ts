import { describe, expect, it } from 'vitest';
import { peekOffset } from '../src/angles';
import { Round, TUNING, titleFor, type GameEvent } from '../src/engine';
import { MAPS, type GameMap } from '../src/maps';

const head = (r: Round) => r.map.angles[r.rep.angleIdx].head;

/** Drive a round with a perfect bot: pre-aim, wait for the peek, shoot after `rt` seconds. */
function playPerfect(seed: number, duration = 30, rt = 0.2, map?: GameMap) {
  const r = new Round({ duration, seed, map });
  const events: GameEvent[] = [];
  const p = { x: 800, y: 450 };
  let guard = 0;
  while (!r.over && guard++ < 100000) {
    const h = head(r);
    p.x = h.x;
    p.y = h.y;
    events.push(...r.update(1 / 120, p));
    if (r.rep.state === 'peek' && r.rep.t - r.rep.peekAt >= rt && !r.over) events.push(...r.fire(p));
  }
  return { r, events };
}

describe('engine', () => {
  it('perfect pre-aim bot scores headshots with streak multiplier', () => {
    const { r, events } = playPerfect(7);
    expect(r.over).toBe(true);
    expect(r.stats.headshots).toBeGreaterThan(8);
    expect(r.stats.misses).toBe(0);
    expect(r.stats.early).toBe(0);
    expect(r.stats.preAims).toBe(r.stats.enemyPeeks);
    expect(r.stats.bestStreak).toBeGreaterThan(8);
    expect(r.score).toBeGreaterThan(3000);
    expect(events.filter((e) => e.type === 'hit').length).toBe(r.stats.headshots);
  });

  it('perfect pre-aim bot scores headshots on a pinned quay round', () => {
    const { r, events } = playPerfect(42, 30, 0.2, MAPS.quay);
    expect(r.map).toBe(MAPS.quay);
    expect(r.over).toBe(true);
    expect(r.stats.headshots).toBeGreaterThan(8);
    expect(r.stats.misses).toBe(0);
    expect(r.stats.early).toBe(0);
    expect(r.stats.preAims).toBe(r.stats.enemyPeeks);
    expect(r.stats.bestStreak).toBeGreaterThan(8);
    expect(r.score).toBeGreaterThan(3000);
    expect(events.filter((e) => e.type === 'hit').length).toBe(r.stats.headshots);
  });

  it('is deterministic for a seed', () => {
    const a = playPerfect(42);
    const b = playPerfect(42);
    const c = playPerfect(99);
    expect(a.r.score).toBe(b.r.score);
    expect(a.r.stats.headshots).toBe(b.r.stats.headshots);
    expect(a.r.stats.rts).toEqual(b.r.stats.rts);
    // Different seeds produce a different call sequence (scores can still tie).
    expect(a.events.filter((e) => e.type === 'call').map((e) => e.type === 'call' ? e.angle : -1))
      .not.toEqual(c.events.filter((e) => e.type === 'call').map((e) => e.type === 'call' ? e.angle : -1));
  });

  it.each(Object.values(MAPS))('is deterministic for a seed on $name', (map) => {
    const a = playPerfect(42, 30, 0.2, map);
    const b = playPerfect(42, 30, 0.2, map);
    expect(a.r.map).toBe(map);
    expect(a.r.score).toBe(b.r.score);
    expect(a.r.stats).toEqual(b.r.stats);
    expect(a.events).toEqual(b.events);
  });

  it('never calls the same angle twice in a row', () => {
    const r = new Round({ duration: 60, seed: 3 });
    const seen: number[] = [r.rep.angleIdx];
    const p = { x: 0, y: 0 };
    for (let i = 0; i < 20000; i++) {
      r.update(1 / 60, p);
      if (seen[seen.length - 1] !== r.rep.angleIdx) seen.push(r.rep.angleIdx);
    }
    expect(seen.length).toBeGreaterThan(5);
    for (let i = 1; i < seen.length; i++) expect(seen[i]).not.toBe(seen[i - 1]);
  });

  it('penalises shooting before the peek and locks out briefly', () => {
    const r = new Round({ duration: 30, seed: 1 });
    r.update(0.1, { x: 0, y: 0 });
    const ev = r.fire({ x: 5, y: 5 });
    expect(ev.some((e) => e.type === 'early')).toBe(true);
    expect(r.stats.early).toBe(1);
    expect(r.fire({ x: 5, y: 5 })).toEqual([]); // locked out
  });

  it('scores speed + pre-aim, and misses reset the streak', () => {
    const r = new Round({ duration: 30, seed: 5 });
    const h = head(r);
    while (r.rep.state !== 'peek') r.update(1 / 120, h);
    expect(r.rep.preAimed).toBe(true);
    const base = TUNING.pts.head + TUNING.pts.preAim;
    // fire right after the slide-in (rt ~0.15s => full speed bonus)
    while (r.rep.t - r.rep.peekAt < 0.15) r.update(1 / 120, h);
    const ev = r.fire(h);
    const hit = ev.find((e) => e.type === 'hit');
    expect(hit && hit.type === 'hit' ? hit.points : 0).toBeGreaterThanOrEqual(base + TUNING.pts.speed - 5);
    expect(hit && hit.type === 'hit' ? hit.points : 0).toBeLessThanOrEqual(base + TUNING.pts.speed);
    expect(r.streak).toBe(1);

    // Next rep: miss on purpose
    while (r.rep.state !== 'peek') r.update(1 / 120, { x: 0, y: 0 });
    const m = r.fire({ x: 0, y: 0 });
    expect(m.some((e) => e.type === 'miss')).toBe(true);
    expect(r.streak).toBe(0);
  });

  it('times out an unanswered peek', () => {
    const r = new Round({ duration: 30, seed: 9 });
    const evs: GameEvent[] = [];
    for (let i = 0; i < 600; i++) evs.push(...r.update(1 / 60, { x: 0, y: 0 }));
    expect(evs.some((e) => e.type === 'timeout')).toBe(true);
    expect(r.stats.timeouts).toBeGreaterThan(0);
  });

  it.each(Object.values(MAPS))('shooting the decoy ally on $name costs points and breaks the streak', (map) => {
    // find a seed whose early reps include an ally
    for (let seed = 1; seed < 200; seed++) {
      const r = new Round({ duration: 120, seed, map });
      r.score = 1000;
      r.streak = 6;
      let found = false;
      for (let i = 0; i < 60 * 40 && !found; i++) {
        r.update(1 / 60, { x: 0, y: 0 });
        if (r.allyVisible()) {
          const ally = r.map.angles[r.rep.allyIdx!];
          const ev = r.fire({ x: ally.head.x, y: ally.head.y });
          expect(ev.some((e) => e.type === 'friendly')).toBe(true);
          expect(r.score).toBe(1000 + TUNING.pts.friendly);
          expect(r.streak).toBe(0);
          found = true;
        }
      }
      if (found) return;
    }
    throw new Error('no ally rep found');
  });

  it('peek slide-in ends exactly on the head spot', () => {
    for (const map of Object.values(MAPS)) {
      for (const a of map.angles) {
        expect(peekOffset(a, 0)).not.toBe(0);
        expect(Math.abs(peekOffset(a, 1))).toBe(0);
      }
    }
  });

  it('titles climb with score', () => {
    expect(titleFor(0).name).toBe('ROOKIE');
    expect(titleFor(3000).name).toBe('CONTENDER');
    expect(titleFor(12000).name).toBe('SHARPSHOOTER');
    expect(titleFor(25000).name).toBe('ORACLE');
    expect(titleFor(40000).name).toBe('LEGEND');
    expect(titleFor(99999).name).toBe('LEGEND');
  });
});
