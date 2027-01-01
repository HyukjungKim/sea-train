// 게임의 모든 수치와 지도. 규칙을 바꾸고 싶으면 이 파일만 고친다.
export const CONFIG = {
  trains: 30,          // 한 사람의 기차 칸
  startCards: [4, 5],  // [선공, 후공]의 시작 카드. 후공이 1장 더 받아 선공의 이점을 줄인다
  colorCards: 10,      // 색마다 카드 장수
  wildCards: 12,       // 만능 카드 장수
  market: 5,           // 공개 카드 장수
  wildLimit: 3,        // 공개 카드에 만능이 이만큼이면 모두 교체
  swapTries: 5,        // 한 번에 모두 교체하는 최대 횟수 (남은 카드가 거의 만능일 때 끝없이 도는 것을 막는다)
  offer: 3,            // 여행 카드를 뽑을 때 보여 주는 장수
  keepStart: 2,        // 시작할 때 골라야 하는 최소 장수
  keep: 1,             // 도중에 뽑았을 때 골라야 하는 최소 장수
  points: [0, 1, 2, 4, 7, 10, 14], // 노선 길이별 점수
  longest: 10,         // 가장 긴 철길
  lastTrains: 2,       // 기차가 이만큼 이하로 남으면 마지막 차례
};

// 혼자 연습의 상대가 뜸을 들이는 시간(밀리초). 앞사람의 움직임을 볼 틈을 준다
export const PRACTICE = {
  think: [1200, 1900],  // 보통 차례
  second: 900,          // 두 번째 카드를 가져올 때
  watch: 900,           // 내가 노선을 놓은 다음에 더 기다리는 시간
};

// 소리. cues: 효과음마다 [파일, 크기, 빠르기, 늦게 시작하는 초]
export const SOUND = {
  waves: .3, gull: .12, gullEvery: [25, 70], // 파도와 갈매기의 크기, 갈매기가 우는 간격(초)
  // 노래: 파일, 크기, 되풀이하는 길이(초. tools/sound.py가 알려 준다). home 첫 화면과 대기실, play 게임 중, end 이긴 뒤
  music: { home: { file: 'musette', vol: .26, loop: 66.32 }, play: { file: 'resort', vol: .2, loop: 148.8 }, end: { file: 'result', vol: .22, loop: 28.44440625, wait: 4.6 } }, // wait: 승리 음악이 끝난 뒤에 시작
  duck: { start: 3.4, last: 3.4, trip: 1.6, good: 1.2, bad: 1.8, lose: 2.6 }, // 이 소리가 날 때 노래를 줄이는 시간(초)
  cues: { // [파일, 크기, 빠르기, 늦게 시작하는 초]
    tap: [['click', .25]],
    main: [['click', .3], ['bell', .16, 2]],       // 크고 붉은 단추
    open: [['card', .4, 1.15]],                    // 창 열기
    close: [['shut', .3, 1.2]],                    // 창 닫기, 나가기
    pick: [['card', .45, 1.3], ['click', .2, 1.3]], // 카드 고르기
    no: [['click', .35, .55], ['click', .3, .5, .11]], // 지금은 누를 수 없는 곳
    card: [['card', .7]],
    foeCard: [['card', .35, .9]],
    page: [['page', .6]],
    rail: [['click', .5, .8]],
    engine: [['engine', .5]],
    turn: [['bell', .35]],
    trip: [['bell', .4, 1.26], ['bell', .45, 1.5, .16], ['bell', .5, 1.89, .32]], // 여행을 완성했을 때
    start: [['ring', .4], ['toot', .4, 1, .75], ['engine', .3, 1, 2.1]],    // 역장이 종을 흔들고 기적이 운다
    last: [['ring', .35], ['whistle', .45, 1, .5]],
    good: [['page', .4], ['bell', .4, 1.5, .45]],
    bad: [['page', .4], ['gong', .35, .8, .45]],
    win: [['fanfare', .6], ['clap', .45, 1, .5]],
    lose: [['gong', .5, .9], ['clap', .25, 1, .5], ['toot', .16, .8, 1.6]], // 멀어지는 기적
  },
};

export const WILD = 'wild';
export const COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'white', 'black'];
export const TRAINS = {
  red: { name: '동백꽃열차', color: '빨강', mark: '점무늬' },
  orange: { name: '귤상자열차', color: '주황', mark: '격자무늬' },
  yellow: { name: '해바라기열차', color: '노랑', mark: '빗금무늬' },
  green: { name: '솔숲열차', color: '초록', mark: '세로줄무늬' },
  blue: { name: '파도타기열차', color: '파랑', mark: '물결무늬' },
  purple: { name: '라벤더열차', color: '보라', mark: '마름모무늬' },
  white: { name: '조가비열차', color: '흰색', mark: '부채꼴무늬' },
  black: { name: '밤바다열차', color: '검정', mark: '별무늬' },
  wild: { name: '무지개열차', color: '만능', mark: '무지개무늬' },
  gray: { name: '아무 열차', color: '회색', mark: '빈칸' },
};
export const PEOPLE = [
  { name: '고양이역장', about: '낮잠을 좋아하지만 시간표는 틀리지 않아요' },
  { name: '갈매기차장', about: '바람 방향만 보고도 연착을 맞혀요' },
];

export const MAP = { w: 360, h: 410 };
// at: 지도 위 자리. label: 도시에서 이름까지의 거리와 맞춤. lines: 두 줄로 나눈 이름
export const CITIES = [
  { lines: ['하얀등대곶'], at: [40, 38], label: [0, -14, 'middle'] },
  { lines: ['갈매기항구'], at: [138, 50], label: [0, -13, 'middle'] },
  { lines: ['얼음창고역'], at: [218, 62], label: [4, -15, 'middle'] },
  { lines: ['안개서린만'], at: [322, 84], label: [0, -13, 'middle'] },
  { lines: ['고래꼬리섬'], at: [56, 128], label: [9, -12, 'start'] },
  { lines: ['소금', '바람역'], at: [146, 132], label: [9, -20, 'start'] },
  { lines: ['졸린', '고양이역'], at: [203, 146], label: [14, -29, 'start'] },
  { lines: ['해바라기', '언덕'], at: [282, 162], label: [17, -9, 'start'] },
  { lines: ['조개껍질', '마을'], at: [112, 210], label: [-14, -8, 'end'] },
  { lines: ['귤나무', '정거장'], at: [260, 226], label: [12, -11, 'start'] },
  { lines: ['돛단배', '나루'], at: [182, 210], label: [-7, 18, 'end'] },
  { lines: ['낮잠자는', '모래톱'], at: [42, 250], label: [8, 32, 'start'] },
  { lines: ['미역널린', '마당'], at: [120, 288], label: [-4, 38, 'middle'] },
  { lines: ['파란지붕', '마을'], at: [200, 292], label: [20, -3, 'start'] },
  { lines: ['노을전망대'], at: [318, 278], label: [15, 25, 'middle'] },
  { lines: ['문어', '다리목'], at: [54, 350], label: [-12, -6, 'end'] },
  { lines: ['반딧불해변'], at: [170, 368], label: [0, 22, 'middle'] },
  { lines: ['종이배포구'], at: [280, 366], label: [0, 21, 'middle'] },
].map((c, id) => ({ ...c, id, name: c.lines.join('') }));

// [도시, 도시, 길이, 색, 휘는 정도]
export const ROUTES = [
  [15, 16, 6, 'gray', 5], [4, 11, 6, 'red', 16], [7, 14, 5, 'green', -14], [16, 17, 5, 'blue', -5], [2, 3, 5, 'yellow', 8],
  [0, 1, 4, 'orange', 7], [13, 17, 4, 'gray', 0], [11, 15, 4, 'purple', 10], [14, 17, 4, 'orange', 7], [4, 5, 4, 'white', 3], [6, 9, 4, 'black', 3],
  [1, 2, 3, 'black', 0], [0, 4, 3, 'blue', 8], [6, 7, 3, 'white', 0], [9, 13, 3, 'yellow', 0], [12, 16, 3, 'green', 0], [11, 12, 3, 'gray', -6], [3, 7, 3, 'purple', -6], [4, 8, 3, 'gray', 0],
  [1, 5, 2, 'gray', 0], [2, 6, 2, 'blue', 0], [5, 8, 2, 'green', 0], [10, 13, 2, 'red', 0], [9, 14, 2, 'gray', 0], [12, 15, 2, 'white', 0], [13, 16, 2, 'purple', 0], [12, 13, 2, 'gray', 0], [8, 11, 2, 'black', -5], [9, 10, 2, 'orange', 0],
  [5, 6, 1, 'gray', 0], [6, 10, 1, 'gray', 0], [8, 10, 1, 'gray', 0], [7, 9, 1, 'red', 0], [8, 12, 1, 'yellow', 0],
].map(([a, b, len, color, bend], id) => ({ id, a, b, len, color, bend }));

// 여행 카드. 점수는 두 도시 사이의 가장 짧은 칸 수로 engine.js가 계산한다
export const TICKET_PAIRS = [
  [0, 17], [0, 14], [15, 3], [4, 17], [11, 3], [1, 17],
  [0, 13], [2, 15], [3, 16], [4, 14], [1, 15], [11, 7], [5, 17], [0, 9], [3, 12],
  [1, 11], [2, 12], [6, 16], [7, 13], [8, 14], [4, 10], [10, 15], [5, 13], [1, 9],
];
