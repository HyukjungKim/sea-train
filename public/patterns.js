// 색마다 다른 무늬. 노선 칸과 열차 카드가 같은 무늬를 쓴다.
export const PAINT = {
  red: ['#d2553f', '#fdeedb'], orange: ['#ea8c38', '#fff0d2'], yellow: ['#f2cb4c', '#8a5a1f'], green: ['#6a9857', '#eef3d3'],
  blue: ['#4a8fb5', '#e9f6f3'], purple: ['#9474ae', '#f5e9f4'], white: ['#fdf8ea', '#a88d63'], black: ['#39404f', '#f0c75c'], gray: ['#d8cdb4', '#8f8468'],
};
const line = (d, s, w = 1.1) => `<path d="${d}" stroke="${s}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
export const starPath = (x, y, r) => 'M' + Array.from({ length: 10 }, (_, i) => { const a = Math.PI * (i / 5 - .5), q = i % 2 ? r * .45 : r; return `${(x + Math.cos(a) * q).toFixed(2)} ${(y + Math.sin(a) * q).toFixed(2)}`; }).join('L') + 'Z';
// 폭 w, 높이 h인 칸의 무늬 (가운데가 0,0)
export function marks(c, w, h = 9) {
  const s = PAINT[c][1], n = Math.max(1, Math.round(w / 6.5)), xs = k => Array.from({ length: k }, (_, i) => (i - (k - 1) / 2) * (w - 3) / k), t = h / 2 - 1.4;
  switch (c) {
    case 'red': return xs(n).map(x => `<circle cx="${x}" cy="0" r="1.55" fill="${s}"/>`).join('');
    case 'orange': return line(`M${-w / 2 + 1.5} 0H${w / 2 - 1.5}` + xs(n).map(x => `M${x} ${-t}V${t}`).join(''), s, 1);
    case 'yellow': return line(xs(n + 1).map(x => `M${x - 1.7} ${t}L${x + 1.7} ${-t}`).join(''), s, 1.2);
    case 'green': return line(xs(n + 1).map(x => `M${x} ${-t}V${t}`).join(''), s, 1.3);
    case 'blue': { const k = n * 2, q = (w - 3.4) / k; return line(`M${-w / 2 + 1.7} .9q${q / 2} -3.4 ${q} 0` + `t${q} 0`.repeat(k - 1), s, 1.3); }
    case 'purple': return xs(n).map(x => `<path d="M${x} -2.8L${x + 2.2} 0L${x} 2.8L${x - 2.2} 0Z" fill="${s}"/>`).join('');
    case 'white': return line(xs(n).map(x => `M${x - 2.6} 1.9a2.6 3.2 0 0 1 5.2 0M${x - 1} 1.9a1 1.4 0 0 1 2 0`).join(''), s, .9);
    case 'black': return xs(w > 17 ? 2 : 1).map(x => `<path d="${starPath(x, .2, 3)}" fill="${s}"/>`).join('');
    default: return '';
  }
}
