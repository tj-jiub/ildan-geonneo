# 일단 건너

물 위 장애물 코스를 달리는 물리 게임. 한강, 겨울 호수, 야간 항구 세 맵과 뜀틀이 있고, 친구와 최대 6명까지 함께 달립니다. 브라우저에서 바로 되고, 휴대폰은 가로로 합니다.

## 실행

`play.cmd`를 두 번 누르면 빌드한 뒤 브라우저가 열립니다. 같은 와이파이의 휴대폰에서는 창에 나오는 `Network` 주소로 들어가면 됩니다.

개발할 때는 `npm run dev`, 배포용 파일은 `npm run build`(→ `dist/`).

## 조작

| | PC | 휴대폰 | 게임패드 |
|---|---|---|---|
| 달리기, 매달려 흔들기 | WASD, 방향키 | 왼쪽 스틱 | 왼쪽 스틱 |
| 점프. 누르고 있으면 잡고(봉, 밧줄, 앞의 친구), 떼면 놓기 | 스페이스 | 점프·잡기 | A |
| 공중돌기 | Shift | 웅크리기 | B |
| 시점(자동 / 옆 / 1인칭) | V | 설정 | |
| 1인칭에서 둘러보기 | 마우스 | 화면 오른쪽 밀기 | 오른쪽 스틱 |
| 처음부터 / 일시정지 | R / Esc | 오른쪽 위 단추 | Start |

## 구조

| 파일 | 하는 일 |
|---|---|
| `src/body.js` | 11개 부위로 된 몸. 균형, 달리기, 잡기, 공중돌기, 힘 풀림 |
| `src/sim.js`, `src/course.js` | 1초에 120번 도는 물리 세계, 물결과 부력 / 장애물과 맵 셋(`MAPS`), 뜀틀 |
| `src/bot.js` | 자동 선수. 첫 화면과 검사에 쓴다 |
| `src/main.js`, `src/view.js` | 화면 흐름과 조작 / 카메라 |
| `src/scene.js`, `src/water.js`, `src/stage.js`, `src/gfx.js`, `src/look.js` | 장면, 물, 하늘과 화질, 후처리, 재질 |
| `src/talk.js` | 캐스터와 해설위원. 목소리는 기기에 든 한국어 음성만 쓴다 |
| `src/mates.js` | 친구와 닿는 일: 부딪히기, 붙잡기, 밧줄 함께 쓰기. 친구 몸은 받은 자세대로 옮기는 단단한 몸으로 내 물리 세상에 둔다 |
| `src/net.js` | 친구와 함께. 방 번호 다섯 글자로 서로 바로 연결한다(PeerJS) |
| `src/props2.js` | 겨울 호수와 야간 항구의 장애물, 배경 |
| `src/text.js` | 화면에 나오는 말. 문구는 여기만 고치면 된다 |
| `src/save.js` | 기록과 설정. 브라우저 안에만 저장하고 밖으로 보내지 않는다 |
| `blender/props.py` | 장애물과 경기장 모델. `npm run model`로 다시 만든다(Blender 필요) |

## 장애물 빼기

`src/course.js`의 `MAPS`에서 그 맵의 `build`에 있는 장애물 줄을 지웁니다. 지운 뒤 `node scripts/sim.mjs course han`(또는 `ice`, `port`)으로 완주되는지 확인합니다.

## 검사

- `node scripts/sim.mjs [pose|course|vault|same|chaos|climb|look]` 화면 없이 물리만
- `node scripts/play.mjs dist [완주,겨울,항구,뜀틀,화면,시점,친구,저장,오류,휴대폰,성능] [chrome|webkit]` 진짜 브라우저에서. 성능은 따로 하나만 돌린다

## 배포

`.github/workflows/pages.yml`이 `main`에 올릴 때마다 물리 검사와 빌드를 하고 GitHub Pages에 올립니다. 저장소 설정의 Pages에서 Source를 "GitHub Actions"로 한 번 바꿔야 합니다. 다른 곳에 올리려면 `dist/`를 그대로 올리면 되고, 공유 그림이 보이려면 `SITE=https://주소/ npm run build`로 빌드합니다.

## 라이선스

쓴 재료와 전문은 `public/LICENSES.txt`(게임 안 "만든 재료")에 있고, 빌드할 때 다시 만들어집니다. 사람, 하늘, 재질은 CC0, 물리 엔진은 Apache 2.0, Three.js와 PeerJS는 MIT, 글꼴은 OFL입니다.
