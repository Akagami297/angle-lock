import { H, W } from './angles';
import { titleFor, type Summary } from './engine';
import type { MapId } from './maps';
import { fmtScore, pill, text } from './render';
import type { ScoreEntry } from './storage';

type Ctx = CanvasRenderingContext2D;

export interface Button { id: string; x: number; y: number; w: number; h: number }

export const KEY_ROWS = ['ABCDEFG', 'HIJKLMN', 'OPQRSTU'];
export const LAST_ROW = ['V', 'W', 'X', 'Y', 'Z', 'DEL', 'OK'];

export function inBtn(b: Button, x: number, y: number): boolean {
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}

function panel(c: Ctx, x: number, y: number, w: number, h: number, accent = '#2ee6ff') {
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 40;
  pill(c, x, y, w, h, 'rgba(5,12,28,0.88)', accent, 2.5, 26);
  c.restore();
}

const MEDAL = ['#ffd24a', '#cfe3f5', '#e0925a'];

export function drawBoardList(c: Ctx, entries: ScoreEntry[], x: number, y: number, w: number, rows: number, rowH: number, hiTs: number | null, size = 30) {
  for (let i = 0; i < rows; i++) {
    const e = entries[i];
    const ry = y + i * rowH;
    const hi = !!e && hiTs !== null && e.ts === hiTs;
    pill(c, x, ry, w, rowH - 6, hi ? 'rgba(46,230,255,0.22)' : 'rgba(255,255,255,0.045)', hi ? '#2ee6ff' : undefined, 2, 10);
    const col = i < 3 ? MEDAL[i] : '#7fc9ff';
    text(c, String(i + 1), x + 22, ry + rowH / 2 + size * 0.33, { size, color: col, weight: 700, glow: i < 3 ? col : undefined, glowBlur: 8 });
    if (e) {
      text(c, e.name, x + 74, ry + rowH / 2 + size * 0.33, { size, color: '#ffffff', spacing: 5 });
      text(c, fmtScore(e.score), x + w - 20, ry + rowH / 2 + size * 0.33, { size, color: hi ? '#ffffff' : '#bfeaff', align: 'right' });
    } else {
      text(c, '- - -', x + 74, ry + rowH / 2 + size * 0.33, { size, color: 'rgba(255,255,255,0.18)', spacing: 5 });
    }
  }
}

/* ---------------------------------------------------------------- attract */

export function drawAttract(c: Ctx, time: number, top: ScoreEntry[], muted: boolean, champion: ScoreEntry | null, mapPin: MapId | null): Button[] {
  // dim the floor + top so the UI is readable but the demo scene stays vivid
  const bot = c.createLinearGradient(0, 560, 0, H);
  bot.addColorStop(0, 'rgba(2,6,16,0)'); bot.addColorStop(0.3, 'rgba(2,6,16,0.78)'); bot.addColorStop(1, 'rgba(2,6,16,0.95)');
  c.fillStyle = bot; c.fillRect(0, 560, W, H - 560);
  const tg = c.createLinearGradient(0, 0, 0, 230);
  tg.addColorStop(0, 'rgba(2,6,16,0.82)'); tg.addColorStop(1, 'rgba(2,6,16,0)');
  c.fillStyle = tg; c.fillRect(0, 0, W, 230);

  text(c, 'ANGLE LOCK', W / 2, 98, { size: 104, align: 'center', color: '#ffffff', spacing: 14, glow: '#2ee6ff', glowBlur: 30, stroke: 'rgba(0,0,0,0.5)', strokeW: 8 });
  text(c, 'HOLD THE CALL  -  CRACK THE PEEK', W / 2, 142, { size: 30, align: 'center', color: '#9fe6ff', spacing: 9, weight: 600 });

  if (champion) {
    text(c, `TO BEAT TODAY   ${champion.name}   ${fmtScore(champion.score)}`, W / 2, 178, { size: 26, align: 'center', color: '#ffd24a', spacing: 5, glow: '#ffd24a', glowBlur: 10, weight: 600 });
  }

  // how to play: three steps, icon + 2 words, no paragraph
  const steps = [
    { n: '1', t: 'LISTEN', d: 'hear the callout', col: '#ffd24a' },
    { n: '2', t: 'LOCK', d: 'park aim on the mark', col: '#5dffa6' },
    { n: '3', t: 'FIRE', d: 'click the instant they peek', col: '#ff6b7f' },
  ];
  steps.forEach((s, i) => {
    const y = 690 + i * 54;
    pill(c, 56, y, 54, 46, 'rgba(255,255,255,0.06)', s.col, 3, 13);
    text(c, s.n, 83, y + 35, { size: 34, align: 'center', color: s.col, glow: s.col, glowBlur: 10 });
    text(c, s.t, 128, y + 33, { size: 34, color: '#ffffff', spacing: 4 });
    text(c, s.d, 264, y + 32, { size: 22, color: '#9db9d6', weight: 500 });
  });
  text(c, 'GREEN FIGURES ARE ALLIES - HOLD YOUR FIRE', 58, 868, { size: 20, color: '#43ffa5', spacing: 3, alpha: 0.9, weight: 600 });

  // CTA
  const pulse = 0.5 + 0.5 * Math.sin(time * 4);
  const cx = W / 2 + 40, cw = 470, ch = 110, cy = 700;
  c.save();
  c.shadowColor = '#2ee6ff'; c.shadowBlur = 24 + 22 * pulse;
  const g = c.createLinearGradient(cx - cw / 2, 0, cx + cw / 2, 0);
  g.addColorStop(0, '#12a8d4'); g.addColorStop(1, '#2ee6ff');
  pill(c, cx - cw / 2, cy, cw, ch, g as unknown as string, '#d8fbff', 3, 55);
  c.restore();
  text(c, 'TOUCH OR CLICK TO PLAY', cx, cy + 54, { size: 36, align: 'center', color: '#02142a', spacing: 2 });
  text(c, '90 SECONDS  -  NO TUTORIAL NEEDED', cx, cy + 90, { size: 20, align: 'center', color: '#04304e', spacing: 5, weight: 600 });

  // today's top 5
  const bx = 1100, bw = 440;
  text(c, "TODAY'S TOP 5", bx, 702, { size: 26, color: '#ffd24a', spacing: 6, glow: '#ffd24a', glowBlur: 8 });
  drawBoardList(c, top, bx, 714, bw, 5, 33, null, 23);

  text(c, 'Unofficial fan-made prototype  -  original art, names and sounds', cx, 882, { size: 17, align: 'center', color: 'rgba(160,190,220,0.45)', weight: 500, spacing: 1 });
  if (muted) text(c, 'SOUND OFF (M)', W - 30, 34, { size: 20, align: 'right', color: 'rgba(160,190,220,0.6)' });
  // Staff gear is checked first so a click here does not start a round.
  pill(c, 24, 16, 110, 36, 'rgba(6,16,32,0.7)', 'rgba(160,190,220,0.35)', 1.5, 18);
  text(c, 'STAFF', 79, 41, { size: 18, align: 'center', color: 'rgba(200,220,240,0.7)', spacing: 3, weight: 600 });
  pill(c, 148, 16, 190, 36, 'rgba(6,16,32,0.7)', 'rgba(160,190,220,0.35)', 1.5, 18);
  text(c, `MAP: ${(mapPin ?? 'random').toUpperCase()}`, 243, 41, { size: 18, align: 'center', color: 'rgba(200,220,240,0.7)', spacing: 2, weight: 600 });
  return [
    { id: 'staff', x: 24, y: 16, w: 110, h: 36 },
    { id: 'map', x: 148, y: 16, w: 190, h: 36 },
    { id: 'start', x: 0, y: 0, w: W, h: H },
  ];
}

export interface StaffState {
  muted: boolean;
  voiceEnabled: boolean;
  fullscreen: boolean;
  confirmClear: boolean;
  pausedHint: boolean;
  mapPin: MapId | null;
}

/** On-screen staff menu. Replaces the old key-chord-only maintenance path. */
export function drawStaff(c: Ctx, s: StaffState): Button[] {
  c.fillStyle = 'rgba(2,6,16,0.82)'; c.fillRect(0, 0, W, H);
  panel(c, 420, 125, 760, 660, '#7fc9ff');
  text(c, 'STAFF MENU', W / 2, 210, { size: 48, align: 'center', color: '#ffffff', spacing: 8, glow: '#2ee6ff', glowBlur: 16 });
  text(c, 'cabinet only  -  not shown to players', W / 2, 250, { size: 22, align: 'center', color: '#7fa6c9', spacing: 3, weight: 500 });
  const items: { id: string; label: string; sub: string; accent: string }[] = [
    { id: 'fullscreen', label: s.fullscreen ? 'EXIT FULLSCREEN' : 'ENTER FULLSCREEN', sub: 'or press F', accent: '#2ee6ff' },
    { id: 'mute', label: s.muted ? 'SOUND IS OFF' : 'SOUND IS ON', sub: 'or press M', accent: s.muted ? '#ff8f9d' : '#5dffa6' },
    { id: 'voice', label: s.voiceEnabled ? 'VOICE ON' : 'VOICE OFF', sub: 'or press V', accent: s.voiceEnabled ? '#5dffa6' : '#ff8f9d' },
    { id: 'export', label: 'EXPORT SCORES (CSV)', sub: 'downloads a file on this device', accent: '#ffd24a' },
    { id: 'clear', label: s.confirmClear ? 'CLICK AGAIN TO CONFIRM WIPE' : 'CLEAR ALL SCORES', sub: s.confirmClear ? 'this cannot be undone' : 'today and all-time on this device', accent: '#ff6b7f' },
    { id: 'map', label: `MAP: ${(s.mapPin ?? 'random').toUpperCase()}`, sub: 'cycle random / yard / quay', accent: '#b78bff' },
    { id: 'close', label: 'CLOSE', sub: 'or press Esc', accent: '#9db9d6' },
  ];
  const buttons: Button[] = [];
  items.forEach((it, i) => {
    const y = 275 + i * 68, x = 470, w = 660, h = 61;
    pill(c, x, y, w, h, 'rgba(255,255,255,0.06)', it.accent, 2, 18);
    text(c, it.label, W / 2, y + 31, { size: 28, align: 'center', color: it.accent, spacing: 3, weight: 700 });
    text(c, it.sub, W / 2, y + 53, { size: 19, align: 'center', color: '#8db6d8', weight: 500 });
    buttons.push({ id: it.id, x, y, w, h });
  });
  void s.pausedHint;
  return buttons;
}


/* -------------------------------------------------------------- countdown */

export function drawCountdown(c: Ctx, remaining: number, time: number) {
  c.fillStyle = 'rgba(2,6,16,0.45)'; c.fillRect(0, 0, W, H);
  const n = Math.ceil(remaining);
  const frac = remaining - Math.floor(remaining);
  const label = n <= 0 ? 'GO' : String(n);
  const s = 1 + (1 - (frac === 0 ? 1 : frac)) * 0.35;
  c.save();
  c.translate(W / 2, 380); c.scale(s, s);
  text(c, label, 0, 70, { size: 230, align: 'center', color: '#ffffff', glow: '#2ee6ff', glowBlur: 50, stroke: 'rgba(0,0,0,0.35)', strokeW: 10 });
  c.restore();
  text(c, 'GET READY', W / 2, 480, { size: 36, align: 'center', color: '#9fe6ff', spacing: 12, weight: 600 });
  text(c, 'WATCH THE CALLOUT  -  AIM AHEAD  -  FIRE ON THE PEEK', W / 2, 800, { size: 28, align: 'center', color: '#eaffff', spacing: 5, alpha: 0.6 + 0.4 * Math.sin(time * 6) });
}

export function drawEnding(c: Ctx, t: number) {
  c.fillStyle = `rgba(2,6,16,${Math.min(0.55, t * 1.4)})`; c.fillRect(0, 0, W, H);
  const k = Math.min(1, t * 6);
  c.save(); c.translate(W / 2, 400); c.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k);
  text(c, "TIME!", 0, 60, { size: 210, align: 'center', color: '#ffffff', glow: '#ff6b7f', glowBlur: 50, stroke: 'rgba(0,0,0,0.35)', strokeW: 10, spacing: 8 });
  c.restore();
}

/* --------------------------------------------------------------- results */

export interface ResultsState {
  summary: Summary;
  dispScore: number;
  name: string;
  rankPreview: number;
  idleLeft: number;
  idleTotal: number;
  time: number;
}

export function drawResults(c: Ctx, s: ResultsState): Button[] {
  const buttons: Button[] = [];
  c.fillStyle = 'rgba(2,6,16,0.82)'; c.fillRect(0, 0, W, H);
  const T = titleFor(s.summary.score);

  // left: results card
  panel(c, 80, 90, 700, 690, T.color);
  text(c, 'ROUND COMPLETE', 430, 152, { size: 28, align: 'center', color: '#9fd8ff', spacing: 10, weight: 600 });
  text(c, T.name, 430, 232, { size: 78, align: 'center', color: T.color, glow: T.color, glowBlur: 26, spacing: 6 });
  text(c, fmtScore(s.dispScore), 430, 360, { size: 138, align: 'center', color: '#ffffff', glow: '#2ee6ff', glowBlur: 24 });
  text(c, 'POINTS', 430, 398, { size: 24, align: 'center', color: '#7fc9ff', spacing: 10, weight: 600 });

  const stats: [string, string, string][] = [
    ['HEADSHOTS', `${s.summary.headshots}/${s.summary.peeks}`, '#5dffa6'],
    ['PRE-AIMED', String(s.summary.preAims), '#2ee6ff'],
    ['AVG REACTION', s.summary.avgRtMs ? `${s.summary.avgRtMs} ms` : '--', '#ffd24a'],
    ['BEST STREAK', String(s.summary.bestStreak), '#ff6ad5'],
  ];
  stats.forEach(([k, v, col], i) => {
    const x = 120 + (i % 2) * 320, y = 440 + Math.floor(i / 2) * 110;
    pill(c, x, y, 300, 96, 'rgba(255,255,255,0.05)', undefined, 2, 16);
    text(c, k, x + 20, y + 33, { size: 21, color: '#8db6d8', spacing: 4, weight: 600 });
    text(c, v, x + 20, y + 80, { size: 50, color: col, glow: col, glowBlur: 8 });
  });
  const pen = s.summary.friendly + s.summary.early;
  text(c, pen ? `${s.summary.friendly} friendly hit${s.summary.friendly === 1 ? '' : 's'}  -  ${s.summary.early} early shot${s.summary.early === 1 ? '' : 's'}` : 'CLEAN ROUND - no friendly fire, no early shots', 430, 700, { size: 24, align: 'center', color: pen ? '#ff8f9d' : '#6df2b0', weight: 600, spacing: 1 });
  text(c, `YOU WOULD RANK #${s.rankPreview} TODAY`, 430, 748, { size: 30, align: 'center', color: '#ffd24a', spacing: 5, glow: '#ffd24a', glowBlur: 8 });

  // right: tag entry
  panel(c, 820, 90, 700, 690, '#2ee6ff');
  text(c, 'ENTER YOUR TAG', 1170, 152, { size: 30, align: 'center', color: '#ffffff', spacing: 10 });
  const boxW = 112, gap = 18, start = 1170 - (3 * boxW + 2 * gap) / 2;
  for (let i = 0; i < 3; i++) {
    const x = start + i * (boxW + gap);
    const active = i === s.name.length;
    pill(c, x, 188, boxW, 130, 'rgba(255,255,255,0.07)', active ? '#2ee6ff' : 'rgba(255,255,255,0.22)', active ? 4 : 2, 18);
    const ch = s.name[i];
    if (ch) text(c, ch, x + boxW / 2, 288, { size: 98, align: 'center', color: '#ffffff', glow: '#2ee6ff', glowBlur: 12 });
    else if (active && Math.floor(s.time * 2) % 2 === 0) { c.fillStyle = '#2ee6ff'; c.fillRect(x + 28, 296, boxW - 56, 7); }
  }
  const kw = 70, kg = 10;
  const gx = 1170 - (7 * kw + 6 * kg) / 2;
  const rows = [...KEY_ROWS.map((r) => r.split('')), LAST_ROW];
  rows.forEach((row, ri) => {
    row.forEach((k, ci) => {
      const x = gx + ci * (kw + kg), y = 352 + ri * (kw + kg);
      const special = k === 'DEL' || k === 'OK';
      const dis = k === 'OK' && s.name.length === 0;
      const fill = k === 'OK' ? (dis ? 'rgba(46,230,255,0.12)' : '#1fb9e0') : k === 'DEL' ? 'rgba(255,107,127,0.22)' : 'rgba(255,255,255,0.09)';
      pill(c, x, y, kw, kw, fill, special ? (k === 'OK' ? '#bff6ff' : '#ff6b7f') : 'rgba(255,255,255,0.2)', 2, 14);
      text(c, k, x + kw / 2, y + kw / 2 + (special ? 9 : 14), { size: special ? 26 : 40, align: 'center', color: k === 'OK' ? (dis ? 'rgba(255,255,255,0.3)' : '#02142a') : '#ffffff', spacing: special ? 1 : 0 });
      buttons.push({ id: `key:${k}`, x, y, w: kw, h: kw });
    });
  });
  text(c, 'type on a keyboard or tap the keys', 1170, 738, { size: 22, align: 'center', color: '#7fa6c9', weight: 500 });

  // idle meter
  const frac = Math.max(0, s.idleLeft / s.idleTotal);
  pill(c, W / 2 - 260, 828, 520, 8, 'rgba(255,255,255,0.12)');
  pill(c, W / 2 - 260, 828, Math.max(8, 520 * frac), 8, frac < 0.25 ? '#ff6b7f' : '#2ee6ff');
  text(c, `Next player in ${Math.ceil(s.idleLeft)}s`, W / 2, 866, { size: 22, align: 'center', color: '#7fa6c9', weight: 500, spacing: 2 });
  return buttons;
}

/* ----------------------------------------------------------------- board */

export interface BoardState {
  entries: ScoreEntry[];
  hiTs: number | null;
  rank: number;
  name: string;
  score: number;
  idleLeft: number;
  idleTotal: number;
  time: number;
}

export function drawBoard(c: Ctx, s: BoardState): Button[] {
  c.fillStyle = 'rgba(2,6,16,0.84)'; c.fillRect(0, 0, W, H);
  panel(c, 420, 60, 760, 700, '#ffd24a');
  text(c, "TODAY'S LEADERBOARD", W / 2, 128, { size: 40, align: 'center', color: '#ffd24a', spacing: 9, glow: '#ffd24a', glowBlur: 14 });
  text(c, `${s.name}  -  ${fmtScore(s.score)}  -  RANK #${s.rank}`, W / 2, 172, { size: 30, align: 'center', color: '#ffffff', spacing: 4 });
  drawBoardList(c, s.entries, 460, 196, 680, 8, 68, s.hiTs, 34);

  const bw = 560, bh = 92, bx = W / 2 - bw / 2, by = 782;
  const pulse = 0.5 + 0.5 * Math.sin(s.time * 4);
  c.save();
  c.shadowColor = '#2ee6ff'; c.shadowBlur = 16 + 18 * pulse;
  pill(c, bx, by, bw, bh, '#1fb9e0', '#d8fbff', 3, 46);
  c.restore();
  text(c, 'PLAY AGAIN', W / 2, by + 62, { size: 48, align: 'center', color: '#02142a', spacing: 8 });
  const frac = Math.max(0, s.idleLeft / s.idleTotal);
  pill(c, W / 2 - 200, 884, 400, 5, 'rgba(255,255,255,0.12)');
  pill(c, W / 2 - 200, 884, Math.max(5, 400 * frac), 5, '#7fc9ff');
  return [{ id: 'again', x: bx, y: by, w: bw, h: bh }];
}

