// 지도 바탕 그림. bake.mjs가 종이 질감을 입혀 public/img/map.webp로 굽는다.
import { MAP } from '../public/config.js';
import { K, p, l, c, el, r, at, gull, wave, pine, palmTree, house, landmark } from '../public/landmarks.js';
// 점들을 부드럽게 이은 닫힌 선
const blob = pts => { const n = pts.length, g = i => pts[(i + n) % n]; let d = `M${g(0)}`; for (let i = 0; i < n; i++) { const [a, b, e, f] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; d += `C${[b[0] + (e[0] - a[0]) / 6, b[1] + (e[1] - a[1]) / 6, e[0] - (f[0] - b[0]) / 6, e[1] - (f[1] - b[1]) / 6, ...e].map(x => x.toFixed(1))}`; } return d + 'Z'; };
const LAND = blob([[104, 74], [112, 44], [136, 33], [162, 40], [184, 34], [214, 40], [246, 36], [268, 52], [272, 78], [288, 96], [303, 90], [300, 66], [318, 55], [342, 62], [350, 88], [338, 116], [350, 150], [338, 186], [348, 222], [340, 256], [350, 288], [332, 312], [322, 344], [326, 376], [298, 392], [262, 384], [236, 392], [204, 384], [170, 392], [136, 380], [122, 352], [128, 326], [102, 312], [88, 286], [100, 258], [88, 234], [80, 206], [96, 184], [116, 160], [112, 130], [120, 104]]);
const ISLES = [
  blob([[8, 14], [34, 6], [60, 18], [64, 42], [48, 58], [24, 56], [8, 40]]),
  blob([[34, 118], [52, 108], [76, 114], [80, 132], [66, 146], [42, 144]]),
  blob([[12, 236], [32, 226], [58, 232], [66, 250], [54, 266], [28, 270], [12, 256]]),
  blob([[30, 338], [50, 330], [74, 338], [80, 354], [66, 370], [38, 370], [26, 354]]),
];
const all = [LAND, ...ISLES].join('');
const rnd = (() => { let s = 7; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
const RIVER = 'M232 104Q222 122 238 138T228 178Q206 196 196 214T216 250Q238 262 236 290T228 336Q222 356 232 396';
const field = (x, y, w, h, a, f, s) => `<g transform="translate(${x} ${y}) rotate(${a})">${r(-w / 2, -h / 2, w, h, f, 'rx="2.5"')}${l(Array.from({ length: Math.floor(h / 3.4) }, (_, i) => `M${-w / 2 + 2} ${-h / 2 + 2.2 + i * 3.4}H${w / 2 - 2}`).join(''), s, .8)}</g>`;
const hill = (x, y, s, f, d) => at(x, y, s, p('M-20 0Q-9 -17 0 -17T20 0Z', f) + p('M0 -17Q9 -17 20 0H4Q8 -8 0 -17Z', d));
const peak = (x, y, s) => at(x, y, s, p('M-18 0L0 -30L18 0Z', '#a9a78a') + p('M0 -30L18 0H4Z', '#8b8c76') + p('M0 -30L6.6 -19L3 -21L.6 -17L-2.6 -21L-6.6 -19Z', K.cream));
const wood = (x, y, n, w, h) => Array.from({ length: n }, () => [x + (rnd() - .5) * w, y + (rnd() - .5) * h]).sort((a, b) => a[1] - b[1]).map(([a, b]) => pine(a, b, .5 + rnd() * .22)).join('');
const tiny = (x, y, s = .34) => at(x, y, s, house(7, 8, K.cream, rnd() < .5 ? K.coral : K.teal, rnd() < .5 ? K.deep : K.dark));
const boat = (x, y, s, f) => at(x, y, s, p('M-8 0H8L5 4H-5Z', f) + p('M0 -12L7 -1.4H0Z', K.cream) + p('M-1 -10L-6 -1.4H-1Z', K.shade));

// [도시, x, y, 크기]: 노선과 이름을 피해 앉힌다
export const PLACES = [[0, 17, 66, .62], [1, 176, 37, .56], [2, 268, 60, .6], [3, 320, 46, .62], [4, 22, 160, .74], [5, 116, 102, .56], [6, 270, 138, .6], [7, 332, 200, .68], [8, 60, 188, .56], [9, 274, 280, .6], [10, 152, 270, .56], [11, 16, 222, .62], [12, 164, 326, .56], [13, 272, 326, .62], [14, 346, 250, .52], [15, 22, 394, .72], [16, 222, 397, .52], [17, 326, 402, .64]];

export function mapSvg() {
  const { w, h } = MAP, M = 60; // 바깥 여백: 화면 비율이 달라도 바다가 이어지게
  let sea = '';
  for (let i = 0; i < 90; i++) { const x = -M + rnd() * (w + M * 2), y = -M + rnd() * (h + M * 2); sea += l(`M${x.toFixed(1)} ${y.toFixed(1)}q2.6 -2 5.2 0t5.2 0${rnd() < .5 ? 't5.2 0' : ''}`, i % 3 ? '#8fbdb6' : '#c4ded4', .9); }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-M} ${-M} ${w + M * 2} ${h + M * 2}">
  <defs><clipPath id="land"><path d="${all}"/></clipPath>
    <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b5d5cb"/><stop offset=".55" stop-color="#9cc6bf"/><stop offset="1" stop-color="#84b5b2"/></linearGradient>
    <pattern id="dots" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="2" cy="2" r=".8" fill="#7d8b56"/></pattern></defs>
  ${r(-M, -M, w + M * 2, h + M * 2, 'url(#sea)')}
  <path d="${all}" fill="none" stroke="#a9cfc6" stroke-width="44" stroke-linejoin="round" opacity=".55"/>
  <path d="${all}" fill="none" stroke="#bcdacf" stroke-width="28" stroke-linejoin="round" opacity=".75"/>
  ${sea}
  <path d="${all}" fill="none" stroke="#d6e8da" stroke-width="13" stroke-linejoin="round"/>
  <path d="${all}" fill="none" stroke="#f7edd2" stroke-width="5" stroke-linejoin="round" stroke-dasharray="14 3 6 3"/>
  <path d="${all}" fill="#c9a768" transform="translate(1.4 2.6)"/>
  <path d="${all}" fill="#efd9a3"/>
  <g clip-path="url(#land)">
    <path d="${all}" fill="none" stroke="#dcc58a" stroke-width="9"/>
    <path d="${all}" fill="none" stroke="#efd9a3" stroke-width="7"/>
    <g transform="translate(0 0)"><path d="${blob([[132, 62], [170, 56], [226, 70], [258, 84], [296, 118], [330, 128], [330, 178], [320, 230], [326, 300], [300, 360], [240, 372], [160, 366], [140, 330], [120, 300], [112, 250], [104, 214], [130, 172], [134, 120]])}" fill="#d9cf96"/>
    <path d="${blob([[176, 84], [224, 88], [262, 116], [312, 130], [322, 172], [306, 230], [300, 300], [262, 344], [190, 340], [150, 318], [146, 262], [140, 214], [164, 176], [168, 120]])}" fill="#c7c485"/>
    <path d="${blob([[214, 96], [258, 112], [262, 150], [248, 190], [214, 180], [220, 130]])}" fill="#b3b873"/>
    <path d="${blob([[214, 96], [258, 112], [262, 150], [248, 190], [214, 180], [220, 130]])}" fill="url(#dots)" opacity=".3"/>
    <path d="${blob([[240, 262], [296, 292], [296, 336], [250, 350], [226, 316]])}" fill="#b7bb78"/><path d="${blob([[136, 226], [160, 236], [166, 272], [144, 268]])}" fill="#b7bb78"/></g>
    ${l(RIVER, '#efe2b8', 9)}${l(RIVER, '#8dbdb8', 6)}${l(RIVER, '#b9d8cd', 1.1, 'stroke-dasharray="7 6"')}
    ${el(190, 222, 15, 7, '#8dbdb8', `stroke="#efe2b8" stroke-width="1.6"`)}
  </g>
  ${field(308, 330, 24, 17, -14, '#e3bd62', '#c99a40')}${field(166, 104, 22, 14, 10, '#d9b867', '#bd9345')}${field(306, 214, 16, 11, 14, '#e3bd62', '#c99a40')}${field(168, 76, 17, 10, -6, '#b9b56c', '#98964e')}
  ${peak(246, 104, .56)}${peak(257, 107, .42)}${peak(238, 178, .42)}
  ${hill(276, 112, .5, '#a5ad69', '#8b9857')}${hill(224, 208, .5, '#a5ad69', '#8b9857')}${hill(276, 316, .66, '#a5ad69', '#8b9857')}${hill(258, 322, .5, '#b3b873', '#98a25f')}${hill(150, 180, .5, '#b6b775', '#9ba260')}${hill(140, 240, .42, '#a5ad69', '#8b9857')}
  ${wood(172, 176, 7, 20, 12)}${wood(252, 194, 7, 22, 10)}${wood(246, 90, 6, 24, 10)}${wood(292, 296, 6, 20, 10)}${wood(300, 140, 4, 18, 6)}${wood(222, 240, 5, 14, 14)}${wood(126, 146, 4, 10, 14)}${wood(340, 160, 3, 8, 16)}${wood(62, 32, 0, 1, 1)}
  ${tiny(154, 64)}${tiny(186, 58)}${tiny(332, 74)}${tiny(100, 226)}${tiny(222, 278)}${tiny(182, 276)}${tiny(258, 372)}${tiny(296, 350)}${tiny(162, 146)}${tiny(332, 296)}${tiny(68, 344)}${tiny(66, 122)}${tiny(150, 352)}
  ${palmTree(140, 372, .5)}${palmTree(54, 240, .46)}${palmTree(244, 384, .46)}${palmTree(38, 366, .42)}
  ${PLACES.map(([i, x, y, s]) => at(x, y, s, landmark(i))).join('')}
  ${boat(92, 84, .8, K.coral)}${boat(94, 24, .55, K.teal)}${boat(100, 396, .8, K.dark)}${boat(12, 306, .7, K.coral)}
  ${gull(84, 60, .9)}${gull(94, 66, .7)}${gull(28, 180, .8)}${gull(348, 20, .8)}${gull(290, 20, .7)}
  ${at(-28, 330, .9, landmark(4))}${at(392, 120, .8, landmark(10))}${boat(-26, 90, 1, K.teal)}${boat(390, 320, 1, K.coral)}${wave(-40, 200, 30)}${wave(376, 230, 30)}
</svg>`;
}
