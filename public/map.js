// 확대하고 옮길 수 있는 지도
import { CITIES, MAP, ROUTES } from './config.js';
import { GEO } from './geo.js';
import { PAINT, marks } from './patterns.js';
import { TEAM, engine, seal } from './art.js';

const ZOOM = 4, FONT = 12.6; // 가장 크게 확대한 배율, 확대하지 않았을 때 글자 크기(px)
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const cellsOf = r => GEO[r.id].cells.map((q, i) => { const w = GEO[r.id].w; return `<g class="cell" style="--i:${i}" transform="translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) rotate(${q.a.toFixed(1)})"><rect x="${-w / 2}" y="-4.6" width="${w}" height="9.2" rx="2" fill="${PAINT[r.color][0]}" stroke="${r.color === 'gray' ? '#8f8468' : '#2b3f4a'}" stroke-width=".9" ${r.color === 'gray' ? 'stroke-dasharray="3 1.6"' : ''}/>${marks(r.color, w)}</g>`; }).join('');
const carsOf = (r, who) => { const t = TEAM[who], w = GEO[r.id].w, n = r.len, half = (n - 1) / 2; return GEO[r.id].cells.map((q, i) => `<g class="cell" transform="translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) rotate(${q.a.toFixed(1)})"><g class="car" style="--i:${i}"><rect x="${-w / 2 - .4}" y="-5" width="${w + .8}" height="12" rx="2.6" fill="#1f3a42" opacity=".35"/><rect x="${-w / 2 - .4}" y="-6.2" width="${w + .8}" height="12" rx="2.8" fill="${t.main}" stroke="#fffaf0" stroke-width="1.5"/><rect x="${-w / 2 + 1.4}" y="2" width="${w - 2.8}" height="2.4" fill="${t.dark}"/>${i === Math.floor(half) ? '' : Array.from({ length: Math.max(2, Math.round(w / 6)) }, (_, k, m = Math.max(2, Math.round(w / 6))) => `<rect x="${(k - (m - 1) / 2) * (w - 3) / m - 1.6}" y="-3.8" width="3.2" height="3.6" rx=".7" fill="#fbe9b2"/>`).join('')}</g></g>`).join('') + (q => `<g class="seal" transform="translate(${q.x.toFixed(1)} ${(q.y - .3).toFixed(1)})"><circle r="6.6" fill="${t.dark}" stroke="#fffaf0" stroke-width="1.4"/>${seal(who)}</g>`)(GEO[r.id].cells[Math.floor(half)]); };

export function createMap(host, onTap) {
  host.innerHTML = `<svg class="chart" role="img" aria-label="해안 지도"><g class="cam"><image href="/img/map.webp" x="-60" y="-60" width="${MAP.w + 120}" height="${MAP.h + 120}"/>
    <g class="glows">${ROUTES.map(r => `<g data-g="${r.id}"><path class="rim" d="${GEO[r.id].d}"/><path class="core" d="${GEO[r.id].d}"/></g>`).join('')}</g>
    <g class="routes">${ROUTES.map(r => `<g class="route" data-r="${r.id}">${cellsOf(r)}</g>`).join('')}</g><g class="over"></g>
    <g class="cities">${CITIES.map(c => `<g data-c="${c.id}" transform="translate(${c.at})"><circle class="ring" r="11"/><circle r="6.6" fill="#fffaf0" stroke="#2b3f4a" stroke-width="2.1"/><circle class="dot" r="2.7"/></g>`).join('')}</g>
    <g class="names">${CITIES.map(c => `<g data-n="${c.id}">${c.lines.map((t, i) => `<text x="${c.label[0]}" y="${c.label[1] + i * 12}" text-anchor="${c.label[2]}">${t}</text>`).join('')}</g>`).join('')}</g></g></svg>`;
  const svg = host.firstElementChild, cam = svg.querySelector('.cam'), over = svg.querySelector('.over'), names = [...svg.querySelectorAll('[data-n]')];
  const R = ROUTES.map(r => svg.querySelector(`[data-r="${r.id}"]`)), G = ROUTES.map(r => svg.querySelector(`[data-g="${r.id}"]`)), C = CITIES.map(c => svg.querySelector(`[data-c="${c.id}"]`));
  let W = 1, H = 1, base = 1, k = 1, x = 0, y = 0, inset = 0, owners = ROUTES.map(() => -1), anim = 0, whole = true; // whole: 지도 전체를 보는 중
  const onZoom = () => host.dispatchEvent(new CustomEvent('zoomed', { detail: k > base * 1.02 }));
  function paint() {
    // 화면보다 작으면 가운데, 크면 바다 여백까지만 옮긴다
    const m = 26 * k, free = H - inset, mw = MAP.w * k, mh = MAP.h * k;
    x = mw <= W + 1 ? (W - mw) / 2 : Math.min(m, Math.max(W - mw - m, x));
    y = mh <= free + 1 ? (free - mh) / 2 : Math.min(m, Math.max(free - mh - m, y));
    cam.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${k.toFixed(4)})`);
    const px = FONT * Math.min(1.45, Math.max(1, k / base) ** .5), q = px / 13 / k;
    names.forEach((n, i) => n.setAttribute('transform', `translate(${CITIES[i].at}) scale(${q.toFixed(4)})`));
  }
  function zoomAt(f, cx, cy) { const n = Math.min(base * ZOOM, Math.max(base, k * f)); x = cx - (cx - x) * n / k; y = cy - (cy - y) * n / k; k = n; whole = k <= base * 1.02; paint(); onZoom(); }
  function glide(tk, tx, ty) {
    cancelAnimationFrame(anim);
    const a = [k, x, y], t0 = performance.now(), dur = calm.matches ? 0 : 320;
    const step = t => { const p = dur ? Math.min(1, (t - t0) / dur) : 1, e = 1 - (1 - p) ** 3; k = a[0] + (tk - a[0]) * e; x = a[1] + (tx - a[1]) * e; y = a[2] + (ty - a[2]) * e; paint(); if (p < 1) anim = requestAnimationFrame(step); else onZoom(); };
    anim = requestAnimationFrame(step);
  }
  const fitScale = () => Math.min(W / MAP.w, H / MAP.h);
  function fit() { whole = true; glide(base, (W - MAP.w * base) / 2, 0); }
  // 두 점이 모두 보이게 옮긴다. 아래쪽 bottom만큼은 창에 가려져 있다
  function focus(pts) {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), l = Math.min(...xs) - 40, r = Math.max(...xs) + 40, t = Math.min(...ys) - 34, b = Math.max(...ys) + 34, free = H - inset;
    const n = Math.min(base * 1.6, Math.max(Math.min(base, free / MAP.h), Math.min(W / (r - l), free / (b - t)))); whole = false;
    glide(n, W / 2 - (l + r) / 2 * n, free / 2 - (t + b) / 2 * n);
  }
  new ResizeObserver(() => {
    const z = k / base, first = W === 1; W = host.clientWidth || 1; H = host.clientHeight || 1; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    base = fitScale(); if (first || whole) { cancelAnimationFrame(anim); k = base; } else k = base * Math.max(1, z); paint(); onZoom();
  }).observe(host);

  /* 손가락 */
  const pts = new Map(); let moved = 0, pinch = null, start = 0;
  const pos = e => { const b = host.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  svg.addEventListener('pointerdown', e => { cancelAnimationFrame(anim); svg.setPointerCapture(e.pointerId); if (!pts.size) { moved = 0; start = e.timeStamp; } pts.set(e.pointerId, pos(e)); if (pts.size > 1) { moved = 99; pinch = null; } });
  svg.addEventListener('pointermove', e => {
    const old = pts.get(e.pointerId); if (!old) return;
    const now = pos(e); pts.set(e.pointerId, now);
    if (pts.size === 1) { moved += Math.hypot(now.x - old.x, now.y - old.y); if (moved > 8) { x += now.x - old.x; y += now.y - old.y; paint(); } return; }
    const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    if (pinch) { x += m.x - pinch.x; y += m.y - pinch.y; zoomAt(d / pinch.d, m.x, m.y); }
    pinch = { ...m, d };
  });
  const up = e => { const at = pts.get(e.pointerId); pts.delete(e.pointerId); pinch = null; if (e.type === 'pointerup' && at && !pts.size && moved <= 8 && e.timeStamp - start < 700) tap(at); };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  svg.addEventListener('wheel', e => { e.preventDefault(); const q = pos(e); zoomAt(Math.exp(-e.deltaY * .0022), q.x, q.y); }, { passive: false });
  // 손가락에 가까운 노선을 찾는다. 비슷하게 가까운 것이 여럿이면 모두 알려 준다
  function tap(at) {
    const mx = (at.x - x) / k, my = (at.y - y) / k;
    const near = ROUTES.map(r => ({ id: r.id, d: Math.min(...GEO[r.id].pts.slice(6, 55).map(p => Math.hypot(p.x - mx, p.y - my))) * k })).filter(n => n.d < 24).sort((a, b) => a.d - b.d);
    onTap(near.filter(n => n.d < near[0].d + 7 && (near[0].d > 5 || n.d < 9)).map(n => n.id));
  }

  return {
    fit, focus, reset() { if (whole) fit(); }, screen: id => { const m = GEO[id].mid; return { x: m.x * k + x, y: m.y * k + y }; },
    inset(v) { inset = v; paint(); },
    // can: 지금 놓을 수 있는 노선, want: 여행 카드의 남은 구간, have: 이미 이은 구간, pick: 고른 노선, ends: 강조할 도시
    show({ own, can = [], want = [], pick = [], ends = [], dim = false }, lively) {
      own.forEach((o, i) => {
        if (o === owners[i]) return;
        R[i].innerHTML = o < 0 ? cellsOf(ROUTES[i]) : carsOf(ROUTES[i], o);
        R[i].classList.toggle('fresh', lively && o >= 0);
        if (lively && o >= 0 && !calm.matches) run(i, o);
      });
      owners = [...own];
      svg.classList.toggle('dim', dim); svg.classList.toggle('hint', !!can.length && !dim && !pick.length);
      R.forEach((el, i) => { el.classList.toggle('taken', own[i] >= 0); el.classList.toggle('want', want.includes(i)); el.classList.toggle('can', can.includes(i)); el.classList.toggle('pick', pick.includes(i)); });
      G.forEach((el, i) => el.setAttribute('class', pick.includes(i) ? 'pick' : want.includes(i) ? 'want' : can.includes(i) && !dim && !pick.length ? 'can' : ''));
      C.forEach((el, i) => el.classList.toggle('end', ends.includes(i)));
      names.forEach((el, i) => el.classList.toggle('end', ends.includes(i)));
    },
  };
  // 새로 놓인 철길 위로 기관차가 한 번 지나간다
  function run(i, who) {
    const g = GEO[i], back = g.at(g.len).x < g.at(0).x, el = document.createElementNS('http://www.w3.org/2000/svg', 'g'), t0 = performance.now(), dur = 500 + g.len * 7;
    el.innerHTML = `<g transform="scale(.62)">${engine(TEAM[who].main, TEAM[who].dark)}</g>`; over.append(el);
    const step = t => {
      const p = Math.min(1, (t - t0) / dur), e = p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2, q = g.at(back ? g.len * (1 - e) : g.len * e);
      let a = q.a; if (a > 90) a -= 180; if (a < -90) a += 180;
      el.setAttribute('transform', `translate(${q.x} ${q.y}) rotate(${a}) translate(0 3)`); el.style.opacity = p > .9 ? (1 - p) * 10 : 1;
      if (p < 1) requestAnimationFrame(step); else el.remove();
    };
    requestAnimationFrame(step);
  }
}
