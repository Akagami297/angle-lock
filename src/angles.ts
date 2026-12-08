/** Logical canvas size. Everything is authored in this space and scaled to the screen. */
export const W = 1600;
export const H = 900;

export type Shape = 'arch' | 'slot' | 'slit' | 'round' | 'gate';

export interface Angle {
  id: string;
  /** Callout shown to the player. Original names, no game-specific terms. */
  label: string;
  shape: Shape;
  color: string;
  /** Bounding box of the opening a figure peeks out of. */
  open: { x: number; y: number; w: number; h: number };
  /** Head-height spot the player must pre-aim at. */
  head: { x: number; y: number };
  headR: number;
  /** Radius that counts as a headshot (a little larger than the drawn head). */
  hitR: number;
  bodyW: number;
  bodyH: number;
  /** Side the figure slides in from. */
  peekFrom: -1 | 1;
  sign: { x: number; y: number };
}

/** "Halcyon Yard": an original five-angle courtyard. */
export const YARD_ANGLES: Angle[] = [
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
];

/** "Night Quay": an original waterfront warehouse and pier. */
export const QUAY_ANGLES: Angle[] = [
  {
    id: 'lamp', label: 'LAMP', shape: 'round', color: '#ffd24a',
    open: { x: 135, y: 415, w: 170, h: 170 }, head: { x: 220, y: 500 },
    headR: 26, hitR: 40, bodyW: 90, bodyH: 110, peekFrom: -1, sign: { x: 220, y: 385 },
  },
  {
    id: 'cratewalk', label: 'CRATEWALK', shape: 'slot', color: '#5dffa6',
    open: { x: 380, y: 555, w: 240, h: 130 }, head: { x: 500, y: 620 },
    headR: 26, hitR: 38, bodyW: 100, bodyH: 100, peekFrom: -1, sign: { x: 500, y: 525 },
  },
  {
    id: 'hoist', label: 'HOIST', shape: 'slit', color: '#b78bff',
    open: { x: 765, y: 270, w: 70, h: 300 }, head: { x: 800, y: 340 },
    headR: 17, hitR: 30, bodyW: 60, bodyH: 170, peekFrom: 1, sign: { x: 800, y: 236 },
  },
  {
    id: 'gangway', label: 'GANGWAY', shape: 'arch', color: '#2ee6ff',
    open: { x: 1020, y: 342, w: 200, h: 320 }, head: { x: 1120, y: 480 },
    headR: 32, hitR: 46, bodyW: 120, bodyH: 190, peekFrom: 1, sign: { x: 1120, y: 308 },
  },
  {
    id: 'stern', label: 'STERN', shape: 'gate', color: '#ff8a4a',
    open: { x: 1315, y: 420, w: 210, h: 230 }, head: { x: 1420, y: 510 },
    headR: 30, hitR: 44, bodyW: 110, bodyH: 150, peekFrom: -1, sign: { x: 1420, y: 386 },
  },
];

export const PEEK_SLIDE = 0.14;

/** Horizontal offset of a figure that started peeking `elapsed` seconds ago. */
export function peekOffset(a: Angle, elapsed: number): number {
  const p = Math.min(1, Math.max(0, elapsed / PEEK_SLIDE));
  const e = 1 - Math.pow(1 - p, 3);
  return a.peekFrom * (1 - e) * a.bodyW * 0.9;
}

export function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(ax - bx, ay - by);
}
