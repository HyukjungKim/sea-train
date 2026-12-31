// 배우는 판을 빛나는 곳만 눌러 끝까지. 엉뚱한 곳을 눌러도 판이 움직이지 않는지, 하던 방이 남아 있는지도 본다. 서버를 먼저 켜 둔다: npm run dev
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { GEO } from '../public/geo.js';
import { BEATS } from '../public/lesson.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const URL_ = process.env.URL || 'http://localhost:8787', SHOTS = new URL('../shots/', import.meta.url).pathname; mkdirSync(SHOTS, { recursive: true });
const br = await chromium.launch(), errors = [];
async function run(w, h, tag) {
  const c = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, ignoreHTTPSErrors: true });
  const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errors.push(e.stack));
  const shot = n => p.screenshot({ path: `${SHOTS}t-${tag}-${n}.png` }), says = t => p.waitForFunction(x => document.querySelector('.coach p')?.textContent === x, t);
  const tap = async id => { const m = GEO[id].mid, b = await p.locator('.sea').boundingBox(), [x, y, k] = (await p.getAttribute('.cam', 'transform')).match(/-?[\d.]+/g).map(Number), q = [b.x + x + m.x * k, b.y + y + m.y * k]; assert.ok(q[0] > b.x && q[0] < b.x + b.width && q[1] > b.y && q[1] < b.y + b.height, `노선 ${id}이 화면 밖이에요`); await p.touchscreen.tap(...q); };
  await p.goto(URL_); await p.evaluate(() => localStorage.setItem('sea.seat', JSON.stringify({ code: '123456', token: 'x' }))); await p.reload(); await p.waitForTimeout(500); await shot('00');
  await p.click('[data-do=learn]');
  for (const [i, b] of BEATS.entries()) {
    await says(b.say); await p.waitForTimeout(650); await shot(String(i + 1).padStart(2, '0'));
    const fits = await p.evaluate(() => { const s = document.querySelector('.say'); return s.scrollHeight - s.clientHeight; }); assert.ok(fits < 2, `말이 넘쳐요: ${b.say}`);
    // 시키지 않은 것은 눌러도 그대로다
    if (b.want !== 'deck') await p.click('.deck', { force: true }); await p.click('.more', { force: true }); if (b.want !== 'take') await p.locator('.slot[data-c]').nth(3).click({ force: true });
    await says(b.say);
    if (b.ok) await p.click('.ok', { force: true });
    if (b.want === 'trip') await p.click('.trip.aim', { force: true });
    if (b.want === 'take' || b.want === 'deck') await p.click('.slot.aim', { force: true });
    if (b.want === 'route') { await tap(b.id); await says(b.pay); await p.waitForTimeout(450); if (i === 6) await shot('07b'); await p.click('.sheet .btn.aim', { force: true }); }
  }
  await p.waitForSelector('.final'); await p.waitForTimeout(500); await shot('20');
  let n = 0; while (await p.locator('.foot [data-do=next]').count()) { await p.click('.foot [data-do=next]'); await p.waitForTimeout(500); await shot(`2${++n}`); }
  assert.match(await p.textContent('.show h2'), /이겼어요/); assert.ok(await p.locator('.foot [data-do=practice]').count());
  await p.click('.foot [data-do=learn]'); await says(BEATS[0].say); await p.click('[data-do=menu]'); await p.waitForTimeout(200); await shot('30'); await p.click('[data-do=leave]');
  await p.waitForSelector('[data-do=resume]'); await p.waitForTimeout(300); await shot('31'); // 하던 방은 그대로 남아 있다
}
await Promise.all([[390, 664, 'm'], [320, 568, 's'], [740, 360, 'l']].map(a => run(...a)));
assert.deepEqual(errors, []); console.log('배우는 판을 화면 크기 3가지로 끝까지. 통과'); await br.close();
