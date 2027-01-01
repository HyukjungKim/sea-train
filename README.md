# 바닷가 완행열차

해안 도시 18곳을 철길로 잇는 2인 대결 웹게임. 각자 폰으로 접속합니다. 지도, 그림, 문구는 모두 새로 만들었습니다.

- 로그인 없이 방 번호 6자리로 들어갑니다. 연결이 끊겨도 같은 폰은 자동으로 같은 자리로 돌아옵니다.
- 상대가 없으면 **혼자 연습하기**로 봇과 둡니다. 봇도 사람과 똑같이 그 자리에서 보이는 것만 보고 둡니다. 나갔다 와도 이어집니다.
- 처음이면 **배우면서 해 보기**로 갈매기차장이 한 수씩 알려 주는 짧은 판을 둡니다. 서버 없이 화면 안에서만 돕니다.
- 다른 폰으로 옮길 때는 방 번호와 **자리 번호 4자리**(본인의 대기실과 메뉴에만 보임)를 넣습니다. 방 번호만 아는 사람은 끊긴 자리에도 앉을 수 없습니다.
- 상대의 손패, 여행 카드, 더미의 순서는 서버가 보내지 않습니다. 장수만 보냅니다.

## 실행

```sh
npm install
npm run dev      # http://localhost:8787
npm test         # 규칙 테스트
npm run bot      # 자동 플레이 1,000판 보고서 (판 수: npm run bot -- 5000)
npm run e2e      # 브라우저 2개로 처음부터 끝까지, 재접속 포함 (dev 서버를 켠 상태에서)
npm run lesson   # 배우는 판을 화면 크기 3가지로 끝까지 (dev 서버를 켠 상태에서)
npm run practice # 혼자 연습을 처음부터 끝까지 (npm run dev -- --var BOT_PACE:0.02 로 켜면 봇이 빨리 둔다)
npm run sound    # 노래와 효과음의 크기와 길이, 소리 켜고 끄기 (dev 서버를 켠 상태에서)
npm run deploy   # Cloudflare Workers에 배포
```

GitHub 연동으로 배포하려면 Cloudflare의 Workers & Pages에서 이 저장소를 연결하고, 배포 명령을 `npx wrangler deploy`로 둡니다. `e2e`와 `bake`는 Playwright가 설치된 환경에서 돌립니다.

## 구조

| 파일 | 역할 |
|---|---|
| `public/config.js` | 모든 수치, 도시, 노선, 여행 카드, 이름 |
| `public/engine.js` | 규칙 엔진 (서버, 화면, 봇이 함께 사용) |
| `worker.js` | 방 서버 (Durable Object). 2주 동안 쓰지 않은 방은 지움 |
| `public/app.js`, `style.css` | 화면 |
| `public/map.js`, `geo.js` | 확대하는 지도, 노선 모양 |
| `public/art.js`, `landmarks.js`, `patterns.js` | 열차 카드와 두 주인공, 도시 그림 18개, 색마다 다른 무늬 (모두 SVG) |
| `public/lesson.js` | 배우는 판의 패와 순서, 갈매기차장의 말 |
| `public/sound.js`, `snd/` | 노래, 파도 소리와 효과음. 크기와 조합은 `config.js`의 `SOUND` |
| `tools/sound.py` | 원본 녹음을 잘라 `public/snd/`를 만든다 |
| `tools/map.mjs`, `bake.mjs` | 지도 바탕 그림. 고친 뒤 `npm run bake`로 `public/img/map.webp`를 다시 굽는다 |
| `tools/fonts.py` | 화면에 쓰는 글자만 남긴 글꼴. **문구를 바꾸면 다시 돌린다** |
| `bot/` | 혼자 연습의 상대이기도 한 자동 플레이 봇과 보고서 ([최근 결과](bot/REPORT.md)) |

도시를 옮기면 `config.js`의 자리와 `tools/map.mjs`의 땅 모양을 함께 고칩니다.

## 규칙에서 정해 둔 것

- 첫 판의 선공은 무작위, 같은 방의 다음 판부터는 번갈아 맡습니다.
- 시작 카드는 선공 4장, 후공 5장입니다. 자동 플레이에서 둘 다 4장이면 선공이 조금 유리했습니다.
- 여행 카드의 점수는 두 도시 사이의 가장 짧은 칸 수입니다. 고르지 않은 카드는 여행 더미 맨 아래로 갑니다.
- 공개 카드는 가져가는 즉시 채웁니다. 만능이 3장 이상이면 그때마다 5장을 모두 바꾸되, 남은 카드가 거의 만능이면 멈춥니다.
- 더미가 떨어지면 버린 카드를 바로 섞습니다. 두 번째로 가져올 카드가 없으면 한 장으로 끝납니다.
- 할 수 있는 일이 하나도 없을 때만 차례를 넘기고, 둘 다 막히면 끝납니다.
- 두 사람 모두 놓을 수 있는 노선이 남지 않으면 각자 마지막 한 번씩 하고 끝납니다.
- 가장 긴 철길은 같은 노선을 한 번만 셉니다. 같은 도시는 여러 번 지나도 됩니다.
- 점수, 완성한 여행 카드 수, 가장 긴 철길이 모두 같으면 공동 우승입니다.

글꼴: Do Hyeon, Noto Sans KR (SIL Open Font License, `public/fonts/`)

노래: [PeriTune](https://peritune.com)의 Cafe Musette, Resort3, Result Celtic (CC BY 4.0).

소리: 모두 위키미디어 공용의 녹음입니다. 파도는 Luftrum (CC BY 3.0), 기적은 Konrad Gutkowski와 Julian Blaschke / Work With Sounds (CC BY 4.0), 나머지는 퍼블릭 도메인입니다. 파일마다의 주소는 [public/snd/SOURCES.txt](public/snd/SOURCES.txt)에 있습니다.
