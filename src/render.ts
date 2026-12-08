import { H, PEEK_SLIDE, W, peekOffset, type Angle } from './angles';
import { TUNING, type Round } from './engine';
import type { Fx } from './fx';
import type { GameMap } from './maps';
import { mulberry32 } from './rng';

export const FONT = "'Rajdhani', 'Segoe UI', system-ui, sans-serif";

type Ctx = CanvasRenderingContext2D;

export interface TextOpts {
  size?: number; weight?: number | string; color?: string; align?: CanvasTextAlign; baseline?: CanvasTextBaseline;
  glow?: string; glowBlur?: number; spacing?: number; alpha?: number; stroke?: string; strokeW?: number;
}

export function text(c: Ctx, s: string, x: number, y: number, o: TextOpts = {}) {
  c.save();
  c.font = `${o.weight ?? 700} ${o.size ?? 32}px ${FONT}`;
  c.textAlign = o.align ?? 'left';
  c.textBaseline = o.baseline ?? 'alphabetic';
  c.globalAlpha = o.alpha ?? 1;
  (c as unknown as { letterSpacing: string }).letterSpacing = `${o.spacing ?? 0}px`;
  if (o.glow) { c.shadowColor = o.glow; c.shadowBlur = o.glowBlur ?? 18; }
  if (o.stroke) { c.lineWidth = o.strokeW ?? 4; c.strokeStyle = o.stroke; c.lineJoin = 'round'; c.strokeText(s, x, y); }
  c.fillStyle = o.color ?? '#ffffff';
  c.fillText(s, x, y);
  c.restore();
}

export function pill(c: Ctx, x: number, y: number, w: number, h: number, fill: string, stroke?: string, lw = 2, r = h / 2) {
  c.save();
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
  if (stroke) { c.lineWidth = lw; c.strokeStyle = stroke; c.stroke(); }
  c.restore();
}

export function openingPath(c: Ctx, a: Angle) {
  const o = a.open;
  c.beginPath();
  switch (a.shape) {
    case 'arch': {
      const r = o.w / 2;
      c.moveTo(o.x, o.y + o.h);
      c.lineTo(o.x, o.y + r);
      c.arc(o.x + r, o.y + r, r, Math.PI, 0);
      c.lineTo(o.x + o.w, o.y + o.h);
      c.closePath();
      break;
    }
    case 'round': c.arc(o.x + o.w / 2, o.y + o.h / 2, o.w / 2, 0, Math.PI * 2); break;
    case 'slot': c.roundRect(o.x, o.y, o.w, o.h, 20); break;
    case 'slit': c.roundRect(o.x, o.y, o.w, o.h, 12); break;
    case 'gate': c.roundRect(o.x, o.y, o.w, o.h, 6); break;
  }
}

/* ------------------------------------------------------------------ */
/* Static layers (prerendered once per resize)                         */
/* ------------------------------------------------------------------ */

function paintBackground(c: Ctx, angles: Angle[]) {
  const rng = mulberry32(2026);
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#040818');
  sky.addColorStop(0.42, '#0b1f45');
  sky.addColorStop(0.62, '#12507c');
  sky.addColorStop(0.72, '#1d8fae');
  sky.addColorStop(1, '#061424');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);

  // stars
  for (let i = 0; i < 170; i++) {
    const x = rng() * W, y = rng() * 470, r = rng() * 1.5 + 0.3;
    c.fillStyle = `rgba(200,235,255,${0.25 + rng() * 0.6})`;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  }

  // ringed planet (original: not any real or game moon)
  const px = 1245, py = 170;
  c.save();
  c.translate(px, py); c.rotate(-0.38);
  c.strokeStyle = 'rgba(170,215,255,0.35)'; c.lineWidth = 7;
  c.beginPath(); c.ellipse(0, 0, 140, 30, 0, 0, Math.PI * 2); c.stroke();
  c.restore();
  const pg = c.createRadialGradient(px - 22, py - 24, 6, px, py, 70);
  pg.addColorStop(0, '#d9f1ff'); pg.addColorStop(0.45, '#6fb4ee'); pg.addColorStop(1, '#1e3d78');
  c.fillStyle = pg; c.beginPath(); c.arc(px, py, 66, 0, Math.PI * 2); c.fill();
  c.save();
  c.translate(px, py); c.rotate(-0.38);
  c.strokeStyle = 'rgba(190,230,255,0.75)'; c.lineWidth = 7;
  c.beginPath(); c.ellipse(0, 0, 140, 30, 0, 0.05, Math.PI - 0.05); c.stroke();
  c.restore();

  // horizon glow
  const hg = c.createRadialGradient(W / 2, 650, 20, W / 2, 650, 820);
  hg.addColorStop(0, 'rgba(70,230,255,0.45)'); hg.addColorStop(1, 'rgba(70,230,255,0)');
  c.fillStyle = hg; c.fillRect(0, 300, W, 400);

  // skyline layers
  const skyline = (base: number, minH: number, maxH: number, color: string, lit: number) => {
    let x = -20;
    while (x < W + 40) {
      const w = 38 + rng() * 80, h = minH + rng() * (maxH - minH);
      c.fillStyle = color; c.fillRect(x, base - h, w, h + 20);
      for (let wy = base - h + 12; wy < base - 8; wy += 17) {
        for (let wx = x + 7; wx < x + w - 8; wx += 14) {
          if (rng() < lit) { c.fillStyle = `rgba(130,235,255,${0.2 + rng() * 0.35})`; c.fillRect(wx, wy, 5, 7); }
        }
      }
      x += w + rng() * 14;
    }
  };
  skyline(652, 70, 250, '#0b2a50', 0.18);
  skyline(660, 40, 150, '#071a34', 0.1);

  // ground
  const gg = c.createLinearGradient(0, 648, 0, H);
  gg.addColorStop(0, '#0b2742'); gg.addColorStop(0.35, '#07162b'); gg.addColorStop(1, '#030812');
  c.fillStyle = gg; c.fillRect(0, 648, W, H - 648);
  c.strokeStyle = 'rgba(70,210,255,0.13)'; c.lineWidth = 1.5;
  for (let x = -1400; x <= 3000; x += 170) { c.beginPath(); c.moveTo(W / 2, 648); c.lineTo(x, H); c.stroke(); }
  for (let i = 1; i <= 9; i++) {
    const y = 648 + 252 * Math.pow(i / 9, 1.75);
    c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
  }

  for (const a of angles) paintStructure(c, a);
}

function block(c: Ctx, x: number, y: number, w: number, h: number, a: Angle, topRadius = 10) {
  // soft ground shadow
  const sh = c.createRadialGradient(x + w / 2, y + h, 6, x + w / 2, y + h, w * 0.7);
  sh.addColorStop(0, 'rgba(0,0,0,0.55)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
  c.save(); c.translate(0, 0); c.scale(1, 0.22);
  c.fillStyle = sh; c.beginPath(); c.arc(x + w / 2, (y + h + 8) / 0.22, w * 0.7, 0, Math.PI * 2); c.fill(); c.restore();

  const g = c.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#1b3a5e'); g.addColorStop(0.5, '#13294a'); g.addColorStop(1, '#0b1a33');
  c.fillStyle = g;
  c.beginPath(); c.roundRect(x, y, w, h, [topRadius, topRadius, 0, 0]); c.fill();
  c.lineWidth = 3; c.strokeStyle = 'rgba(120,190,255,0.35)'; c.stroke();
  // vertical accent strips
  c.fillStyle = a.color; c.globalAlpha = 0.55;
  c.fillRect(x + 8, y + 14, 3, h - 30); c.fillRect(x + w - 11, y + 14, 3, h - 30);
  c.globalAlpha = 1;
  // panel seams + rivets
  c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = 2;
  for (let yy = y + 60; yy < y + h; yy += 62) { c.beginPath(); c.moveTo(x + 2, yy); c.lineTo(x + w - 2, yy); c.stroke(); }
  c.fillStyle = 'rgba(160,210,255,0.28)';
  for (let yy = y + 60; yy < y + h; yy += 62) for (const xx of [x + 22, x + w - 22]) { c.beginPath(); c.arc(xx, yy - 8, 2.4, 0, Math.PI * 2); c.fill(); }
}

function paintStructure(c: Ctx, a: Angle) {
  const o = a.open;
  switch (a.shape) {
    case 'arch': block(c, o.x - 50, o.y - 70, o.w + 100, 650 - (o.y - 70), a, 22); break;
    case 'slot': block(c, o.x - 60, o.y - 60, o.w + 120, 650 - (o.y - 60), a, 10); break;
    case 'slit': {
      block(c, o.x - 40, o.y - 70, o.w + 80, 650 - (o.y - 70), a, 6);
      // pointed spire with a beacon
      c.fillStyle = '#10264a';
      c.beginPath(); c.moveTo(o.x - 40, o.y - 70); c.lineTo(o.x + o.w / 2, o.y - 106); c.lineTo(o.x + o.w + 40, o.y - 70); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(120,190,255,0.35)'; c.lineWidth = 3; c.stroke();
      const bg = c.createRadialGradient(o.x + o.w / 2, o.y - 110, 2, o.x + o.w / 2, o.y - 110, 30);
      bg.addColorStop(0, 'rgba(210,180,255,1)'); bg.addColorStop(1, 'rgba(183,139,255,0)');
      c.fillStyle = bg; c.beginPath(); c.arc(o.x + o.w / 2, o.y - 110, 30, 0, Math.PI * 2); c.fill();
      break;
    }
    case 'round': block(c, o.x - 44, o.y - 54, o.w + 88, 650 - (o.y - 54), a, 14); break;
    case 'gate': {
      block(c, o.x - 50, o.y - 70, o.w + 100, 650 - (o.y - 70), a, 8);
      // hazard lintel
      c.save();
      c.beginPath(); c.rect(o.x - 6, o.y - 30, o.w + 12, 22); c.clip();
      c.fillStyle = '#1a1a22'; c.fillRect(o.x - 6, o.y - 30, o.w + 12, 22);
      c.fillStyle = '#ff8a4a';
      for (let sx = o.x - 30; sx < o.x + o.w + 30; sx += 34) {
        c.beginPath(); c.moveTo(sx, o.y - 8); c.lineTo(sx + 16, o.y - 8); c.lineTo(sx + 36, o.y - 30); c.lineTo(sx + 20, o.y - 30); c.closePath(); c.fill();
      }
      c.restore();
      break;
    }
  }
  // dark interior
  c.save();
  openingPath(c, a); c.clip();
  const ig = c.createLinearGradient(o.x, o.y, o.x, o.y + o.h);
  ig.addColorStop(0, '#010309'); ig.addColorStop(1, '#0a1a34');
  c.fillStyle = ig; c.fillRect(o.x - 4, o.y - 4, o.w + 8, o.h + 8);
  // faint depth lines so it reads as a corridor
  c.strokeStyle = 'rgba(80,160,255,0.09)'; c.lineWidth = 2;
  for (let i = 1; i < 5; i++) c.strokeRect(o.x + i * o.w * 0.09, o.y + i * o.h * 0.06, o.w * (1 - i * 0.18), o.h * (1 - i * 0.12));
  c.restore();
}

function paintForeground(c: Ctx, angles: Angle[]) {
  for (const a of angles) {
    // glowing rim over the opening edge so silhouettes tuck cleanly behind it
    c.save();
    openingPath(c, a);
    c.lineWidth = 9; c.strokeStyle = '#06101f'; c.stroke();
    c.lineWidth = 3.5; c.strokeStyle = a.color; c.globalAlpha = 0.85; c.shadowColor = a.color; c.shadowBlur = 14; c.stroke();
    c.restore();
  }
  // crates in front of the CRATE angle (hide the lower body of the figure)
  const o = angles[1].open;
  const crate = (x: number, y: number, w: number, h: number) => {
    const g = c.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#2c4a6e'); g.addColorStop(1, '#162b48');
    c.fillStyle = g; c.fillRect(x, y, w, h);
    c.strokeStyle = '#ffd24a'; c.globalAlpha = 0.7; c.lineWidth = 3; c.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
    c.globalAlpha = 0.25; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y + h); c.moveTo(x + w, y); c.lineTo(x, y + h); c.stroke();
    c.globalAlpha = 1;
  };
  crate(o.x - 52, 598, 150, 78);
  crate(o.x + 112, 614, 128, 62);
  crate(o.x + 150, 556, 96, 60);
  crate(o.x + 4, 534, 80, 66);
  // vignette
  const v = c.createRadialGradient(W / 2, H / 2, 380, W / 2, H / 2, 980);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,4,12,0.7)');
  c.fillStyle = v; c.fillRect(0, 0, W, H);
}

function paintQuayBackground(c: Ctx, angles: Angle[]) {
  const rng = mulberry32(2027);
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#030416'); sky.addColorStop(0.55, '#111945'); sky.addColorStop(1, '#071526');
  c.fillStyle = sky; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 65; i++) {
    c.fillStyle = `rgba(205,220,255,${0.2 + rng() * 0.5})`;
    c.beginPath(); c.arc(rng() * W, rng() * 250, 0.4 + rng(), 0, Math.PI * 2); c.fill();
  }

  // A distant lighthouse and its fixed sweep in the haze.
  c.fillStyle = 'rgba(255,221,146,0.07)';
  c.beginPath(); c.moveTo(1300, 240); c.lineTo(580, 110); c.lineTo(580, 155); c.closePath(); c.fill();
  c.fillStyle = '#0b132b'; c.fillRect(1288, 205, 24, 95);
  c.fillStyle = '#ffdb91'; c.fillRect(1291, 202, 18, 8);
  const beacon = c.createRadialGradient(1300, 206, 2, 1300, 206, 55);
  beacon.addColorStop(0, 'rgba(255,224,153,0.6)'); beacon.addColorStop(1, 'rgba(255,224,153,0)');
  c.fillStyle = beacon; c.fillRect(1245, 151, 110, 110);

  // Dark water and a low quay wall behind the warehouse frontage.
  const water = c.createLinearGradient(0, 600, 0, H);
  water.addColorStop(0, '#0b2637'); water.addColorStop(1, '#020b18');
  c.fillStyle = water; c.fillRect(0, 600, W, H - 600);
  c.fillStyle = '#172d3a'; c.fillRect(0, 645, W, 45);
  c.fillStyle = '#0a1926'; c.fillRect(0, 682, W, 12);

  // Warehouse panels, seams and crane silhouette.
  const wall = c.createLinearGradient(0, 260, 0, 690);
  wall.addColorStop(0, '#1b293e'); wall.addColorStop(1, '#0c1a29');
  c.fillStyle = wall; c.fillRect(0, 268, W, 385);
  c.fillStyle = '#101a2d'; c.fillRect(0, 252, W, 18);
  for (let x = 0; x < W; x += 22) {
    c.fillStyle = 'rgba(127,170,190,0.07)'; c.fillRect(x, 270, 3, 380);
    c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(x + 5, 270, 2, 380);
  }
  c.strokeStyle = '#080f20'; c.lineWidth = 18;
  c.beginPath(); c.moveTo(125, 265); c.lineTo(420, 105); c.lineTo(1110, 195); c.stroke();
  c.lineWidth = 5; c.strokeStyle = '#344153';
  c.beginPath(); c.moveTo(125, 265); c.lineTo(420, 105); c.lineTo(1110, 195); c.lineTo(420, 155); c.closePath(); c.stroke();
  for (let x = 450; x < 1050; x += 95) {
    c.beginPath(); c.moveTo(x, 110 + (x - 420) * 90 / 690); c.lineTo(x + 60, 157 + (x - 420) * 38 / 690); c.stroke();
  }
  c.strokeStyle = '#172338'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(900, 170); c.lineTo(900, 245); c.stroke();

  for (const a of angles) {
    const o = a.open;
    // Warm cones and bloom are behind openings and signs.
    if (a.id === 'lamp' || a.id === 'gangway') {
      const lx = o.x + o.w / 2, ly = o.y - 100;
      c.fillStyle = 'rgba(255,190,91,0.075)';
      c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx - 120, o.y + o.h); c.lineTo(lx + 120, o.y + o.h); c.closePath(); c.fill();
      const glow = c.createRadialGradient(lx, ly, 2, lx, ly, 80);
      glow.addColorStop(0, 'rgba(255,210,120,0.6)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
      c.fillStyle = glow; c.fillRect(lx - 80, ly - 80, 160, 160);
      c.fillStyle = '#202636'; c.fillRect(lx - 3, ly - 26, 6, 24);
      c.beginPath(); c.moveTo(lx - 18, ly); c.lineTo(lx - 12, ly - 10); c.lineTo(lx + 12, ly - 10); c.lineTo(lx + 18, ly); c.closePath(); c.fill();
      c.fillStyle = '#ffdb8d'; c.fillRect(lx - 12, ly, 24, 4);
    }
    if (a.id === 'stern') {
      // The moored hull gives the gate a distinct silhouette.
      c.fillStyle = '#263446';
      c.beginPath(); c.moveTo(o.x - 60, o.y - 55); c.lineTo(W, o.y - 55); c.lineTo(W, o.y + o.h + 30); c.lineTo(o.x - 25, o.y + o.h + 30); c.closePath(); c.fill();
      c.strokeStyle = '#6b8290'; c.lineWidth = 4; c.stroke();
    } else {
      c.fillStyle = '#16283a'; c.fillRect(o.x - 18, o.y - 20, o.w + 36, o.h + 35);
      c.strokeStyle = 'rgba(115,167,184,0.35)'; c.lineWidth = 3; c.strokeRect(o.x - 18, o.y - 20, o.w + 36, o.h + 35);
    }
    c.save(); openingPath(c, a); c.clip();
    const interior = c.createLinearGradient(o.x, o.y, o.x, o.y + o.h);
    interior.addColorStop(0, '#01040b'); interior.addColorStop(1, '#0b1928');
    c.fillStyle = interior; c.fillRect(o.x - 2, o.y - 2, o.w + 4, o.h + 4);
    c.strokeStyle = 'rgba(90,160,185,0.12)'; c.lineWidth = 2;
    for (let i = 1; i < 5; i++) c.strokeRect(o.x + i * o.w * 0.09, o.y + i * o.h * 0.06, o.w * (1 - i * 0.18), o.h * (1 - i * 0.12));
    if (a.id === 'gangway') {
      c.strokeStyle = 'rgba(120,196,205,0.22)';
      c.beginPath(); c.moveTo(o.x, o.y + o.h); c.lineTo(o.x + o.w / 2, o.y + o.h * 0.7); c.lineTo(o.x + o.w, o.y + o.h); c.stroke();
    }
    c.restore();
    if (a.id === 'hoist') {
      c.strokeStyle = '#a7b5b4'; c.lineWidth = 5;
      c.beginPath(); c.moveTo(o.x + o.w / 2, o.y + 3); c.lineTo(o.x + o.w / 2, o.y + 16); c.arc(o.x + o.w / 2 - 5, o.y + 16, 5, 0, Math.PI); c.stroke();
    }
    if (a.id === 'stern') {
      c.save(); c.beginPath(); c.rect(o.x - 8, o.y - 20, o.w + 16, 13); c.clip();
      c.fillStyle = '#151820'; c.fillRect(o.x - 8, o.y - 20, o.w + 16, 13);
      c.fillStyle = '#ff8a4a';
      for (let x = o.x - 25; x < o.x + o.w + 25; x += 32) {
        c.beginPath(); c.moveTo(x, o.y - 7); c.lineTo(x + 12, o.y - 7); c.lineTo(x + 25, o.y - 20); c.lineTo(x + 13, o.y - 20); c.closePath(); c.fill();
      }
      c.restore();
    }
  }
}

function paintQuayWater(c: Ctx, angles: Angle[]) {
  const rng = mulberry32(3042);
  for (const a of angles) {
    const x = a.open.x + a.open.w / 2;
    c.fillStyle = a.color;
    for (let i = 0; i < 18; i++) {
      c.globalAlpha = 0.03 + rng() * 0.1;
      c.fillRect(x + (rng() - 0.5) * 90, 48 + rng() * 150, 2 + rng() * 5, 4 + rng() * 23);
    }
  }
  c.globalAlpha = 1;
}

function paintQuayForeground(c: Ctx, angles: Angle[]) {
  for (const a of angles) {
    c.save(); openingPath(c, a);
    c.lineWidth = 9; c.strokeStyle = '#06101c'; c.stroke();
    c.lineWidth = 3.5; c.strokeStyle = a.color; c.globalAlpha = 0.85; c.shadowColor = a.color; c.shadowBlur = 14; c.stroke(); c.restore();
  }
  const cratewalk = angles.find((a) => a.id === 'cratewalk');
  if (cratewalk) {
    const o = cratewalk.open;
    const crate = (x: number, y: number, w: number, h: number) => {
      c.fillStyle = '#283b45'; c.fillRect(x, y, w, h);
      c.strokeStyle = '#668176'; c.lineWidth = 3; c.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
      c.strokeStyle = 'rgba(118,164,143,0.3)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y + h); c.moveTo(x + w, y); c.lineTo(x, y + h); c.stroke();
    };
    crate(o.x - 85, o.y - 12, 82, o.h + 28);
    crate(o.x + o.w + 3, o.y - 30, 75, o.h + 46);
    crate(o.x + 5, o.y + o.h - 18, o.w - 10, 34);
  }
  // Wet boards and reflections across the near edge of the pier.
  const pier = c.createLinearGradient(0, 795, 0, H);
  pier.addColorStop(0, '#1a3039'); pier.addColorStop(1, '#08121d');
  c.fillStyle = pier; c.fillRect(0, 795, W, H - 795);
  c.strokeStyle = 'rgba(121,188,198,0.18)'; c.lineWidth = 2;
  for (let y = 800; y < H; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  for (let x = 0; x < W; x += 160) { c.beginPath(); c.moveTo(x, 795); c.lineTo(x - 20, H); c.stroke(); }
  // Coiled rope and two bollards.
  c.strokeStyle = '#9b947a'; c.lineWidth = 5;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(530, 833, 48 - i * 11, 16 - i * 3, -0.15, 0, Math.PI * 2); c.stroke(); }
  for (const x of [180, 1380]) {
    c.fillStyle = '#0a1119'; c.beginPath(); c.roundRect(x - 20, 793, 40, 48, 8); c.fill();
    c.fillStyle = '#415762'; c.beginPath(); c.ellipse(x, 793, 23, 8, 0, 0, Math.PI * 2); c.fill();
  }
  const v = c.createRadialGradient(W / 2, H / 2, 380, W / 2, H / 2, 980);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,4,12,0.7)');
  c.fillStyle = v; c.fillRect(0, 0, W, H);
}

export interface Layers { bg: HTMLCanvasElement; fg: HTMLCanvasElement; water?: HTMLCanvasElement }

export function buildLayers(scale: number, map: GameMap): Layers {
  const mk = (paint: (c: Ctx) => void, height = H) => {
    const cv = document.createElement('canvas');
    cv.width = Math.round(W * scale);
    cv.height = Math.round(height * scale);
    const c = cv.getContext('2d')!;
    c.scale(scale, scale);
    paint(c);
    return cv;
  };
  if (map.id === 'quay') return {
    bg: mk((c) => paintQuayBackground(c, map.angles)),
    fg: mk((c) => paintQuayForeground(c, map.angles)),
    water: mk((c) => paintQuayWater(c, map.angles), H - 650),
  };
  return { bg: mk((c) => paintBackground(c, map.angles)), fg: mk((c) => paintForeground(c, map.angles)) };
}

/* ------------------------------------------------------------------ */
/* Dynamic scene                                                       */
/* ------------------------------------------------------------------ */

function drawSign(c: Ctx, a: Angle, active: boolean, t: number) {
  const w = 150, h = 36, x = a.sign.x - w / 2, y = a.sign.y - h / 2;
  const pulse = active ? 0.75 + 0.25 * Math.sin(t * 12) : 0;
  c.save();
  if (active) { c.shadowColor = a.color; c.shadowBlur = 26 * pulse + 6; }
  pill(c, x, y, w, h, active ? 'rgba(6,16,32,0.95)' : 'rgba(6,16,32,0.8)', a.color, active ? 3.5 : 1.5, 8);
  c.restore();
  if (active) {
    c.save(); c.globalAlpha = 0.18 + 0.14 * pulse; c.fillStyle = a.color; c.beginPath(); c.roundRect(x, y, w, h, 8); c.fill(); c.restore();
  }
  const long = a.label.length > 7;
  text(c, a.label, a.sign.x, a.sign.y + 8.5, { size: long ? 19 : 25, weight: 700, color: active ? '#ffffff' : a.color, align: 'center', spacing: long ? 1.5 : 3.5, alpha: active ? 1 : 0.62, glow: active ? a.color : undefined, glowBlur: 14 });
}

function drawFigure(c: Ctx, a: Angle, dx: number, kind: 'enemy' | 'ally', alpha = 1, t = 0) {
  const rim = kind === 'enemy' ? '#ff4d6d' : '#43ffa5';
  const fillTop = kind === 'enemy' ? '#2a1224' : '#0f3a2c';
  const fillBot = kind === 'enemy' ? '#0f0714' : '#06221a';
  const hx = a.head.x + dx, hy = a.head.y;
  c.save();
  openingPath(c, a); c.clip();
  c.globalAlpha = alpha;
  const sh = hy + a.headR * 1.2;
  const bw = a.bodyW, bot = hy + a.bodyH + 80;
  const g = c.createLinearGradient(0, sh, 0, bot);
  g.addColorStop(0, fillTop); g.addColorStop(1, fillBot);
  c.fillStyle = g; c.strokeStyle = rim; c.lineWidth = 3.5; c.shadowColor = rim; c.shadowBlur = 16;
  c.beginPath();
  c.moveTo(hx - bw / 2, bot);
  c.lineTo(hx - bw / 2, sh + 12);
  c.quadraticCurveTo(hx - bw / 2, sh - 2, hx - bw * 0.26, sh - 4);
  c.lineTo(hx + bw * 0.26, sh - 4);
  c.quadraticCurveTo(hx + bw / 2, sh - 2, hx + bw / 2, sh + 12);
  c.lineTo(hx + bw / 2, bot);
  c.closePath(); c.fill(); c.stroke();
  // neck + head
  c.fillRect(hx - a.headR * 0.35, hy + a.headR * 0.7, a.headR * 0.7, a.headR * 0.6);
  c.beginPath(); c.arc(hx, hy, a.headR, 0, Math.PI * 2); c.fill(); c.stroke();
  // visor
  c.shadowBlur = 10; c.fillStyle = rim;
  c.beginPath(); c.roundRect(hx - a.headR * 0.68, hy - a.headR * 0.18, a.headR * 1.36, a.headR * 0.34, a.headR * 0.17); c.fill();
  if (kind === 'ally') {
    // friendly chevron badge on the chest
    c.shadowBlur = 0; c.lineWidth = 4; c.strokeStyle = rim;
    c.beginPath(); c.moveTo(hx - 16, sh + 44); c.lineTo(hx, sh + 30); c.lineTo(hx + 16, sh + 44); c.stroke();
    c.beginPath(); c.moveTo(hx - 16, sh + 60); c.lineTo(hx, sh + 46); c.lineTo(hx + 16, sh + 60); c.stroke();
  } else {
    // threat pulse ring on the head
    c.shadowBlur = 0; c.globalAlpha = alpha * (0.35 + 0.25 * Math.sin(t * 22)); c.lineWidth = 2; c.strokeStyle = '#ffd0d8';
    c.beginPath(); c.arc(hx, hy, a.headR + 7, 0, Math.PI * 2); c.stroke();
  }
  c.restore();
}

export interface DrawOpts {
  round: Round;
  layers: Layers;
  fx: Fx;
  time: number;
  pointer: { x: number; y: number } | null;
  /** Show the in-world marker/crosshair hints. */
  showAim: boolean;
}

export function drawScene(c: Ctx, o: DrawOpts) {
  const { round, layers, fx, time } = o;
  const angles = round.map.angles;
  c.drawImage(layers.bg, 0, 0, W, H);
  if (layers.water) {
    c.save(); c.globalAlpha = 0.7 + 0.3 * Math.sin(time * 1.3);
    c.drawImage(layers.water, 0, 650, W, H - 650); c.restore();
  }

  c.save();
  if (fx.shake > 0) c.translate((Math.random() - 0.5) * fx.shake * 16, (Math.random() - 0.5) * fx.shake * 16);

  const rep = round.rep;
  for (let i = 0; i < angles.length; i++) drawSign(c, angles[i], i === rep.angleIdx && rep.state !== 'gap', time);

  // figures
  if (round.allyVisible() && rep.allyIdx !== null) {
    const a = angles[rep.allyIdx];
    const e = rep.t - rep.allyAt;
    const dur = TUNING.allyDur;
    const fade = Math.min(1, e / 0.12, (dur - e) / 0.12);
    drawFigure(c, a, peekOffset(a, e) * (e > dur - 0.12 ? 1 : 1), 'ally', Math.max(0, fade), time);
    text(c, 'ALLY', a.head.x, a.open.y - 12, { size: 26, color: '#43ffa5', align: 'center', glow: '#43ffa5', spacing: 3, alpha: Math.max(0, fade) });
  }
  if (rep.state === 'peek') {
    const a = angles[rep.angleIdx];
    drawFigure(c, a, peekOffset(a, rep.t - rep.peekAt), 'enemy', 1, time);
  } else if (rep.state === 'gap' && rep.result === 'hit' && rep.hitAt) {
    const a = angles[rep.angleIdx];
    const k = Math.max(0, rep.gapT / TUNING.gap);
    // slump out of view
    c.save(); c.translate(0, (1 - k) * 90);
    drawFigure(c, a, 0, 'enemy', k, time);
    c.restore();
  } else if (rep.state === 'gap' && rep.result === 'timeout') {
    const a = angles[rep.angleIdx];
    const k = Math.max(0, rep.gapT / TUNING.gap);
    drawFigure(c, a, -a.peekFrom * (1 - k) * a.bodyW * 0.9, 'enemy', k * 0.8, time);
  }

  c.drawImage(layers.fg, 0, 0, W, H);

  // lock marker on the called angle
  if (o.showAim && rep.state === 'call') {
    const a = angles[rep.angleIdx];
    const r = a.hitR * TUNING.lockZone;
    const al = rep.markerAlpha;
    c.save();
    c.globalAlpha = al * (rep.locked ? 1 : 0.55 + 0.3 * Math.sin(time * 9));
    c.lineWidth = rep.locked ? 4 : 2.5;
    c.strokeStyle = rep.locked ? '#7dffb0' : a.color;
    c.shadowColor = c.strokeStyle; c.shadowBlur = 12;
    if (!rep.locked) c.setLineDash([9, 8]);
    c.lineDashOffset = -time * 40;
    c.beginPath(); c.arc(a.head.x, a.head.y, r, 0, Math.PI * 2); c.stroke();
    c.setLineDash([]);
    c.globalAlpha = al * 0.8; c.lineWidth = 2;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      c.beginPath(); c.moveTo(a.head.x + dx * (r + 4), a.head.y + dy * (r + 4)); c.lineTo(a.head.x + dx * (r + 14), a.head.y + dy * (r + 14)); c.stroke();
    }
    c.restore();
  }

  // particles, rings
  for (const p of fx.parts) {
    c.globalAlpha = Math.max(0, 1 - p.age / p.life);
    c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
  for (const r of fx.rings) {
    const k = r.age / r.life;
    c.globalAlpha = 1 - k; c.lineWidth = 3; c.strokeStyle = r.color;
    c.beginPath(); c.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * k, 0, Math.PI * 2); c.stroke();
  }
  c.globalAlpha = 1;
  for (const f of fx.floaters) {
    const k = f.age / f.life;
    text(c, f.text, Math.min(W - 230, Math.max(230, f.x)), f.y, { size: f.size * (1 + (k < 0.15 ? 0.25 * (1 - k / 0.15) : 0)), color: f.color, align: 'center', glow: f.color, alpha: Math.min(1, (1 - k) * 2), stroke: 'rgba(0,0,0,0.65)', strokeW: 6 });
  }
  c.restore();

  if (fx.flash > 0) {
    c.save(); c.globalAlpha = fx.flash * 0.28; c.fillStyle = fx.flashColor; c.fillRect(0, 0, W, H); c.restore();
  }
}

export function drawCrosshair(c: Ctx, x: number, y: number, round: Round | null, kick: number) {
  const locked = !!round && round.rep.state === 'call' && round.rep.locked;
  const prog = round && round.rep.state === 'call' && !round.rep.locked ? Math.min(1, round.rep.lockHold / TUNING.lockHold) : 0;
  const r = 17 + kick * 9;
  c.save();
  c.translate(x, y);
  const col = locked ? '#7dffb0' : '#eaffff';
  c.strokeStyle = col; c.fillStyle = col; c.lineWidth = locked ? 4 : 3; c.shadowColor = locked ? '#43ff9e' : '#2ee6ff'; c.shadowBlur = locked ? 16 : 9;
  c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    c.beginPath(); c.moveTo(dx * (r + 5), dy * (r + 5)); c.lineTo(dx * (r + 17), dy * (r + 17)); c.stroke();
  }
  c.beginPath(); c.arc(0, 0, 2.6, 0, Math.PI * 2); c.fill();
  if (prog > 0) {
    c.strokeStyle = '#7dffb0'; c.lineWidth = 5;
    c.beginPath(); c.arc(0, 0, r + 9, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2); c.stroke();
  }
  c.restore();
}

/* ------------------------------------------------------------------ */
/* HUD                                                                 */
/* ------------------------------------------------------------------ */

export function fmtScore(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

export function drawHud(c: Ctx, round: Round, dispScore: number, time: number, showHint: boolean) {
  const rep = round.rep;
  // top gradient
  const tg = c.createLinearGradient(0, 0, 0, 120);
  tg.addColorStop(0, 'rgba(2,6,16,0.85)'); tg.addColorStop(1, 'rgba(2,6,16,0)');
  c.fillStyle = tg; c.fillRect(0, 0, W, 120);

  // score
  text(c, 'SCORE', 56, 40, { size: 22, color: '#7fc9ff', spacing: 5, weight: 600 });
  text(c, fmtScore(dispScore), 52, 94, { size: 60, color: '#ffffff', glow: '#2ee6ff', glowBlur: 14 });

  // timer
  const left = Math.ceil(round.timeLeft);
  const urgent = round.timeLeft <= 10;
  const mm = String(Math.floor(left / 60)).padStart(1, '0');
  const ss = String(left % 60).padStart(2, '0');
  text(c, `${mm}:${ss}`, W / 2, 70, { size: 64, align: 'center', color: urgent ? '#ff6b7f' : '#ffffff', glow: urgent ? '#ff3b5c' : '#2ee6ff', glowBlur: urgent ? 22 : 12 });
  const bw = 520, bx = W / 2 - bw / 2, by = 84;
  pill(c, bx, by, bw, 9, 'rgba(255,255,255,0.12)');
  const frac = round.duration === Infinity ? 1 : round.timeLeft / round.duration;
  const bg = c.createLinearGradient(bx, 0, bx + bw, 0);
  bg.addColorStop(0, urgent ? '#ff3b5c' : '#2ee6ff'); bg.addColorStop(1, urgent ? '#ff9a5c' : '#5dffa6');
  pill(c, bx, by, Math.max(9, bw * frac), 9, bg as unknown as string);

  // streak / multiplier
  const mult = round.mult;
  text(c, 'STREAK', W - 56, 40, { size: 22, color: '#7fc9ff', spacing: 5, align: 'right', weight: 600 });
  text(c, String(round.streak), W - 150, 94, { size: 60, align: 'right', color: '#ffffff', glow: '#2ee6ff', glowBlur: 12 });
  const chipCol = mult >= 5 ? '#ff6ad5' : mult >= 3 ? '#ffd24a' : mult >= 2 ? '#5dffa6' : '#7fc9ff';
  pill(c, W - 136, 52, 80, 50, 'rgba(6,16,32,0.9)', chipCol, 3, 12);
  text(c, `x${mult}`, W - 96, 91, { size: 38, align: 'center', color: chipCol, glow: chipCol, glowBlur: 12 });
  // progress to next multiplier
  if (mult < TUNING.maxMult) {
    const p = (round.streak % TUNING.streakPerMult) / TUNING.streakPerMult;
    pill(c, W - 136, 108, 80, 6, 'rgba(255,255,255,0.14)');
    pill(c, W - 136, 108, Math.max(6, 80 * p), 6, chipCol);
  }
  text(c, round.map.name.toUpperCase(), W - 56, 150, { size: 20, color: '#7fc9ff', spacing: 2, align: 'right', weight: 600 });

  // callout banner
  if (rep.state !== 'gap' || rep.result) {
    const a = round.map.angles[rep.angleIdx];
    const live = rep.state !== 'gap';
    c.save();
    c.globalAlpha = live ? 1 : 0.35;
    const long = a.label.length > 7;
    const labelSize = long ? 34 : 50, labelSpacing = long ? 2 : 5;
    (c as unknown as { letterSpacing: string }).letterSpacing = '0px';
    c.font = `600 30px ${FONT}`;
    const holdWidth = c.measureText('HOLD').width + 6 * 4;
    c.font = `700 ${labelSize}px ${FONT}`;
    const labelWidth = c.measureText(a.label).width + labelSpacing * a.label.length;
    const gap = 24, contentWidth = holdWidth + gap + labelWidth;
    const bwid = Math.max(420, contentWidth + 64);
    const left = W / 2 - contentWidth / 2;
    pill(c, W / 2 - bwid / 2, 108, bwid, 62, 'rgba(4,12,26,0.78)', a.color, 3, 31);
    text(c, 'HOLD', left, 152, { size: 30, color: '#9fd8ff', spacing: 6, weight: 600 });
    text(c, a.label, left + holdWidth + gap, 156, { size: labelSize, color: a.color, spacing: labelSpacing, glow: a.color, glowBlur: 16 });
    c.restore();
  }

  // contextual hint for the very first reps (no tutorial screen, just a nudge)
  if (showHint) {
    const msg = rep.state === 'call' ? 'AIM AT THE GLOWING MARK - THEN WAIT' : rep.state === 'peek' ? 'NOW! CLICK THE HEAD' : '';
    if (msg) text(c, msg, W / 2, H - 36, { size: 30, align: 'center', color: '#eaffff', spacing: 4, glow: '#2ee6ff', alpha: 0.9 });
  }
  void time;
  void PEEK_SLIDE;
}
