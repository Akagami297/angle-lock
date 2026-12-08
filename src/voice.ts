const VOICE_KEY = 'anglelock.v1.voice';

/** Optional Web Speech callouts; callers unlock on a gesture and cancel when leaving play. */
export class Voice {
  private muted = false;
  private voiceEnabled = true;
  private unlocked = false;
  private lastText: string | null = null;

  constructor(private readonly forcedOff = false) {
    try { this.voiceEnabled = localStorage.getItem(VOICE_KEY) !== 'false'; } catch { /* default on */ }
  }

  get enabled(): boolean { return !this.forcedOff && this.voiceEnabled; }

  get supported(): boolean {
    try {
      return typeof window !== 'undefined' && !!window.speechSynthesis &&
        typeof window.speechSynthesis.speak === 'function' &&
        typeof window.speechSynthesis.cancel === 'function' &&
        typeof SpeechSynthesisUtterance === 'function';
    } catch { return false; }
  }

  get lastSpokenText(): string | null { return this.lastText; }

  unlock(): void { this.unlocked = true; }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) this.cancel();
  }

  toggle(): void {
    this.voiceEnabled = !this.voiceEnabled;
    try { localStorage.setItem(VOICE_KEY, String(this.voiceEnabled)); } catch { /* keep preference in memory */ }
    if (!this.voiceEnabled) this.cancel();
  }

  speak(text: string): void {
    if (!this.unlocked || this.muted || !this.enabled || !this.supported) return;
    try {
      if (typeof document !== 'undefined' && document.hidden) return;
      const synth = window.speechSynthesis;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.rate = 1.15;
      try {
        const english = synth.getVoices().find(voice => /^en(?:[-_]|$)/i.test(voice.lang));
        if (english) utterance.voice = english;
      } catch { /* use the default voice */ }
      synth.cancel();
      synth.speak(utterance);
      this.lastText = text;
    } catch { /* speech is optional */ }
  }

  cancel(): void {
    try { if (typeof window !== 'undefined') window.speechSynthesis?.cancel(); } catch { /* optional */ }
  }
}