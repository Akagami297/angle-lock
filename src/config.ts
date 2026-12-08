import type { MapId } from './maps';

const q = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
const num = (k: string, d: number) => {
  const v = q.get(k);
  const n = v === null ? NaN : Number(v);
  return Number.isFinite(n) ? n : d;
};

export function parseMapPin(value: string | null): MapId | null {
  return value === 'yard' || value === 'quay' ? value : null;
}

/**
 * Runtime options. Defaults are the booth settings; URL params exist so staff can tune
 * the cabinet and so the e2e test can run a short round, e.g. /?round=20&seed=7
 */
export const CFG = {
  roundSeconds: num('round', 90),
  countdownSeconds: num('countdown', 3),
  /** Walk-away: no input during a round for this long -> back to attract. */
  idlePlay: num('idle', 20),
  /** Nobody entered a tag on the results screen -> auto-save as "---" if it ranks, then attract. */
  idleResults: num('resultIdle', 25),
  idleBoard: num('boardIdle', 12),
  seed: q.has('seed') ? num('seed', 1) : null,
  map: parseMapPin(q.get('map')),
  voiceOff: q.get('voice') === '0',
  debug: q.has('debug'),
  /** Request fullscreen on the first "play" gesture. Off by default so dev/e2e aren't disrupted. */
  kiosk: q.has('kiosk'),
};
