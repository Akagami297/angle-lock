import { dist, peekOffset } from './angles';
import { selectMap, type GameMap } from './maps';
import { mulberry32, type Rng } from './rng';

/** All tuning knobs in one place so the booth feel can be adjusted quickly. */
export const TUNING = {
  callStart: 1.7, // seconds the player has to lock the called angle (first rep)...
  callEnd: 1.0, // ...shrinking to this by the end of the ramp
  peekStart: 0.95, // how long the enemy stays exposed (first rep)...
  peekEnd: 0.55, // ...shrinking to this
  rampReps: 20, // slower ramp so the first half of a booth round stays readable
  lockHold: 0.2, // seconds inside the lock zone to count as LOCKED
  lockZone: 0.9, // x hitR
  preAimZone: 0.8, // x hitR, checked the instant the peek starts
  cooldown: 0.22,
  earlyLockout: 0.6,
  gap: 0.38,
  allyDur: 0.55,
  allyChance: 0.2,
  allyFromRep: 5, // first few reps are a clean teaching stretch
  /** Full speed bonus at or under this reaction time (seconds). Zero at speedZero. */
  speedFull: 0.25,
  speedZero: 0.7,
  pts: { head: 100, speed: 100, preAim: 50, body: 40, miss: -25, early: -40, friendly: -150 },
  maxMult: 5,
  streakPerMult: 3,
} as const;

export type RepState = 'call' | 'peek' | 'gap';

export interface Rep {
  idx: number;
  angleIdx: number;
  t: number;
  state: RepState;
  callWindow: number;
  peekAt: number;
  peekDur: number;
  allyIdx: number | null;
  allyAt: number;
  allyShown: boolean;
  lockHold: number;
  locked: boolean;
  preAimed: boolean;
  gapT: number;
  result: 'hit' | 'timeout' | null;
  hitAt: { x: number; y: number } | null;
  markerAlpha: number;
}

export type GameEvent =
  | { type: 'call'; angle: number; idx: number }
  | { type: 'lock'; angle: number }
  | { type: 'ally'; angle: number }
  | { type: 'peek'; angle: number; preAimed: boolean }
  | { type: 'shot'; x: number; y: number }
  | { type: 'hit'; kind: 'head' | 'body'; x: number; y: number; points: number; rt: number; preAimed: boolean; mult: number; streak: number }
  | { type: 'miss'; x: number; y: number; delta: number }
  | { type: 'early'; x: number; y: number; delta: number }
  | { type: 'friendly'; x: number; y: number; delta: number }
  | { type: 'timeout'; angle: number }
  | { type: 'end' };

export interface Stats {
  shots: number;
  enemyPeeks: number;
  headshots: number;
  bodyHits: number;
  preAims: number;
  misses: number;
  early: number;
  friendly: number;
  timeouts: number;
  bestStreak: number;
  rts: number[];
}

export interface Summary {
  score: number;
  title: string;
  headshots: number;
  peeks: number;
  preAims: number;
  avgRtMs: number;
  bestStreak: number;
  friendly: number;
  early: number;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export const TITLES: { min: number; name: string; color: string }[] = [
  { min: 0, name: 'ROOKIE', color: '#8aa4c8' },
  { min: 3000, name: 'CONTENDER', color: '#5dd6ff' },
  { min: 10000, name: 'SHARPSHOOTER', color: '#5dffa6' },
  { min: 22000, name: 'ORACLE', color: '#ffd24a' },
  { min: 40000, name: 'LEGEND', color: '#ff6ad5' },
];

export function titleFor(score: number): { name: string; color: string } {
  let t = TITLES[0];
  for (const x of TITLES) if (score >= x.min) t = x;
  return t;
}

export class Round {
  readonly duration: number;
  readonly map: GameMap;
  time = 0;
  score = 0;
  streak = 0;
  over = false;
  stats: Stats = {
    shots: 0, enemyPeeks: 0, headshots: 0, bodyHits: 0, preAims: 0,
    misses: 0, early: 0, friendly: 0, timeouts: 0, bestStreak: 0, rts: [],
  };
  rep: Rep;
  private rng: Rng;
  private cooldown = 0;
  private repCount = 0;
  private recent: number[] = [];
  private pending: GameEvent[] = [];

  constructor(opts: { duration: number; seed: number; map?: GameMap }) {
    this.duration = opts.duration;
    this.map = opts.map ?? selectMap(opts.seed);
    this.rng = mulberry32(opts.seed);
    this.rep = this.newRep();
  }

  get mult(): number {
    return Math.min(TUNING.maxMult, 1 + Math.floor(this.streak / TUNING.streakPerMult));
  }
  get timeLeft(): number {
    return Math.max(0, this.duration - this.time);
  }

  private newRep(): Rep {
    const idx = this.repCount++;
    const choices = this.map.angles.map((_, i) => i).filter((i) => !this.recent.includes(i));
    const angleIdx = choices[Math.floor(this.rng() * choices.length)];
    this.recent.push(angleIdx);
    if (this.recent.length > 2) this.recent.shift();

    const k = Math.min(1, idx / TUNING.rampReps);
    const callWindow = lerp(TUNING.callStart, TUNING.callEnd, k);
    const peekAt = callWindow + 0.1 + this.rng() * 0.4;
    const peekDur = lerp(TUNING.peekStart, TUNING.peekEnd, k);
    let allyIdx: number | null = null;
    let allyAt = 0;
    if (idx >= TUNING.allyFromRep && this.rng() < TUNING.allyChance) {
      const others = this.map.angles.map((_, i) => i).filter((i) => i !== angleIdx);
      allyIdx = others[Math.floor(this.rng() * others.length)];
      allyAt = 0.15 + this.rng() * Math.max(0.01, peekAt - TUNING.allyDur - 0.35);
    }
    const markerAlpha = idx < 4 ? 1 : lerp(0.8, 0.12, clamp((idx - 4) / 10, 0, 1));
    const rep: Rep = {
      idx, angleIdx, t: 0, state: 'call', callWindow, peekAt, peekDur, allyIdx, allyAt,
      allyShown: false, lockHold: 0, locked: false, preAimed: false, gapT: 0,
      result: null, hitAt: null, markerAlpha,
    };
    this.pending.push({ type: 'call', angle: angleIdx, idx });
    return rep;
  }

  /** Is the decoy ally currently visible? */
  allyVisible(): boolean {
    const r = this.rep;
    return r.allyIdx !== null && r.state === 'call' && r.t >= r.allyAt && r.t <= r.allyAt + TUNING.allyDur;
  }

  update(dt: number, p: { x: number; y: number }): GameEvent[] {
    const ev = this.pending;
    this.pending = [];
    if (this.over) return ev;
    this.time += dt;
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (this.time >= this.duration) {
      this.time = this.duration;
      this.over = true;
      ev.push({ type: 'end' });
      return ev;
    }
    const r = this.rep;
    const a = this.map.angles[r.angleIdx];
    if (r.state === 'call') {
      r.t += dt;
      const d = dist(p.x, p.y, a.head.x, a.head.y);
      if (d <= a.hitR * TUNING.lockZone) r.lockHold += dt;
      else r.lockHold = 0;
      const nowLocked = r.lockHold >= TUNING.lockHold;
      if (nowLocked && !r.locked) ev.push({ type: 'lock', angle: r.angleIdx });
      r.locked = nowLocked;
      if (r.allyIdx !== null && !r.allyShown && r.t >= r.allyAt) {
        r.allyShown = true;
        ev.push({ type: 'ally', angle: r.allyIdx });
      }
      if (r.t >= r.peekAt) {
        r.state = 'peek';
        r.preAimed = d <= a.hitR * TUNING.preAimZone;
        this.stats.enemyPeeks++;
        if (r.preAimed) this.stats.preAims++;
        ev.push({ type: 'peek', angle: r.angleIdx, preAimed: r.preAimed });
      }
    } else if (r.state === 'peek') {
      r.t += dt;
      if (r.t >= r.peekAt + r.peekDur) {
        r.state = 'gap';
        r.gapT = TUNING.gap;
        r.result = 'timeout';
        this.stats.timeouts++;
        this.streak = 0;
        ev.push({ type: 'timeout', angle: r.angleIdx });
      }
    } else {
      r.gapT -= dt;
      if (r.gapT <= 0) this.rep = this.newRep();
    }
    ev.push(...this.pending);
    this.pending = [];
    return ev;
  }

  private add(delta: number) {
    this.score = Math.max(0, this.score + delta);
  }

  /** Fire at pointer position `p`. Returns events (empty while on cooldown). */
  fire(p: { x: number; y: number }): GameEvent[] {
    if (this.over || this.cooldown > 0) return [];
    this.cooldown = TUNING.cooldown;
    this.stats.shots++;
    const ev: GameEvent[] = [{ type: 'shot', x: p.x, y: p.y }];
    const r = this.rep;
    const a = this.map.angles[r.angleIdx];
    const T = TUNING.pts;

    if (r.state === 'call') {
      if (this.allyVisible()) {
        const ally = this.map.angles[r.allyIdx!];
        const hx = ally.head.x;
        const hy = ally.head.y;
        const onHead = dist(p.x, p.y, hx, hy) <= ally.hitR;
        const onBody = Math.abs(p.x - hx) <= ally.bodyW / 2 && p.y > hy && p.y <= ally.head.y + ally.bodyH;
        if (onHead || onBody) {
          this.add(T.friendly);
          this.streak = 0;
          this.stats.friendly++;
          r.allyIdx = null;
          ev.push({ type: 'friendly', x: p.x, y: p.y, delta: T.friendly });
          return ev;
        }
      }
      this.add(T.early);
      this.streak = 0;
      this.stats.early++;
      this.cooldown = TUNING.earlyLockout;
      ev.push({ type: 'early', x: p.x, y: p.y, delta: T.early });
      return ev;
    }

    if (r.state === 'peek') {
      const rt = r.t - r.peekAt;
      const hx = a.head.x + peekOffset(a, rt);
      const hy = a.head.y;
      if (dist(p.x, p.y, hx, hy) <= a.hitR) {
        const speed = Math.round(T.speed * clamp(1 - (rt - TUNING.speedFull) / (TUNING.speedZero - TUNING.speedFull), 0, 1));
        const mult = this.mult;
        const points = (T.head + speed + (r.preAimed ? T.preAim : 0)) * mult;
        this.add(points);
        this.streak++;
        this.stats.headshots++;
        this.stats.rts.push(rt);
        this.stats.bestStreak = Math.max(this.stats.bestStreak, this.streak);
        this.finishRep(r, hx, hy);
        ev.push({ type: 'hit', kind: 'head', x: hx, y: hy, points, rt, preAimed: r.preAimed, mult, streak: this.streak });
        return ev;
      }
      const onBody = Math.abs(p.x - hx) <= a.bodyW / 2 && p.y > hy && p.y <= a.head.y + a.bodyH;
      if (onBody) {
        this.add(T.body);
        this.streak = 0;
        this.stats.bodyHits++;
        this.stats.rts.push(rt);
        this.finishRep(r, hx, hy);
        ev.push({ type: 'hit', kind: 'body', x: hx, y: hy, points: T.body, rt, preAimed: false, mult: 1, streak: 0 });
        return ev;
      }
      this.add(T.miss);
      this.streak = 0;
      this.stats.misses++;
      ev.push({ type: 'miss', x: p.x, y: p.y, delta: T.miss });
      return ev;
    }
    return ev; // wasted shot during the gap: harmless
  }

  private finishRep(r: Rep, x: number, y: number) {
    r.state = 'gap';
    r.gapT = TUNING.gap;
    r.result = 'hit';
    r.hitAt = { x, y };
  }

  summary(): Summary {
    const s = this.stats;
    const hits = s.rts.length;
    const avg = hits ? s.rts.reduce((a, b) => a + b, 0) / hits : 0;
    return {
      score: this.score,
      title: titleFor(this.score).name,
      headshots: s.headshots,
      peeks: s.enemyPeeks,
      preAims: s.preAims,
      avgRtMs: Math.round(avg * 1000),
      bestStreak: s.bestStreak,
      friendly: s.friendly,
      early: s.early,
    };
  }
}
