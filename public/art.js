// 화면에 쓰는 그림: 열차 카드, 두 주인공, 기차, 첫 화면의 풍경. 모두 이 게임을 위해 그렸다.
import { PAINT, marks, starPath } from './patterns.js';
import { K, p, l, c, el, r, at, gull, palmTree, house, landmark } from './landmarks.js';
export const TEAM = [{ main: '#c93d62', dark: '#8f2545', soft: '#f6cfcf' }, { main: '#147f86', dark: '#0b565d', soft: '#c4e2da' }];

/* ---------- 열차 카드 ---------- */
const petals = (n, d, f, g) => Array.from({ length: n }, (_, i) => `<path d="${d}" fill="${i % 2 && g ? g : f}" transform="rotate(${i * 360 / n})"/>`).join('');
const MOTIF = {
  red: () => p('M4 5q8 -1 9 5q-7 2 -9 -5ZM-4 5q-8 -1 -9 5q7 2 9 -5Z', K.pine) + petals(5, 'M0 1Q-7.4 -3 -4.6 -8.6Q0 -11.4 4.6 -8.6Q7.4 -3 0 1Z', '#d2553f', '#d2553f') + petals(5, 'M0 0Q-1.4 -5 0 -9', '#a8402f') + c(0, 0, 3.4, K.gold) + c(-1, -.9, .8, '#fbeebc') + c(1.2, .3, .8, '#fbeebc') + c(-.4, 1.4, .8, '#fbeebc'),
  orange: () => c(-5, 3, 7, '#ea8c38') + c(6, 3.4, 6.6, '#dd7527') + c(.6, -4, 7, '#f2a04c') + c(-1.6, -6.4, 1.7, '#fbd3a0') + c(-7.4, .8, 1.5, '#fbd3a0') + p('M.6 -10.6Q6 -16 11 -11.4Q6 -7.6 .6 -10.6Z', K.leaf) + l('M.6 -10.4V-12.6', K.wood, 1.2),
  yellow: () => petals(14, 'M0 0Q-2.6 -7 0 -11.6Q2.6 -7 0 0Z', '#efbd35', '#f7d971') + c(0, 0, 5, '#7c5232') + c(-1.4, -1.4, 1, '#a97c55') + c(1.4, -.8, 1, '#a97c55') + c(-.2, 1.7, 1, '#a97c55'),
  green: () => r(-1.3, 6, 2.6, 5, K.wood) + p('M0 -13L6 -4H3.4L9 2.6H5.4L11 8H-11L-5.4 2.6H-9L-3.4 -4H-6Z', '#5d8a50') + p('M0 -13L6 -4H3.4L9 2.6H5.4L11 8H2Z', '#41693e'),
  blue: () => p('M-13 9Q-13 -9 2 -10Q11 -10 11.6 -2.6Q8 -6.4 4 -3.4Q-.6 .6 4 4.6Q8 7.4 13 6V9Z', '#3f86ad') + p('M-13 9Q-11 -4 2 -7.4Q-7 0 -2 9Z', '#7fb8cb') + l('M2 -10Q11 -10 11.6 -2.6Q8 -6.4 4 -3.4', '#f4faf2', 2) + c(9, 1, 1.2, '#f4faf2') + c(13, -5, 1, '#f4faf2'),
  purple: () => [-6, 0, 6].map((x, i) => at(x, 11, 1, l('M0 0V-9', K.pine, 1.3) + [0, 1, 2, 3].map(k => el(-1.5, -9 - k * 3, 2, 1.6, '#9474ae') + el(1.5, -9 - k * 3, 2, 1.6, '#7a5b98')).join('') + el(0, -21.4, 1.5, 2, '#b69ccb'), (i - 1) * 13)).join('') + p('M-5 6Q0 3.6 5 6L4 8.4H-4Z', K.coral),
  white: () => p('M0 10L-10.6 2.6Q-12.6 -9 0 -10.6Q12.6 -9 10.6 2.6Z', '#fffaf0') + p('M0 10L10.6 2.6Q12.6 -9 0 -10.6Q6 -2 0 10Z', '#eadbbd') + l('M0 9L-8.6 -4.6M0 9L-4.4 -9M0 9V-10.4M0 9L4.4 -9M0 9L8.6 -4.6', '#b89c70', 1) + p('M-3.4 10H3.4L2 7H-2Z', '#d9a78a'),
  black: () => c(1, -1, 10.4, '#39404f') + c(3, -2, 6.6, '#f4e3a8') + c(6, -4, 5.8, '#39404f') + p(starPath(-4.6, 2, 3), '#f0c75c') + c(-3, -6, .9, '#fdf3cf') + c(2.6, 6.6, .8, '#fdf3cf') + c(-7.4, -2.6, .7, '#fdf3cf'),
  wild: () => ['#d2553f', '#ea8c38', '#f2cb4c', '#6a9857', '#4a8fb5', '#9474ae'].map((f, i) => `<path d="M${-12.4 + i * 1.8} 6A${12.4 - i * 1.8} ${12.4 - i * 1.8} 0 0 1 ${12.4 - i * 1.8} 6" stroke="${f}" stroke-width="2" fill="none"/>`).join('') + [-9.6, 9.6].map(x => c(x - 2.6, 7, 3, '#fffaf0') + c(x + 2.4, 7, 3, '#fffaf0') + c(x, 5, 3.4, '#fffaf0')).join(''),
};
export const motif = (k, cls = '') => `<svg class="motif ${cls}" viewBox="-15 -15 30 30" aria-hidden="true">${MOTIF[k]()}</svg>`;
const SKY = { red: '#f7d9c4', orange: '#fbe3bb', yellow: '#fbeeb9', green: '#dfe6c0', blue: '#cfe4e2', purple: '#e6d8e6', white: '#cbbd9f', black: '#7d8794', wild: '#d9ebe6' };
const BODY = { wild: '#fdf3dc' };
const RAINBOW = ['#d2553f', '#ea8c38', '#f2cb4c', '#6a9857', '#4a8fb5', '#9474ae'];
// 카드 한 장: 위에 그림, 가운데 객차, 아래에 노선과 같은 무늬
export function card(k, cls = '') {
  const f = BODY[k] || PAINT[k][0], win = k === 'black' ? '#f0c75c' : '#fdf3dc', edge = '#2b3f4a';
  const car = `<g transform="translate(26 43)">${r(-21, -9, 42, 13, f, 'rx="2.4"')}${p('M-21 -6.6Q-21 -11 -17 -11H17Q21 -11 21 -6.6Z', edge)}${k === 'wild' ? RAINBOW.map((x, i) => r(-21 + i * 7, .6, 7, 1.7, x)).join('') : r(-21, .8, 42, 1.2, edge, 'opacity=".35"')}${[-17, -8.6, -.2, 8.2].map(x => r(x, -5.4, 6, 4.6, k === 'white' || k === 'wild' ? '#7fb0b4' : win, 'rx=".8"')).join('')}${r(16.4, -5.4, 2.6, 8, edge, 'opacity=".5"')}${[-13, -7, 7, 13].map(x => c(x, 5, 2.5, edge) + c(x, 5, .9, '#d8c9a4')).join('')}${l('M-25 7.8H25', edge, 1)}</g>`;
  const band = k === 'wild' ? RAINBOW.map((x, i) => r(1.5 + i * 8.17, 53, 8.3, 11.5, x)).join('') + `<path d="${starPath(26, 58.8, 4.4)}" fill="#fffaf0"/>` : r(1.5, 53, 49, 11.5, PAINT[k][0]) + `<g transform="translate(26 58.8)">${marks(k, 48, 9)}</g>`;
  return `<svg class="tcard ${cls}" viewBox="0 0 52 66" aria-hidden="true"><g>${r(0, 0, 52, 66, SKY[k])}${p('M0 38Q12 32 26 35T52 32V54H0Z', '#fff', 'opacity=".34"')}<g transform="translate(26 17) scale(1.06)">${MOTIF[k]()}</g>${car}${band}</g><rect x=".8" y=".8" width="50.4" height="64.4" rx="4.4" fill="none" stroke="#fffaf0" stroke-width="1.8"/></svg>`;
}
export const back = (cls = '') => `<svg class="tcard ${cls}" viewBox="0 0 52 66" aria-hidden="true"><rect width="52" height="66" rx="5" fill="#fffaf0"/><rect x="2.5" y="2.5" width="47" height="61" rx="3.4" fill="#25606a"/><path d="M2.5 44Q14 38 26 42T49.5 40V60a3.4 3.4 0 0 1 -3.4 3.4H6A3.4 3.4 0 0 1 2.5 60Z" fill="#3f8a8c"/><circle cx="26" cy="28" r="13" fill="#eab54a"/><circle cx="26" cy="28" r="9.4" fill="#d9654a"/><g transform="translate(26 34) scale(.62)">${engine('#fbf1da', '#25606a')}</g>${l('M6 50q4 -3 8 0t8 0t8 0t8 0t8 0M8 56q4 -3 8 0t8 0t8 0t8 0', '#a9cfc9', 1.2)}</svg>`;

/* ---------- 기차 ---------- */
// 바닥이 y=0인 기관차 (오른쪽을 본다)
export function engine(f = K.coral, d = K.deep) {
  return r(-20, -9, 32, 6, d) + r(-20, -22, 13, 14, f, 'rx="1"') + r(-22, -24.4, 17, 3, K.ink, 'rx="1"') + r(-17.4, -19, 7.6, 6, '#fbe9b2', 'rx="1"') + `<rect x="-8" y="-17.4" width="22" height="9.6" rx="4.4" fill="${f}"/>` + l('M-2 -17V-8M5 -17V-8', K.gold, 1.3) + p('M7 -17L6 -25H12.6L11.6 -17Z', K.ink) + r(5, -26.6, 8.6, 2.4, K.gold, 'rx=".8"') + p('M-3 -17q2.4 -5 4.8 0Z', K.gold) + c(14.4, -12.6, 2, '#fbe9b2') + p('M12 -7L18.6 -1.4H12Z', K.ink) + [[-14, 4.4], [-3.4, 4.4], [7, 3.4]].map(([x, q]) => c(x, -q, q, K.ink) + c(x, -q, q * .5, '#d8c9a4')).join('') + l('M-14 -4H-3.4', '#d8c9a4', 1.1);
}
export const wagon = (f, d) => r(-15, -18, 30, 13, f, 'rx="1.6"') + r(-16.6, -20, 33.2, 3, d, 'rx="1.4"') + r(-15, -8.4, 30, 1.4, d) + [-11.6, -4, 3.6].map(x => r(x, -15.4, 6, 5, '#fbe9b2', 'rx=".8"')).join('') + r(11.4, -15.4, 2.2, 9, d) + r(-18.4, -6, 36.8, 1.6, K.ink) + [-9.6, 9.6].map(x => c(x, -3.4, 3.4, K.ink) + c(x, -3.4, 1.3, '#d8c9a4')).join('');
export const train = (cars = ['#eab54a', '#3f8a8c', '#fbf1da']) => at(0, 0, 1, engine()) + cars.map((f, i) => at(-38 - i * 35.6, 0, 1, wagon(f, f === '#fbf1da' ? K.coral : K.ink))).join('');
const smoke = n => Array.from({ length: n }, (_, i) => `<circle class="puff" style="animation-delay:${-i * 1.1}s" cx="9" cy="-30" r="4.6" fill="#fffaf0"/>`).join('');

/* ---------- 두 주인공 ---------- */
// mood: idle 평소, sleep 상대 차례에 꾸벅꾸벅, happy 이겼을 때, sad 졌을 때
function cat(mood) {
  const F = '#eab054', D = '#c98a34', T = TEAM[0], up = mood === 'happy';
  const face = { idle: c(-6.4, -47, 2.2, K.ink) + c(6.4, -47, 2.2, K.ink) + c(-5.7, -47.9, .75, '#fff') + c(7.1, -47.9, .75, '#fff'), sleep: l('M-9 -46.6q2.6 2.2 5.2 0M3.8 -46.6q2.6 2.2 5.2 0', K.ink, 1.4), happy: l('M-9 -46q2.6 -3.4 5.2 0M3.8 -46q2.6 -3.4 5.2 0', K.ink, 1.5), sad: c(-6.4, -46.4, 1.9, K.ink) + c(6.4, -46.4, 1.9, K.ink) + l('M-10 -50.6L-4.6 -52M10 -50.6L4.6 -52', K.ink, 1.1) + p('M9.4 -43.6q2.6 3.4 0 4.6q-2.6 -1.2 0 -4.6Z', '#8fc4cf') }[mood];
  return l('M13 -5Q27 -4 25 -17Q24 -24 29 -26', F, 5) + l('M25.4 -13L23.4 -12.4M26.8 -21.4L24 -21.6', D, 2) +
    p('M-9 0V-9H-1V0ZM1 0V-9H9V0Z', '#2b3f4a') + el(-5.4, -.4, 5.4, 2.4, F) + el(5.4, -.4, 5.4, 2.4, F) +
    p('M-14 -6Q-16 -31 0 -32Q16 -31 14 -6Q0 -2 -14 -6Z', T.main) + p('M0 -32Q16 -31 14 -6Q8 -4 2 -3.8Q8 -18 0 -32Z', T.dark) + l('M0 -28V-4.4', '#fbe9b2', .8) + c(-3, -20, 1.2, K.gold) + c(-3, -13.4, 1.2, K.gold) + c(3, -20, 1.2, K.gold) + c(3, -13.4, 1.2, K.gold) +
    (up ? l('M-12 -25Q-22 -30 -21 -40', T.main, 6) + c(-21, -42, 3.7, F) + l('M12 -25Q21 -31 20 -41', T.dark, 6) + c(20, -43, 3.7, F) : l('M-12 -25Q-19 -20 -16 -13', T.main, 6) + c(-15.6, -11.6, 3.5, F) + l('M12 -25Q18 -21 16 -16', T.dark, 6) + at(17, -14, 1, l('M0 2V-2', K.ink, 1) + r(-3.4, 2, 6.8, 8, K.gold, 'rx="1.2"') + r(-1.8, 3.6, 3.6, 4.6, '#fff3c4') + r(-4, 1, 8, 1.8, K.ink) + r(-4, 9.4, 8, 1.6, K.ink)) + c(16.4, -14.6, 3.4, F)) +
    `<g class="head"${mood === 'sleep' ? ' transform="rotate(7 0 -34)"' : mood === 'sad' ? ' transform="translate(0 1.4)"' : ''}>` +
    p('M-17 -45Q-19 -58 -16 -66L-6 -59Z', F) + p('M17 -45Q19 -58 16 -66L6 -59Z', D) + p('M-14.6 -56L-14.6 -62L-9 -58Z', K.pink) + p('M14.6 -56L14.6 -62L9 -58Z', K.pink) +
    el(0, -45, 18, 15, F) + p('M9 -58Q18 -54 18 -45Q17.6 -35 6 -30.8Q15 -42 9 -58Z', D, 'opacity=".55"') + el(0, -39.6, 8.6, 6, '#fdf3dc') + l('M-18 -46h5M-17.6 -41.6h4.4M18 -46h-5M17.6 -41.6h-4.4', D, 1.7) +
    face + p('M-1.8 -43H1.8L0 -41Z', '#c4574a') + l(mood === 'sad' ? 'M-3 -36.6Q0 -39 3 -36.6' : up ? 'M-3.4 -40Q-1.8 -38 0 -40.4Q1.8 -38 3.4 -40' : 'M-3 -39.8Q-1.6 -38.4 0 -40.2Q1.6 -38.4 3 -39.8', K.ink, 1.1) + (up ? p('M-2 -39Q0 -34.6 2 -39Z', '#c4574a') : '') + c(-11.4, -41.4, 2.4, '#e8876a', 'opacity=".55"') + c(11.4, -41.4, 2.4, '#e8876a', 'opacity=".55"') +
    l('M-12 -39.6L-21 -41M-12 -37.8L-20.4 -36.4M12 -39.6L21 -41M12 -37.8L20.4 -36.4', '#fdf3dc', .8) +
    p('M-13 -57Q-14 -67 0 -67.6Q14 -67 13 -57Q0 -61 -13 -57Z', T.dark) + p('M-13 -57Q0 -61 13 -57L12.6 -53.6Q0 -58 -12.6 -53.6Z', K.gold) + p('M-12.6 -54Q0 -58.6 12.6 -54Q9 -51 0 -52Q-9 -51 -12.6 -54Z', K.ink) + at(0, -62.6, .72, c(0, 1, 2.1, K.gold) + c(-2.8, -1, 1, K.gold) + c(-1, -2.4, 1, K.gold) + c(1, -2.4, 1, K.gold) + c(2.8, -1, 1, K.gold)) + '</g>' +
    (mood === 'sleep' ? l('M19 -58h5l-5 5.6h5M26 -67h6.4l-6.4 7h6.4', '#fffaf0', 2) : '');
}
function gullman(mood) {
  const W = '#fdf6e6', D = '#d9ccb2', T = TEAM[1], up = mood === 'happy';
  const face = { idle: c(-5.6, -47.6, 2, K.ink) + c(6.6, -47.6, 2, K.ink) + c(-5, -48.4, .7, '#fff') + c(7.2, -48.4, .7, '#fff'), sleep: l('M-8 -47q2.4 2 4.8 0M4.4 -47q2.4 2 4.8 0', K.ink, 1.4), happy: l('M-8 -46.6q2.4 -3.2 4.8 0M4.4 -46.6q2.4 -3.2 4.8 0', K.ink, 1.5), sad: c(-5.6, -47, 1.8, K.ink) + c(6.6, -47, 1.8, K.ink) + l('M-9 -51L-4 -52.4M10.4 -51L5.4 -52.4', K.ink, 1.1) + p('M-9 -44.4q2.6 3.4 0 4.6q-2.6 -1.2 0 -4.6Z', '#8fc4cf') }[mood];
  return l('M-5 -7V0M6 -7V0', '#e59a3c', 2.6) + p('M-11 1.4L-5 -1.6L-1.4 1.4ZM1.6 1.4L6 -1.6L11.6 1.4Z', '#e59a3c') + p('M-13 -13L-25 -5L-11 -6Z', K.ink) +
    p('M-15 -14Q-16 -34 0 -36Q16 -34 15 -14Q12 -5 0 -5Q-12 -5 -15 -14Z', W) +
    p('M-15 -14Q-16 -30 -8 -33L0 -22L8 -33Q16 -30 15 -14Q12 -6.6 0 -6.6Q-12 -6.6 -15 -14Z', T.main) + p('M0 -22L8 -33Q16 -30 15 -14Q12 -6.6 2 -6.6Q6 -14 0 -22Z', T.dark) + c(0, -17, 1.2, K.gold) + c(0, -11.6, 1.2, K.gold) + p('M-4 -29H4L0 -23.4Z', K.coral) +
    (up ? p('M-12 -28Q-26 -30 -30 -46Q-18 -44 -10 -34Z', W) + p('M-30 -46L-24 -44L-27 -39Z', K.ink) + p('M12 -28Q26 -30 30 -46Q18 -44 10 -34Z', D) + p('M30 -46L24 -44L27 -39Z', K.ink) : p('M-12 -29Q-22 -22 -18 -8Q-12 -12 -9 -22Z', W) + p('M-19 -13L-18 -8L-14 -10.6Z', K.ink) + p('M12 -29Q21 -23 19 -13Q13 -14 9 -22Z', D) + at(20, -14, 1, r(-3, -7, 9, 6, '#fbe9b2', 'transform="rotate(-10)"') + l('M-1 -4.6L5 -5.6', K.coral, 1))) +
    `<g class="head"${mood === 'sleep' ? ' transform="rotate(-8 0 -34)"' : mood === 'sad' ? ' transform="translate(0 1.4)"' : ''}>` +
    el(0, -46, 15.6, 14.4, W) + p('M8 -58Q15.6 -54 15.6 -46Q15.4 -36 6 -33Q12 -44 8 -58Z', D, 'opacity=".7"') + face +
    (up ? p('M-5 -44Q1 -48 13 -42.6Q6 -40.4 -5 -40.6Z', K.gold) + p('M-4 -40.4Q4 -40 9.6 -40.6Q5 -35 -1 -36Z', '#d98a2e') : p('M-5 -44Q1 -48 14 -41.4Q13 -37.6 9.6 -38.6Q2 -39 -5 -39.4Z', K.gold) + l('M-4 -41.4Q4 -42 11 -39.6', '#b9772a', .9)) + c(8.4, -40.6, 1.3, K.coral) + c(-10, -42, 2.3, '#e8876a', 'opacity=".45"') +
    p('M-12.6 -56Q-14 -65.6 0 -66.4Q14 -65.6 12.6 -56Q0 -60 -12.6 -56Z', T.dark) + p('M-12.6 -56Q0 -60 12.6 -56L12.2 -52.8Q0 -57 -12.2 -52.8Z', K.gold) + p('M-12.2 -53Q0 -57.6 14.6 -52.6Q8 -50.4 0 -51.2Q-9 -50.2 -12.2 -53Z', K.ink) + l('M-3.4 -61Q-1.6 -63.4 0 -61Q1.6 -63.4 3.4 -61', K.gold, 1.4) + l('M8 -65Q13 -73 18 -72Q17 -66 10 -63.6', W, 2.4) + '</g>' +
    (mood === 'sleep' ? l('M-24 -58h5l-5 5.6h5M-32 -67h6.4l-6.4 7h6.4', '#fffaf0', 2) : '');
}
const DRAW = [cat, gullman];
export const figure = (who, mood = 'idle', cls = '') => `<svg class="figure ${cls}" viewBox="-36 -76 72 80" aria-hidden="true">${el(0, 0, 20, 3, '#1f3a42', 'opacity=".2"')}${DRAW[who](mood)}</svg>`;
export const face = (who, mood = 'idle') => `<svg class="face" viewBox="-23 -71 46 46" aria-hidden="true"><rect x="-23" y="-71" width="46" height="46" fill="${who ? '#e9c98a' : '#a9cfc9'}"/><path d="M-23 -36Q-8 -43 6 -37T23 -40V-25H-23Z" fill="${who ? '#d9a868' : '#7fb0ab'}"/>${DRAW[who](mood)}</svg>`;
// 지도와 점수판에 찍는 도장: 발자국과 깃털
export const seal = who => who ? p('M-3.4 4.4Q-4.6 -2 3.6 -4.8Q4.4 2.4 -1.6 3.4Z', '#fffaf0') + l('M-4 5L2 -2.6', TEAM[1].dark, .9) : c(0, 1.5, 2.3, '#fffaf0') + c(-3.2, -.8, 1.15, '#fffaf0') + c(-1.2, -2.8, 1.2, '#fffaf0') + c(1.2, -2.8, 1.2, '#fffaf0') + c(3.2, -.8, 1.15, '#fffaf0');

/* ---------- 풍경 ---------- */
const cloud = (x, y, s, o = .9) => at(x, y, s, `<g opacity="${o}">${p('M-34 0Q-38 -9 -26 -10Q-24 -20 -11 -18Q-3 -28 9 -20Q22 -22 24 -11Q36 -10 34 0Z', '#fffaf0')}${r(-46, 2.6, 60, 2.4, '#fffaf0', 'rx="1.2"')}${r(-14, 7, 56, 2, '#fffaf0', 'rx="1"')}</g>`);
const arch = (x, w, y, h) => p(`M${x} ${y + h}V${y}H${x + w}V${y + h}H${x + w - 6}Q${x + w - 6} ${y + 10} ${x + w / 2} ${y + 10}Q${x + 6} ${y + 10} ${x + 6} ${y + h}Z`, '#d9c39a') + p(`M${x + w - 6} ${y + h}Q${x + w - 6} ${y + 10} ${x + w / 2} ${y + 10}Q${x + w - 1} ${y + 12} ${x + w - 2.6} ${y + h}Z`, '#b39a70') + r(x, y, w, 3, '#f0dfb8');
const flower = (x, y, s, f) => at(x, y, s, l('M0 0V-9', K.pine, 1.3) + petals(5, 'M0 0Q-2.6 -3 0 -5Q2.6 -3 0 0Z', f).replace(/transform="/g, 'transform="translate(0 -11) ') + c(0, -11, 1.4, K.gold));
// 바다 위 철교를 건너는 완행열차. mood를 주면 앞에 두 주인공이 선다
export function scene({ moods = ['idle', 'idle'], cls = '' } = {}) {
  const rays = Array.from({ length: 18 }, (_, i) => `<path d="M0 0L-26 -420H26Z" transform="rotate(${i * 20})" fill="#fdf0c8" opacity=".34"/>`).join('');
  const stripes = Array.from({ length: 15 }, (_, i) => { const y = 292 + i * 8 + i * i * .35; return r(-20 + (i * 97) % 210, y, 60 + (i * 53) % 120, 1.4 + i * .1, i % 3 ? '#c9e2d6' : '#fbeec4', 'rx="1" opacity=".75"') + r(210 + (i * 71) % 150, y + 4, 40 + (i * 31) % 80, 1.3, '#c9e2d6', 'rx="1" opacity=".6"'); }).join('');
  return `<svg class="scene ${cls}" viewBox="0 0 390 460" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fc0bd"/><stop offset=".34" stop-color="#cfe0cd"/><stop offset=".62" stop-color="#f6e3b8"/></linearGradient><linearGradient id="deep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fc2ba"/><stop offset="1" stop-color="#4f9296"/></linearGradient><clipPath id="sunup"><rect x="0" y="0" width="390" height="284"/></clipPath></defs>
  ${r(-60, -200, 510, 660, 'url(#sky)')}${r(-60, -200, 510, 201, '#8fc0bd')}<g transform="translate(272 214)">${rays}</g>
  <g clip-path="url(#sunup)">${c(272, 214, 74, '#f8dfa0')}${c(272, 214, 60, '#f2bd62')}${c(272, 214, 46, '#ea8f52')}${c(272, 214, 32, '#dd6b4d')}</g>
  ${cloud(70, 150, .9)}${cloud(330, 128, .66, .85)}${cloud(196, 176, .5, .8)}${gull(150, 196, 1.6)}${gull(172, 186, 1.2)}${gull(128, 182, 1)}
  ${p('M-60 284V262Q-10 238 40 252Q74 236 116 262Q138 266 158 284Z', '#8fb3a0')}${p('M-60 284V272Q0 254 60 268Q96 266 122 284Z', '#6f9a8b')}${p('M300 284Q326 262 354 266Q392 250 450 262V284Z', '#a9b98e')}
  ${r(-60, 283, 510, 180, 'url(#deep)')}${p('M214 283H330L352 420H176Z', '#f6d58c', 'opacity=".34"')}${stripes}
  ${at(62, 266, 1, landmark(0))}${at(352, 268, .5, landmark(16 - 3))}${at(188, 306, .62, landmark(10))}
  ${Array.from({ length: 9 }, (_, i) => arch(-40 + i * 54, 54, 338, 58)).join('')}${l('M-40 337.4H450', K.ink, 1.8)}${l('M-40 396q9 -4 18 0' + 't18 0'.repeat(26), '#d6e8da', 2)}
  <g class="ride"><g transform="translate(0 336.6) scale(1.06)">${smoke(4)}${train(['#eab54a', '#3f8a8c', '#fbf1da', '#6a9857'])}</g></g>
  ${p('M-60 460V420Q20 398 110 410Q210 420 290 404Q350 394 450 408V460Z', '#7f9b5c')}${p('M-60 460V436Q60 418 170 430Q290 438 450 422V460Z', '#5f7f4c')}
  ${[[18, 428, 1.1, K.coral], [34, 438, .9, '#fdf3dc'], [52, 424, .9, K.gold], [262, 428, 1, '#fdf3dc'], [360, 420, 1.1, K.coral], [376, 432, .9, K.gold], [342, 432, .8, '#fdf3dc'], [150, 440, .9, K.coral], [208, 438, .8, K.gold]].map(a => flower(...a)).join('')}${palmTree(382, 414, 3.1)}
  ${moods ? at(104, 432, 1.36, DRAW[0](moods[0])) + at(302, 432, 1.36, DRAW[1](moods[1])) : ''}</svg>`;
}
export { landmark, house };
