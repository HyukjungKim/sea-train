// 그림에 햇볕에 바랜 인쇄 질감을 입혀 굽는다: npm run bake
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { MAP } from '../public/config.js';
import { mapSvg } from './map.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = new URL('../public/img/', import.meta.url).pathname; mkdirSync(out, { recursive: true });
const b = await chromium.launch();
async function webp(html, w, h, scale, name, q) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
  await p.setContent(`<style>*{margin:0}body{width:${w}px;height:${h}px;overflow:hidden;position:relative}svg{position:absolute;inset:0;width:100%;height:100%;display:block}</style>${html}`);
  const png = (await p.screenshot()).toString('base64');
  const data = await p.evaluate(async ([s, q]) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', q).split(',')[1]; }, [png, q]);
  const buf = Buffer.from(data, 'base64'); writeFileSync(out + name, buf); console.log(name, Math.round(buf.length / 1024) + 'KB'); await p.close();
}
// 잉크가 고르게 묻지 않은 결, 종이의 섬유, 햇볕에 바랜 얼룩
const print = `<svg><filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .97  0 0 0 0 .9  0 0 0 0 .74  0 0 0 -5 2.75"/></filter><rect width="100%" height="100%" filter="url(#g)" opacity=".34"/></svg>
<svg style="mix-blend-mode:soft-light"><filter id="s" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".011" numOctaves="3" seed="9"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .93  0 0 0 0 .75  2.6 0 0 0 -1"/></filter><rect width="100%" height="100%" filter="url(#s)" opacity=".75"/></svg>`;
const W = MAP.w + 120, H = MAP.h + 120;
await webp(mapSvg() + print, W, H, 3, 'map.webp', .8);
await b.close();
