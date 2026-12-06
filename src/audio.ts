/** Tiny WebAudio synth: every sound is generated here, nothing is sampled or imported. */
export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  muted = false;

  unlock() {
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.45;
        this.master.connect(this.ctx.destination);
      } catch { return; }
    }
    void this.ctx.resume?.();
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, delay = 0) {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol: number, delay = 0) {
    if (!this.ctx || !this.master || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(g).connect(this.master);
    src.start(t);
  }

  call() { this.tone(660, 0.09, 'square', 0.12); this.tone(990, 0.12, 'square', 0.12, undefined, 0.1); }
  lock() { this.tone(1400, 0.06, 'triangle', 0.18); }
  peek() { this.noise(0.12, 0.08); }
  shot() { this.noise(0.09, 0.28); this.tone(180, 0.1, 'sawtooth', 0.18, 60); }
  hit(head: boolean) {
    this.tone(1500, 0.09, 'triangle', 0.25);
    this.tone(head ? 2400 : 1900, 0.14, 'triangle', 0.22, undefined, 0.07);
  }
  miss() { this.tone(120, 0.16, 'sawtooth', 0.16, 70); }
  bad() { this.tone(150, 0.12, 'square', 0.18, 90); this.tone(110, 0.16, 'square', 0.18, 70, 0.12); }
  tick() { this.tone(520, 0.08, 'square', 0.14); }
  go() { this.tone(880, 0.25, 'square', 0.16); this.tone(1320, 0.3, 'square', 0.14, undefined, 0.05); }
  end() { this.tone(330, 0.5, 'sawtooth', 0.2, 165); this.tone(247, 0.6, 'sawtooth', 0.18, 123, 0.18); }
  key() { this.tone(900, 0.04, 'triangle', 0.12); }
  save() { this.tone(660, 0.08, 'triangle', 0.2); this.tone(990, 0.08, 'triangle', 0.2, undefined, 0.08); this.tone(1320, 0.16, 'triangle', 0.2, undefined, 0.16); }
}
