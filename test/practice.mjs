// 혼자 연습을 버튼으로 시작해 끝까지. 봇의 비밀이 오지 않는지, 새로 고침과 나갔다 오기, 봇 자리를 빼앗을 수 없는지, 한 판 더를 확인한다.
// 빨리 돌리려면 서버를 이렇게 켠다: npm run dev -- --var BOT_PACE:0.02   실제 속도의 서버에서는 STOP=6 처럼 몇 차례만 둔다
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { choose } from '../bot/bot.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const URL_ = process.env.URL || 'http://localhost:8787', STOP = +process.env.STOP || Infinity, SHOTS = new URL('../shots/', import.meta.url).pathname; mkdirSync(SHOTS, { recursive: true });
const br = await chromium.launch(), errors = [], heard = [];
const c = await br.newContext({ viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, ignoreHTTPSErrors: true });
await c.addInitScript(() => { const W = window.WebSocket; window.WebSocket = class extends W { constructor(...a) { super(...a); window.sock = this; this.addEventListener('message', e => { if (e.data[0] === '{') { const m = JSON.parse(e.data); if (m.type === 'state') { window.last = m; window.keep?.(m); } } }); } }; });
await c.exposeFunction('keep', m => { heard.push(m); });
const p = await c.newPage(); p.setDefaultTimeout(12000); p.on('pageerror', e => errors.push(e.message));
const go = k => p.click(`[data-do="${k}"]`), last = () => p.evaluate(() => window.last), shot = n => p.screenshot({ path: `${SHOTS}${n}.png` });
const mine = m => { const g = m.game; return g.phase === 'setup' ? !!g.players[m.seat].offer : g.turn === m.seat; };
await p.goto(URL_); await p.waitForTimeout(400); await shot('p1-home'); await go('practice'); await p.waitForSelector('.sheet.guide'); await p.waitForTimeout(300); await shot('p1-guide'); await go('close'); await p.waitForSelector('.sheet.offer'); // 처음에는 게임 방법이 한 번 저절로 보인다
 await p.waitForTimeout(300); await shot('p2-offer');
await p.locator('.ticket').first().click(); await go('menu'); await go('guide'); await go('help'); await p.waitForSelector('.help'); await go('close'); await p.waitForSelector('.ticket.on'); // 고르는 중에도 메뉴와 규칙을 볼 수 있다
const m0 = await last(), code = m0.code; assert.equal(m0.bot, 1 - m0.seat);
const join = body => p.evaluate(async ([c, b]) => (await fetch(`/api/rooms/${c}/join`, { method: 'POST', body: JSON.stringify(b) })).json(), [code, body]);
assert.ok((await join({})).needPin && (await join({ token: 'bot' })).needPin && (await join({ pin: null })).error);
let n = 0, back = false;
for (;;) {
  await p.waitForFunction(() => { const m = window.last, g = m.game; return g.phase === 'over' || (g.phase === 'setup' ? !!g.players[m.seat].offer : g.turn === m.seat); });
  const m = await last(), g = m.game; if (g.phase === 'over' || n >= STOP) break;
  if (n === 4 && !back) { back = true; await p.reload(); await p.waitForSelector('.game'); await go('menu'); await shot('p3-menu'); await go('leave'); await p.waitForSelector('[data-do=resume]'); await shot('p4-resume'); await p.evaluate(() => { window.last = null; }); await go('resume'); await p.waitForFunction(() => window.last?.game); assert.equal((await last()).game.seq, g.seq); continue; }
  assert.ok(mine(m)); await p.evaluate(([a, q]) => window.sock.send(JSON.stringify({ type: 'act', seq: q, action: a })), [choose(g, m.seat), g.seq]); await p.waitForFunction(q => window.last.game.seq > q, g.seq); n++;
}
for (const m of heard) { assert.deepEqual(Object.keys(m.game.players[m.bot]).sort(), ['cards', 'choosing', 'points', 'ticketCount', 'trains']); assert.ok(!('token' in m) && Object.keys(m).length === 9); }
const foe = heard.flatMap(m => m.game.log).filter(e => e.p === 1 - m0.seat).length; assert.ok(foe > 3);
if (STOP === Infinity) {
  await go('skip'); await p.waitForTimeout(400); await shot('p5-end'); const s = (await last()).game.result.sides.map(x => x.total);
  await go('again'); await p.waitForFunction(() => window.last.game.phase === 'setup'); await p.waitForSelector('.sheet.offer'); console.log(`${n}번 두고 끝. 점수 ${s}. 한 판 더 시작됨`);
} else console.log(`${n}번 두는 동안 봇의 행동 ${foe}개`);
assert.deepEqual(errors, []); console.log('받은 메시지', heard.length, '개에 봇의 비밀 없음. 통과'); await br.close();
