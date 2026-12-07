import '@fontsource/rajdhani/latin-500.css';
import '@fontsource/rajdhani/latin-600.css';
import '@fontsource/rajdhani/latin-700.css';
import './style.css';
import { App } from './app';
import { Sfx } from './audio';
import { CFG } from './config';
import { Store } from './storage';
import { mountTv } from './tv';

async function boot() {
  const root = document.getElementById('app')!;
  const store = new Store();
  try {
    await Promise.all(['500', '600', '700'].map((w) => document.fonts.load(`${w} 40px Rajdhani`)));
  } catch { /* system font fallback is fine */ }

  const isTv = location.hash.startsWith('#/tv');
  document.body.classList.toggle('is-tv', isTv);
  document.title = isTv ? 'Angle Lock - live board' : 'Angle Lock - booth mini-game';
  window.addEventListener('hashchange', () => location.reload());

  if (isTv) {
    mountTv(root, store);
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.id = 'game';
  root.appendChild(canvas);
  const app = new App(canvas, store, new Sfx());
  app.start();
  if (CFG.debug) (window as unknown as { __al: { snapshot: () => unknown; setPaused: (v: boolean) => void } }).__al = { snapshot: () => app.snapshot(), setPaused: (v: boolean) => app.setPaused(v) };
}

void boot();
