# 게임 연출 작업대

게임 연출(히트스톱·흔들림·잔상·보상 등 215개)을 무대에서 켜고 끄며 바로 보고, 켠 조합을 엔진(Unity·Godot·언리얼 등)용 지시문으로 복사하는 웹 도구입니다.

- 바로 보기: https://psy88620.github.io/gamefx-workbench/
- 무대 4장면: 훈련장, 무리 전투, 퍼즐, 방 생성
- 메뉴의 **에셋** 탭에서 쓰인 그림을 PNG로(한 장씩 또는 ZIP으로) 받을 수 있습니다

## 파일
- `index.html` 화면, `data.js` 연출 목록, `core.js` 공용(캔버스·그림·소리)
- `scene-*.js` 장면별 무대, `ui.js` 메뉴·지시문, `assets.js` 에셋 받기
- `art/` 그림(Higgsfield로 생성). 이펙트(`fx_`)는 검은 배경이라 더하기 합성으로 씀
- `node check.js` 데이터 검사

작업을 이어받을 때는 [handoff.md](handoff.md)를 먼저 읽으세요.
