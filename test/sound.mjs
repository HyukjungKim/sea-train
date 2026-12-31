// 효과음마다 크기와 끝나는 때를 재고, 방 안에서만 소리가 나는지, 끄면 조용한지 확인한다. 서버를 먼저 켜 둔다: npm run dev
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const URL_ = process.env.URL || 'http://localhost:8787', br = await chromium.launch();
const phone = async () => {
  const c = await br.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true, ignoreHTTPSErrors: true });
  await c.addInitScript(() => { const g = AudioContext.prototype.createDynamicsCompressor; AudioContext.prototype.createDynamicsCompressor = function () { const n = g.call(this); window.ear = this.createAnalyser(); window.ear.fftSize = 16384; n.connect(window.ear); return n; }; });
  const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => { throw e; }); return p;
};
const loud = p => p.evaluate(() => { if (!window.ear) return 0; const d = new Float32Array(window.ear.fftSize); window.ear.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((a, x) => a + x * x, 0) / d.length); });
const [a, b] = [await phone(), await phone()];
await a.goto(URL_);
const heard = await a.evaluate(async () => {
  const { cue, load } = await import('/sound.js'), { SOUND } = await import('/config.js'), rate = 32000, out = {};
  const bank = { ...await load(new OfflineAudioContext(1, 1, rate)) };
  for (const k of Object.keys(SOUND.cues)) { const c = new OfflineAudioContext(1, rate * 8, rate); cue(c, c.destination, bank, k, 0); const d = (await c.startRendering()).getChannelData(0); let end = d.length - 1; while (end && Math.abs(d[end]) < .003) end--; out[k] = { peak: d.reduce((q, v) => Math.max(q, Math.abs(v)), 0), end: end / rate, files: SOUND.cues[k].every(q => bank[q[0]]) }; }
  // 파도: 되풀이되는 두 지점의 소리가 같아야 이음매가 들리지 않는다
  const w = bank.waves.getChannelData(0); let diff = 0, all = 0; for (let i = 0; i < rate * .1; i++) { const p = w[rate * .1 + i | 0], q = w[rate * 24.1 + i | 0]; diff += (p - q) ** 2; all += p * p; }
  return { out, seam: Math.sqrt(diff / all) };
});
for (const [k, v] of Object.entries(heard.out)) { console.log(k.padEnd(8), 'peak', v.peak.toFixed(2), '끝', v.end.toFixed(2)); assert.ok(v.files, `${k} 파일이 없어요`); assert.ok(v.peak > .04 && v.peak < 1, `${k} 크기: ${v.peak}`); assert.ok(v.end > .05 && v.end < 7, `${k} 길이: ${v.end}`); }
console.log('파도 이음매 차이', heard.seam.toFixed(3)); assert.ok(heard.seam < .5); // 압축 때문에 조금 다르다. 이어지지 않는 소리라면 1.4쯤 나온다
await a.click('.home [data-do=guide]'); await a.click('[data-do=close]'); await a.waitForTimeout(1500); const home = await loud(a);
await a.click('[data-do=create]'); await a.waitForSelector('.code'); await a.waitForTimeout(3500); const on = await loud(a);
await a.click('[data-do=sound]'); await a.waitForTimeout(1500); const off = await loud(a);
await a.reload(); await a.waitForSelector('.code'); await a.click('.board'); await a.waitForTimeout(600); const kept = await loud(a);
await a.click('[data-do=sound]'); await a.waitForTimeout(3500); const again = await loud(a);
await b.goto(`${URL_}/?room=${await a.textContent('.code')}`); await b.waitForSelector('.code'); await a.click('[data-do=start]'); let start = 0; for (let i = 0; i < 12; i++) { await a.waitForTimeout(100); start = Math.max(start, await loud(a)); }
console.log({ home, on, off, kept, again, start });
assert.ok(home < .001 && on > .003 && off < on / 10 && kept < .001 && again > .003 && start > again * 1.5);
await br.close();
