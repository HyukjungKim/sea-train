import { act, newGame, view } from '../public/engine.js';
import { choose } from './bot.js';

// 씨앗이 같으면 같은 판이 나오는 난수
export const seeded = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
export function play(seed, first = seed % 2, watch = () => {}) {
  const rng = seeded(seed * 7919 + 1);
  let g = newGame({ first, rng }), steps = 0;
  while (g.phase !== 'over') {
    if (++steps > 2000) throw new Error(`끝나지 않는 판: ${seed}`);
    const p = g.phase === 'setup' ? g.players.findIndex(q => q.offer) : g.turn, a = choose(view(g, p), p, rng);
    g = act(g, p, a, rng);
    watch(g, p, a);
  }
  return g;
}
