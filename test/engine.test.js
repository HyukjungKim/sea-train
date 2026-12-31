import test from 'node:test';
import assert from 'node:assert/strict';
import { CITIES, COLORS, CONFIG as C, PEOPLE, ROUTES, TICKET_PAIRS, TRAINS, WILD } from '../public/config.js';
import { KINDS, TICKETS, act, canClaim, claimable, connected, longest, mustPass, newGame, payments, remaining, view } from '../public/engine.js';
import { play, seeded } from '../bot/play.js';
import { choose } from '../bot/bot.js';
import { BEATS, lesson } from '../public/lesson.js';

const rng = seeded(1), sum = o => Object.values(o).reduce((a, b) => a + b, 0);
const tally = g => { const n = Object.fromEntries(KINDS.map(k => [k, 0])); for (const c of [...g.deck, ...g.discard, ...g.market]) n[c]++; for (const p of g.players) for (const k of KINDS) n[k] += p.hand[k]; return n; };
const FULL = Object.fromEntries(KINDS.map(k => [k, k === WILD ? C.wildCards : C.colorCards]));
const started = (o = {}) => { let g = newGame({ rng, ...o }); for (const p of [0, 1]) g = act(g, p, { type: 'keep', ids: g.players[p].offer }, rng); return g; };
const hand = o => ({ ...Object.fromEntries(KINDS.map(k => [k, 0])), ...o });
const R = (a, b) => ROUTES.find(r => [r.a, r.b].includes(a) && [r.a, r.b].includes(b)).id;
const own = (p, ...ids) => { const o = ROUTES.map(() => -1); ids.forEach(i => o[i] = p); return o; };

test('구성: 도시 18, 노선 32~36, 길이 1~6, 여행 카드 24, 두 글자 이름 없음', () => {
  assert.equal(CITIES.length, 18);
  assert.ok(ROUTES.length >= 32 && ROUTES.length <= 36);
  assert.deepEqual([...new Set(ROUTES.map(r => r.len))].sort(), [1, 2, 3, 4, 5, 6]);
  assert.equal(new Set(ROUTES.map(r => [r.a, r.b].sort().join())).size, ROUTES.length);
  assert.equal(TICKET_PAIRS.length, 24);
  assert.equal(new Set(TICKET_PAIRS.map(t => [...t].sort().join())).size, 24);
  for (const n of [...CITIES, ...PEOPLE, ...Object.values(TRAINS)].map(x => x.name)) assert.ok([...n].length > 2, n);
  assert.equal(new Set(CITIES.map(c => c.name)).size, 18);
  assert.deepEqual(C.points.slice(1), [1, 2, 4, 7, 10, 14]);
  for (const t of TICKETS) assert.equal(remaining(own(0), 0, t.a, t.b).dist, t.points);
});
test('시작: 카드는 선공 4장과 후공 5장, 기차 30칸, 여행 카드 3장 중 2장 이상', () => {
  const g = newGame({ rng });
  assert.deepEqual(tally(g), FULL);
  for (const first of [0, 1]) { const q = newGame({ first, rng }).players; assert.equal(sum(q[first].hand), 4); assert.equal(sum(q[1 - first].hand), 5); }
  for (const p of g.players) { assert.equal(p.trains, 30); assert.equal(p.offer.length, 3); }
  assert.throws(() => act(g, 0, { type: 'keep', ids: g.players[0].offer.slice(0, 1) }));
  assert.throws(() => act(g, 0, { type: 'keep', ids: g.players[1].offer }));
  assert.throws(() => act(g, 0, { type: 'deck' }));
  let h = act(g, 1, { type: 'keep', ids: g.players[1].offer.slice(0, 2) });
  assert.equal(h.phase, 'setup'); assert.equal(h.tickets.at(-1), g.players[1].offer[2]);
  h = act(h, 0, { type: 'keep', ids: g.players[0].offer });
  assert.equal(h.phase, 'play');
});
test('카드 가져오기: 2장, 공개 만능은 1장, 두 번째 공개 만능은 금지', () => {
  const g = started();
  g.market = ['red', WILD, 'blue', 'green', 'black']; g.deck = ['red', 'red', 'red', 'red', WILD];
  assert.equal(act(g, 0, { type: 'market', i: 1 }, rng).turn, 1);
  let h = act(g, 0, { type: 'market', i: 0 }, rng);
  assert.equal(h.turn, 0); assert.equal(h.market[0], WILD); assert.equal(h.market.length, 5);
  assert.throws(() => act(h, 0, { type: 'market', i: 1 }), /만능/);
  assert.throws(() => act(h, 0, { type: 'tickets' }), /한 장 더/);
  assert.equal(act(h, 0, { type: 'market', i: 2 }, rng).turn, 1);
  h = act(g, 0, { type: 'deck' }, rng); // 더미에서 나온 만능은 한 장으로 친다
  assert.equal(h.players[0].hand[WILD], g.players[0].hand[WILD] + 1); assert.equal(h.turn, 0);
  assert.throws(() => act(g, 1, { type: 'deck' }), /상대/);
  for (const i of [-1, 5, 1.5, '0', null, '__proto__']) assert.throws(() => act(g, 0, { type: 'market', i }));
});
test('공개 카드에 만능이 3장 이상이면 5장을 모두 교체한다', () => {
  const g = started();
  g.market = ['red', WILD, 'blue', WILD, 'black']; g.deck = ['red', 'green', 'blue', 'green', 'white', 'white', WILD]; g.discard = [];
  const h = act(g, 0, { type: 'market', i: 0 }, rng);
  assert.deepEqual(h.market, ['white', 'white', 'green', 'blue', 'green']);
  assert.ok(h.log.some(l => l.t === 'swap')); assert.equal(h.discard.length, 5);
  g.market = ['red', WILD, WILD, WILD, WILD]; g.deck = [WILD, WILD]; g.discard = [];
  assert.equal(act(g, 0, { type: 'market', i: 0 }, rng).market.length, 5); // 바꿔도 소용없으면 멈춘다
});
test('더미가 떨어지면 버린 카드를 섞어 다시 쓴다', () => {
  const g = started();
  g.deck = ['red']; g.discard = ['blue', 'blue', 'green']; g.market = ['red', 'blue', 'green', 'white', 'black'];
  const h = act(g, 0, { type: 'deck' }, rng);
  assert.equal(h.deck.length, 3); assert.equal(h.discard.length, 0); assert.equal(h.shuffles, 1);
  assert.deepEqual([...h.deck].sort(), ['blue', 'blue', 'green']);
  g.discard = []; g.deck = []; assert.throws(() => act(g, 0, { type: 'deck' }), /더미/);
  g.market = [WILD, 'red']; // 첫 장 뒤에 공개 만능만 남으면 그 장으로 끝
  assert.equal(act(g, 0, { type: 'market', i: 1 }, rng).turn, 1);
  // 카드가 모두 손에 있을 때 노선에 쓴 카드가 바로 더미와 공개 카드로 돌아온다
  g.market = []; g.players[0].hand = hand({ red: 6 });
  const k = act(g, 0, { type: 'claim', route: R(4, 11), color: 'red', wild: 0 }, rng);
  assert.equal(k.market.length, 5); assert.equal(k.deck.length, 1);
});
test('노선 놓기: 색, 회색, 만능, 점수, 한 사람만 차지', () => {
  const g = started(), red6 = R(4, 11), gray2 = R(1, 5);
  g.players[0].hand = hand({ red: 5, blue: 2, wild: 2 });
  assert.deepEqual(payments(g.players[0].hand, ROUTES[red6]), [{ color: 'red', n: 5, wild: 1 }, { color: 'red', n: 4, wild: 2 }]);
  assert.deepEqual(payments(hand({ blue: 2, wild: 2 }), ROUTES[gray2]).map(x => [x.color, x.wild]), [['blue', 0], ['blue', 1], [null, 2]]);
  assert.deepEqual(payments(hand({ blue: 1, red: 1 }), ROUTES[gray2]), []);
  const h = act(g, 0, { type: 'claim', route: red6, color: 'red', wild: 1 }, rng);
  assert.equal(h.players[0].points, 14); assert.equal(h.players[0].trains, 24); assert.equal(h.owners[red6], 0); assert.equal(h.turn, 1);
  assert.equal(h.players[0].hand.red, 0); assert.equal(h.players[0].hand[WILD], 1);
  h.players[1].hand = hand({ red: 6 });
  assert.throws(() => act(h, 1, { type: 'claim', route: red6, color: 'red', wild: 0 }), /주인/);
  assert.throws(() => act(g, 0, { type: 'claim', route: red6, color: 'blue', wild: 0 }));
  assert.throws(() => act(g, 0, { type: 'claim', route: red6, color: 'red', wild: 0 }));
  assert.throws(() => act(g, 0, { type: 'claim', route: 99, color: 'red', wild: 0 }));
  g.players[0].trains = 5; assert.ok(!canClaim(g, 0, ROUTES[red6]));
});
test('여행 카드 뽑기: 1장 이상 고르고, 나머지는 맨 아래로, 모자라면 남은 만큼', () => {
  const g = started();
  let h = act(g, 0, { type: 'tickets' });
  assert.equal(h.turn, 0); assert.equal(h.players[0].offer.length, 3);
  assert.throws(() => act(h, 0, { type: 'deck' })); assert.throws(() => act(h, 0, { type: 'keep', ids: [] }));
  const [x, y, z] = h.players[0].offer; h = act(h, 0, { type: 'keep', ids: [y] });
  assert.equal(h.turn, 1); assert.deepEqual(h.tickets.slice(-2), [x, z]);
  h.tickets = [x]; h = act(h, 1, { type: 'tickets' }); assert.deepEqual(h.players[1].offer, [x]);
  h = act(h, 1, { type: 'keep', ids: [x] }); assert.throws(() => act(h, 0, { type: 'tickets' }));
});
test('연결 판정과 남은 구간', () => {
  const o = own(0, R(0, 1), R(1, 5), R(5, 6));
  assert.ok(connected(o, 0, 0, 6)); assert.ok(connected(o, 0, 6, 0)); assert.ok(!connected(o, 0, 0, 10)); assert.ok(!connected(o, 1, 0, 6));
  assert.deepEqual(remaining(o, 0, 0, 10), { dist: 1, routes: [R(6, 10)] });
  assert.equal(remaining(o, 0, 0, 6).dist, 0);
  o[R(6, 10)] = 1; assert.ok(!connected(o, 0, 0, 10)); // 상대 노선은 지나갈 수 없다
  assert.deepEqual(remaining(o, 0, 0, 10).routes, [R(5, 8), R(8, 10)]);
  for (const r of ROUTES) if ([r.a, r.b].includes(3)) o[r.id] = 1;
  assert.equal(remaining(o, 0, 0, 3), null);
});
test('가장 긴 철길: 한 줄, 갈림길, 고리, 8자, 따로 떨어진 길', () => {
  const len = (...ids) => longest(own(0, ...ids), 0).len;
  assert.equal(len(), 0);
  assert.equal(len(R(0, 1), R(1, 2)), 7);
  assert.equal(len(R(0, 1), R(1, 2), R(1, 5)), 7); // 갈림길은 긴 두 갈래만
  assert.equal(len(R(8, 10), R(10, 13), R(12, 13), R(8, 12)), 6); // 고리는 한 바퀴
  assert.equal(len(R(8, 10), R(10, 13), R(12, 13), R(8, 12), R(11, 12)), 9); // 고리 + 꼬리
  // 도시 하나에서 만나는 두 고리: 같은 도시를 두 번 지나 모두 잇는다
  const eight = [R(5, 6), R(6, 10), R(8, 10), R(5, 8), R(8, 12), R(11, 12), R(8, 11)];
  assert.equal(len(...eight), 1 + 1 + 1 + 2 + 1 + 3 + 2);
  assert.equal(len(R(0, 1), R(14, 17), R(16, 17)), 9);
  const best = longest(own(0, ...eight), 0); assert.equal(new Set(best.routes).size, best.routes.length);
});
test('마지막 차례: 2칸 이하가 되면 상대 한 번, 나 한 번 뒤에 끝난다', () => {
  let g = started();
  g.players[0].trains = 4; g.players[0].hand = hand({ blue: 9 });
  g = act(g, 0, { type: 'claim', route: R(2, 6), color: 'blue', wild: 0 }, rng);
  assert.equal(g.last, 2); assert.equal(g.turn, 1);
  for (const p of [1, 0]) { assert.equal(g.phase, 'play'); assert.equal(g.turn, p); for (let k = 0; k < 2; k++) g = act(g, p, { type: 'deck' }, rng); }
  assert.equal(g.phase, 'over'); assert.throws(() => act(g, 1, { type: 'deck' }));
});
const finish = (owners, tickets, points = [0, 0]) => {
  const g = started(); g.owners = owners; g.last = 1; g.drew = 1; g.deck = ['red', 'red', 'red'];
  g.players.forEach((q, p) => { q.tickets = tickets[p]; q.points = points[p]; });
  return act(g, g.turn, { type: 'deck' }, rng).result;
};
test('정산: 여행 카드 가감점, 가장 긴 철길 동점, 순위 결정 순서', () => {
  const T = (a, b) => TICKETS.find(t => t.a === a && t.b === b).id, o = own(0, R(6, 10), R(10, 13), R(13, 16));
  let r = finish(o, [[T(6, 16)], [T(6, 16)]]);
  assert.equal(r.sides[0].total, 5 + 10); assert.equal(r.sides[1].total, -5); assert.equal(r.winner, 0);
  o[R(1, 5)] = 1; o[R(5, 8)] = 1; o[R(8, 12)] = 1; r = finish(o, [[], []]);
  assert.deepEqual(r.sides.map(s => s.bonus), [10, 10]); assert.equal(r.winner, -1); // 끝까지 같으면 공동 우승
  r = finish(o, [[T(6, 16)], []], [0, 5]); assert.equal(r.sides[0].total, r.sides[1].total); assert.equal(r.winner, 0); assert.equal(r.by, 'done');
  r = finish(own(0, R(5, 6)), [[], []], [0, 10]); assert.equal(r.winner, 0); assert.equal(r.by, 'longest');
  r = finish(own(0), [[], []]); assert.deepEqual(r.sides.map(s => s.bonus), [0, 0]);
});
test('할 수 있는 일이 하나도 없을 때만 넘기고, 둘 다 막히면 끝난다', () => {
  let g = started(); assert.throws(() => act(g, 0, { type: 'pass' }));
  g.deck = []; g.discard = []; g.market = []; g.tickets = []; g.players.forEach(p => p.hand = hand({}));
  assert.ok(mustPass(g, 0)); g = act(g, 0, { type: 'pass' }); g = act(g, 1, { type: 'pass' }); assert.equal(g.phase, 'over');
});
test('상대의 비밀은 보내는 상태에 없다', () => {
  play(3, 0, g => {
    for (const p of [0, 1]) {
      const v = view(g, p), foe = v.players[1 - p];
      assert.deepEqual(Object.keys(foe).sort(), ['cards', 'choosing', 'points', 'ticketCount', 'trains']);
      assert.equal(typeof v.deck, 'number'); assert.equal(typeof v.tickets, 'number'); assert.equal(typeof v.discard, 'number');
      for (const l of v.log) if (l.t === 'deck') assert.deepEqual(Object.keys(l).sort(), ['p', 't']);
      if (g.phase !== 'over') assert.equal(v.result, null);
    }
  });
});
test('봇 300판: 카드가 늘거나 사라지지 않고 끝까지 간다', () => {
  for (let i = 0; i < 300; i++) {
    const g = play(i, i % 2, h => { assert.deepEqual(tally(h), FULL); for (const p of [0, 1]) assert.equal(h.players[p].trains, 30 - ROUTES.filter(r => h.owners[r.id] === p).reduce((n, r) => n + r.len, 0)); });
    assert.equal(g.players[0].tickets.length + g.players[1].tickets.length + g.tickets.length, 24);
  }
});
test('아무렇게나 두어도 멈추지 않는다 (카드를 쌓아 두는 사람 포함)', () => {
  for (let i = 0; i < 60; i++) {
    const r = seeded(i + 500); let g = newGame({ rng: r }), n = 0;
    while (g.phase !== 'over') {
      assert.ok(++n < 3000);
      const p = g.phase === 'setup' ? g.players.findIndex(q => q.offer) : g.turn, v = view(g, p), hoard = p === 0 || i % 2;
      const a = v.players[p].offer || !hoard ? choose(v, p, r) : v.deck ? { type: 'deck' } : mustPass(v, p) ? { type: 'pass' } : !g.drew && claimable(g, p).length ? (() => { const q = claimable(g, p)[0], w = payments(g.players[p].hand, q)[0]; return { type: 'claim', route: q.id, color: w.color, wild: w.wild }; })() : g.market.some(c => c !== WILD) ? { type: 'market', i: g.market.findIndex(c => c !== WILD) } : g.market.length ? { type: 'market', i: 0 } : { type: 'tickets' };
      g = act(g, p, a, r);
    }
  }
});
assert.ok(COLORS.length === 8);

test('배우는 판은 정해진 순서로 끝까지 갈 수 있고 배우는 사람이 이긴다', () => {
  let g = lesson();
  const me = () => g.players[0];
  for (const b of BEATS) {
    if (b.want === 'take') { assert.ok(g.market.includes(b.c)); g = act(g, 0, { type: 'market', i: g.market.indexOf(b.c) }); }
    if (b.want === 'deck') { g = act(g, 0, { type: 'deck' }); assert.equal(me().hand.wild, 1); }
    if (b.want === 'route') { const w = payments(me().hand, ROUTES[b.id]); assert.equal(w.length, 1); g = act(g, 0, { type: 'claim', route: b.id, color: w[0].color, wild: w[0].wild }); }
    for (const a of b.foe || []) g = act(g, 1, a);
  }
  assert.equal(g.phase, 'over'); assert.equal(g.result.winner, 0);
  assert.deepEqual(g.result.sides.map(s => s.tickets[0].done), [true, false]);
  console.log('배우는 판 점수', g.result.sides.map(s => s.total));
});
