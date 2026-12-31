// 자동 플레이 보고서: npm run bot  (판 수는 npm run bot -- 5000)
import { CITIES, CONFIG as C, ROUTES, TRAINS } from '../public/config.js';
import { TICKETS } from '../public/engine.js';
import { play } from './play.js';

export function run(n, from = 0) {
  const s = { n, first: 0, draw: 0, turns: 0, min: 1e9, max: 0, total: 0, gap: 0, done: 0, kept: 0, shuffled: 0, close: 0, by: {}, used: ROUTES.map(() => 0), ticket: TICKETS.map(() => [0, 0]) };
  for (let i = from; i < from + n; i++) {
    const g = play(i), { sides, winner, by } = g.result, gap = Math.abs(sides[0].total - sides[1].total);
    if (winner < 0) s.draw++; else if (winner === g.first) s.first++;
    s.by[by] = (s.by[by] || 0) + 1;
    s.turns += g.turns; s.min = Math.min(s.min, g.turns); s.max = Math.max(s.max, g.turns);
    s.gap += gap; if (gap <= 10) s.close++;
    if (g.shuffles) s.shuffled++;
    g.owners.forEach((o, r) => { if (o >= 0) s.used[r]++; });
    for (const q of sides) { s.total += q.total; for (const t of q.tickets) { s.kept++; s.ticket[t.id][0]++; if (t.done) { s.done++; s.ticket[t.id][1]++; } } }
  }
  s.rate = s.first / (n - s.draw); s.err = 1.96 * Math.sqrt(.25 / (n - s.draw));
  return s;
}
if (process.argv[1]?.endsWith('report.js')) {
  const n = +process.argv[2] || 1000, s = run(n), pc = x => (x * 100).toFixed(1) + '%', name = r => `${CITIES[r.a].name}–${CITIES[r.b].name} (${TRAINS[r.color].color} ${r.len}칸)`;
  console.log(`# 자동 플레이 ${n}판\n`);
  console.log(`- 선공 승률: ${pc(s.rate)} (오차 ±${(s.err * 100).toFixed(1)}%p, 무승부 ${s.draw}판 제외) ${s.rate < .45 || s.rate > .55 ? '→ 45~55%를 벗어남' : '→ 45~55% 안'}`);
  console.log(`- 평균 차례 수: ${(s.turns / n).toFixed(1)} (두 사람 합계, 최소 ${s.min}, 최대 ${s.max})`);
  console.log(`- 평균 점수 ${(s.total / n / 2).toFixed(1)}, 평균 점수 차 ${(s.gap / n).toFixed(1)}, 10점 차 안에서 끝난 판 ${pc(s.close / n)}`);
  console.log(`- 여행 카드 완성률 ${pc(s.done / s.kept)}, 한 사람이 평균 ${(s.kept / n / 2).toFixed(1)}장`);
  console.log(`- 버린 카드를 다시 섞은 판 ${pc(s.shuffled / n)}, 승부가 갈린 기준 ${JSON.stringify(s.by)}`);
  console.log(`- 시작 카드 [선공, 후공] = [${C.startCards}]\n`);
  console.log('| 노선 | 쓰인 판 |\n|---|---|');
  ROUTES.map(r => [r, s.used[r.id] / n]).sort((a, b) => a[1] - b[1]).forEach(([r, u]) => console.log(`| ${name(r)} | ${pc(u)}${u < .15 ? ' ← 거의 안 쓰임' : ''} |`));
}
