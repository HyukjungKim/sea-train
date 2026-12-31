// 노선이 지도 위에서 놓이는 모양. 화면과 지도 굽기 도구가 함께 쓴다.
import { CITIES, ROUTES } from './config.js';
const TRIM = 8.5, GAP = 1.6, MAX = 26;
function curve(r) {
  const [ax, ay] = CITIES[r.a].at, [bx, by] = CITIES[r.b].at, d = Math.hypot(bx - ax, by - ay);
  const cx = (ax + bx) / 2 - (by - ay) / d * r.bend * 2, cy = (ay + by) / 2 + (bx - ax) / d * r.bend * 2, pts = [];
  let len = 0;
  for (let i = 0; i <= 60; i++) {
    const t = i / 60, u = 1 - t, x = u * u * ax + 2 * u * t * cx + t * t * bx, y = u * u * ay + 2 * u * t * cy + t * t * by;
    if (i) len += Math.hypot(x - pts[i - 1].x, y - pts[i - 1].y);
    pts.push({ x, y, len });
  }
  const at = s => { let i = 1; while (i < 60 && pts[i].len < s) i++; const p = pts[i - 1], q = pts[i], k = (s - p.len) / (q.len - p.len || 1); return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, a: Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI }; };
  return { len, at, d: `M${ax} ${ay}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${bx} ${by}`, pts };
}
export const GEO = ROUTES.map(r => {
  const c = curve(r), room = c.len - TRIM * 2, w = Math.min(MAX, (room - GAP * (r.len - 1)) / r.len), start = TRIM + (room - w * r.len - GAP * (r.len - 1)) / 2;
  return { ...c, w, cells: Array.from({ length: r.len }, (_, i) => c.at(start + w / 2 + i * (w + GAP))), mid: c.at(c.len / 2) };
});
