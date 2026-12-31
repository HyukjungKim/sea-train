// 자동 플레이 봇. 서버가 그 자리에 보내는 view()만 보고 판단한다.
import { COLORS, CONFIG as C, ROUTES, WILD } from '../public/config.js';
import { TICKETS, canTakeMarket, claimable, connected, longest, mustPass, payments, shortest } from '../public/engine.js';

// 여행 카드들을 잇는 데 새로 놓아야 할 노선. 이미 계획한 노선은 공짜로 친다
function plan(s, p, ids) {
  const want = new Set(); let lost = 0;
  const cost = r => s.owners[r.id] === p || want.has(r.id) ? 0 : s.owners[r.id] >= 0 ? Infinity : r.len + .4 - C.points[r.len] * .12;
  for (const id of [...ids].sort((a, b) => TICKETS[b].points - TICKETS[a].points)) {
    const w = shortest(TICKETS[id].a, TICKETS[id].b, cost);
    if (!w) { lost += TICKETS[id].points; continue; }
    for (const r of w.routes) if (s.owners[r] < 0) want.add(r);
  }
  const routes = [...want].map(i => ROUTES[i]);
  return { routes, cells: routes.reduce((n, r) => n + r.len, 0), lost };
}
const subsets = a => a.reduce((o, x) => o.concat(o.map(y => [...y, x])), [[]]).filter(x => x.length);
function pick(s, p) {
  const me = s.players[p], min = Math.min(me.offer.length, s.phase === 'setup' ? C.keepStart : C.keep);
  const open = me.tickets.filter(id => !connected(s.owners, p, TICKETS[id].a, TICKETS[id].b));
  let best = null;
  for (const ids of subsets(me.offer)) {
    if (ids.length < min) continue;
    const w = plan(s, p, [...open, ...ids]), pts = ids.reduce((n, i) => n + TICKETS[i].points, 0), room = me.trains - w.cells;
    const value = room < 0 ? -pts + room : pts - w.lost * 2 - w.cells * .55 - (room < 5 ? (5 - room) * 1.5 : 0);
    if (!best || value > best.value) best = { value, ids };
  }
  return { type: 'keep', ids: best.ids };
}
export function choose(s, p, rng = Math.random) {
  const me = s.players[p], foe = s.players[1 - p];
  if (me.offer) return pick(s, p);
  if (mustPass(s, p)) return { type: 'pass' };
  const open = me.tickets.filter(id => !connected(s.owners, p, TICKETS[id].a, TICKETS[id].b)).sort((a, b) => TICKETS[b].points - TICKETS[a].points);
  // 기차가 모자라면 작은 여행부터 포기한다
  let w = plan(s, p, open);
  while (open.length && w.cells > me.trains) { open.pop(); w = plan(s, p, open); }
  const need = new Set(w.routes.map(r => r.id)), spare = me.trains - w.cells, ending = s.last !== null || foe.trains <= 6;
  const road = longest(s.owners, p).len, mine = ROUTES.filter(r => s.owners[r.id] === p), touch = r => mine.some(m => [m.a, m.b].some(c => c === r.a || c === r.b));
  if (!s.drew) {
    let best = null;
    for (const r of claimable(s, p)) {
      const pay = payments(me.hand, r)[0], wanted = need.has(r.id);
      if (!wanted && r.len > spare && !ending) continue;
      let v = C.points[r.len] - pay.wild * .7 + (touch(r) ? .8 : 0) + rng() * .3;
      if (wanted) v += 5 + (6 - Math.min(6, foe.trains / 5)) * .3; // 막히기 전에
      else if (!ending) { if (need.size && r.len < 5) continue; if (r.len < 3 && me.trains > 5) continue; if (pay.color && w.routes.some(q => q.color === pay.color)) v -= 2; }
      if (ending) { const o = [...s.owners]; o[r.id] = p; if (longest(o, p).len > road) v += 1.5; }
      if (!best || v > best.v) best = { v, a: { type: 'claim', route: r.id, color: pay.color, wild: pay.wild } };
    }
    if (best) return best.a;
    if (!open.length && s.tickets && me.trains >= 9 && foe.trains >= 7 && s.last === null && me.tickets.length < 6) return { type: 'tickets' };
  }
  // 앞으로 놓을 노선에 모자란 색을 모은다
  const goals = w.routes.length ? w.routes : ROUTES.filter(r => s.owners[r.id] < 0 && r.len <= me.trains && r.len >= Math.min(4, me.trains));
  const score = Object.fromEntries(COLORS.map(c => [c, 0]));
  const top = COLORS.reduce((a, b) => me.hand[b] > me.hand[a] ? b : a);
  for (const r of goals) {
    const c = r.color === 'gray' ? top : r.color, lack = r.len - me.hand[c] - me.hand[WILD];
    if (lack > 0 || !w.routes.length) score[c] += (w.routes.length ? 3 : 1) / (1 + Math.max(0, lack) * .5);
  }
  let at = null;
  s.market.forEach((c, i) => {
    if (!canTakeMarket(s, c)) return;
    const near = goals.some(r => { const h = r.color === 'gray' ? me.hand[top] : me.hand[r.color]; return h + me.hand[WILD] === r.len - 1; });
    const v = c === WILD ? (near ? 3.2 : .9) : score[c];
    if (!at || v > at.v) at = { v, i };
  });
  if (at && (at.v >= 1 || !s.deck)) return { type: 'market', i: at.i };
  if (s.deck) return { type: 'deck' };
  if (at) return { type: 'market', i: at.i };
  if (s.tickets) return { type: 'tickets' };
  const c = claimable(s, p)[0], pay = payments(me.hand, c)[0];
  return { type: 'claim', route: c.id, color: pay.color, wild: pay.wild };
}
