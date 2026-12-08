import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Voice } from '../src/voice';

const KEY = 'anglelock.v1.voice';

class FakeUtterance {
  lang = '';
  rate = 1;
  voice: SpeechSynthesisVoice | null = null;

  constructor(public text: string) {}
}

describe('Voice', () => {
  let values: Map<string, string>;
  let voices: SpeechSynthesisVoice[];
  let hidden: { hidden: boolean };
  let synth: {
    cancel: ReturnType<typeof vi.fn>;
    speak: ReturnType<typeof vi.fn>;
    getVoices: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    values = new Map();
    voices = [];
    hidden = { hidden: false };
    synth = {
      cancel: vi.fn(),
      speak: vi.fn(),
      getVoices: vi.fn(() => voices)
    };
    vi.stubGlobal('window', { speechSynthesis: synth });
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
    vi.stubGlobal('document', hidden);
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value)
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it('defaults on but waits for unlock, then cancels the queue and speaks', () => {
    const voice = new Voice();
    expect(voice.enabled).toBe(true);
    expect(voice.supported).toBe(true);
    expect(voice.lastSpokenText).toBeNull();
    voice.speak('ARCH');
    expect(synth.speak).not.toHaveBeenCalled();
    voice.unlock();
    voice.speak('ARCH');
    expect(synth.cancel).toHaveBeenCalledTimes(1);
    expect(synth.cancel.mock.invocationCallOrder[0]).toBeLessThan(synth.speak.mock.invocationCallOrder[0]);
    expect(synth.speak).toHaveBeenCalledTimes(1);
    expect(synth.speak.mock.calls[0][0]).toMatchObject({ text: 'ARCH', lang: 'en-US', rate: 1.15, voice: null });
    expect(voice.lastSpokenText).toBe('ARCH');
    voice.speak('PIPE');
    expect(synth.cancel).toHaveBeenCalledTimes(2);
    expect(voice.lastSpokenText).toBe('PIPE');
  });

  it('uses the default voice until an English voice becomes available', () => {
    const voice = new Voice();
    voice.unlock();
    voices = [{ lang: 'fr-FR' } as SpeechSynthesisVoice];
    voice.speak('ARCH');
    expect(synth.speak.mock.calls[0][0].voice).toBeNull();
    const english = { lang: 'en-GB' } as SpeechSynthesisVoice;
    voices = [{ lang: 'fr-FR' } as SpeechSynthesisVoice, english];
    voice.speak('DOCK');
    expect(synth.speak.mock.calls[1][0].voice).toBe(english);
  });

  it('persists the voice preference independently of global mute', () => {
    const voice = new Voice();
    voice.unlock();
    voice.speak('ARCH');
    voice.toggle();
    expect(voice.enabled).toBe(false);
    expect(values.get(KEY)).toBe('false');
    expect(synth.cancel).toHaveBeenCalledTimes(2);
    voice.setMuted(true);
    voice.setMuted(false);
    expect(voice.enabled).toBe(false);
    expect(values.get(KEY)).toBe('false');
    voice.speak('PIPE');
    expect(synth.speak).toHaveBeenCalledTimes(1);
    const restored = new Voice();
    expect(restored.enabled).toBe(false);
    restored.toggle();
    expect(restored.enabled).toBe(true);
    expect(values.get(KEY)).toBe('true');
    expect(new Voice().enabled).toBe(true);
    restored.toggle();
    expect(restored.enabled).toBe(false);
  });

  it('temporarily mutes speech without changing the enabled preference or storage', () => {
    const voice = new Voice();
    voice.unlock();
    voice.speak('ARCH');
    voice.setMuted(true);
    expect(voice.enabled).toBe(true);
    expect(values.has(KEY)).toBe(false);
    expect(synth.cancel).toHaveBeenCalledTimes(2);
    voice.speak('PIPE');
    expect(synth.speak).toHaveBeenCalledTimes(1);
    voice.setMuted(false);
    expect(values.has(KEY)).toBe(false);
    voice.speak('DOCK');
    expect(synth.speak).toHaveBeenCalledTimes(2);
    expect(voice.lastSpokenText).toBe('DOCK');
  });

  it('toggles the voice preference while global mute remains active', () => {
    const voice = new Voice();
    voice.unlock();
    voice.setMuted(true);
    voice.toggle();
    expect(voice.enabled).toBe(false);
    expect(values.get(KEY)).toBe('false');
    voice.toggle();
    expect(voice.enabled).toBe(true);
    expect(values.get(KEY)).toBe('true');
    voice.speak('ARCH');
    expect(synth.speak).not.toHaveBeenCalled();
    voice.setMuted(false);
    voice.speak('ARCH');
    expect(synth.speak).toHaveBeenCalledOnce();
  });

  it('forces speech off without changing the saved preference on construction', () => {
    values.set(KEY, 'true');
    const voice = new Voice(true);
    voice.unlock();
    expect(voice.enabled).toBe(false);
    expect(values.get(KEY)).toBe('true');
    voice.setMuted(false);
    voice.speak('ARCH');
    expect(voice.enabled).toBe(false);
    expect(synth.speak).not.toHaveBeenCalled();
    expect(new Voice().enabled).toBe(true);
    voice.toggle();
    expect(voice.enabled).toBe(false);
    expect(values.get(KEY)).toBe('false');
    voice.toggle();
    expect(voice.enabled).toBe(false);
    expect(new Voice().enabled).toBe(true);
  });

  it('does not speak while hidden and exposes explicit cancellation', () => {
    const voice = new Voice();
    voice.unlock();
    hidden.hidden = true;
    voice.speak('ARCH');
    expect(synth.speak).not.toHaveBeenCalled();
    expect(voice.lastSpokenText).toBeNull();
    voice.cancel();
    expect(synth.cancel).toHaveBeenCalledOnce();
    hidden.hidden = false;
    voice.speak('PIPE');
    expect(voice.lastSpokenText).toBe('PIPE');
    voice.cancel();
    expect(voice.lastSpokenText).toBe('PIPE');
  });

  it('silently handles missing speech APIs and missing browser globals', () => {
    vi.stubGlobal('window', {});
    let voice = new Voice();
    expect(voice.supported).toBe(false);
    expect(() => { voice.unlock(); voice.speak('ARCH'); voice.cancel(); voice.setMuted(true); }).not.toThrow();
    vi.stubGlobal('window', { speechSynthesis: synth });
    vi.stubGlobal('SpeechSynthesisUtterance', undefined);
    voice = new Voice();
    expect(voice.supported).toBe(false);
    expect(() => voice.speak('ARCH')).not.toThrow();
    vi.stubGlobal('window', undefined);
    vi.stubGlobal('localStorage', undefined);
    vi.stubGlobal('document', undefined);
    voice = new Voice();
    expect(voice.enabled).toBe(true);
    expect(voice.supported).toBe(false);
    expect(() => { voice.unlock(); voice.speak('ARCH'); voice.toggle(); }).not.toThrow();
  });

  it('keeps working if storage or voice enumeration throws', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('denied'); },
      setItem: () => { throw new Error('denied'); }
    });
    synth.getVoices.mockImplementation(() => { throw new Error('unavailable'); });
    const voice = new Voice();
    expect(voice.enabled).toBe(true);
    expect(() => { voice.toggle(); voice.toggle(); voice.setMuted(true); voice.setMuted(false); voice.unlock(); voice.speak('ARCH'); }).not.toThrow();
    expect(synth.speak.mock.calls[0][0].voice).toBeNull();
    expect(voice.lastSpokenText).toBe('ARCH');
  });

  it('contains synthesis exceptions and only records successful submissions', () => {
    const voice = new Voice();
    voice.unlock();
    synth.cancel.mockImplementationOnce(() => { throw new Error('cancel failed'); });
    expect(() => voice.speak('ARCH')).not.toThrow();
    expect(synth.speak).not.toHaveBeenCalled();
    expect(voice.lastSpokenText).toBeNull();
    synth.speak.mockImplementationOnce(() => { throw new Error('speak failed'); });
    expect(() => voice.speak('PIPE')).not.toThrow();
    expect(voice.lastSpokenText).toBeNull();
    voice.speak('DOCK');
    synth.speak.mockImplementationOnce(() => { throw new Error('speak failed'); });
    voice.speak('SPIRE');
    expect(voice.lastSpokenText).toBe('DOCK');
    synth.cancel.mockImplementationOnce(() => { throw new Error('cancel failed'); });
    expect(() => voice.cancel()).not.toThrow();
  });

  it('handles inaccessible speech APIs and utterance construction failures', () => {
    vi.stubGlobal('window', {
      get speechSynthesis() { throw new Error('denied'); }
    });
    const voice = new Voice();
    voice.unlock();
    expect(voice.supported).toBe(false);
    expect(() => { voice.speak('ARCH'); voice.cancel(); }).not.toThrow();
    vi.stubGlobal('window', { speechSynthesis: synth });
    vi.stubGlobal('SpeechSynthesisUtterance', class {
      constructor() { throw new Error('unavailable'); }
    });
    expect(voice.supported).toBe(true);
    expect(() => voice.speak('ARCH')).not.toThrow();
    expect(synth.speak).not.toHaveBeenCalled();
    expect(voice.lastSpokenText).toBeNull();
  });
});