import { DurableObject } from 'cloudflare:workers';
import { act, newGame, view } from './public/engine.js';
import { PRACTICE } from './public/config.js';
import { choose } from './bot/bot.js';

const json = (o, status = 200) => Response.json(o, { status });
const KEEP = 14 * 24 * 3600e3; // 이 기간 동안 쓰지 않은 방은 지운다
const STALE = 27e3; // 화면은 10초마다 신호를 보낸다. 이만큼 끊기면 자리를 비운 것으로 본다
const TRIES = 5; // 자리 번호를 이만큼 틀리면 잠시 막는다. 막히는 시간은 틀릴수록 두 배씩 길어진다
const rng = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    const room = code => env.ROOMS.get(env.ROOMS.idFromName(code));
    if (pathname === '/api/rooms' && req.method === 'POST') {
      const { practice } = await req.json().catch(() => ({})) || {};
      for (let i = 0; i < 8; i++) {
        const code = String(100000 + Math.floor(rng() * 900000)), r = await room(code).open(code, practice === true);
        if (r) return json(r);
      }
      return json({ error: '방을 만들지 못했어요. 다시 눌러 주세요' }, 503);
    }
    const m = pathname.match(/^\/api\/rooms\/(\d{6})\/(join|ws)$/);
    if (!m) return json({ error: '방 번호 6자리를 확인해 주세요' }, 404);
    if (m[2] === 'ws') return room(m[1]).fetch(req);
    if (req.method !== 'POST') return json({ error: '잘못된 요청이에요' }, 405);
    const { token, pin } = await req.json().catch(() => ({})) || {};
    const r = await room(m[1]).join(token, pin);
    return r.error ? json(r, 409) : json(r);
  },
};

// 방 하나 = 객체 하나. 전체 상태는 여기에만 있고 각자에게 보이는 것만 보낸다. 자리 0 = 고양이역장, 1 = 갈매기차장.
export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  load() { return this.ctx.storage.get('room'); }
  async save(r) { r.touched = Date.now(); await this.ctx.storage.put('room', r); await this.arm(r); }

  socks(token, except) { return this.ctx.getWebSockets(token).filter(w => w !== except && w.readyState === 1); }
  seen(token, except) { return Math.max(0, ...this.socks(token, except).map(w => Math.max(w.deserializeAttachment()?.at || 0, +(this.ctx.getWebSocketAutoResponseTimestamp(w) || 0)))); }
  present(token, except) { return !!token && Date.now() - this.seen(token, except) < STALE; }
  // 신호가 말없이 끊긴 사람을 상대에게 알리려고, 접속한 사람이 있는 동안에만 자주 깨어난다
  async arm(r) {
    const live = r.seats.filter(t => this.present(t)).map(t => this.seen(t));
    await this.ctx.storage.setAlarm(live.length ? Math.max(Math.min(...live) + STALE + 300, Date.now() + 1000) : r.touched + KEEP);
  }

  async open(code, practice) {
    if (await this.load()) return null;
    const token = crypto.randomUUID();
    await this.save({ code, seats: [token, null], pins: [this.pin(), null], game: null, wrong: 0, lockedUntil: 0, ...(practice ? this.partner(token) : {}) });
    return { code, token };
  }
  // 혼자 연습: 맞은편에 봇이 앉아 바로 출발한다. 봇의 자리표는 아무에게도 알려 주지 않으므로 봇의 패도 볼 수 없다
  partner(token) {
    const bot = crypto.randomUUID(), first = Math.floor(rng() * 2);
    return { bot, seats: [token, bot], game: newGame({ first, rng }), next: 1 - first };
  }
  here(r, token, except) { return !!token && (token === r.bot || this.present(token, except)); }
  // 봇이 둘 차례면 잠시 뒤에 둔다. 사람이 나가 있으면 기다리고, 돌아와 연결되면 다시 불린다
  think(r) {
    clearTimeout(this.timer);
    const g = r.game, p = r.bot ? r.seats.indexOf(r.bot) : -1;
    if (p < 0 || !g || g.phase === 'over' || !this.present(r.seats[1 - p]) || !(g.phase === 'setup' ? g.players[p].offer : g.turn === p)) return;
    const [a, b] = PRACTICE.think, wait = g.drew ? PRACTICE.second : a + rng() * (b - a) + (g.log.some(e => e.t === 'claim' && e.p !== p) ? PRACTICE.watch : 0);
    this.timer = setTimeout(() => this.botMove(g.seq).catch(e => console.error('봇이 두지 못했어요', e)), wait * (this.env.BOT_PACE ?? 1));
  }
  async botMove(seq) {
    const r = await this.load(), p = r?.bot ? r.seats.indexOf(r.bot) : -1;
    if (p < 0 || !r.game || r.game.phase === 'over') return;
    if (r.game.seq !== seq) return this.think(r); // 그사이에 판이 움직였다
    r.game = act(r.game, p, choose(view(r.game, p), p, rng), rng); // 사람처럼 그 자리에서 보이는 것만 보고 둔다
    await this.save(r);
    this.tell(r);
  }
  pin(not) { let n; do n = String(1000 + Math.floor(rng() * 9000)); while (n === not); return n; }
  // 같은 폰은 자리표(token)로 돌아온다. 자리표가 없는 폰은 빈자리에 앉거나, 자리 번호를 대야 이어받는다.
  // 상대의 패를 엿볼 수 없도록, 연결이 끊긴 자리라도 방 번호만으로는 내주지 않는다.
  async join(old, pin) {
    const r = await this.load();
    if (!r) return { error: '없는 방이에요. 번호를 확인해 주세요' };
    const mine = typeof old === 'string' ? r.seats.indexOf(old) : -1, empty = r.seats.indexOf(null);
    if (mine >= 0 && (empty < 0 || !this.present(old))) return { code: r.code, token: old };
    if (empty >= 0) return this.sit(r, empty);
    if (pin === undefined) return { error: '두 자리가 모두 찼어요. 내 자리라면 자리 번호 4자리를 넣어 주세요', needPin: true };
    if (Date.now() < r.lockedUntil) return { error: `자리 번호를 여러 번 틀렸어요. ${Math.ceil((r.lockedUntil - Date.now()) / 60e3)}분 뒤에 다시 해 주세요`, needPin: true };
    const seat = typeof pin === 'string' && pin ? r.pins.indexOf(pin) : -1;
    if (seat < 0) {
      if (++r.wrong >= TRIES) r.lockedUntil = Date.now() + 60e3 * 2 ** Math.min(6, r.wrong - TRIES);
      await this.save(r);
      return { error: '자리 번호가 맞지 않아요', needPin: true };
    }
    r.wrong = 0;
    return this.sit(r, seat, r.pins[seat]);
  }
  async sit(r, seat, pin = this.pin(r.pins[1 - seat])) {
    for (const w of r.seats[seat] ? this.ctx.getWebSockets(r.seats[seat]) : []) w.close(4004, 'moved');
    const token = r.seats[seat] = crypto.randomUUID();
    r.pins[seat] = pin;
    await this.save(r);
    this.tell(r);
    return { code: r.code, token };
  }
  async fetch(req) {
    if (req.headers.get('Upgrade') !== 'websocket') return json({ error: '잘못된 요청이에요' }, 426);
    const r = await this.load(), token = new URL(req.url).searchParams.get('token');
    const [client, server] = Object.values(new WebSocketPair());
    if (!r || !token || !r.seats.includes(token)) { server.accept(); server.close(4004, 'gone'); } else {
      this.ctx.acceptWebSocket(server, [token]);
      server.serializeAttachment({ at: Date.now() });
      await this.save(r);
      this.tell(r);
    }
    return new Response(null, { status: 101, webSocket: client });
  }
  tell(r, leaving) {
    const here = r.seats.map(t => this.here(r, t, leaving));
    r.seats.forEach((t, seat) => {
      const msg = JSON.stringify({ type: 'state', code: r.code, seat, pin: r.pins[seat], here, joined: r.seats.map(Boolean), again: r.again ?? null, bot: r.bot ? r.seats.indexOf(r.bot) : null, game: r.game && view(r.game, seat) });
      for (const w of t ? this.socks(t, leaving) : []) try { w.send(msg); } catch { /* 끊긴 연결 */ }
    });
    this.think(r);
  }
  async webSocketMessage(ws, text) {
    const r = await this.load(), token = this.ctx.getTags(ws)[0], seat = r ? r.seats.indexOf(token) : -1;
    if (seat < 0) return;
    try {
      const m = JSON.parse(text), idle = !r.game || r.game.phase === 'over';
      if (m.type === 'swap' && idle) { r.seats.reverse(); r.pins.reverse(); r.game = r.again = null; if (r.next !== undefined) r.next = 1 - r.next; }
      else if (m.type === 'lobby' && idle) { r.game = null; r.again = null; }
      else if (m.type === 'again' && r.game?.phase === 'over' && r.again == null && !r.bot && r.seats.every(t => this.present(t))) r.again = seat; // 상대가 정산을 다 볼 때까지 기다린다
      else if (m.type === 'again' && r.again === seat) return this.tell(r);
      else if (m.type === 'free' && !r.game && r.seats[1 - seat] && !this.here(r, r.seats[1 - seat])) r.seats[1 - seat] = r.pins[1 - seat] = null; // 시작 전에 떠난 사람의 자리 비우기
      else if ((m.type === 'start' && !r.game) || (m.type === 'again' && r.game?.phase === 'over')) {
        if (!r.seats.every(t => this.here(r, t))) throw new Error('두 사람이 모두 들어와야 출발할 수 있어요');
        const first = r.next ?? Math.floor(rng() * 2); // 첫 판의 선공은 무작위, 다음 판부터는 번갈아
        r.game = newGame({ first, rng }); r.next = 1 - first; r.again = null;
      } else if (m.type === 'act' && r.game && (m.seq === r.game.seq || r.game.phase === 'setup')) r.game = act(r.game, seat, m.action, rng); // 처음 여행 카드는 둘이 동시에 고른다
      else return this.tell(r); // 늦게 도착한 요청에는 지금 상태를 다시 알려 준다
      await this.save(r);
      this.tell(r);
    } catch (e) { ws.send(JSON.stringify({ type: 'error', message: e instanceof SyntaxError ? '잘못된 요청이에요' : e.message })); }
  }
  async webSocketClose(ws) {
    try { ws.close(1000); } catch { /* 이미 닫힘 */ }
    const r = await this.load();
    if (!r) return;
    await this.arm(r);
    this.tell(r, ws);
  }
  webSocketError(ws) { return this.webSocketClose(ws); }
  async alarm() {
    const r = await this.load();
    if (!r) return;
    if (r.seats.some(t => this.present(t)) || Date.now() < r.touched + KEEP) { this.tell(r); return this.arm(r); }
    for (const w of this.ctx.getWebSockets()) w.close(1000);
    await this.ctx.storage.deleteAll();
  }
}
