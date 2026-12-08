import { describe, expect, it } from 'vitest';
import { Round, titleFor, TUNING, type Summary } from '../src/engine';
import { MAPS, type GameMap } from '../src/maps';
import { mulberry32 } from '../src/rng';

export interface Profile {
  name: string;
  /** Seconds to travel onto the called head during the call window. */
  aimTime: number;
  /** Mean reaction after the peek starts. */
  rt: number;
  /** Chance to fire into empty space on a peek (resets streak). */
  miss: number;
  /** Chance to freeze and let the peek time out. */
  timeout: number;
  /** Chance of one early click during the call window of a rep. */
  early: number;
  /** Aim error as a fraction of hitR (0 = dead-on). */
  jitter: number;
}

/** Drive a 90s round with a noisy, human-like player. Deterministic per seed. */
export function playHuman(profile: Profile, seed: number, duration = 90, map?: GameMap): { r: Round; summary: Summary } {
  const rng = mulberry32(seed * 10007 + profile.name.length * 13);
  const r = new Round({ duration, seed, map });
  const p = { x: 800, y: 450 };
  const dt = 1 / 120;
  let earlyDone = false;
  let peekShot = false;
  let thisRt = profile.rt;
  let thisMiss = false;
  let thisTimeout = false;
  let thisEarly = false;
  let lastIdx = -1;
  let guard = 0;
  while (!r.over && guard++ < 200000) {
    const a = r.map.angles[r.rep.angleIdx];
    if (r.rep.idx !== lastIdx) {
      lastIdx = r.rep.idx;
      earlyDone = false;
      peekShot = false;
      thisRt = profile.rt * (0.85 + rng() * 0.3);
      thisMiss = rng() < profile.miss;
      thisTimeout = rng() < profile.timeout;
      thisEarly = rng() < profile.early;
    }
    if (r.rep.state === 'call') {
      const t = r.rep.t;
      const k = Math.min(1, t / Math.max(0.05, profile.aimTime));
      p.x = 800 + (a.head.x - 800) * k;
      p.y = 450 + (a.head.y - 450) * k;
      r.update(dt, p);
      if (thisEarly && !earlyDone && t > 0.25 && t < r.rep.peekAt - 0.15) {
        r.fire({ x: p.x + 80, y: p.y + 80 });
        earlyDone = true;
      }
    } else if (r.rep.state === 'peek') {
      const rt = r.rep.t - r.rep.peekAt;
      const hx = a.head.x;
      const hy = a.head.y;
      p.x = hx;
      p.y = hy;
      r.update(dt, p);
      if (!peekShot && !thisTimeout && rt >= thisRt) {
        peekShot = true;
        if (thisMiss) r.fire({ x: 40, y: 40 });
        else {
          const j = profile.jitter * a.hitR * (rng() * 2 - 1);
          r.fire({ x: hx + j, y: hy + j * 0.5 });
        }
      }
    } else {
      r.update(dt, p);
    }
  }
  return { r, summary: r.summary() };
}

const casual: Profile = { name: 'casual', aimTime: 0.7, rt: 0.48, miss: 0.22, timeout: 0.18, early: 0.1, jitter: 0.5 };
const average: Profile = { name: 'average', aimTime: 0.4, rt: 0.34, miss: 0.1, timeout: 0.07, early: 0.04, jitter: 0.25 };
const skilled: Profile = { name: 'skilled', aimTime: 0.22, rt: 0.24, miss: 0.04, timeout: 0.02, early: 0.02, jitter: 0.1 };
const pro: Profile = { name: 'pro', aimTime: 0.16, rt: 0.18, miss: 0.01, timeout: 0, early: 0, jitter: 0.04 };

function median(xs: number[]): number {
  const a = [...xs].sort((x, y) => x - y);
  return a[Math.floor(a.length / 2)];
}

describe('human-like playtest (90s, 7 seeds each)', () => {
  const seeds = [1, 2, 3, 7, 11, 19, 42];

  function run(p: Profile, map: GameMap) {
    return seeds.map((s) => playHuman(p, s, 90, map).summary);
  }

  it.each(Object.values(MAPS))('prints a score band table and lands in the intended ranks on $name', (map) => {
    const rows = [
      ['casual', casual],
      ['average', average],
      ['skilled', skilled],
      ['pro', pro],
    ] as const;
    const bands: Record<string, { scores: number[]; titles: string[] }> = {};
    for (const [label, p] of rows) {
      const sums = run(p, map);
      bands[label] = { scores: sums.map((s) => s.score), titles: sums.map((s) => s.title) };
      const sc = bands[label].scores;
      // eslint-disable-next-line no-console
      console.log(
        `${map.id} ${label.padEnd(8)}  min=${Math.min(...sc)}  med=${median(sc)}  max=${Math.max(...sc)}  titles=${bands[label].titles.join(',')}`,
      );
    }

    const cMed = median(bands.casual.scores);
    const aMed = median(bands.average.scores);
    const sMed = median(bands.skilled.scores);
    const pMed = median(bands.pro.scores);
    // Casual booth visitor: Rookie or Contender, not a wall of failure at 0 and not Sharpshooter.
    expect(cMed).toBeGreaterThan(400);
    expect(cMed).toBeLessThan(10000);
    // Average regular: Contender or Sharpshooter.
    expect(aMed).toBeGreaterThan(2500);
    expect(aMed).toBeLessThan(22000);
    // Skilled player: Sharpshooter or Oracle, above average.
    expect(sMed).toBeGreaterThan(aMed);
    expect(sMed).toBeGreaterThan(10000);
    // A very sharp player can see Legend, or at least Oracle, and always beats skilled.
    expect(pMed).toBeGreaterThan(sMed);
    expect(pMed).toBeGreaterThan(22000);
    // Rank labels still climb.
    expect(titleFor(0).name).toBe('ROOKIE');
    expect(titleFor(TUNING.pts.head).name).toBe('ROOKIE');
  });
});
