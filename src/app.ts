import { H, W, dist } from './angles';
import { Sfx } from './audio';
import { CFG } from './config';
import { Round, titleFor, type GameEvent, type Summary } from './engine';
import { Fx } from './fx';
import { MAPS, selectMap, type MapId } from './maps';
import { buildLayers, drawCrosshair, drawHud, drawScene, text, type Layers } from './render';
import {
  drawAttract, drawBoard, drawCountdown, drawEnding, drawResults, drawStaff, inBtn, type Button,
} from './screens';
import { Store, type LiveState, type ScoreEntry } from './storage';
import { Voice } from './voice';

type Mode = 'attract' | 'countdown' | 'play' | 'ending' | 'results' | 'board' | 'staff';

const ENDING_SECONDS = 1.5;

export class App {
  mode: Mode = 'attract';
  round: Round | null = null;
  private demo: Round;
  private bot = { x: W / 2, y: 520, jx: 0, jy: 0, rt: 0.2, shot: false, repIdx: -1 };
  pointer = { x: W / 2, y: H / 2 };
  private pointerSeen = false;
  private fx = new Fx();
  private layers!: Record<MapId, Layers>;
  private mapPin: MapId | null = CFG.map;
  private scale = 1;
  private ctx: CanvasRenderingContext2D;
  private time = 0;
  private last = performance.now();
  private lastActivity = performance.now();
  private buttons: Button[] = [];
  private countdown = 0;
  private lastTick = -1;
  private endingT = 0;
  private dispScore = 0;
  private summary: Summary | null = null;
  private resultsT = 0;
  private nameStr = '';
  private savedEntry: ScoreEntry | null = null;
  private savedRank = 0;
  private hintReps = 3;
  private paused = false;
  private staffConfirm = false;
  private staffFrom: Mode = 'attract';
  private activePointer: number | null = null;
  private wake: WakeLockSentinel | null = null;
  private voice = new Voice(CFG.voiceOff);

  constructor(private canvas: HTMLCanvasElement, private store: Store, private sfx: Sfx) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas not supported');
    this.ctx = ctx;
    this.demo = this.newDemo();
    this.bindInput();
    window.addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => this.onVisibility());
    this.resize();
  }

  /* ----------------------------------------------------------- lifecycle */

  start() {
    const loop = (now: number) => {
      if (this.paused) {
        // Freeze the idle clock and drop the elapsed dt so a hidden tab cannot
        // expire a round or dump a catch-up burst when it becomes visible again.
        this.lastActivity += now - this.last;
        this.last = now;
        requestAnimationFrame(loop);
        return;
      }
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.time += dt;
      this.update(dt, now);
      this.draw();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  private resize() {
    const dpr = window.devicePixelRatio || 1;
    const cssW = this.canvas.clientWidth || W;
    this.scale = Math.min(2, Math.max(0.75, (cssW * dpr) / W));
    this.canvas.width = Math.round(W * this.scale);
    this.canvas.height = Math.round(H * this.scale);
    this.layers = {
      yard: buildLayers(this.scale, MAPS.yard),
      quay: buildLayers(this.scale, MAPS.quay),
    };
  }

  private newSeed(): number {
    return CFG.seed ?? (Math.random() * 2 ** 31) | 0;
  }

  private newDemo(): Round {
    const seed = (Math.random() * 2 ** 31) | 0;
    return new Round({ duration: Infinity, seed, map: selectMap(seed, this.mapPin) });
  }

  private setMode(m: Mode) {
    this.mode = m;
    this.lastActivity = performance.now();
  }

  /* --------------------------------------------------------------- input */

  private toLogical(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  }

  private touch() { this.lastActivity = performance.now(); }

  private bindInput() {
    const cv = this.canvas;
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('pointermove', (e) => {
      this.pointer = this.toLogical(e);
      this.pointerSeen = true;
      this.touch();
    });
    cv.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (this.activePointer !== null && this.activePointer !== e.pointerId) return;
      this.activePointer = e.pointerId;
      this.sfx.unlock();
      this.voice.unlock();
      try { cv.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      this.pointer = this.toLogical(e);
      this.pointerSeen = true;
      this.touch();
      this.onDown(e.pointerType);
    });
    cv.addEventListener('pointerup', (e) => {
      if (this.activePointer !== null && e.pointerId !== this.activePointer) return;
      this.activePointer = null;
      // Touch: finger-down aims, lift fires - "hold the angle, release on the peek".
      if (e.pointerType === 'touch' && this.mode === 'play') {
        this.pointer = this.toLogical(e);
        this.touch();
        this.fire();
      }
    });
    cv.addEventListener('pointercancel', (e) => {
      if (e.pointerId === this.activePointer) this.activePointer = null;
    });
    cv.addEventListener('pointerleave', () => {
      // Leaving the canvas is not activity and must not fire a shot.
    });
    window.addEventListener('keydown', (e) => this.onKey(e));
  }

  private onDown(pointerType: string) {
    const { x, y } = this.pointer;
    switch (this.mode) {
      case 'attract': {
        const b = this.buttons.find((bb) => inBtn(bb, x, y));
        if (b?.id === 'staff') { this.openStaff(); return; }
        if (b?.id === 'map') { this.cycleMap(); return; }
        this.startGame();
        break;
      }
      case 'play': if (pointerType !== 'touch') this.fire(); break;
      case 'staff':
      case 'results':
      case 'board': {
        const b = this.buttons.find((bb) => inBtn(bb, x, y));
        if (b) this.onButton(b.id);
        break;
      }
      default: break;
    }
  }

  private onButton(id: string) {
    if (id === 'again') { this.startGame(); return; }
    if (id === 'staff') { this.openStaff(); return; }
    if (id === 'close') { this.closeStaff(); return; }
    if (id === 'fullscreen') { this.toggleFullscreen(); return; }
    if (id === 'mute') { this.toggleMute(); return; }
    if (id === 'voice') { this.voice.toggle(); return; }
    if (id === 'map') { this.cycleMap(); return; }
    if (id === 'export') { this.exportScores(); return; }
    if (id === 'clear') {
      if (!this.staffConfirm) { this.staffConfirm = true; return; }
      this.store.clear();
      this.staffConfirm = false;
      return;
    }
    if (!id.startsWith('key:')) return;
    const k = id.slice(4);
    this.sfx.key();
    if (k === 'DEL') this.nameStr = this.nameStr.slice(0, -1);
    else if (k === 'OK') this.save();
    else if (this.nameStr.length < 3) this.nameStr += k;
  }

  private onKey(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    this.sfx.unlock();
    this.voice.unlock();
    this.touch();
    const k = e.key;
    if (k === 'm' || k === 'M') { if (this.mode !== 'results') { this.toggleMute(); return; } }
    if (k === 'v' || k === 'V') { if (this.mode !== 'results') { this.voice.toggle(); return; } }
    if (k === 'f' || k === 'F') {
      if (this.mode !== 'results') {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void document.documentElement.requestFullscreen?.();
        return;
      }
    }
    if (k === 'Escape') {
      if (this.mode === 'staff') this.closeStaff();
      else this.toAttract();
      return;
    }
    if ((k === '`' || (k === 'S' && e.shiftKey)) && this.mode !== 'play' && this.mode !== 'results' && this.mode !== 'countdown' && this.mode !== 'ending') {
      if (this.mode === 'staff') this.closeStaff();
      else this.openStaff();
      return;
    }
    switch (this.mode) {
      case 'attract':
        if (k === 'Enter' || k === ' ') { e.preventDefault(); this.startGame(); }
        break;
      case 'play':
        if (k === ' ' || k === 'Enter') { e.preventDefault(); this.fire(); }
        break;
      case 'results':
        if (k === 'Enter') this.save();
        else if (k === 'Backspace') this.nameStr = this.nameStr.slice(0, -1);
        else if (/^[a-zA-Z0-9]$/.test(k) && this.nameStr.length < 3) { this.nameStr += k.toUpperCase(); this.sfx.key(); }
        break;
      case 'board':
        if (k === 'Enter' || k === ' ') { e.preventDefault(); this.startGame(); }
        break;
      default: break;
    }
  }

  /* ---------------------------------------------------------- game flow */

  private cycleMap() {
    this.mapPin = this.mapPin === null ? 'yard' : this.mapPin === 'yard' ? 'quay' : null;
    this.demo = this.newDemo();
    this.bot.repIdx = -1;
    this.fx.clear();
  }

  private toggleMute() {
    this.sfx.muted = !this.sfx.muted;
    this.voice.setMuted(this.sfx.muted);
  }

  private startGame() {
    const seed = this.newSeed();
    this.round = new Round({ duration: CFG.roundSeconds, seed, map: selectMap(seed, this.mapPin) });
    // Drain the first-rep "call" event so countdown doesn't announce it early.
    this.round.update(0, this.pointer);
    this.fx.clear();
    this.dispScore = 0;
    this.nameStr = '';
    this.savedEntry = null;
    this.countdown = CFG.countdownSeconds;
    this.lastTick = -1;
    this.setMode('countdown');
    this.sfx.unlock();
    if (CFG.kiosk && !document.fullscreenElement) void document.documentElement.requestFullscreen?.();
    void this.requestWake();
  }

  private toAttract() {
    this.voice.cancel();
    this.round = null;
    this.fx.clear();
    this.demo = this.newDemo();
    this.bot.repIdx = -1;
    this.setMode('attract');
    this.publish('idle', true);
    void this.releaseWake();
  }

  private openStaff() {
    this.staffFrom = this.mode === 'staff' ? 'attract' : this.mode;
    this.staffConfirm = false;
    this.setMode('staff');
  }

  private closeStaff() {
    const back = this.staffFrom === 'staff' ? 'attract' : this.staffFrom;
    this.setMode(back);
  }

  private toggleFullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.();
  }

  private exportScores() {
    const csv = this.store.exportCsv();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `angle-lock-scores-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  private onVisibility() {
    const hidden = document.hidden;
    this.paused = hidden;
    if (hidden) this.voice.cancel();
    if (!hidden) {
      this.last = performance.now();
      if (this.mode === 'play' || this.mode === 'countdown') void this.requestWake();
    }
  }

  private async requestWake() {
    try {
      const api = navigator.wakeLock;
      if (!api?.request) return;
      this.wake = await api.request('screen');
    } catch { /* unsupported, or the page is not visible yet */ }
  }

  private async releaseWake() {
    try { await this.wake?.release(); } catch { /* already released */ }
    this.wake = null;
  }

  private fire() {
    if (!this.round || this.mode !== 'play') return;
    this.handle(this.round.fire(this.pointer), false);
  }

  private save() {
    if (!this.summary || this.mode !== 'results') return;
    const name = this.nameStr.trim();
    if (!name) return;
    this.commit(name);
  }

  private commit(name: string) {
    const s = this.summary!;
    const entry: ScoreEntry = {
      name, score: s.score, ts: Date.now(), title: s.title, headshots: s.headshots,
      peeks: s.peeks, avgRtMs: s.avgRtMs, bestStreak: s.bestStreak,
    };
    this.savedRank = this.store.rankToday(s.score);
    this.store.add(entry);
    this.savedEntry = entry;
    this.sfx.save();
    this.setMode('board');
    this.publish('results', true);
  }

  private publish(mode: LiveState['mode'], force = false) {
    const r = this.round;
    this.store.publishLive({
      mode,
      score: r?.score ?? 0,
      timeLeft: r?.timeLeft ?? 0,
      streak: r?.streak ?? 0,
      mult: r?.mult ?? 1,
      ts: Date.now(),
    }, force);
  }

  /* ------------------------------------------------------------- events */

  private handle(events: GameEvent[], silent: boolean) {
    for (const e of events) {
      switch (e.type) {
        case 'call':
          if (!silent) {
            this.sfx.call();
            if (this.mode === 'play') this.voice.speak(this.round!.map.angles[e.angle].label);
          }
          break;
        case 'lock': if (!silent) this.sfx.lock(); break;
        case 'peek': if (!silent) this.sfx.peek(); break;
        case 'shot':
          this.fx.ring(e.x, e.y, '#bfefff', 8, 46, 0.22);
          this.fx.kick = 1;
          if (!silent) this.sfx.shot();
          break;
        case 'hit': {
          const head = e.kind === 'head';
          const col = head ? '#5dffa6' : '#ffd24a';
          this.fx.burst(e.x, e.y, head ? '#ff6b7f' : '#ffb35c', head ? 30 : 16);
          this.fx.ring(e.x, e.y, col, 14, 110, 0.45);
          this.fx.shake = head ? 0.5 : 0.25;
          this.fx.flash = head ? 0.55 : 0.25; this.fx.flashColor = col;
          this.fx.floater(e.x, e.y - 70, head ? `HEADSHOT +${e.points}` : `BODY +${e.points}`, col, head ? 52 : 40);
          if (head && e.preAimed) this.fx.floater(e.x, e.y - 118, 'PRE-AIMED', '#2ee6ff', 32, 1.0);
          if (head && e.mult > 1) this.fx.floater(e.x, e.y - 150, `x${e.mult} STREAK`, '#ffd24a', 28, 1.0);
          if (!silent) this.sfx.hit(head);
          break;
        }
        case 'miss':
          this.fx.floater(e.x, e.y - 40, `MISS ${e.delta}`, '#ff8f9d', 34);
          if (!silent) this.sfx.miss();
          break;
        case 'early':
          this.fx.floater(e.x, e.y - 40, `TOO EARLY ${e.delta}`, '#ff6b7f', 40);
          this.fx.flash = 0.3; this.fx.flashColor = '#ff3b5c';
          if (!silent) this.sfx.bad();
          break;
        case 'friendly':
          this.fx.floater(e.x, e.y - 40, `FRIENDLY FIRE ${e.delta}`, '#ff6b7f', 44);
          this.fx.shake = 0.35; this.fx.flash = 0.5; this.fx.flashColor = '#ff3b5c';
          if (!silent) this.sfx.bad();
          break;
        case 'timeout': {
          const a = (silent ? this.demo : this.round!).map.angles[e.angle];
          this.fx.floater(a.head.x, a.head.y - 60, 'TOO SLOW', '#9db9d6', 36);
          if (!silent) this.sfx.miss();
          break;
        }
        case 'end': break;
        default: break;
      }
    }
  }

  /* ------------------------------------------------------------- update */

  private updateBot(dt: number) {
    const r = this.demo;
    const rep = r.rep;
    const b = this.bot;
    if (b.repIdx !== rep.idx) {
      b.repIdx = rep.idx;
      b.jx = (Math.random() - 0.5) * 12;
      b.jy = (Math.random() - 0.5) * 12;
      b.rt = 0.17 + Math.random() * 0.12;
      b.shot = false;
    }
    const a = r.map.angles[rep.angleIdx];
    const tx = a.head.x + b.jx, ty = a.head.y + b.jy;
    const k = 1 - Math.exp(-dt * (rep.state === 'call' ? 6 : 12));
    b.x += (tx - b.x) * k;
    b.y += (ty - b.y) * k;
    if (rep.state === 'peek' && !b.shot && rep.t - rep.peekAt >= b.rt) {
      b.shot = true;
      this.handle(r.fire({ x: b.x, y: b.y }), true);
    }
    this.handle(r.update(dt, { x: b.x, y: b.y }), true);
  }

  private update(dt: number, now: number) {
    this.fx.update(dt);
    const idleFor = (now - this.lastActivity) / 1000;
    switch (this.mode) {
      case 'attract':
      case 'staff':
        this.updateBot(dt);
        break;
      case 'countdown': {
        this.countdown -= dt;
        const n = Math.ceil(this.countdown);
        if (n !== this.lastTick && n > 0) { this.lastTick = n; this.sfx.tick(); }
        if (this.countdown <= 0) {
          this.sfx.go();
          this.setMode('play');
          this.voice.speak(this.round!.map.angles[this.round!.rep.angleIdx].label);
          this.hintReps = 3;
        }
        this.publish('countdown');
        break;
      }
      case 'play': {
        const r = this.round!;
        const ev = r.update(dt, this.pointer);
        this.handle(ev, false);
        this.dispScore += (r.score - this.dispScore) * (1 - Math.exp(-dt * 12));
        if (r.over) {
          this.voice.cancel();
          this.endingT = 0;
          this.dispScore = r.score;
          this.sfx.end();
          this.setMode('ending');
        } else if (idleFor > CFG.idlePlay) {
          this.toAttract(); // player walked away mid-round
        }
        this.publish('play');
        break;
      }
      case 'ending':
        this.endingT += dt;
        if (this.endingT >= ENDING_SECONDS) {
          this.summary = this.round!.summary();
          this.resultsT = 0;
          this.nameStr = '';
          this.dispScore = 0;
          this.setMode('results');
          this.publish('results', true);
        }
        break;
      case 'results': {
        this.resultsT += dt;
        const target = this.summary!.score;
        const k = Math.min(1, this.resultsT / 1.4);
        this.dispScore = target * (1 - Math.pow(1 - k, 3));
        if (idleFor > CFG.idleResults) {
          // Walked away without entering a tag: keep the score only if it ranks.
          if (this.store.rankToday(this.summary!.score) <= 10 && this.summary!.score > 0) this.commit('---');
          this.toAttract();
        }
        break;
      }
      case 'board':
        if (idleFor > CFG.idleBoard) this.toAttract();
        break;
    }
  }

  /* --------------------------------------------------------------- draw */

  private draw() {
    const c = this.ctx;
    c.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    c.clearRect(0, 0, W, H);
    const now = performance.now();
    const idleLeft = (limit: number) => limit - (now - this.lastActivity) / 1000;
    const showPointer = this.pointerSeen && (this.mode === 'play' || this.mode === 'countdown' || this.mode === 'ending');

    if (this.mode === 'attract') {
      drawScene(c, { round: this.demo, layers: this.layers[this.demo.map.id], fx: this.fx, time: this.time, pointer: null, showAim: true });
      drawCrosshair(c, this.bot.x, this.bot.y, this.demo, this.fx.kick);
      this.buttons = drawAttract(c, this.time, this.store.top(5, 'today'), this.sfx.muted, this.store.todayChampion(), this.mapPin);
      return;
    }

    if (this.mode === 'staff') {
      drawScene(c, { round: this.demo, layers: this.layers[this.demo.map.id], fx: this.fx, time: this.time, pointer: null, showAim: true });
      this.buttons = drawStaff(c, {
        muted: this.sfx.muted,
        voiceEnabled: this.voice.enabled,
        fullscreen: !!document.fullscreenElement,
        confirmClear: this.staffConfirm,
        pausedHint: this.paused,
        mapPin: this.mapPin,
      });
      return;
    }

    const r = this.round!;
    drawScene(c, { round: r, layers: this.layers[r.map.id], fx: this.fx, time: this.time, pointer: this.pointer, showAim: this.mode !== 'results' && this.mode !== 'board' });
    if (this.mode === 'play' || this.mode === 'countdown' || this.mode === 'ending') {
      drawHud(c, r, this.dispScore, this.time, this.mode === 'play' && r.rep.idx < this.hintReps);
      if (showPointer) drawCrosshair(c, this.pointer.x, this.pointer.y, this.mode === 'play' ? r : null, this.fx.kick);
    }
    if (this.mode === 'countdown') drawCountdown(c, this.countdown, this.time);
    if (this.mode === 'ending') drawEnding(c, this.endingT);
    if (this.mode === 'results') {
      this.buttons = drawResults(c, {
        summary: this.summary!, dispScore: this.dispScore, name: this.nameStr,
        rankPreview: this.store.rankToday(this.summary!.score), idleLeft: idleLeft(CFG.idleResults),
        idleTotal: CFG.idleResults, time: this.time,
      });
      if (this.pointerSeen) drawCrosshair(c, this.pointer.x, this.pointer.y, null, 0);
    }
    if (this.mode === 'board') {
      this.buttons = drawBoard(c, {
        entries: this.store.top(8, 'today'), hiTs: this.savedEntry?.ts ?? null, rank: this.savedRank,
        name: this.savedEntry?.name ?? '', score: this.savedEntry?.score ?? 0,
        idleLeft: idleLeft(CFG.idleBoard), idleTotal: CFG.idleBoard, time: this.time,
      });
      if (this.pointerSeen) drawCrosshair(c, this.pointer.x, this.pointer.y, null, 0);
    }
    if (this.sfx.muted && this.mode !== 'results') text(c, 'SOUND OFF', W - 30, H - 24, { size: 20, align: 'right', color: 'rgba(160,190,220,0.6)' });
  }

  /* -------------------------------------------------------------- debug */

  /** Read-only snapshot used by the e2e test (only exposed with ?debug). */
  snapshot() {
    const r = this.round;
    const rep = r?.rep;
    const rect = this.canvas.getBoundingClientRect();
    return {
      mode: this.mode,
      map: r?.map.id ?? null,
      mapPin: this.mapPin,
      voice: { enabled: this.voice.enabled, supported: this.voice.supported, lastSpokenText: this.voice.lastSpokenText },
      score: r?.score ?? 0,
      streak: r?.streak ?? 0,
      timeLeft: r?.timeLeft ?? 0,
      stats: r?.stats ?? null,
      name: this.nameStr,
      summary: this.summary,
      title: this.summary ? titleFor(this.summary.score).name : null,
      canvas: { x: rect.left, y: rect.top, w: rect.width, h: rect.height },
      rep: rep && r ? {
        idx: rep.idx, state: rep.state, angle: rep.angleIdx, label: r.map.angles[rep.angleIdx].label, head: r.map.angles[rep.angleIdx].head,
        hitR: r.map.angles[rep.angleIdx].hitR, allyVisible: r.allyVisible(), locked: rep.locked,
        sincePeek: rep.state === 'peek' ? rep.t - rep.peekAt : null,
      } : null,
      demo: { state: this.demo.rep.state, angle: this.demo.rep.angleIdx, map: this.demo.map.id },
      pointerDist: rep && r ? dist(this.pointer.x, this.pointer.y, r.map.angles[rep.angleIdx].head.x, r.map.angles[rep.angleIdx].head.y) : null,
      paused: this.paused,
      champion: this.store.todayChampion()?.name ?? null,
    };
  }

  /** Test hook: simulate a hidden tab without stubbing document.hidden. */
  setPaused(v: boolean) {
    this.paused = v;
    if (v) this.voice.cancel();
    if (!v) this.last = performance.now();
  }
}
