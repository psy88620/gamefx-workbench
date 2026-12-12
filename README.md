# 게임 연출 작업대

게임 연출(히트스톱·흔들림·잔상·보상 등 215개)을 무대에서 켜고 끄며 바로 보고, 켠 조합을 엔진(Unity·Godot·언리얼 등)용 지시문으로 복사하는 웹 도구입니다.

- 바로 보기: https://psy88620.github.io/gamefx-workbench/
- 수업용 **손맛 교실** (`feel.html`): 도트 그림, 직업 5개(기사·궁수·도적·마법사·사제). 같은 게임을 도형 → 고정 그림 → 움직이는 그림 → 타격 이펙트 → 소리 5단계로 바꿔 보며 손맛이 생기는 과정을 보여 줌. https://psy88620.github.io/gamefx-workbench/feel.html
- 무대 9장면: 훈련장(보상 화면 포함), 무리 전투, 카이렌 액션, 스킬·상태, 퍼즐, 맵 생성(방 조각 포함), 잠입 AI, 마을, 달리기(물리 장치 구간 포함)
- 무대 위 **그림체** 전환: 일러스트 / 도트. 도트는 [game-assets](https://github.com/psy88620/game-assets)의 CC0 그림입니다
- 위쪽 **[연출 | 에셋]** 전환. 에셋 화면(`#assets`)은 game-assets 도트 1267장(CC0)과 일러스트 47장의 라이브러리(고정 그림 바로 옆에 그 그림의 걷기·전투·움직임): 큰 미리보기, 확대, 4방향 걷기를 방향별로·전투를 동작별로 재생(방향키·숫자·Space), 던전 바닥 위에서 걷기, 팔레트, 엔진별 넣는 법, PNG·시트 PNG·ZIP을 1·2·4배로 받기
- 연출 화면의 지시문 아래 **받기**: ZIP(설정 JSON + 지시문 + 켠 연출의 실제 코드 `fxlib/` + 이펙트 그림), 설정 JSON 따로 받기, 불러오기

## 파일
- `index.html` 화면, `data.js` 연출 목록, `core.js` 공용(캔버스·그림·소리)
- `scene-*.js` 장면별 무대, `ui.js` 메뉴·지시문, `assets.js` 에셋 받기
- `px.js` 도트 그림 짝(작업대 이름 → game-assets 경로). `px/`는 game-assets 팩 전체 복사본, `px-packs.js`는 그 목록(자동 생성). 갱신: `node sync-px.js ../game-assets`
- `sfx/` 손맛 교실 효과음(Kenney Impact Sounds·RPG Audio, CC0, mono WAV)
- `art/` 그림(Higgsfield로 생성). 이펙트(`fx_`)는 검은 배경이라 더하기 합성으로 씀
- `fxlib/` 무대 연출 62개를 엔진과 상관없는 순수 JS 모듈로 뺀 것(`FX_<id>`, `create → trigger/update/draw`). `node fxlib/test.js`로 검사
- `node check.js` 데이터 검사

작업을 이어받을 때는 [handoff.md](handoff.md)를 먼저 읽으세요.
