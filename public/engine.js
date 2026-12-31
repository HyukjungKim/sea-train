// 규칙 엔진. 서버, 화면, 봇이 함께 쓴다. 상태는 순수한 JSON이고 act()는 새 상태를 돌려준다.
import { CITIES, COLORS, CONFIG as C, ROUTES, TICKET_PAIRS, WILD } from './config.js';

export const KINDS = [...COLORS, WILD];
export const other = p => 1 - p;
const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
const LINKS = CITIES.map(c => ROUTES.filter(r => r.a === c.id || r.b === c.id));
const far = (r, at) => r.a === at ? r.b : r.a;

/* ---------- 지도 계산 ---------- */
// cost(route)가 Infinity가 아닌 노선만 지나는 가장 짧은 길
export function shortest(from, to, cost) {
  const dist = CITIES.map(() => Infinity), via = [], done = new Set();
  dist[from] = 0;
  for (;;) {
    let at = -1;
    for (const c of CITIES) if (!done.has(c.id) && dist[c.id] < Infinity && (at < 0 || dist[c.id] < dist[at])) at = c.id;
    if (at < 0) return null;
    if (at === to) break;
    done.add(at);
    for (const r of LINKS[at]) { const n = far(r, at), d = dist[at] + cost(r); if (d < dist[n]) { dist[n] = d; via[n] = r; } }
  }
  const routes = [];
  for (let at = to; at !== from; at = far(via[at], at)) routes.unshift(via[at].id);
  return { dist: dist[to], routes };
}
export const TICKETS = TICKET_PAIRS.map(([a, b], id) => ({ id, a, b, points: shortest(a, b, r => r.len).dist }));

export const connected = (owners, p, a, b) => !!shortest(a, b, r => owners[r.id] === p ? 0 : Infinity);
// 내 철길을 살려 두 도시를 잇는 데 남은 칸과 노선. 상대가 막아 이을 수 없으면 null
export function remaining(owners, p, a, b) {
  const s = shortest(a, b, r => owners[r.id] === p ? 0 : owners[r.id] < 0 ? r.len : Infinity);
  return s && { dist: s.dist, routes: s.routes.filter(id => owners[id] < 0) };
}
// 같은 노선은 한 번만, 같은 도시는 여러 번 지나도 되는 가장 긴 길
export function longest(owners, p) {
  const used = new Set(), path = [];
  let best = { len: 0, routes: [] };
  const walk = (at, len) => {
    if (len > best.len) best = { len, routes: [...path] };
    for (const r of LINKS[at]) {
      if (owners[r.id] !== p || used.has(r.id)) continue;
      used.add(r.id); path.push(r.id);
      walk(far(r, at), len + r.len);
      used.delete(r.id); path.pop();
    }
  };
  for (const c of CITIES) walk(c.id, 0);
  return best;
}

/* ---------- 카드 ---------- */
function shuffle(a, rng) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// 더미가 떨어지면 버린 카드를 섞어 새 더미로 만든다
function restock(g, rng) { if (!g.deck.length && g.discard.length) { g.deck = shuffle(g.discard, rng); g.discard = []; g.shuffles++; } }
function draw(g, rng) { restock(g, rng); const c = g.deck.pop(); restock(g, rng); return c; }
function fill(g, rng) {
  for (let tries = 0; ; tries++) {
    while (g.market.length < C.market && (g.deck.length || g.discard.length)) g.market.push(draw(g, rng));
    const wild = g.market.filter(c => c === WILD).length;
    if (wild < C.wildLimit || tries >= C.swapTries) return;
    const plain = [...g.deck, ...g.discard, ...g.market].filter(c => c !== WILD).length;
    if (plain <= C.market - C.wildLimit) return; // 아무리 바꿔도 만능이 남는다
    g.discard.push(...g.market); g.market = [];
    g.log.push({ t: 'swap' });
  }
}
// 이 노선에 낼 수 있는 카드 조합. 만능을 적게 쓰는 것부터
export function payments(hand, route) {
  const out = [], wild = hand[WILD];
  for (const c of route.color === 'gray' ? COLORS : [route.color])
    for (let n = Math.min(hand[c], route.len); n > 0; n--) if (route.len - n <= wild) out.push({ color: c, n, wild: route.len - n });
  if (wild >= route.len) out.push({ color: null, n: 0, wild: route.len });
  return out.sort((a, b) => a.wild - b.wild);
}
export const canClaim = (g, p, r) => g.owners[r.id] < 0 && g.players[p].trains >= r.len && payments(g.players[p].hand, r).length > 0;
export const claimable = (g, p) => ROUTES.filter(r => canClaim(g, p, r));
const count = x => Array.isArray(x) ? x.length : x; // 화면에서는 더미가 장수로만 온다
export const canTakeMarket = (g, c) => !(g.drew && c === WILD);
export function mustPass(g, p) { return !g.drew && !g.players[p].offer && !count(g.deck) && !g.market.length && !count(g.tickets) && !claimable(g, p).length; }

/* ---------- 진행 ---------- */
export function newGame({ first = 0, rng = Math.random } = {}) {
  const deck = shuffle([...COLORS.flatMap(c => Array(C.colorCards).fill(c)), ...Array(C.wildCards).fill(WILD)], rng);
  const tickets = shuffle(TICKETS.map(t => t.id), rng);
  const g = {
    seq: 0, phase: 'setup', first, turn: first, turns: 0, drew: 0, last: null, passes: 0, shuffles: 0,
    deck, discard: [], market: [], tickets, owners: ROUTES.map(() => -1), log: [], result: null,
    players: [0, 1].map(() => ({ hand: Object.fromEntries(KINDS.map(k => [k, 0])), trains: C.trains, points: 0, tickets: [], offer: null })),
  };
  [first, other(first)].forEach((p, i) => { for (let k = 0; k < C.startCards[i]; k++) g.players[p].hand[draw(g, rng)]++; });
  for (const q of g.players) q.offer = g.tickets.splice(0, C.offer);
  fill(g, rng);
  g.log = [];
  return g;
}
const fail = m => { throw new Error(m); };

export function act(old, p, a, rng = Math.random) {
  if (old.phase === 'over') fail('이미 끝난 판이에요');
  const g = structuredClone(old), me = g.players[p];
  g.log = [];
  if (!a || typeof a !== 'object') fail('잘못된 요청이에요');
  if (a.type === 'keep') {
    if (!me.offer || (g.phase === 'play' && g.turn !== p)) fail('지금은 여행 카드를 고를 수 없어요');
    const min = Math.min(me.offer.length, g.phase === 'setup' ? C.keepStart : C.keep);
    const ids = Array.isArray(a.ids) ? [...new Set(a.ids)] : [];
    if (ids.some(i => !me.offer.includes(i))) fail('뽑은 여행 카드 중에서 골라 주세요');
    if (ids.length < min) fail(`여행 카드를 ${min}장 이상 골라 주세요`);
    me.tickets.push(...ids);
    g.tickets.push(...me.offer.filter(i => !ids.includes(i)));
    me.offer = null;
    g.log.push({ t: 'keep', p, n: ids.length });
    g.seq++;
    if (g.phase === 'play') endTurn(g);
    else if (g.players.every(q => !q.offer)) { g.phase = 'play'; g.turns = 1; }
    return g;
  }
  if (g.phase !== 'play') fail('여행 카드를 먼저 골라 주세요');
  if (g.turn !== p) fail('지금은 상대의 차례예요');
  if (me.offer) fail('여행 카드를 먼저 골라 주세요');
  if (g.drew && a.type !== 'deck' && a.type !== 'market') fail('열차 카드를 한 장 더 가져와 주세요');
  g.seq++;
  if (a.type === 'deck' || a.type === 'market') {
    let c, wildUp = false;
    if (a.type === 'deck') {
      c = draw(g, rng) ?? fail('더미에 카드가 없어요');
      g.log.push({ t: 'deck', p }); // 무슨 카드인지는 적지 않는다
    } else {
      c = Number.isInteger(a.i) ? g.market[a.i] : undefined;
      if (!c) fail('그 자리에는 카드가 없어요');
      if (!canTakeMarket(g, c)) fail('두 번째 장으로는 공개된 만능 카드를 고를 수 없어요');
      wildUp = c === WILD;
      const next = draw(g, rng); // 빈자리를 그 자리에서 바로 채운다
      g.market.splice(a.i, 1, ...(next ? [next] : []));
      g.log.push({ t: 'market', p, c });
    }
    me.hand[c]++;
    fill(g, rng);
    g.drew++;
    const more = g.deck.length || g.market.some(x => x !== WILD);
    if (wildUp || g.drew >= 2 || !more) endTurn(g);
    return g;
  }
  if (a.type === 'claim') {
    const r = Number.isInteger(a.route) ? ROUTES[a.route] : null;
    if (!r) fail('없는 노선이에요');
    if (g.owners[r.id] >= 0) fail('이미 주인이 있는 노선이에요');
    if (me.trains < r.len) fail('남은 기차가 모자라요');
    const pay = payments(me.hand, r).find(x => x.color === (a.color ?? null) && x.wild === a.wild);
    if (!pay) fail('그 카드로는 놓을 수 없어요');
    if (pay.color) me.hand[pay.color] -= pay.n;
    me.hand[WILD] -= pay.wild;
    g.discard.push(...Array(pay.n).fill(pay.color), ...Array(pay.wild).fill(WILD));
    g.owners[r.id] = p; me.trains -= r.len; me.points += C.points[r.len];
    g.log.push({ t: 'claim', p, route: r.id });
    restock(g, rng); fill(g, rng);
    endTurn(g);
    return g;
  }
  if (a.type === 'tickets') {
    if (!g.tickets.length) fail('남은 여행 카드가 없어요');
    me.offer = g.tickets.splice(0, C.offer);
    g.log.push({ t: 'tickets', p });
    return g;
  }
  if (a.type === 'pass') {
    if (!mustPass(g, p)) fail('할 수 있는 일이 남아 있어요');
    g.log.push({ t: 'pass', p });
    endTurn(g, true);
    return g;
  }
  fail('잘못된 요청이에요');
}

function endTurn(g, passed = false) {
  g.drew = 0;
  g.passes = passed ? g.passes + 1 : 0;
  if (g.last !== null) g.last--;
  else if (g.players[g.turn].trains <= C.lastTrains) { g.last = 2; g.log.push({ t: 'last', p: g.turn }); }
  else {
    // 둘 다 더 놓을 노선이 없으면 끝없이 이어지지 않도록 마지막 차례로 넘어간다
    const most = Math.max(...g.players.map(q => q.trains));
    if (!ROUTES.some(r => g.owners[r.id] < 0 && r.len <= most)) { g.last = 2; g.log.push({ t: 'full' }); }
  }
  if (g.last === 0 || g.passes >= 2) return finish(g);
  g.turn = other(g.turn); g.turns++;
}
function finish(g) {
  g.phase = 'over';
  const roads = [0, 1].map(p => longest(g.owners, p)), most = Math.max(...roads.map(r => r.len));
  const sides = g.players.map((q, p) => {
    const tickets = q.tickets.map(id => ({ id, done: connected(g.owners, p, TICKETS[id].a, TICKETS[id].b) }));
    const bonus = most > 0 && roads[p].len === most ? C.longest : 0;
    return { routes: q.points, tickets, longest: roads[p], bonus, done: tickets.filter(t => t.done).length,
      total: q.points + bonus + tickets.reduce((s, t) => s + (t.done ? 1 : -1) * TICKETS[t.id].points, 0) };
  });
  const [a, b] = sides, keys = ['total', 'done'].map(k => [k, a[k] - b[k]]).concat([['longest', a.longest.len - b.longest.len]]);
  const hit = keys.find(k => k[1]);
  g.result = { sides, winner: hit ? (hit[1] > 0 ? 0 : 1) : -1, by: hit ? hit[0] : 'draw' };
}

/* ---------- 각자에게 보이는 것 ---------- */
// 상대의 손패와 여행 카드, 더미의 순서는 여기서 장수로 바뀐다. 서버는 이것만 보낸다
export function view(g, p) {
  return {
    seq: g.seq, phase: g.phase, first: g.first, turn: g.turn, turns: g.turns, drew: g.drew, last: g.last, shuffles: g.shuffles,
    deck: g.deck.length, discard: g.discard.length, market: g.market, tickets: g.tickets.length, owners: g.owners, log: g.log, result: g.result,
    players: g.players.map((q, i) => ({
      trains: q.trains, points: q.points, cards: sum(q.hand), ticketCount: q.tickets.length, choosing: !!q.offer,
      ...(i === p ? { hand: q.hand, tickets: q.tickets, offer: q.offer } : {}),
    })),
  };
}
