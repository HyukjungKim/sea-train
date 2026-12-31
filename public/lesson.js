// 배우는 판. 서버 없이 화면 안에서만 도는 짧은 판이고, 규칙 엔진은 진짜 판과 같은 것을 쓴다.
// 패와 더미의 순서가 정해져 있어 언제나 같은 순서로 흘러간다. 순서를 바꾸면 test/engine.test.js가 끝까지 둘 수 있는지 확인한다.
import { CITIES, CONFIG as C, ROUTES, WILD } from './config.js';
import { KINDS, TICKETS, newGame } from './engine.js';

const TRAINS = 6;                                     // 짧게 끝나도록 기차를 조금만 준다
const goal = TICKETS.find(t => t.a === 7 && t.b === 13), foeGoal = TICKETS.find(t => t.a === 4 && t.b === 10);
const way = (a, b) => ROUTES.find(r => r.a === a && r.b === b).id;
const YELLOW = way(9, 13), RED = way(7, 9), GRAY = way(12, 13), BLACK = way(1, 2), BLUE = way(2, 6);
const name = i => CITIES[i].name, hand = o => Object.fromEntries(KINDS.map(k => [k, o[k] || 0]));

export function lesson() {
  const g = newGame({ first: 0 });
  Object.assign(g, {
    phase: 'play', turns: 1, market: ['blue', 'yellow', 'green', 'white', 'purple'], log: [],
    // 뒤에서부터 뽑는다: 공개 카드 채우기, 내가 뽑을 만능, 상대가 가져간 자리 채우기, 상대가 뽑을 카드
    deck: [...Array(5).fill(['red', 'green', 'white', 'orange', 'purple', 'black']).flat(), 'white', 'red', WILD, 'orange'],
    tickets: g.tickets.concat(g.players.flatMap(q => q.offer)).filter(id => id !== goal.id && id !== foeGoal.id),
  });
  Object.assign(g.players[0], { hand: hand({ yellow: 1, red: 1, blue: 2 }), trains: TRAINS, tickets: [goal.id], offer: null });
  Object.assign(g.players[1], { hand: hand({ black: 3, blue: 2 }), trains: TRAINS, tickets: [foeGoal.id], offer: null });
  return g;
}

const HERE = [7, 9, 13, 12], THERE = [1, 2, 6, 5]; // 지도에서 보여 줄 도시들
// say: 갈매기차장의 말. ok: 이 단추를 눌러야 넘어간다. want: 이것을 눌러야 넘어간다. foe: 단추를 누른 뒤 상대가 하는 일
export const BEATS = [
  { say: '반가워요, 갈매기차장이에요! 저랑 짧게 한 판 해 봐요. 빛나는 곳만 누르면 돼요.', ok: '시작하기' },
  { say: '이게 내 목표예요. 눌러 보세요.', want: 'trip', id: goal.id, see: HERE },
  { say: `${name(goal.a)}과 ${name(goal.b)}을 이으면 ${goal.points}점! 붉은 길에 내 철길을 놓으면 돼요.`, ok: '알겠어요', see: HERE },
  { say: '먼저 노랑 3칸! 노랑 카드 3장이 필요한데 1장뿐이에요. 노랑 카드를 가져와요.', want: 'take', c: 'yellow', see: HERE },
  { say: '카드는 한 차례에 2장 가져와요. 이번엔 뒤집힌 더미를 눌러 봐요.', want: 'deck', see: HERE },
  { say: '무지개 카드다! 어떤 색으로도 쓸 수 있는 만능이에요. 이제 제 차례예요.', ok: '상대 차례 보기', foe: [{ type: 'market', i: 2 }, { type: 'deck' }], see: HERE },
  { say: '내 차례! 노랑 2장에 만능 1장이면 3장이에요. 빛나는 노랑 길을 눌러요.', pay: '노랑 2장과 만능 1장을 내요. 아래 단추를 눌러요.', want: 'route', id: YELLOW, see: HERE },
  { say: `잘했어요, ${C.points[3]}점! 긴 길일수록 점수가 커요. 저도 하나 놓을게요.`, ok: '상대 차례 보기', foe: [{ type: 'claim', route: BLACK, color: 'black', wild: 0 }], see: HERE, then: THERE },
  { say: '이제 빨강 1칸만 남았어요. 빨강 카드가 있으니 바로 놓아요!', pay: '빨강 1장을 내요. 아래 단추를 눌러요.', want: 'route', id: RED, see: HERE },
  { say: `목표를 이었어요! ${goal.points}점은 마지막에 더해요. 상대가 길을 막기 전에 잇는 게 중요해요.`, ok: '다음', see: HERE },
  { say: `남은 기차가 ${C.lastTrains}칸 이하면 끝나가요. 서로 한 번씩만 더 해요.`, ok: '상대 차례 보기', foe: [{ type: 'claim', route: BLUE, color: 'blue', wild: 0 }], see: HERE, then: THERE },
  { say: '마지막 차례! 회색 길은 아무 색이나 한 가지로 놓아요. 빛나는 길을 눌러요.', pay: '파랑 2장이면 돼요. 아래 단추를 눌러요.', want: 'route', id: GRAY, see: HERE },
];
// 정산 화면에서 덧붙이는 말
export const TIPS = {
  routes: '놓은 길의 점수예요.', done: '목표를 이어서 점수를 더해요.', lost: '못 이은 목표는 점수를 잃어요.', longest: `끊기지 않고 가장 길게 이으면 ${C.longest}점을 더 받아요.`,
  end: `이제 다 배웠어요! 진짜 판은 기차 ${C.trains}칸으로 시작하고, 목표도 직접 골라요.`,
};
