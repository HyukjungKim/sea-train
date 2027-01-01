// 노래, 파도 소리와 효과음. 음원은 모두 위키미디어 공용에서 왔다 (snd/SOURCES.txt). 크기는 config.js의 SOUND
import { SOUND } from './config.js';

const NAMES = ['waves', 'gull1', 'gull2', ...new Set(Object.values(SOUND.cues).flat().map(q => q[0]))];
let ctx = null, main = null, bed = null, sea = null, muted = false, near = false, gullAt = 0;
let band = null, hum = true, want = null, now = null, busy = ''; // 노래: 크기 조절, 켜져 있는지, 틀 노래, 지금 나오는 노래, 받는 중인 노래
const bufs = {};

// 효과음 하나: [파일, 크기, 빠르기, 늦게 시작하는 초] 여러 개를 겹친다
export function cue(c, to, bank, name, at) {
  for (const [file, vol, rate = 1, wait = 0] of SOUND.cues[name]) {
    if (!bank[file]) continue;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = bank[file]; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(to); s.start(at + wait);
  }
}
const grab = async (c, n) => { const r = await fetch(`/snd/${n}.mp3`); if (!r.ok) throw r.status; const d = await r.arrayBuffer(); return new Promise((ok, no) => c.decodeAudioData(d, ok, no)); };
// 노래는 필요할 때 하나씩만 받아 둔다. 바뀔 때는 앞 노래가 잦아들고 새 노래가 들어온다
async function tune() {
  if (!ctx || ctx.state !== 'running') return;
  const name = hum && !muted ? want : null, t = ctx.currentTime;
  if (now && now.name !== name) { const o = now; now = null; o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, .35); o.s.stop(t + 2.5); }
  if (!name || now || busy === name) return;
  busy = name; let b = null; try { b = await grab(ctx, SOUND.music[name].file); } catch { /* 노래가 없어도 게임은 이어진다 */ }
  if (busy !== name) return; busy = '';
  if (!b) return void setTimeout(tune, 20000);
  if (now || want !== name || !hum || muted) return tune();
  const s = ctx.createBufferSource(), g = ctx.createGain(), q = SOUND.music[name], at = ctx.currentTime + (q.wait || 0); s.buffer = b; s.loop = true; s.loopStart = .1; s.loopEnd = .1 + q.loop;
  g.gain.value = 0; g.gain.setTargetAtTime(q.vol, at + .05, .5); s.connect(g); g.connect(band); s.start(at + .05, .1); now = { name, s, g };
}
export function music(name) { if (name === want) return; want = name; tune(); }
export function humming(yes) { hum = yes; tune(); }
// 중요한 소리가 날 때 노래를 잠깐 줄인다
function duck(sec, wait) { const t = ctx.currentTime + wait; band.gain.cancelScheduledValues(t); band.gain.setTargetAtTime(.25, t, .08); band.gain.setTargetAtTime(1, t + sec, .6); }
export async function load(c) { await Promise.all([...new Set(NAMES)].map(async n => { try { bufs[n] = await grab(c, n); } catch { /* 소리 하나가 없어도 게임은 이어진다 */ } })); return bufs; }
const on = () => near && !muted && !document.hidden;
function level() {
  if (!ctx) return;
  const t = ctx.currentTime; main.gain.cancelScheduledValues(t); main.gain.setTargetAtTime(muted ? 0 : 1, t, .08);
  bed.gain.cancelScheduledValues(t); bed.gain.setTargetAtTime(on() ? SOUND.waves : 0, t, .8); tune();
}
function tick() {
  if (!ctx || ctx.state !== 'running' || !on()) return;
  if (!sea && bufs.waves) { sea = ctx.createBufferSource(); sea.buffer = bufs.waves; sea.loop = true; sea.loopStart = .1; sea.loopEnd = .1 + 24; sea.connect(bed); sea.start(0, .1 + Math.random() * 20); }
  if (ctx.currentTime < gullAt) return;
  const n = bufs[Math.random() < .5 ? 'gull1' : 'gull2'];
  if (gullAt && n) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = n; s.playbackRate.value = .9 + Math.random() * .15; g.gain.value = SOUND.gull * (.5 + Math.random() * .5); s.connect(g); g.connect(main); s.start(); }
  gullAt = ctx.currentTime + SOUND.gullEvery[0] + Math.random() * (SOUND.gullEvery[1] - SOUND.gullEvery[0]);
}
// 화면을 누른 뒤에만 소리를 낼 수 있다. 누를 때마다 불러도 된다
export function wake() {
  if (muted) return;
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  if (!ctx) {
    ctx = new A(); main = ctx.createGain(); main.gain.value = 0; bed = ctx.createGain(); bed.gain.value = 0; band = ctx.createGain(); band.connect(main);
    const cap = ctx.createDynamicsCompressor(); bed.connect(main); main.connect(cap); cap.connect(ctx.destination);
    load(ctx).then(tick); setInterval(tick, 1000);
  }
  if (ctx.state !== 'running' && !document.hidden) ctx.resume().then(level, () => {});
  level();
}
// 방 안에서만 파도 소리가 난다
export function shore(want) { if (want === near) return; near = want; level(); }
export function mute(want) { muted = want; if (!muted && navigator.userActivation?.hasBeenActive) wake(); level(); }
export function sound(name, wait = 0) { if (ctx?.state === 'running' && !muted && !document.hidden) { cue(ctx, main, bufs, name, ctx.currentTime + .01 + wait); if (SOUND.duck[name]) duck(SOUND.duck[name], wait); } }
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (!muted) ctx.resume().then(level, () => {}); });
