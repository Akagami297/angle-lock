import { Store, type LiveState, type ScoreEntry } from './storage';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const fmt = (n: number) => n.toLocaleString('en-US');

function rows(list: ScoreEntry[], n: number, hi: Set<number>): string {
  let out = '';
  for (let i = 0; i < n; i++) {
    const e = list[i];
    const medal = i < 3 ? ` m${i + 1}` : '';
    out += e
      ? `<li class="row${medal}${hi.has(e.ts) ? ' fresh' : ''}" data-ts="${e.ts}"><span class="rk">${i + 1}</span><span class="nm">${esc(e.name)}</span><span class="tt">${esc(e.title)}</span><span class="sc">${fmt(e.score)}</span></li>`
      : `<li class="row empty"><span class="rk">${i + 1}</span><span class="nm">- - -</span><span class="tt"></span><span class="sc"></span></li>`;
  }
  return out;
}

/** Second-screen leaderboard. Same origin as the game, so it needs no network: it hears about
 *  new scores and live round state through BroadcastChannel / localStorage events. */
export function mountTv(root: HTMLElement, store: Store) {
  root.innerHTML = `
    <div class="tv-wrap"><div class="tv" id="tv">
      <header>
        <div class="brand"><span class="logo">ANGLE LOCK</span><span class="sub">LIVE BOARD</span></div>
        <div class="clock" id="clock"></div>
      </header>
      <main>
        <section class="col"><h2>TODAY'S TOP 10</h2><ol id="today"></ol></section>
        <section class="col"><h2>ALL-TIME TOP 10</h2><ol id="all"></ol></section>
      </main>
      <footer>
        <div class="live" id="live"></div>
        <div class="note">Hold the call &middot; crack the peek &middot; 90 seconds at the cabinet</div>
      </footer>
    </div></div>`;
  const $ = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!;
  const known = new Set<number>(store.getAll().map((e) => e.ts));
  const fresh = new Map<number, number>();

  const renderBoards = () => {
    const all = store.getAll();
    for (const e of all) if (!known.has(e.ts)) { known.add(e.ts); fresh.set(e.ts, Date.now() + 8000); }
    for (const [ts, until] of fresh) if (until < Date.now()) fresh.delete(ts);
    const hi = new Set(fresh.keys());
    $('today').innerHTML = rows(store.top(10, 'today'), 10, hi);
    $('all').innerHTML = rows(store.top(10, 'all'), 10, hi);
  };

  let live: LiveState | null = store.getLive();
  const renderLive = () => {
    const el = $('live');
    const stale = !live || Date.now() - live.ts > 6000;
    if (stale || live!.mode === 'idle') {
      el.className = 'live idle';
      el.innerHTML = `<span class="dot"></span><b>CABINET READY</b><span>step up and play</span>`;
    } else if (live!.mode === 'countdown') {
      el.className = 'live on';
      el.innerHTML = `<span class="dot"></span><b>GET READY</b><span>a challenger is up</span>`;
    } else if (live!.mode === 'play') {
      el.className = 'live on';
      el.innerHTML = `<span class="dot"></span><b>NOW PLAYING</b><span class="big">${fmt(live!.score)}</span><span>${Math.ceil(live!.timeLeft)}s left</span><span>streak ${live!.streak} &middot; x${live!.mult}</span>`;
    } else {
      el.className = 'live idle';
      el.innerHTML = `<span class="dot"></span><b>LAST RUN</b><span class="big">${fmt(live!.score)}</span><span>next player up</span>`;
    }
  };

  const tickClock = () => {
    $('clock').textContent = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' }).toUpperCase();
  };

  store.onScores(renderBoards);
  store.onLive((l) => { live = l; renderLive(); });
  // Slow poll as a last resort (e.g. a browser that fires neither event across windows).
  setInterval(() => { renderBoards(); live = store.getLive() ?? live; renderLive(); tickClock(); }, 1500);
  renderBoards(); renderLive(); tickClock();

  window.addEventListener('keydown', (e) => {
    if (e.key === 'f' || e.key === 'F') {
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen?.();
    }
    // Staff-only: Shift+Delete wipes the board after a confirm (new day / new event).
    if (e.shiftKey && e.key === 'Delete' && window.confirm('Clear ALL scores on this device?')) store.clear();
  });
}
