import { CITIES, COLORS, CONFIG as C, PEOPLE, ROUTES, TRAINS, WILD } from './config.js';
import { KINDS, TICKETS, act, canTakeMarket, claimable, longest, mustPass, payments, remaining, view } from './engine.js';
import { BEATS, TIPS, lesson } from './lesson.js';
import { back, card, face, figure, scene } from './art.js';
import { GEO } from './geo.js';
import { stamp } from './landmarks.js';
import { PAINT, marks } from './patterns.js';
import { createMap } from './map.js';
import { humming, music, mute, shore, sound, wake } from './sound.js';

const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)], app = $('#app');
const store = (box, k, v) => { try { if (v === undefined) return JSON.parse(box.getItem('sea.' + k)); v === null ? box.removeItem('sea.' + k) : box.setItem('sea.' + k, JSON.stringify(v)); } catch { return null; } };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let quiet = store(localStorage, 'quiet') === true, still = store(localStorage, 'still') === true; mute(quiet); humming(!still);
const wide = matchMedia('(orientation: landscape) and (min-width: 600px)'); // 지도 옆에 카드를 둔다
let toastTimer;
const toast = t => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 3200); };
// 받침에 맞는 조사
const josa = (w, a, b) => { const n = w.charCodeAt(w.length - 1) - 0xac00; return w + (n >= 0 && n % 28 ? a : b); };
const city = i => CITIES[i].name, routeName = r => `${city(r.a)} – ${city(r.b)}`;

let net = null;      // { code, token, ws, msg, up }
let map = null;      // 지도
let sheet = null;    // 열린 창: { kind, ... }
let focusT = null;   // 눌러 본 여행 카드
let picks = [];      // 고르는 중인 여행 카드
let offerKey = '';
let final = null;    // 정산: { step, timer }
let wasMine = false;
let shifted = null;  // 창에 가려 지도를 옮긴 노선

/* ---------- 연결 ---------- */
async function api(path, body = {}) {
  const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  const o = await r?.json().catch(() => null);
  if (!o) throw new Error('인터넷 연결을 확인해 주세요');
  if (o.error) throw Object.assign(new Error(o.error), { needPin: o.needPin });
  return o;
}
function enter({ code, token }) {
  leave(false);
  store(sessionStorage, 'seat', { code, token }); store(localStorage, 'seat', { code, token });
  history.replaceState(null, '', '/?room=' + code);
  net = { code, token, ws: null, msg: null, up: false, tries: 0 };
  dial(net); render();
}
function dial(n) {
  if (net !== n) return;
  clearTimeout(n.retry);
  const ws = n.ws = new WebSocket(`${location.origin.replace('http', 'ws')}/api/rooms/${n.code}/ws?token=${n.token}`);
  n.heard = Date.now();
  ws.onmessage = e => {
    if (net !== n || n.ws !== ws) return;
    n.heard = Date.now();
    if (e.data === 'pong') return;
    const m = JSON.parse(e.data);
    n.busy = false;
    if (m.type === 'error') { toast(m.message); return render(); }
    n.up = true; n.tries = 0;
    const old = n.msg; n.msg = m; arrive(old, m);
  };
  ws.onclose = e => {
    if (net !== n || n.ws !== ws) return;
    if (e.code === 4004) { const last = store(localStorage, 'seat'); if (last?.token === n.token) store(localStorage, 'seat', null); leave(); return toast('이 자리는 다른 화면에서 이어받았거나 방이 사라졌어요'); }
    n.up = n.busy = false; render();
    n.retry = setTimeout(() => dial(n), Math.min(8000, 500 * 2 ** n.tries++));
  };
}
setInterval(() => {
  if (!net) return;
  if (net.ws.readyState === 1) net.ws.send('ping');
  if (Date.now() - net.heard > 22000 && net.ws.readyState < 2) redial();
}, 10000);
function redial() { const n = net, old = n.ws; n.up = false; dial(n); old.onclose = old.onmessage = null; old.close(); render(); }
document.addEventListener('visibilitychange', () => { if (!document.hidden && net) { if (net.ws.readyState > 1 || Date.now() - net.heard > 15000) redial(); awake(); } });
addEventListener('online', () => net && !net.lesson && redial());
function send(m) {
  if (net?.lesson) return m.type === 'act' && learnt(m.action);
  if (!net || net.ws.readyState !== 1) return toast('다시 연결하는 중이에요. 잠시만 기다려 주세요');
  if (net.busy) return;
  net.busy = true; net.ws.send(JSON.stringify(m)); render();
}
const play = action => send({ type: 'act', seq: net.msg.game.seq, action });
function leave(draw = true) {
  if (net) { const n = net; net = null; clearTimeout(n.retry); clearTimeout(n.lesson?.timer); n.ws?.close(); }
  clearTimeout(final?.timer); sheet = focusT = final = map = null; picks = []; offerKey = ''; wasMine = false; shifted = null;
  store(sessionStorage, 'seat', null);
  if (draw) { history.replaceState(null, '', '/'); render(); }
}
let lock;
async function awake() { try { if (!lock || lock.released) lock = await navigator.wakeLock?.request('screen'); } catch { /* 지원하지 않는 화면 */ } }

/* ---------- 배우는 판 ---------- */
// 진짜 연결 대신 화면 안의 판을 쓴다. 내용은 lesson.js
const beat = () => net?.lesson && net.msg.game.phase !== 'over' ? BEATS[net.lesson.at] : null;
function teach() {
  leave(false); history.replaceState(null, '', '/');
  const g = lesson();
  net = { code: 'lesson' + Date.now(), up: true, tries: 0, heard: Infinity, ws: { readyState: 1, send() {}, close() {} }, lesson: { g, at: 0, eye: '' } };
  net.msg = { code: net.code, seat: 0, pin: '', here: [true, true], joined: [true, true], again: null, bot: null, game: view(g, 0) };
  app.innerHTML = ''; arrive(null, net.msg); sound('start');
}
function step(p, a) { const n = net, old = n.msg; n.lesson.g = act(n.lesson.g, p, a); n.msg = { ...old, game: view(n.lesson.g, 0) }; arrive(old, n.msg); }
function turnPage() { net.lesson.at++; net.lesson.busy = false; if (beat()?.want === 'route') focusT = null; render(); }
// 내가 시킨 대로 두었다
function learnt(a) { if (beat()?.foe) return; net.lesson.at++; if (beat()?.want === 'route') focusT = null; step(0, a); }
function coachOk() {
  const n = net, b = beat(); if (!b?.ok || n.lesson.busy) return;
  if (!b.foe) return turnPage();
  n.lesson.busy = true; focusT = null; render();
  const todo = [...b.foe], go = () => { if (net !== n) return; if (todo.length) { step(1, todo.shift()); n.lesson.timer = setTimeout(go, todo.length ? 1000 : b.then ? 1900 : 1100); } else turnPage(); };
  n.lesson.timer = setTimeout(go, 600);
}
// 지금 눌러도 되는 것인지. 아니면 갈매기차장이 고개를 젓는다
const ANY = new Set(['song', 'menu', 'close', 'leave', 'sound', 'guide', 'help', 'fit', 'coach', 'next', 'look', 'practice', 'learn', 'kind', 'way']);
function allowed(k, d) {
  const b = beat(); if (!net?.lesson || ANY.has(k)) return true;
  return !!b && !net.lesson.busy && (k === 'claim' ? b.want === 'route' && sheet?.route === b.id : b.want === k && (k !== 'take' || d.c === b.c) && (k !== 'trip' || +d.id === b.id));
}
function nudge() { sound('no'); $('.coach')?.animate([0, -7, 7, -5, 5, 0].map(x => ({ transform: `translateX(${x}px)` })), 330); }
function coach() {
  const n = net.lesson, b = beat(), say = $('.say'), paying = sheet?.kind === 'pay', text = b ? (paying && b.pay) || b.say : '여행이 끝났어요.';
  say.className = 'say coach'; if (say.dataset.text !== text) { say.dataset.text = text; say.innerHTML = `${face(1)}<p>${text}</p>`; }
  $('.game').classList.add('lesson');
  let ok = $('.map .ok'); if (!ok) { ok = document.createElement('button'); ok.className = 'btn ok'; ok.dataset.do = 'coach'; $('.map').append(ok); }
  ok.hidden = !b?.ok || n.busy; ok.textContent = b?.ok || '';
  const aim = b && !n.busy && !(sheet && !paying) ? { trip: `.trip[data-id="${b.id}"]`, take: `.slot[data-c="${b.c}"]`, deck: '.deck', route: paying ? '.sheet > .btn' : null }[b.want] : null;
  $('.dock').classList.toggle('aiming', !!aim && !paying); if (aim) $(aim)?.classList.add('aim');
  const see = b && (n.busy && b.then ? b.then : b.see), eye = `${see}|${!!sheet}|${ok.hidden}`; // 이야기하는 곳으로 지도를 옮긴다
  if (b && eye !== n.eye && !sheet) { map.inset(see && !ok.hidden ? 62 : 0); // 아래쪽 단추에 도시가 가리지 않게
    if (see) map.focus(see.map(i => CITIES[i].at)); else map.fit(); }
  n.eye = eye;
}

/* ---------- 첫 화면과 대기실 ---------- */
const title = `<h1 class="title"><span>바닷가</span><span>완행열차</span></h1>`;
let asking = null; // 자리 번호를 묻는 방
const ears = () => `<div class="row"><button class="btn quiet" data-do="sound" aria-pressed="${!quiet}">${quiet ? '소리 켜기' : '소리 끄기'}</button><button class="btn quiet" data-do="song" aria-pressed="${!still}" ${quiet ? 'disabled' : ''}>${still ? '노래 켜기' : '노래만 끄기'}</button></div>`;
const speaker = () => `<button class="round speaker" data-do="sound" aria-pressed="${!quiet}" aria-label="소리 ${quiet ? '켜기' : '끄기'}"><svg viewBox="0 0 24 24"><path d="M4 9.5H7.5L12 5.5V18.5L7.5 14.5H4Z" fill="currentColor"/>${quiet ? '<path d="M16 9.5L21 14.5M21 9.5L16 14.5"/>' : '<path d="M15.5 9.2Q17.6 12 15.5 14.8M18.3 6.8Q22 12 18.3 17.2"/>'}</svg></button>`;
function home() {
  const last = store(localStorage, 'seat'), fresh = !store(localStorage, 'learned'), btn = (k, t, main) => `<button class="btn ${main ? '' : 'quiet'}" data-do="${k}">${t}</button>`;
  app.innerHTML = `<main class="home">${scene()}${title}<section class="desk">
    ${asking ? `<form class="enter" data-form="pin"><p>${asking}번 방은 두 자리가 모두 찼어요. 내 자리라면 자리 번호 4자리를 넣어 주세요. 원래 폰의 메뉴에서 볼 수 있어요.</p><input id="pin" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="자리 번호 4자리" aria-label="자리 번호 4자리"><button class="btn">이어받기</button></form><button class="link" data-do="unask">처음으로</button>`
    : `<p class="what">카드를 모아 바닷가 도시를 철길로 이어요.<br>점수를 더 많이 모으면 이겨요!</p>${fresh ? btn('learn', '처음이에요! 배우면서 해 보기', true) : ''}${last ? btn('resume', `${last.code}번 방 이어서 하기`, !fresh) : ''}
    ${fresh || last ? `<div class="row">${btn('create', '방 만들기')}${btn('practice', '혼자 연습하기')}</div>` : btn('create', '방 만들기', true) + btn('practice', '혼자 연습하기')}
    <form class="enter" data-form="code"><input id="code" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="방 번호 6자리" aria-label="방 번호 6자리"><button class="btn quiet">들어가기</button></form>
    <div class="row"><button class="link" data-do="guide">${fresh ? '그림으로 보는 ' : ''}게임 방법</button>${fresh ? '' : '<button class="link" data-do="learn">배우는 판</button>'}</div>`}
  </section>${speaker()}</main>${panel()}`;
}
function lobby({ seat, here, joined, code, pin, bot }) {
  land();
  const solo = bot !== null, full = here[0] && here[1], foe = 1 - seat;
  app.innerHTML = `<main class="home wait">${scene({ moods: [0, 1].map(i => here[i] ? 'idle' : 'sleep') })}<div class="board"><span>${solo ? '혼자 연습하는 방' : '방 번호'}</span><b class="code">${code}</b></div><section class="desk">
    <div class="seats">${PEOPLE.map((p, i) => `<div class="seat t${i} ${here[i] ? '' : 'away'}">${face(i, here[i] ? 'idle' : 'sleep')}<div><b>${p.name}</b><span>${i === seat ? '나' : i === bot ? '연습 상대' : here[i] ? '들어왔어요' : joined[i] ? '연결 끊김' : '기다리는 중'}</span></div></div>`).join('')}</div>
    <p class="about">${PEOPLE[seat].about}. 다른 폰으로 옮길 때 쓸 내 자리 번호: <b>${pin}</b></p>
    ${full ? '<button class="btn" data-do="start">출발하기</button>' : '<button class="btn" data-do="share">초대 링크 보내기</button>'}
    <div class="row">${solo ? '' : full ? '<button class="btn quiet" data-do="share">초대 링크</button>' : joined[foe] && !here[foe] ? '<button class="btn quiet" data-do="free">상대 자리 비우기</button>' : ''}<button class="btn quiet" data-do="swap">자리 바꾸기</button></div>
    <div class="row"><button class="link" data-do="guide">게임 방법</button><button class="link" data-do="leave">나가기</button></div>
  </section>${speaker()}</main>${panel()}`;
}

/* ---------- 게임 화면 ---------- */
const me = () => net.msg.game.players[net.msg.seat];
const myTurn = () => { const { game: g, seat, here } = net.msg; return g.phase === 'play' && g.turn === seat && !!here; };
const free = () => myTurn() && !net.busy && net.up && !me().offer;
function frame() {
  if ($('.game')) return;
  app.innerHTML = `<main class="game"><header class="plates"></header><div class="say" role="status"></div><div class="map"><div class="sea"></div><button class="round zoom" data-do="fit" hidden aria-label="지도 전체 보기"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button><button class="round menu" data-do="menu" aria-label="메뉴"><svg viewBox="0 0 24 24"><path d="M5 7h14M5 12h14M5 17h14"/></svg></button></div>
    <section class="dock"><div class="market" aria-label="가져올 수 있는 카드"></div><div class="hand" aria-label="내 열차 카드"></div><div class="trips" aria-label="내 여행 카드"></div></section><div class="layer"></div></main>`;
  map = createMap($('.sea'), tapRoute);
  $('.sea').addEventListener('zoomed', e => { const z = $('.zoom'); if (z) z.hidden = !e.detail; });
}
const stat = (icon, n, label) => `<span class="stat" aria-label="${label} ${n}">${icon}<i>${n}</i></span>`;
const ICON = {
  train: `<svg viewBox="-20 -19 40 20"><path d="M-15-16H15V-5H-15Z" fill="currentColor"/><circle cx="-8" cy="-3" r="4" fill="currentColor"/><circle cx="8" cy="-3" r="4" fill="currentColor"/><path d="M-11-13H-3V-8H-11ZM3-13H11V-8H3Z" fill="#fff" opacity=".85"/></svg>`,
  card: `<svg viewBox="0 0 24 20"><rect x="3" y="4" width="10" height="14" rx="2" transform="rotate(-12 8 11)" fill="currentColor" opacity=".55"/><rect x="9" y="3" width="11" height="15" rx="2" fill="currentColor"/></svg>`,
  trip: `<svg viewBox="0 0 24 20"><path d="M2 4H22V8.4A2 2 0 0 0 22 12V16H2V12A2 2 0 0 0 2 8.4Z" fill="currentColor"/><path d="M8 5V15" stroke="#fff" stroke-dasharray="2 1.6" stroke-width="1.4"/></svg>`,
};
function plates({ game: g, seat, here }) {
  $('.plates').innerHTML = [seat, 1 - seat].map(i => { const q = g.players[i], on = g.phase === 'setup' ? q.choosing : g.turn === i && g.phase === 'play';
    return `<div class="plate t${i} ${on ? 'on' : ''} ${here[i] ? '' : 'away'}" data-p="${i}">${face(i, !here[i] || !on ? 'sleep' : 'idle')}<div class="info"><div class="who"><b>${i === seat ? '나' : PEOPLE[i].name}</b><strong>${g.result ? g.result.sides[i].total : q.points}<small>점</small></strong></div><div class="stats">${stat(ICON.train, q.trains, '남은 기차')}${stat(ICON.card, q.cards, '열차 카드')}${stat(ICON.trip, q.ticketCount, '여행 카드')}</div></div></div>`; }).join('');
}
function news(g, seat) {
  const foe = PEOPLE[1 - seat].name, out = [];
  for (const e of g.log) {
    const mine = e.p === seat, who = mine ? '내가' : josa(foe, '이', '가');
    if (e.t === 'deck' && !mine) out.push(`${who} 더미에서 1장 가져갔어요.`);
    if (e.t === 'market' && !mine) out.push(`${who} ${josa(TRAINS[e.c].name, '을', '를')} 가져갔어요.`);
    if (e.t === 'swap') out.push('만능 카드가 많아 공개 카드를 모두 바꿨어요.');
    if (e.t === 'claim' && !mine) out.push(`${who} ${routeName(ROUTES[e.route])}에 놓았어요.`);
    if (e.t === 'tickets' && !mine) out.push(`${who} 여행 카드를 고르고 있어요.`);
    if (e.t === 'keep' && !mine) out.push(`${who} 여행 카드 ${e.n}장을 골랐어요.`);
    if (e.t === 'pass') out.push(`${who} 할 일이 없어 차례를 넘겼어요.`);
    if (e.t === 'last') out.push(`${mine ? '내' : foe} 기차가 ${C.lastTrains}칸 이하예요. 각자 마지막 한 번!`);
    if (e.t === 'full') out.push('더 놓을 노선이 없어요. 각자 마지막 한 번!');
  }
  return out.join(' ');
}
function sayText({ game: g, seat, here }) {
  if (!net.up) return ['wait', '다시 연결하는 중이에요.'];
  if (focusT !== null && !sheet) {
    const t = TICKETS[focusT], w = remaining(g.owners, seat, t.a, t.b);
    return ['hint', !w ? `${josa(city(t.b), '과', '와')} 이을 길이 모두 막혔어요.` : !w.dist ? '이미 이었어요. 정산 때 점수를 받아요.' : `남은 구간은 ${w.routes.length}곳, 모두 ${w.dist}칸이에요.${w.dist > me().trains ? ' 기차가 모자라요.' : ''}`];
  }
  const foe = PEOPLE[1 - seat].name, n = news(g, seat);
  if (g.phase === 'over') return ['', '여행이 끝났어요.'];
  if (!here[1 - seat]) return ['wait', `${foe}의 연결이 끊겼어요. 돌아오면 이어서 해요.`];
  if (g.phase === 'setup') return me().offer ? ['mine', '첫 여행 카드를 골라 주세요.'] : ['', `${josa(foe, '이', '가')} 여행 카드를 고르고 있어요.`];
  if (g.turn === seat) {
    const last = g.last !== null ? '마지막 차례! ' : '';
    if (me().offer) return ['mine', '여행 카드를 골라 주세요.'];
    if (g.drew) return ['mine', '한 장 더 가져오세요. 공개된 만능 카드는 안 돼요.'];
    return ['mine', n && !g.log.every(e => e.p === seat) ? last + (n.length > 22 ? '' : '내 차례! ') + n : last + (claimable(g, seat).length ? '내 차례! 카드 2장 가져오기, 또는 빛나는 노선 놓기' : '내 차례! 열차 카드 2장을 가져오세요.')];
  }
  return ['', n || `${foe}의 차례예요.`];
}
function drawMarket({ game: g }) {
  const on = free();
  $('.market').innerHTML = `<button class="slot deck" data-do="deck" ${on && g.deck ? '' : 'disabled'} aria-label="더미에서 가져오기, ${g.deck}장 남음">${back()}<i class="count">${g.deck}</i></button>` + Array.from({ length: C.market }, (_, i) => {
    const c = g.market[i]; if (!c) return '<span class="slot none"></span>';
    return `<button class="slot" data-do="take" data-i="${i}" data-c="${c}" ${on && canTakeMarket(g, c) ? '' : 'disabled'} aria-label="${TRAINS[c].name} (${TRAINS[c].color}) 가져오기">${card(c)}</button>`;
  }).join('');
}
function drawHand() {
  const h = me().hand;
  $('.hand').innerHTML = KINDS.map(k => `<button class="own c-${k} ${h[k] ? '' : 'zero'}" data-do="kind" data-c="${k}" aria-label="${TRAINS[k].name} ${h[k]}장">${card(k)}<i class="count">${h[k]}</i></button>`).join('');
}
const tripState = (g, seat, id) => { const t = TICKETS[id], w = remaining(g.owners, seat, t.a, t.b); return !w ? 'lost' : !w.dist ? 'done' : ''; };
function drawTrips({ game: g, seat }) {
  const box = $('.trips .list'), at = box?.scrollLeft || 0;
  $('.trips').innerHTML = `<div class="list">${[...me().tickets].sort((a, b) => !!tripState(g, seat, a) - !!tripState(g, seat, b)).map(id => { const t = TICKETS[id], s = tripState(g, seat, id); return `<button class="trip ${s} ${focusT === id ? 'on' : ''}" data-do="trip" data-id="${id}" aria-pressed="${focusT === id}"><span>${city(t.a)}<br>${city(t.b)}</span><b>${s === 'done' ? '✓' : s === 'lost' ? '✕' : ''}${t.points}</b></button>`; }).join('')}</div>
    <button class="more" data-do="askTickets" ${free() && !g.drew && g.tickets ? '' : 'disabled'}>여행 카드<br>뽑기</button>`;
  const list = $('.trips .list'), edge = () => list.classList.toggle('cut', list.scrollLeft + list.clientWidth < list.scrollWidth - 4);
  list.scrollLeft = at; list.onscroll = edge; edge();
}
const OVER = new Set(['menu', 'help', 'guide']); // 여행 카드를 고르는 중에도 열 수 있는 창
function game(m, lively) {
  frame(); plates(m); drawMarket(m); drawHand(); drawTrips(m);
  const { game: g, seat } = m, [tone, text] = sayText(m), say = $('.say');
  if (net.lesson) say.className = 'say coach'; else { say.className = 'say ' + tone; } if (!net.lesson && say.textContent !== text) { say.textContent = text; say.style.fontSize = ''; for (let s = 14; s > 12 && say.scrollWidth > say.clientWidth; s -= .5) say.style.fontSize = s - .5 + 'px'; }
  const offer = me().offer;
  if (offer) { const key = offer.join(); if (key !== offerKey) { offerKey = key; picks = []; focusT = null; } if (!OVER.has(sheet?.kind)) sheet = { kind: 'offer' }; }
  else if (offerKey) { if (sheet?.kind === 'offer') sheet = null; focusT = null; offerKey = ''; map.inset(0); map.fit(); }
  if (sheet?.kind === 'pay' && (!free() || g.drew || g.owners[sheet.route] >= 0)) sheet = null;
  if (sheet?.kind === 'askTickets' && !free()) sheet = null;
  $('.layer').innerHTML = panel();
  const t = focusT === null ? null : TICKETS[focusT], w = t && remaining(g.owners, seat, t.a, t.b);
  map.show({ own: g.owners, can: net.lesson ? (beat()?.want === 'route' ? [beat().id] : []) : free() && !g.drew ? claimable(g, seat).map(r => r.id) : [], want: w?.routes || [], ends: t ? [t.a, t.b] : [], pick: sheet?.kind === 'pay' ? [sheet.route] : sheet?.kind === 'which' ? sheet.ids : [], dim: !!t }, lively);
  // 창이 고른 노선을 가리면 지도를 옮기고, 닫으면 되돌린다
  const cover = sheet?.kind === 'pay' && !wide.matches ? Math.max(0, $('.sheet').offsetHeight - $('.dock').offsetHeight) : 0;
  if (cover && shifted !== sheet.route) { const r = ROUTES[sheet.route], low = Math.max(...[r.a, r.b].map(c => map.at(CITIES[c].at).y)); if (low > $('.map').clientHeight - cover - 14) { shifted = sheet.route; map.inset(cover); map.focus([CITIES[r.a].at, CITIES[r.b].at]); } }
  else if (sheet?.kind !== 'pay' && shifted !== null) { shifted = null; if (!offer) { map.inset(0); map.fit(); } }
  if (net.lesson) coach();
  if (g.phase === 'over') settle(m); else if (final) { clearTimeout(final.timer); final = null; $('.final')?.remove(); }
}

/* ---------- 아래에서 올라오는 창 ---------- */
const mini = (k, n) => n ? `<span class="mini">${card(k)}<i class="count">${n}</i></span>` : '';
function ticket(id, tag, cls, attr) {
  const t = TICKETS[id];
  return `<${tag} class="ticket ${cls}" ${attr}><span class="pics">${stamp(t.a)}${stamp(t.b)}</span><span class="names"><b>${city(t.a)}</b><b>${city(t.b)}</b></span><span class="pts">${t.points}<small>점</small></span></${tag}>`;
}
// 그림으로 보는 게임 방법. 처음 하는 사람에게는 첫 여행 카드를 고르기 전에 한 번 저절로 보인다
function guide() {
  const dot = x => `<circle cx="${x}" cy="13" r="6" fill="#fffaf0" stroke="#2b3f4a" stroke-width="2"/><circle cx="${x}" cy="13" r="2.4" fill="#d9654a"/>`;
  const way = `<svg viewBox="0 0 100 26" aria-hidden="true">${[0, 1, 2].map(i => `<g transform="translate(${27 + i * 23} 13)"><rect x="-10" y="-5.5" width="20" height="11" rx="2" fill="${PAINT.red[0]}" stroke="#2b3f4a"/>${marks('red', 20)}</g>`).join('')}${dot(8)}${dot(92)}</svg>`;
  const step = (n, art, h, t) => `<li><span class="art">${art}</span><div><h3><i>${n}</i>${h}</h3><p>${t}</p></div></li>`;
  return `<h2>두 도시를 철길로 이어요</h2><ol>
    ${step(1, `<span class="duet">${stamp(0)}${stamp(4)}</span>`, '목표를 받아요', '여행 카드에 적힌 두 도시를 내 철길로 이으면 점수를 얻어요.')}
    ${step(2, `<span class="fan">${card('blue')}${card('red')}</span>`, '카드를 모아요', '내 차례에 열차 카드를 2장 가져와요.')}
    ${step(3, `<span class="fan three">${card('red').repeat(3)}</span>${way}`, '철길을 놓아요', '또는 모은 카드로 노선을 놓아요. 빨강 3칸은 빨강 카드 3장!')}
  </ol><p class="goal">긴 노선일수록 점수가 커요. 못 이은 목표는 점수를 잃어요.<br>기차를 거의 다 쓰면 끝나고, 점수가 많은 쪽이 이겨요.</p>
  <button class="btn" data-do="close">알겠어요</button><div class="row">${net ? '' : '<button class="link" data-do="learn">직접 해 보며 배우기</button>'}<button class="link" data-do="help">자세한 규칙 보기</button></div>`;
}
function panel() {
  if (!sheet) return '';
  const wrap = (cls, h, close = true) => `<section class="sheet ${cls}">${close ? '<button class="x" data-do="close" aria-label="닫기">✕</button>' : ''}${h}</section>`;
  const g = net?.msg?.game;
  if (sheet.kind === 'offer') {
    const q = me(), min = Math.min(q.offer.length, g.phase === 'setup' ? C.keepStart : C.keep);
    return wrap('offer', `<h2>${min === q.offer.length ? '모두' : `${min}장 이상`} 골라 주세요</h2><p>이으면 점수를 얻고, 못 이으면 그만큼 잃어요. 고르면 지도에서 보여 줘요.</p><div class="tickets">${q.offer.map(id => ticket(id, 'button', picks.includes(id) ? 'on' : '', `data-do="pick" data-id="${id}" aria-pressed="${picks.includes(id)}"`)).join('')}</div><button class="btn" data-do="keep" ${picks.length >= min && !net.busy ? '' : 'disabled'}>${picks.length ? `${picks.length}장으로 떠나기` : '여행 카드를 눌러 보세요'}</button>`, false);
  }
  if (sheet.kind === 'pay') {
    const r = ROUTES[sheet.route], ways = payments(me().hand, r), at = Math.min(sheet.way || 0, ways.length - 1);
    return wrap('pay', `<h2>${routeName(r)}</h2><p>${TRAINS[r.color].color} ${r.len}칸, 놓으면 <b>${C.points[r.len]}점</b>. 어떤 카드를 쓸까요?</p><div class="ways">${ways.map((w, i) => `<button class="way ${i === at ? 'on' : ''}" data-do="way" data-i="${i}" aria-pressed="${i === at}" aria-label="${w.color ? `${TRAINS[w.color].color} ${w.n}장` : ''} ${w.wild ? `만능 ${w.wild}장` : ''}">${mini(w.color, w.n)}${mini(WILD, w.wild)}</button>`).join('')}</div><button class="btn" data-do="claim">이 카드로 놓기</button>`);
  }
  if (sheet.kind === 'which') return wrap('which', `<h2>어느 노선인가요?</h2><div class="picks">${sheet.ids.map(id => { const r = ROUTES[id]; return `<button class="btn quiet" data-do="route" data-id="${id}"><i class="chip c-${r.color}"></i>${routeName(r)}, ${TRAINS[r.color].color} ${r.len}칸</button>`; }).join('')}</div>`);
  if (sheet.kind === 'askTickets') return wrap('', `<h2>여행 카드를 뽑을까요?</h2><p>${Math.min(C.offer, g.tickets)}장을 보고 1장 이상 꼭 골라야 해요. 뽑으면 이번 차례를 써요. 남은 여행 카드는 ${g.tickets}장이에요.</p><div class="row"><button class="btn quiet" data-do="close">그만두기</button><button class="btn" data-do="tickets">뽑기</button></div>`);
  if (sheet.kind === 'menu' && net.lesson) return wrap('', `<h2>배우는 판</h2><p>언제든 첫 화면에서 처음부터 다시 배울 수 있어요.</p>${ears()}<div class="row"><button class="btn quiet" data-do="guide">게임 방법</button><button class="btn quiet" data-do="leave">그만 배우기</button></div>`);
  if (sheet.kind === 'menu') return wrap('', `<h2>${net.code}번 방${net.msg.bot === null ? '' : ', 혼자 연습'}</h2><p>내 자리 번호: <b class="pin">${net.msg.pin}</b></p><p>다른 폰에서 이어 하려면 방 번호와 이 번호를 넣으세요. ${net.msg.bot === null ? '상대에게는 알려 주지 마세요.' : '연습은 나갔다 와도 그대로 남아 있어요.'}</p><p>지금 가장 긴 철길은 나 ${longest(g.owners, net.msg.seat).len}칸, 상대 ${longest(g.owners, 1 - net.msg.seat).len}칸이에요.</p>${ears()}<div class="row"><button class="btn quiet" data-do="guide">게임 방법</button><button class="btn quiet" data-do="leave">첫 화면으로</button></div>`);
  if (sheet.kind === 'guide') return wrap('guide', guide());
  if (sheet.kind === 'help') return wrap('help', `<h2>규칙</h2><p>도시를 철길로 이어 상대보다 많은 점수를 모으세요. 차례마다 셋 중 하나를 해요. 나중에 시작하는 사람은 열차 카드를 ${C.startCards[1] - C.startCards[0]}장 더 받아요.</p>
    <h3>열차 카드 2장 가져오기</h3><p>공개된 카드나 더미에서 골라요. 공개된 만능 카드(무지개열차)를 고르면 그 1장으로 끝나고, 두 번째 장으로는 고를 수 없어요.</p>
    <h3>노선 놓기</h3><p>노선과 같은 색 카드를 칸 수만큼 내요. 회색 노선은 아무 색이나 한 가지로 내고, 만능은 어떤 색으로도 써요. 노선마다 한 사람만 놓을 수 있어요.</p>
    <table><tr><th>길이</th>${C.points.slice(1).map((_, i) => `<td>${i + 1}칸</td>`).join('')}</tr><tr><th>점수</th>${C.points.slice(1).map(p => `<td>${p}점</td>`).join('')}</tr></table>
    <h3>여행 카드 뽑기</h3><p>3장 중 1장 이상 골라요. 두 도시를 내 철길로 이으면 적힌 점수를 얻고, 못 이으면 잃어요.</p>
    <h3>끝내기</h3><p>누군가의 기차가 ${C.lastTrains}칸 이하로 남으면 각자 한 번씩 더 하고 끝나요. 가장 긴 철길에 ${C.longest}점, 같으면 둘 다 받아요. 점수가 같으면 완성한 여행 카드가 많은 쪽, 그다음 철길이 긴 쪽이 이겨요.</p>
    <h3>열차 카드의 무늬</h3><div class="legend">${KINDS.map(k => `<div>${card(k)}<b>${TRAINS[k].name}</b><span>${TRAINS[k].color}, ${TRAINS[k].mark}</span></div>`).join('')}</div>
    <h3>노래와 소리</h3><p class="credit">노래: PeriTune의 Cafe Musette, Resort3, Result Celtic (CC BY 4.0). 소리는 위키미디어 공용의 녹음을 잘라 썼어요. 파도: Luftrum (CC BY 3.0). 기적: Konrad Gutkowski, Julian Blaschke, Work With Sounds (CC BY 4.0). 나머지는 퍼블릭 도메인이에요. <a href="/snd/SOURCES.txt" target="_blank" rel="noopener">출처 모두 보기</a></p>`);
  return '';
}

/* ---------- 조작 ---------- */
function openRoute(id) {
  const g = net.msg.game, r = ROUTES[id], o = g.owners[id], q = me();
  if (o >= 0) return toast(`${routeName(r)}: ${o === net.msg.seat ? '내' : PEOPLE[o].name + '의'} 철길이에요 (${r.len}칸, ${C.points[r.len]}점)`);
  const info = `${routeName(r)}: ${TRAINS[r.color].color} ${r.len}칸, ${C.points[r.len]}점.`;
  if (!free() || g.drew) return toast(`${info} ${g.drew && myTurn() ? '카드를 한 장 더 가져온 뒤 다음 차례에 놓아요.' : '내 차례에 놓을 수 있어요.'}`);
  if (q.trains < r.len) return toast(`${info} 남은 기차가 모자라요.`);
  if (!payments(q.hand, r).length) return toast(`${info} 카드가 모자라요.`);
  focusT = null; sheet = { kind: 'pay', route: id, way: 0 }; render();
}
function tapRoute(ids) {
  if (me().offer) return;
  if (net.lesson) { const b = beat(); if (sheet) { sheet = null; return render(); } return b?.want === 'route' && ids.includes(b.id) ? openRoute(b.id) : nudge(); }
  if (!ids.length) { if (sheet || focusT !== null) { sheet = null; focusT = null; render(); } return; }
  if (ids.length === 1) return openRoute(ids[0]);
  sheet = { kind: 'which', ids }; focusT = null; render();
}
async function join(code, pin) {
  code = String(code).trim();
  if (!/^\d{6}$/.test(code)) return toast('방 번호 6자리를 넣어 주세요');
  const old = [store(sessionStorage, 'seat'), store(localStorage, 'seat')].find(s => s?.code === code);
  try { const r = await api(`/api/rooms/${code}/join`, { token: old?.token, pin }); asking = null; enter(r); }
  catch (e) { if (e.needPin && !pin) { asking = code; render(); } else toast(e.message); }
}
const showTrip = id => { focusT = id; const t = TICKETS[id]; map.inset($('.sheet') && !wide.matches ? Math.max(0, $('.sheet').offsetHeight - $('.dock').offsetHeight) : 0); if ($('.sheet')) map.focus([CITIES[t.a].at, CITIES[t.b].at]); else map.reset(); };
const DO = {
  async create() { try { enter(await api('/api/rooms')); } catch (e) { toast(e.message); } },
  async practice() { try { enter(await api('/api/rooms', { practice: true })); } catch (e) { toast(e.message); } },
  learn() { teach(); }, coach() { coachOk(); },
  resume() { const s = store(localStorage, 'seat'); if (s) join(s.code); },
  unask() { asking = null; history.replaceState(null, '', '/'); render(); },
  async share() {
    const url = `${location.origin}/?room=${net.code}`, text = `바닷가 완행열차 한 판 어때요? 방 번호 ${net.code}`;
    try { if (navigator.share) return await navigator.share({ title: '바닷가 완행열차', text, url }); await navigator.clipboard.writeText(url); toast('초대 링크를 복사했어요'); } catch (e) { if (e.name !== 'AbortError') toast(`방 번호 ${net.code}를 알려 주세요`); }
  },
  start() { send({ type: 'start' }); }, swap() { send({ type: 'swap' }); }, free() { send({ type: 'free' }); },
  again() { send({ type: 'again' }); }, lobby() { send({ type: 'lobby' }); }, leave() { leave(); },
  sound() { quiet = !quiet; store(localStorage, 'quiet', quiet); mute(quiet); render(); },
  song() { still = !still; store(localStorage, 'still', still); humming(!still); render(); },
  help() { sheet = { kind: 'help' }; render(); }, guide() { sheet = { kind: 'guide' }; store(localStorage, 'guide', true); render(); }, menu() { sheet = { kind: 'menu' }; render(); },
  close() { sheet = null; render(); }, fit() { map.fit(); },
  deck() { play({ type: 'deck' }); }, take(d) { play({ type: 'market', i: +d.i }); },
  kind(d) { const t = TRAINS[d.c]; toast(`${t.name}: ${t.color}, ${t.mark}, ${me().hand[d.c]}장`); },
  trip(d) { const id = +d.id; sheet = null; if (focusT === id) { focusT = null; map.fit(); } else showTrip(id); render(); },
  askTickets() { sheet = { kind: 'askTickets' }; focusT = null; render(); }, tickets() { sheet = null; play({ type: 'tickets' }); },
  pick(d) { const id = +d.id; if (picks.includes(id)) { picks = picks.filter(x => x !== id); focusT = picks.at(-1) ?? null; } else { picks.push(id); focusT = id; } if (focusT !== null) showTrip(focusT); else map.fit(); render(); },
  keep() { play({ type: 'keep', ids: picks }); },
  way(d) { sheet.way = +d.i; const at = $('.ways').scrollLeft; render(); $('.ways').scrollLeft = at; },
  claim() { const w = payments(me().hand, ROUTES[sheet.route])[sheet.way || 0]; const route = sheet.route; sheet = null; play({ type: 'claim', route, color: w.color, wild: w.wild }); },
  route(d) { sheet = null; render(); openRoute(+d.id); },
  pass() { play({ type: 'pass' }); },
  next() { advance(); }, skip() { clearTimeout(final.timer); final.step = final.steps.length; drawFinal(); ding(); score(); },
  look() { final.hidden = !final.hidden; drawFinal(); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b && !b.disabled) { if (!allowed(b.dataset.do, b.dataset)) return nudge(); if (!LOUD.has(b.dataset.do)) sound(TONE[b.dataset.do] || (b.matches('.btn:not(.quiet)') ? 'main' : 'tap')); DO[b.dataset.do](b.dataset); if (b.dataset.do === 'trip' && beat()?.want === 'trip') turnPage(); } });
const TONE = { menu: 'open', guide: 'open', help: 'open', askTickets: 'open', close: 'close', leave: 'close', lobby: 'close', unask: 'close', pick: 'pick', trip: 'pick', kind: 'pick', way: 'pick' }; // 나머지는 tap
const LOUD = new Set(['practice', 'learn', 'deck', 'take', 'claim', 'keep', 'tickets', 'start', 'again', 'next', 'skip']); // 곧 다른 소리가 난다
// 누를 때마다: 소리를 깨우고, 떠 있던 안내는 손끝을 가리지 않게 치운다
addEventListener('pointerdown', () => { wake(); clearTimeout(toastTimer); $('#toast').classList.remove('on'); }, true);
addEventListener('pointerup', () => wake(), true);
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.dataset.form === 'pin') join(asking, $('#pin').value.trim()); else join($('#code').value); });
document.addEventListener('gesturestart', e => e.preventDefault());

/* ---------- 카드가 날아가는 움직임 ---------- */
const land = () => $$('.fly').forEach(f => f.remove()); // 날던 카드를 화면에서 치운다
const boxOf = el => el?.getBoundingClientRect();
function fly(html, from, to, { delay = 0, big = false, rise = false } = {}) {
  if (!from || !to || calm.matches || document.hidden || $('.final')) return;
  const el = document.createElement('div'); el.className = 'fly'; el.innerHTML = html; el.style.cssText = `left:${from.left}px;top:${from.top}px;width:${from.width}px`;
  document.body.append(el);
  const dx = to.left + to.width / 2 - from.left - from.width / 2, dy = to.top + to.height / 2 - from.top - from.height / 2, s = Math.min(1, to.width / from.width);
  const steps = big ? [{ transform: 'none' }, { transform: `translate(${(innerWidth / 2 - from.left - from.width / 2) * .7}px,-74px) scale(1.7)`, offset: .35 }, { transform: `translate(${(innerWidth / 2 - from.left - from.width / 2) * .7}px,-78px) scale(1.7)`, offset: .68 }, { transform: `translate(${dx}px,${dy}px) scale(${s})` }] : [{ transform: 'none' }, { transform: `translate(${dx * .5}px,${dy * .5 - 24}px) scale(${(1 + s) / 2})`, offset: .5 }, { transform: `translate(${dx}px,${dy}px) scale(${s})`, opacity: .6 }];
  if (rise) steps.splice(0, 9, { transform: 'scale(.4)', opacity: 0 }, { transform: 'translateY(-20px) scale(1.25)', opacity: 1, offset: .25 }, { transform: 'translateY(-24px)', opacity: 1, offset: .6 }, { transform: `translate(${dx}px,${dy}px) scale(.7)`, opacity: .2 });
  el.animate(steps, { duration: big ? 950 : rise ? 1300 : 430, delay, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'both' }).onfinish = () => el.remove();
}
function arrive(old, m) {
  const a = old?.game, b = m.game, lively = !!(a && b && b.seq > a.seq && b.seq - a.seq < 4 && $('.game'));
  if (!a || !b || a.phase !== b.phase) { if (!b || a?.phase === 'over') { sheet = null; focusT = null; } }
  const from = lively && { deck: boxOf($('.deck')), slots: $$('.market .slot').slice(1).map(boxOf) }, market = a?.market;
  if (!old || !!a !== !!b) awake();
  if (b?.phase === 'setup' && b.players[m.seat].offer && !store(localStorage, 'guide')) { store(localStorage, 'guide', true); sheet = { kind: 'guide' }; }
  if (lively && (a.phase !== b.phase || (b.turn === m.seat && a.turn !== b.turn) || a.last !== b.last)) focusT = null; // 새 소식을 가리지 않는다
  render(lively);
  if (b && !a && (old || (b.phase === 'setup' && m.bot !== null))) sound('start');
  if (lively) for (const e of b.log) {
    const mine = e.p === m.seat, plate = boxOf($(`.plate[data-p="${1 - m.seat}"] .face`));
    if (e.t === 'deck' && mine) { const got = KINDS.find(k => b.players[m.seat].hand[k] > a.players[m.seat].hand[k]); if (got) fly(card(got), from.deck, boxOf($(`.own.c-${got}`)), { big: true }); }
    if (e.t === 'deck' && !mine) fly(back(), from.deck, plate);
    if (e.t === 'market') { const i = market.findIndex((c, k) => c === e.c && (b.market[k] !== c || b.log.some(l => l.t === 'swap'))), at = from.slots[i < 0 ? market.indexOf(e.c) : i]; fly(card(e.c), at, mine ? boxOf($(`.own.c-${e.c}`)) : plate); }
    if (e.t === 'deck' || e.t === 'market') sound(mine ? 'card' : 'foeCard');
    if (e.t === 'tickets' || e.t === 'keep') sound('page');
    if (e.t === 'last' || e.t === 'full') sound('last', 1.2);
    if (e.t === 'claim') {
      const r = ROUTES[e.route], at = map.at(GEO[r.id].mid), box = boxOf($('.sea')), who = $(`.plate[data-p="${e.p}"] strong`);
      sound('engine'); for (let i = 0; i < r.len; i++) sound('rail', .12 + i * .11);
      fly(`<b class="gain t${e.p}">+${C.points[r.len]}</b>`, { left: box.left + at.x - 24, top: box.top + at.y - 16, width: 48, height: 32 }, boxOf(who), { delay: 550, rise: true });
      const done = mine ? b.players[m.seat].tickets.filter(id => !tripState(a, m.seat, id) && tripState(b, m.seat, id) === 'done') : [];
      if (done.length && net.lesson) sound('trip', .9);
      else if (done.length && b.phase !== 'over') { sound('trip', .9); toast(`여행 완성! ${done.map(id => `${city(TICKETS[id].a)} – ${city(TICKETS[id].b)} +${TICKETS[id].points}점`).join(', ')}`); }
    }
  }
  if (b && b.phase === 'play') { const mine = myTurn(); if (mine && !wasMine && lively) { sound('turn', b.log.some(e => e.t === 'claim') ? .9 : .25); navigator.vibrate?.(25); $('.say').animate?.([{ transform: 'scale(1.03)' }, { transform: 'none' }], 300); } wasMine = mine; document.title = mine ? '내 차례! 바닷가 완행열차' : '바닷가 완행열차'; }
  if (b && mustPass(b, m.seat) && free()) toast('할 수 있는 일이 없어 차례를 넘겨요'), setTimeout(() => net && free() && mustPass(net.msg.game, net.msg.seat) && DO.pass(), 1500);
}

/* ---------- 정산 ---------- */
function settle(m) {
  const { result: r } = m.game;
  if (!final) {
    const steps = [{ k: 'routes' }], n = r.sides.map(s => s.tickets.length);
    for (let i = 0; i < Math.max(...n); i++) for (const p of [0, 1]) if (i < n[p]) steps.push({ k: 'ticket', p, ...r.sides[p].tickets[i] });
    steps.push({ k: 'longest' });
    // 끝난 뒤에 다시 들어왔으면 결과부터 보여 준다
    const key = `${m.code}.${m.game.seq}.${r.sides.map(s => s.total)}`, seen = store(sessionStorage, 'seen') === key;
    final = { steps, step: seen ? steps.length : 0, timer: 0, key };
    sheet = focusT = null; map.fit(); $('#toast').classList.remove('on'); land();
    if (!seen) { ding(); if (!m.code.startsWith('lesson')) final.timer = setTimeout(advance, calm.matches ? 200 : 1800); }
  }
  drawFinal(); score();
}
// 장면에 맞는 노래. 점수를 셀 때는 노래를 멈춘다
function score() { const g = net?.msg?.game; music(!g ? 'home' : g.phase !== 'over' ? 'play' : final && final.step >= final.steps.length ? (g.result.winner === 1 - net.msg.seat ? 'home' : 'end') : null); }
function ding() {
  const m = net.msg, s = final.steps[final.step], w = m.game.result.winner;
  sound(!s ? (w < 0 || w === m.seat ? 'win' : 'lose') : s.k === 'ticket' ? (s.done ? 'good' : 'bad') : 'page');
}
function advance() {
  if (!final) return;
  clearTimeout(final.timer); final.step = Math.min(final.steps.length, final.step + 1);
  drawFinal(); ding(); score();
  if (final.step < final.steps.length && !net.lesson) final.timer = setTimeout(advance, calm.matches ? 200 : 2100);
}
function drawFinal() {
  const m = net.msg, g = m.game, r = g.result, over = final.step >= final.steps.length, shown = final.steps.slice(0, final.step + 1), now = final.steps[final.step];
  if (over) store(sessionStorage, 'seen', final.key);
  let el = $('.final'); if (!el) { el = document.createElement('section'); el.className = 'final'; $('.game').append(el); }
  el.classList.toggle('peek', !!final.hidden);
  if (final.hidden) { el.innerHTML = '<button class="btn" data-do="look">결과로 돌아가기</button>'; return; }
  const total = p => shown.reduce((n, s) => n + (s.k === 'routes' ? r.sides[p].routes : s.k === 'longest' ? r.sides[p].bonus : s.p === p ? (s.done ? 1 : -1) * TICKETS[s.id].points : 0), 0);
  const win = r.winner, mood = p => !over ? 'idle' : win < 0 || win === p ? 'happy' : 'sad';
  const why = { total: '', done: '점수가 같아 완성한 여행 카드 수로 정했어요.', longest: '점수와 여행 카드가 같아 가장 긴 철길로 정했어요.', draw: '모든 기록이 같아요.' }[r.by];
  const head = over ? (win < 0 ? '공동 우승이에요!' : win === m.seat ? '이겼어요!' : `${josa(PEOPLE[win].name, '이', '가')} 이겼어요`) : '여행 정산';
  const stage = over ? `<p class="why">${why || (win === m.seat ? '오늘의 바닷가는 내 철길로 이어졌어요.' : win < 0 ? '' : '다음 열차에서 다시 만나요.')}</p>`
    : now.k === 'routes' ? `<div class="reveal"><h3>놓은 철길</h3><p class="duo"><b class="t0">${r.sides[0].routes}점</b><b class="t1">${r.sides[1].routes}점</b></p></div>`
    : now.k === 'longest' ? `<div class="reveal"><h3>가장 긴 철길</h3><p class="duo"><b class="t0">${r.sides[0].longest.len}칸${r.sides[0].bonus ? ` +${r.sides[0].bonus}` : ''}</b><b class="t1">${r.sides[1].longest.len}칸${r.sides[1].bonus ? ` +${r.sides[1].bonus}` : ''}</b></p></div>`
    : `<div class="reveal flip" data-step="${final.step}"><h3 class="t${now.p}">${PEOPLE[now.p].name}의 여행</h3>${ticket(now.id, 'div', now.done ? 'done' : 'lost', '')}<em class="${now.done ? 'good' : 'bad'}">${now.done ? '이었어요' : '못 이었어요'} ${now.done ? '+' : '−'}${TICKETS[now.id].points}</em></div>`;
  const tip = net.lesson ? over ? TIPS.end : TIPS[now.k === 'ticket' ? (now.done ? 'done' : 'lost') : now.k] : '';
  if (tip && over) { store(localStorage, 'learned', true); store(localStorage, 'guide', true); }
  const list = p => { const s = r.sides[p]; return `<div class="side t${p}"><ul>${shown.map(x => x.k === 'routes' ? `<li>철길<b>${s.routes}</b></li>` : x.k === 'longest' ? `<li>가장 긴 철길 ${s.longest.len}칸<b>${s.bonus ? '+' + s.bonus : 0}</b></li>` : x.p === p ? `<li class="${x.done ? '' : 'lost'}"><span>${city(TICKETS[x.id].a)}<br>${city(TICKETS[x.id].b)}</span><b>${x.done ? '+' : '−'}${TICKETS[x.id].points}</b></li>` : '').join('')}</ul></div>`; };
  const waiting = m.again === m.seat, asked = m.again !== null && !waiting;
  el.innerHTML = `<div class="show"><svg class="rays" viewBox="-200 -200 400 400" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<path d="M0 0L-54 -960H54Z" transform="rotate(${i * 22.5})"/>`).join('')}<circle r="86"/></svg><h2>${head}</h2><div class="pair">${[0, 1].map(p => `<div class="t${p}">${figure(p, mood(p), over && win === p ? 'jump' : '')}<b>${PEOPLE[p].name}${p === m.seat ? ' (나)' : ''}</b><strong>${total(p)}</strong></div>`).join('')}</div></div>
    <div class="stage ${over ? 'end' : ''}">${tip && over ? '' : stage}${tip ? `<p class="tip">${tip}</p>` : ''}</div><div class="sides">${list(0)}${list(1)}</div>
    <div class="foot">${net.lesson ? over ? '<button class="btn" data-do="practice">혼자 연습하기</button><div class="row"><button class="btn quiet" data-do="learn">다시 배우기</button><button class="btn quiet" data-do="leave">첫 화면으로</button></div>' : '<button class="btn" data-do="next">다음</button>' : over ? `<button class="btn" data-do="again" ${waiting || !m.here[1 - m.seat] ? 'disabled' : ''}>${waiting ? '상대를 기다리고 있어요' : !m.here[1 - m.seat] ? '상대의 연결이 끊겼어요' : asked ? '상대가 기다려요. 한 판 더!' : '한 판 더'}</button><div class="row"><button class="btn quiet" data-do="look">지도 보기</button><button class="btn quiet" data-do="lobby">대기실로</button></div>` : `<div class="row"><button class="btn quiet" data-do="skip">모두 보기</button><button class="btn" data-do="next">다음</button></div>`}</div>`;
  const box = $$('.side ul', el); box.forEach(b => { b.scrollTop = over ? 0 : b.scrollHeight; });
}

/* ---------- 그리기 ---------- */
function render(lively = false) {
  const m = net?.msg;
  document.body.classList.toggle('off', !!net && !net.up);
  shore(!!net); score();
  if (!net) return home();
  if (!m) { app.innerHTML = `<main class="home">${scene()}${title}<section class="desk"><p>${net.code}번 방에 들어가는 중이에요.</p><button class="link" data-do="leave">첫 화면으로</button></section></main>`; return; }
  if (!m.game) { map = null; clearTimeout(final?.timer); final = null; return lobby(m); }
  game(m, lively);
}
const q = new URLSearchParams(location.search).get('room'), kept = store(sessionStorage, 'seat');
if (kept && (!q || q === kept.code)) enter(kept); else { render(); if (q) join(q); }
window.booted = true;
