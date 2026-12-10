# 게임 연출 작업대

게임 연출(히트스톱·흔들림·잔상·보상 등 215개)을 무대에서 켜고 끄며 바로 보고, 켠 조합을 엔진(Unity·Godot·언리얼 등)용 지시문으로 복사하는 웹 도구입니다.

- 바로 보기: https://psy88620.github.io/gamefx-workbench/
- 무대 4장면: 훈련장, 무리 전투, 퍼즐, 방 생성
- 무대 위 **그림체** 전환: 일러스트 / 도트. 도트는 [game-assets](https://github.com/psy88620/game-assets)의 32px CC0 그림이며, 지금은 무리 전투와 퍼즐에서 보입니다
- 메뉴의 **에셋** 탭에서 쓰인 그림을 PNG로(한 장씩 또는 ZIP으로) 받을 수 있습니다. **도트 팩**(127장, CC0)도 1·2·4배 크기로 받을 수 있습니다

## 파일
- `index.html` 화면, `data.js` 연출 목록, `core.js` 공용(캔버스·그림·소리)
- `scene-*.js` 장면별 무대, `ui.js` 메뉴·지시문, `assets.js` 에셋 받기
- `px.js` 도트 그림 짝(작업대 이름 → game-assets 경로). `px/`는 game-assets 팩 전체 복사본, `px-packs.js`는 그 목록(자동 생성). 갱신: `node sync-px.js ../game-assets`
- `art/` 그림(Higgsfield로 생성). 이펙트(`fx_`)는 검은 배경이라 더하기 합성으로 씀
- `node check.js` 데이터 검사

작업을 이어받을 때는 [handoff.md](handoff.md)를 먼저 읽으세요.
