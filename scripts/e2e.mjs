// End-to-end check: builds nothing itself (run `npm run build` first). Starts `vite preview`,
// drives the real game in headless Chrome with a real mouse/touch, and asserts the booth loop:
// attract -> countdown -> round -> results -> tag entry -> leaderboard -> second-screen sync -> auto-reset.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const PORT = 4173;
const BASE = `http://localhost:${PORT}`;
const SHOTS = new URL('../screens/', import.meta.url).pathname;
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
mkdirSync(SHOTS, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`);
  if (!ok) failures++;
};

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(BASE); if (r.ok) return; } catch { /* retry */ }
    await sleep(250);
  }
  throw new Error('preview server did not start');
}

const snap = (page) => page.evaluate(() => window.__al.snapshot());
async function until(page, pred, timeout = 30000, label = '') {
  const t0 = Date.now();
  for (;;) {
    const s = await snap(page);
    if (pred(s)) return s;
    if (Date.now() - t0 > timeout) throw new Error(`timeout waiting for ${label || pred}; last mode=${s.mode}`);
    await sleep(15);
  }
}
const toScreen = (s, x, y) => ({ x: s.canvas.x + (x / 1600) * s.canvas.w, y: s.canvas.y + (y / 900) * s.canvas.h });

const vite = new URL('../node_modules/vite/bin/vite.js', import.meta.url).pathname;
const server = spawn(process.execPath, [vite, 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore', detached: false });
let browser;
try {
  await waitForServer();
  browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  const game = await ctx.newPage();
  await game.addInitScript(() => {
    window.__speech = { spoken: [], cancels: 0, cancelStates: [] };
    window.SpeechSynthesisUtterance = class {
      constructor(text) { this.text = text; }
    };
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
      getVoices: () => [{ lang: 'en-US', name: 'Test English' }],
      addEventListener: () => {},
      cancel: () => { window.__speech.cancels++; window.__speech.cancelStates.push(window.__al?.snapshot()); },
      speak: (utterance) => {
        const s = window.__al?.snapshot();
        window.__speech.spoken.push({ text: utterance.text, rate: utterance.rate, mode: s?.mode, rep: s?.rep });
      },
    } });
    window.__banner = {};
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, x, y, ...rest) {
      if (text === 'HOLD' && y === 152) window.__banner.holdRight = x + this.measureText(text).width;
      if (['LAMP', 'CRATEWALK', 'HOIST', 'GANGWAY', 'STERN'].includes(text) && y === 156) {
        const left = this.textAlign === 'center' ? x - this.measureText(text).width / 2 : x;
        window.__banner[text] = { holdRight: window.__banner.holdRight, labelLeft: left };
      }
      return fillText.call(this, text, x, y, ...rest);
    };
  });
  const errors = [];
  game.on('pageerror', (e) => errors.push(String(e)));
  game.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  /* ---- fixture: a believable board so screenshots look like a real event day ---- */
  await game.goto(`${BASE}/?debug=1`);
  const now = Date.now();
  const fixtures = [
    ['KAI', 12420, 'SHARPSHOOTER', 0], ['MIA', 8310, 'CONTENDER', 1], ['RIO', 5120, 'CONTENDER', 2],
    ['NOA', 3890, 'CONTENDER', 3], ['ZEN', 2750, 'CONTENDER', 4], ['LEO', 2210, 'CONTENDER', 5],
    ['EVA', 1630, 'CONTENDER', 6], ['SKY', 990, 'ROOKIE', 7], ['BOB', 410, 'ROOKIE', 8],
  ].map(([name, score, title, i]) => ({ name, score, title, ts: now - (i + 1) * 600000, headshots: 8, peeks: 12, avgRtMs: 310, bestStreak: 5 }));
  const allTime = [['ACE', 45200, 'LEGEND'], ['VEX', 24800, 'ORACLE'], ['JAY', 13200, 'SHARPSHOOTER']]
    .map(([name, score, title], i) => ({ name, score, title, ts: now - (2 + i) * 86400000, headshots: 20, peeks: 24, avgRtMs: 240, bestStreak: 14 }));
  await game.evaluate((rows) => { localStorage.clear(); localStorage.setItem('anglelock.v1.scores', JSON.stringify(rows)); }, [...fixtures, ...allTime]);

  /* ---- second screen opens first so it must pick up everything via sync ---- */
  const tv = await ctx.newPage();
  tv.on('pageerror', (e) => errors.push('tv: ' + String(e)));
  await tv.setViewportSize({ width: 1600, height: 900 });
  await tv.goto(`${BASE}/#/tv`);
  await tv.waitForSelector('#today .row');
  check('TV board renders existing scores offline', (await tv.locator('#today .row .nm').first().textContent()) === 'KAI');

  /* ---- 1. attract screen ---- */
  await game.goto(`${BASE}/?debug=1&round=${process.env.FULL ? 90 : 18}&seed=8&countdown=1&idle=60&resultIdle=60&boardIdle=60`);
  await game.bringToFront();
  await game.waitForFunction(() => window.__al);
  let s = await until(game, (x) => x.mode === 'attract' && x.demo.state === 'peek', 20000, 'demo peek');
  await game.screenshot({ path: SHOTS + '01-attract.png' });
  check('attract loop shows the self-playing demo', s.mode === 'attract');
  check('attract demo never speaks', (await game.evaluate(() => window.__speech.spoken.length)) === 0);
  const attractMap = toScreen(s, 243, 34);
  for (const pin of ['yard', 'quay', null]) {
    await game.mouse.click(attractMap.x, attractMap.y);
    s = await snap(game);
    check('attract map selector cycles without starting', s.mode === 'attract' && s.mapPin === pin && (!pin || s.demo.map === pin), `pin=${s.mapPin} demo=${s.demo.map}`);
  }

  /* ---- 2. play a real round with the real mouse ---- */
  await game.mouse.move(800, 450);
  await game.mouse.click(800, 450); // anywhere starts
  s = await until(game, (x) => x.mode === 'countdown', 3000, 'countdown');
  check('click starts the countdown', s.mode === 'countdown');
  s = await until(game, (x) => x.mode === 'play', 5000, 'play');
  check('round begins after countdown', s.mode === 'play');
  check('unpinned even seed selects yard', s.map === 'yard', `map=${s.map}`);

  let earlyDone = false, peekShot = false, hitShot = false, liveChecked = false;
  let playing = true;
  while (playing) {
    s = await snap(game);
    if (s.mode !== 'play') break;
    const r = s.rep;
    if (r) {
      const p = toScreen(s, r.head.x, r.head.y);
      if (r.state === 'call') {
        await game.mouse.move(p.x, p.y);
        // Deliberately jump the gun once: must cost points and be counted as "early".
        if (r.idx === 1 && !earlyDone && !r.allyVisible) { await sleep(120); await game.mouse.click(p.x, p.y); earlyDone = true; }
      } else if (r.state === 'peek') {
        await game.mouse.move(p.x, p.y);
        if (!peekShot && r.sincePeek > 0.03) { peekShot = true; await game.screenshot({ path: SHOTS + '02-gameplay-peek.png' }); }
        if (r.sincePeek > 0.22) {
          await game.mouse.click(p.x, p.y);
          if (!hitShot && s.stats.headshots >= 1) { hitShot = true; await sleep(140); await game.screenshot({ path: SHOTS + '03-headshot.png' }); }
        }
      }
    }
    if (!liveChecked && s.timeLeft < 12 && s.stats.headshots >= 2) {
      liveChecked = true;
      const txt = await tv.locator('#live').textContent();
      check('second screen shows live round state (NOW PLAYING)', /NOW PLAYING/.test(txt || ''), txt?.trim().slice(0, 60));
    }
    await sleep(8);
  }
  s = await until(game, (x) => x.mode === 'results', 8000, 'results');
  const sum = s.summary;
  check('round ended on its own timer and reached results', s.mode === 'results');
  check('score is positive', sum.score > 0, `score=${sum.score} title=${sum.title}`);
  check('headshots landed (>=4)', sum.headshots >= 4, `${sum.headshots}/${sum.peeks}`);
  check('pre-aim detected for pre-aimed peeks', sum.preAims >= 4, `preAims=${sum.preAims}`);
  check('early shot was penalised and counted', s.stats.early === 1, `early=${s.stats.early}`);
  check('best streak tracked', sum.bestStreak >= 3, `bestStreak=${sum.bestStreak}`);
  const spoken = await game.evaluate(() => window.__speech.spoken);
  check('voice speaks each called angle including the first rep', spoken.length >= 4 && spoken[0].rep.idx === 0 && spoken.at(-1).rep.idx === s.rep.idx && spoken.every((v, i) => v.mode === 'play' && v.text === v.rep.label && v.rate === 1.15 && v.rep.idx === i), JSON.stringify(spoken.map((v) => `${v.rep.idx}:${v.text}`)));
  check('debug snapshot exposes voice state', s.voice.supported && s.voice.enabled && s.voice.lastSpokenText === spoken.at(-1)?.text);
  check('round end cancels speech', await game.evaluate(() => window.__speech.cancelStates.some((state) => state?.mode === 'play' && state.timeLeft === 0)));

  /* ---- 3. tag entry + leaderboard ---- */
  await sleep(1700); // let the count-up animation finish for the screenshot
  await game.keyboard.type('v');
  check('V remains a tag character on results', (await snap(game)).name === 'V' && (await snap(game)).voice.enabled);
  await game.keyboard.press('Backspace');
  await game.keyboard.type('zed', { delay: 60 });
  s = await snap(game);
  check('keyboard tag entry works (uppercased, max 3)', s.name === 'ZED', `name=${s.name}`);
  await game.screenshot({ path: SHOTS + '04-results-name-entry.png' });
  await game.keyboard.press('Backspace');
  const okPos = toScreen(s, 1170 - (7 * 70 + 6 * 10) / 2 + 6 * 80 + 35, 352 + 3 * 80 + 35); // on-screen OK key
  const dPos = toScreen(s, 1170 - (7 * 70 + 6 * 10) / 2 + 2 * 80 + 35, 352 + 80 + 35);      // on-screen "J" key? (row2 col3 = J)
  await game.mouse.click(dPos.x, dPos.y);
  s = await snap(game);
  check('on-screen keys work too (ZE + tap)', s.name.length === 3, `name=${s.name}`);
  await game.mouse.click(okPos.x, okPos.y);
  s = await until(game, (x) => x.mode === 'board', 3000, 'board');
  check('OK saves and shows leaderboard', s.mode === 'board');
  const saved = await game.evaluate(() => JSON.parse(localStorage.getItem('anglelock.v1.scores')));
  const mine = saved.find((e) => e.score === sum.score && e.ts > now);
  check('score persisted to localStorage', !!mine && mine.name.length === 3, mine ? `${mine.name} ${mine.score}` : 'not found');
  await sleep(250);
  await game.screenshot({ path: SHOTS + '05-leaderboard.png' });

  /* ---- 4. second screen sync ---- */
  await tv.waitForFunction((sc) => [...document.querySelectorAll('#today .sc')].some((e) => e.textContent.replace(/,/g, '') === String(sc)), sum.score, { timeout: 5000 });
  check('second screen picked up the new score via sync', true);
  await sleep(500);
  await tv.bringToFront();
  await sleep(300);
  await tv.screenshot({ path: SHOTS + '06-second-screen-board.png' });
  await game.bringToFront();

  /* ---- 5. play again + manual reset ---- */
  const again = toScreen(s, 800, 828);
  await game.mouse.click(again.x, again.y);
  s = await until(game, (x) => x.mode === 'countdown', 2000, 'again');
  check('PLAY AGAIN restarts the loop', s.mode === 'countdown');
  await game.keyboard.press('Escape');
  s = await snap(game);
  check('Esc (staff) returns to attract', s.mode === 'attract');

  /* ---- 6. auto-reset behaviours ---- */
  const idle = await ctx.newPage();
  idle.on('pageerror', (e) => errors.push('idle: ' + String(e)));
  await idle.goto(`${BASE}/?debug=1&round=3&seed=3&countdown=0.3&idle=1.5&resultIdle=2&boardIdle=1.5`);
  await idle.bringToFront();
  await idle.waitForFunction(() => window.__al);
  await idle.mouse.click(300, 300);
  await until(idle, (x) => x.mode === 'play', 3000, 'idle play');
  await sleep(1900);
  s = await snap(idle);
  check('walk-away mid-round auto-resets to attract', s.mode === 'attract', `mode=${s.mode}`);

  await idle.goto(`${BASE}/?debug=1&round=2&seed=3&countdown=0.3&idle=60&resultIdle=1.5&boardIdle=1.5`);
  await idle.waitForFunction(() => window.__al);
  const before = (await idle.evaluate(() => JSON.parse(localStorage.getItem('anglelock.v1.scores')).length));
  await idle.mouse.click(300, 300);
  await until(idle, (x) => x.mode === 'results', 8000, 'idle results');
  await sleep(300);
  await idle.mouse.move(310, 310); // keep from tripping the idle timer during play only
  s = await until(idle, (x) => x.mode === 'attract', 6000, 'results idle -> attract');
  const after = (await idle.evaluate(() => JSON.parse(localStorage.getItem('anglelock.v1.scores')).length));
  check('abandoned results screen auto-resets to attract', s.mode === 'attract');
  check('a zero-point abandoned run is not saved', after === before, `${before} -> ${after}`);

  /* ---- 7. touch: finger-down aims, lift fires ---- */
  const tctx = await browser.newContext({ viewport: { width: 1600, height: 900 }, hasTouch: true, isMobile: false });
  const tpage = await tctx.newPage();
  tpage.on('pageerror', (e) => errors.push('touch: ' + String(e)));
  await tpage.bringToFront();
  await tpage.goto(`${BASE}/?debug=1&round=10&seed=7&countdown=0.5&idle=60`);
  await tpage.waitForFunction(() => window.__al);
  const cdp = await tctx.newCDPSession(tpage);
  const tstart = (x, y) => cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  const tend = () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await tpage.touchscreen.tap(800, 450);
  await until(tpage, (x) => x.mode === 'play', 4000, 'touch play');
  let down = false;
  for (;;) {
    s = await snap(tpage);
    if (s.mode !== 'play') break;
    const r = s.rep;
    if (r?.state === 'call' && !down && !r.allyVisible) { const p = toScreen(s, r.head.x, r.head.y); await tstart(p.x, p.y); down = true; }
    if (r?.state === 'peek' && down && r.sincePeek > 0.22) { await tend(); down = false; }
    if (r?.state === 'gap' && down) { await tend(); down = false; }
    await sleep(10);
  }
  s = await until(tpage, (x) => x.mode === 'results' || x.mode === 'ending', 5000, 'touch end');
  const tsum = (await until(tpage, (x) => x.mode === 'results', 5000, 'touch results')).summary;
  check('touch: hold-to-aim, lift-to-fire lands headshots', tsum.headshots >= 2, `${tsum.headshots}/${tsum.peeks}, score=${tsum.score}`);
  await tctx.close();


  /* ---- 8. staff menu + hidden-tab pause ---- */
  await game.bringToFront();
  await game.goto(`${BASE}/?debug=1&round=18&seed=7&countdown=1&idle=1.6&resultIdle=60&boardIdle=60`);
  // Re-assert today's top so the attract banner has a known champion after earlier saves.
  await game.evaluate(() => {
    const rows = JSON.parse(localStorage.getItem('anglelock.v1.scores') || '[]');
    const today = rows.filter((e) => e.ts > Date.now() - 3600_000);
    const top = today.sort((a, b) => b.score - a.score)[0];
    window.__alChampionExpect = top ? top.name : null;
  });
  await game.waitForFunction(() => window.__al);
  await until(game, (x) => x.mode === 'attract', 5000, 'staff attract');
  const staffPos = toScreen(await snap(game), 79, 34);
  await game.mouse.click(staffPos.x, staffPos.y);
  s = await until(game, (x) => x.mode === 'staff', 2000, 'staff menu');
  check('STAFF button opens the on-screen staff menu', s.mode === 'staff');
  await sleep(100); // allow the staff buttons to be drawn
  const voicePos = toScreen(s, 800, 275 + 2 * 68 + 30);
  await game.mouse.click(voicePos.x, voicePos.y);
  check('staff voice toggle disables voice', !(await snap(game)).voice.enabled);
  await game.mouse.click(voicePos.x, voicePos.y);
  check('staff voice toggle restores voice', (await snap(game)).voice.enabled);
  const mapPos = toScreen(s, 800, 275 + 5 * 68 + 30);
  const pins = [s.mapPin];
  for (let i = 0; i < 4; i++) {
    await game.mouse.click(mapPos.x, mapPos.y);
    pins.push((await snap(game)).mapPin);
  }
  check('staff map option cycles random / yard / quay', pins.every((p, i) => p === [null, 'yard', 'quay', null, 'yard'][i]), `pins=${pins.map((p) => String(p)).join(' -> ')}`);
  const closePos = toScreen(s, 800, 275 + 6 * 68 + 30);
  await game.mouse.click(closePos.x, closePos.y);
  s = await until(game, (x) => x.mode === 'attract', 2000, 'staff close button');
  check('staff CLOSE button returns to attract', s.mode === 'attract');
  await sleep(100); // allow the attract buttons to be drawn
  await game.mouse.click(staffPos.x, staffPos.y);
  await until(game, (x) => x.mode === 'staff', 2000, 'staff menu again');
  await game.keyboard.press('Escape');
  s = await snap(game);
  check('Esc closes the staff menu back to attract', s.mode === 'attract');
  const expectedChamp = await game.evaluate(() => window.__alChampionExpect);
  check('daily champion is surfaced on attract', s.champion === expectedChamp && !!s.champion, `champion=${s.champion} expected=${expectedChamp}`);

  await game.mouse.click(800, 450);
  s = await until(game, (x) => x.mode === 'play', 4000, 'pause play');
  check('staff map selection applies to the next round', s.map === 'yard', `map=${s.map}`);
  await game.evaluate(() => window.__al.setPaused(true));
  const left1 = (await snap(game)).timeLeft;
  await sleep(2000);
  const mid = await snap(game);
  check('hidden tab pauses the round clock', mid.mode === 'play' && mid.paused === true && Math.abs(mid.timeLeft - left1) < 0.4, `mode=${mid.mode} left ${left1} -> ${mid.timeLeft}`);
  check('hidden tab does not trip the walk-away reset', mid.mode === 'play');
  await game.evaluate(() => window.__al.setPaused(false));
  await sleep(2000);
  s = await snap(game);
  check('after unpause, walk-away idle still works', s.mode === 'attract', `mode=${s.mode}`);

  /* ---- 9. quay: pinned map and headshots ---- */
  await game.goto(`${BASE}/?debug=1&map=quay&round=10&seed=8&countdown=0.5&idle=60`);
  await game.waitForFunction(() => window.__al);
  s = await snap(game);
  check('quay: URL-pinned attract demo uses quay', s.mapPin === 'quay' && s.demo.map === 'quay');
  await game.mouse.click(800, 450);
  s = await until(game, (x) => x.mode === 'play', 4000, 'quay play');
  check('quay: debug snapshot reports the pinned map', s.map === 'quay', `map=${s.map}`);
  for (;;) {
    s = await snap(game);
    if (s.mode !== 'play') break;
    const r = s.rep;
    if (r?.state === 'call' || r?.state === 'peek') {
      const p = toScreen(s, r.head.x, r.head.y);
      await game.mouse.move(p.x, p.y);
      if (r.state === 'peek' && r.sincePeek > 0.22) await game.mouse.click(p.x, p.y);
    }
    await sleep(10);
  }
  const qsum = (await until(game, (x) => x.mode === 'results', 5000, 'quay results')).summary;
  check('quay: headshots land', qsum.headshots >= 2, `${qsum.headshots}/${qsum.peeks}, score=${qsum.score}`);
  const banner = await game.evaluate(() => window.__banner);
  const longLabels = ['GANGWAY', 'CRATEWALK'].filter((label) => banner[label]);
  check('quay: GANGWAY does not overlap HOLD', longLabels.includes('GANGWAY') && banner.GANGWAY.labelLeft > banner.GANGWAY.holdRight, JSON.stringify(banner.GANGWAY));

  /* ---- 10. voice mute, visibility, and preference ---- */
  await game.goto(`${BASE}/?debug=1&map=quay&round=14&seed=12&countdown=0.3&idle=60`);
  await game.waitForFunction(() => window.__al);
  await game.mouse.click(800, 450);
  s = await until(game, (x) => x.mode === 'play' && x.rep.idx >= 1, 8000, 'voice calls');
  const crateBanner = await game.evaluate(() => window.__banner.CRATEWALK);
  check('quay: CRATEWALK does not overlap HOLD', !!crateBanner && crateBanner.labelLeft > crateBanner.holdRight, JSON.stringify(crateBanner));
  const beforeMute = await game.evaluate(() => window.__speech.spoken.length);
  await game.keyboard.press('v');
  check('V disables voice and persists preference', !(await snap(game)).voice.enabled && await game.evaluate(() => localStorage.getItem('anglelock.v1.voice') === 'false'));
  await until(game, (x) => x.rep.idx >= s.rep.idx + 1, 8000, 'muted next call');
  check('V suppresses later calls', (await game.evaluate(() => window.__speech.spoken.length)) === beforeMute);
  await game.keyboard.press('v');
  await game.keyboard.press('m');
  s = await snap(game);
  await until(game, (x) => x.rep.idx >= s.rep.idx + 1, 8000, 'sound-muted next call');
  check('global sound mute also silences voice', (await game.evaluate(() => window.__speech.spoken.length)) === beforeMute);
  await game.keyboard.press('m');
  const cancels = await game.evaluate(() => window.__speech.cancels);
  await game.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); document.dispatchEvent(new Event('visibilitychange')); });
  check('hiding the tab pauses and cancels speech', (await snap(game)).paused && (await game.evaluate(() => window.__speech.cancels)) > cancels);
  await game.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
  await game.keyboard.press('Escape');
  const afterReset = await game.evaluate(() => window.__speech.spoken.length);
  await sleep(2200);
  check('returning to attract stays silent', (await game.evaluate(() => window.__speech.spoken.length)) === afterReset);
  await game.goto(`${BASE}/?debug=1&voice=0&round=5&countdown=0.3&idle=60`);
  await game.waitForFunction(() => window.__al);
  await game.mouse.click(800, 450);
  await until(game, (x) => x.mode === 'play', 4000, 'forced-off voice');
  await game.keyboard.press('v');
  s = await snap(game);
  await until(game, (x) => x.mode === 'play' && x.rep.idx > s.rep.idx, 6000, 'forced-off next call');
  check('voice=0 forces voice off even after V', !(await snap(game)).voice.enabled && (await game.evaluate(() => window.__speech.spoken.length)) === 0);

  check('no page errors / console errors', errors.length === 0, errors.slice(0, 3).join(' | '));
} catch (e) {
  console.error('E2E ERROR:', e);
  failures++;
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
console.log(failures ? `\n${failures} FAILURE(S)` : '\nALL E2E CHECKS PASSED');
process.exit(failures ? 1 : 0);
