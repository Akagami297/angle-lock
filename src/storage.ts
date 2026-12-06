/**
 * Local-first score store. Everything works offline:
 *  - scores live in localStorage
 *  - other windows (the second-screen board) are told via BroadcastChannel, the `storage`
 *    event, and a slow poll as a last resort. No network is ever used.
 */
export interface ScoreEntry {
  name: string;
  score: number;
  ts: number;
  title: string;
  headshots: number;
  peeks: number;
  avgRtMs: number;
  bestStreak: number;
}

export interface LiveState {
  mode: 'idle' | 'countdown' | 'play' | 'results';
  score: number;
  timeLeft: number;
  streak: number;
  mult: number;
  ts: number;
}

const SCORES_KEY = 'anglelock.v1.scores';
const LIVE_KEY = 'anglelock.v1.live';
const CHANNEL = 'anglelock.v1';
const MAX_KEPT = 1000;

type Msg = { type: 'scores' } | { type: 'live'; live: LiveState };

export class Store {
  private mem: ScoreEntry[] = [];
  private chan: BroadcastChannel | null = null;
  private scoreListeners = new Set<() => void>();
  private liveListeners = new Set<(l: LiveState) => void>();
  private lastLiveWrite = 0;

  constructor() {
    try {
      this.chan = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL) : null;
      this.chan?.addEventListener('message', (e: MessageEvent<Msg>) => {
        if (e.data?.type === 'scores') this.scoreListeners.forEach((f) => f());
        if (e.data?.type === 'live') { const l = e.data.live; this.liveListeners.forEach((f) => f(l)); }
      });
    } catch { /* offline kiosks without BroadcastChannel still get storage events */ }
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (e) => {
        if (e.key === SCORES_KEY) this.scoreListeners.forEach((f) => f());
        if (e.key === LIVE_KEY && e.newValue) {
          try { const l = JSON.parse(e.newValue) as LiveState; this.liveListeners.forEach((f) => f(l)); } catch { /* ignore */ }
        }
      });
    }
  }

  getAll(): ScoreEntry[] {
    try {
      const raw = localStorage.getItem(SCORES_KEY);
      if (!raw) return [...this.mem];
      const arr = JSON.parse(raw) as ScoreEntry[];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [...this.mem];
    }
  }

  private write(list: ScoreEntry[]) {
    this.mem = list;
    try { localStorage.setItem(SCORES_KEY, JSON.stringify(list)); } catch { /* private mode: memory only */ }
  }

  add(e: ScoreEntry) {
    const list = this.getAll();
    list.push(e);
    list.sort((a, b) => b.score - a.score || a.ts - b.ts);
    this.write(list.slice(0, MAX_KEPT));
    this.chan?.postMessage({ type: 'scores' } satisfies Msg);
    this.scoreListeners.forEach((f) => f());
  }

  clear() {
    this.write([]);
    this.chan?.postMessage({ type: 'scores' } satisfies Msg);
    this.scoreListeners.forEach((f) => f());
  }

  static startOfToday(now = Date.now()): number {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }

  top(n: number, scope: 'today' | 'all'): ScoreEntry[] {
    let list = this.getAll();
    if (scope === 'today') {
      const t0 = Store.startOfToday();
      list = list.filter((e) => e.ts >= t0);
    }
    return list.sort((a, b) => b.score - a.score || a.ts - b.ts).slice(0, n);
  }

  /** 1-based rank a score would take among today's scores (ties rank below earlier scores). */
  rankToday(score: number): number {
    const t0 = Store.startOfToday();
    return this.getAll().filter((e) => e.ts >= t0 && e.score >= score).length + 1;
  }

  publishLive(l: LiveState, force = false) {
    const now = performance.now();
    if (!force && now - this.lastLiveWrite < 200) return;
    this.lastLiveWrite = now;
    this.chan?.postMessage({ type: 'live', live: l } satisfies Msg);
    try { localStorage.setItem(LIVE_KEY, JSON.stringify(l)); } catch { /* ignore */ }
  }

  getLive(): LiveState | null {
    try {
      const raw = localStorage.getItem(LIVE_KEY);
      return raw ? (JSON.parse(raw) as LiveState) : null;
    } catch { return null; }
  }

  onScores(f: () => void) { this.scoreListeners.add(f); return () => this.scoreListeners.delete(f); }
  onLive(f: (l: LiveState) => void) { this.liveListeners.add(f); return () => this.liveListeners.delete(f); }
}
