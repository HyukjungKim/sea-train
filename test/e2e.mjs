// 브라우저 창 2개로 입장부터 정산까지. 서버를 먼저 켜 둔다: npm run dev
// 화면의 버튼과 지도만 눌러 봇의 판단대로 둔다. 도중에 새로 고침, 다른 폰으로 이어받기, 낯선 사람 거절을 확인한다.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { choose } from '../bot/bot.js';
import { seeded } from '../bot/play.js';
import { payments } from '../public/engine.js';
import { ROUTES } from '../public/config.js';
import { GEO } from '../public/geo.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const URL_ = process.env.URL || 'http://localhost:8787', SHOTS = new URL('../shots/', import.meta.url).pathname;
mkdirSync(SHOTS, { recursive: true });
const browser = await chromium.launch(), errors = [], rng = seeded(+process.env.SEED || 5);
const shot = (p, n) => p.screenshot({ path: `${SHOTS}${n}.png` });
async function phone(w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, reducedMotion: 'reduce', ignoreHTTPSErrors: true });
  // 서버가 이 창에 보낸 것을 모두 엿본다
  await ctx.addInitScript(() => { try { localStorage.setItem('sea.guide', 'true'); } catch { /* 빈 창 */ } window.heard = []; const W = window.WebSocket; window.WebSocket = class extends W { constructor(...a) { super(...a); this.addEventListener('message', e => { if (e.data[0] === '{') { const m = JSON.parse(e.data); window.heard.push(m); if (m.type === 'state') window.last = m; } }); } }; });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_INTERNET_DISCONNECTED/.test(m.text())) errors.push(m.text()); });
  return p;
}
const last = p => p.evaluate(() => window.last), until = (p, f, a) => p.waitForFunction(f, a, { timeout: 15000 }), go = (p, k) => p.click(`[data-do="${k}"]`);
// 이 창이 받은 모든 메시지에 상대의 비밀이 없는지
async function secrets(p) {
  const all = await p.evaluate(() => window.heard); assert.ok(all.length);
  for (const m of all) {
    if (m.type !== 'state') continue;
    assert.deepEqual(Object.keys(m).sort(), ['again', 'bot', 'code', 'game', 'here', 'joined', 'pin', 'seat', 'type']); assert.equal(typeof (m.pin ?? ''), 'string');
    if (!m.game) continue;
    assert.deepEqual(Object.keys(m.game.players[1 - m.seat]).sort(), ['cards', 'choosing', 'points', 'ticketCount', 'trains']);
    for (const k of ['deck', 'discard', 'tickets']) assert.equal(typeof m.game[k], 'number');
    for (const l of m.game.log) if (l.t === 'deck') assert.deepEqual(Object.keys(l).sort(), ['p', 't']);
    if (m.game.phase !== 'over') assert.equal(m.game.result, null);
  }
  return all.length;
}
// 화면에 보이는 도시 이름의 글자 크기(px)
const letters = p => p.evaluate(() => { const t = document.querySelector('.names text'); return 13 * t.getScreenCTM().a; });
async function pinch(p) {
  const c = await p.context().newCDPSession(p), b = await p.locator('.sea').boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
  const at = d => [{ x: x - d, y, id: 1 }, { x: x + d, y, id: 2 }], fire = (type, touchPoints) => c.send('Input.dispatchTouchEvent', { type, touchPoints });
  await fire('touchStart', at(40)); for (let d = 50; d <= 110; d += 10) await fire('touchMove', at(d)); await fire('touchEnd', []);
}
async function tapRoute(p, id) {
  const m = GEO[id].mid, b = await p.locator('.sea').boundingBox(), t = await p.getAttribute('.cam', 'transform'), [x, y, k] = t.match(/-?[\d.]+/g).map(Number);
  await p.touchscreen.tap(b.x + x + m.x * k, b.y + y + m.y * k);
  if (await p.locator('.sheet.which').count()) await p.click(`.sheet.which [data-id="${id}"]`);
}
const a = await phone(390, 664), b = await phone(360, 640), ps = [a, b], seen = {};
await a.goto(URL_); await a.evaluate(() => document.fonts.ready); await a.waitForTimeout(300); await shot(a, '1-home');
await go(a, 'create'); await a.waitForSelector('.code'); const code = await a.textContent('.code'); await shot(a, '2-alone');
await b.goto(URL_); await b.fill('#code', code); await b.click('.enter button');
await until(a, () => window.last?.here[1]); await b.waitForSelector('.seat'); await shot(b, '2-lobby');
await go(a, 'start');
let turns = 0, rejoined = false, moves = 0;
const t0 = Date.now();
for (;;) {
  assert.ok(Date.now() - t0 < 150e3, '시간 안에 끝나지 않았어요');
  await a.waitForSelector('.game');
  const s = (await last(a)).game;
  if (s.phase === 'over') break;
  const seat = s.phase === 'setup' ? s.players.findIndex(q => q.choosing) : s.turn, p = ps[seat];
  await until(p, q => window.last?.game?.seq >= q, s.seq);
  const v = (await last(p)).game, x = choose(v, seat, rng);
  if (v.turns === 14 && !rejoined && !v.drew && !v.players[seat].offer) {
    rejoined = true;
    const before = await last(b), pin = before.pin;
    await b.reload(); await until(b, () => window.last?.game); let now = await last(b); // 1) 새로 고침
    assert.equal(now.seat, 1); assert.deepEqual(now.game.players[1], before.game.players[1]);
    await b.context().setOffline(true); await b.evaluate(() => dispatchEvent(new Event('online'))); await b.waitForTimeout(300); await b.context().setOffline(false); // 2) 잠깐 끊김
    await b.waitForFunction(() => !document.body.classList.contains('off'), null, { timeout: 12000 });
    await secrets(b); await b.context().close(); await until(a, () => window.last.here[1] === false); await a.waitForTimeout(150); await shot(a, '6-away');
    const d = await phone(360, 640); await d.goto(`${URL_}/?room=${code}`); await d.waitForSelector('#pin'); // 3) 방 번호만 아는 사람은 끊긴 자리에도 못 앉는다
    assert.equal(await d.evaluate(() => window.last), undefined); await shot(d, '6-pin');
    await d.fill('#pin', pin === '1234' ? '4321' : '1234'); await d.click('.enter button'); await d.waitForSelector('#toast.on'); assert.match(await d.textContent('#toast'), /맞지 않아요/); assert.equal(await d.evaluate(() => window.last), undefined);
    await d.fill('#pin', pin); await d.click('.enter button'); await until(d, () => window.last?.game); now = await last(d); // 4) 자리 번호를 알면 다른 폰에서 이어받는다
    assert.equal(now.seat, 1); assert.equal(now.pin, pin); assert.deepEqual(now.game.players[1], before.game.players[1]);
    ps[1] = d; await until(a, () => window.last.here[1]);
    const e = await phone(360, 640); await e.goto(`${URL_}/?room=${code}`); await e.waitForSelector('#pin'); await e.context().close(); // 5) 둘 다 있을 때 세 번째 사람
    console.log('재접속 확인: 새로 고침, 끊김, 다른 폰으로 이어받기, 낯선 사람 거절'); continue;
  }
  if (x.type === 'keep') {
    if (!seen.offer) { seen.offer = 1; await shot(p, '3-offer'); }
    for (const id of x.ids) await p.click(`.sheet [data-do=pick][data-id="${id}"]`);
    if (!seen.offer2) { seen.offer2 = 1; await p.waitForTimeout(100); await shot(p, '3-offer-picked'); }
    await go(p, 'keep');
  } else if (x.type === 'deck') await go(p, 'deck');
  else if (x.type === 'market') await p.click(`.market [data-i="${x.i}"]`);
  else if (x.type === 'tickets') { await go(p, 'askTickets'); await go(p, 'tickets'); }
  else if (x.type === 'claim') {
    await tapRoute(p, x.route); await p.waitForSelector('.sheet.pay');
    const ways = payments(v.players[seat].hand, ROUTES[x.route]), i = ways.findIndex(w => w.color === x.color && w.wild === x.wild);
    if (!seen.pay && ways.length > 1) { seen.pay = 1; await shot(p, '5-pay'); }
    await p.click(`.way[data-i="${i}"]`); await go(p, 'claim');
  }
  moves++;
  for (const q of ps) await until(q, n => window.last.game.seq > n, v.seq);
  const g = (await last(ps[0])).game;
  if (g.phase === 'play' && g.turns !== turns) {
    turns = g.turns;
    if (turns === 2) { await a.waitForTimeout(100); await shot(ps[0], '4-start'); await shot(ps[1], '4-start-b');
      for (const q of ps) assert.ok(await q.locator('.zoom').isHidden(), '지도 전체가 보여야 해요');
      for (const q of ps) assert.ok(await letters(q) >= 12, `글자가 작아요 ${await letters(q)}`);
      const k0 = await a.getAttribute('.cam', 'transform'); await pinch(a); await a.waitForSelector('.zoom:not([hidden])'); assert.ok(await letters(a) > 14); await shot(a, '4-zoom'); await go(a, 'fit'); await a.waitForTimeout(80); assert.equal(await a.getAttribute('.cam', 'transform'), k0); console.log('두 손가락 확대와 되돌리기 확인'); }
    if (turns === 30) { const w = ps[g.turn]; await shot(w, '7-middle'); await w.click('.trip'); await w.waitForTimeout(100); await shot(w, '7-trip'); await w.click('.trip.on'); assert.equal(await w.locator('.trip.on').count(), 0); await go(w, 'menu'); await shot(w, '7-menu'); await go(w, 'guide'); await shot(w, '7-guide'); await go(w, 'help'); await shot(w, '7-help'); await go(w, 'close'); }
  }
}
for (const [i, p] of ps.entries()) {
  await p.waitForSelector('.final'); await p.waitForTimeout(260); if (!i) await shot(p, '8-reveal');
  await p.waitForSelector('[data-do=again]', { timeout: 20000 }); await shot(p, `9-end-${i}`);
  const r = (await last(p)).game.result, shown = (await p.locator('.pair strong').allTextContents()).map(Number);
  assert.deepEqual(shown, r.sides.map(s => s.total)); console.log('받은 메시지', await secrets(p), '개에 상대의 비밀 없음');
}
const end = (await last(a)).game;
console.log(`${end.turns}번째 차례에 끝. 점수 ${end.result.sides.map(s => s.total)}, 승자 ${end.result.winner}, 누른 행동 ${moves}번`);
// 끝난 뒤 새로 고침하면 결과가 그대로, 둘 다 눌러야 다음 판, 선공은 바뀐다
await a.reload(); await a.waitForSelector('[data-do=again]'); await go(a, 'again'); await until(a, () => window.last.again === 0); assert.equal((await last(a)).game.phase, 'over');
await go(ps[1], 'again'); for (const p of ps) await until(p, () => window.last.game?.phase === 'setup');
assert.equal((await last(a)).game.first, 1 - end.first); await a.waitForSelector('.sheet.offer'); assert.equal(await a.locator('.final').count(), 0);
assert.ok(rejoined); assert.deepEqual(errors, []);
await browser.close(); console.log('통과');
