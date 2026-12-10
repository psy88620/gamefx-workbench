# 인수인계: 게임 연출 작업대

2026-12-10 기준. 이 문서만 읽고 다음 작업을 이어갈 수 있게 정리했습니다.

## 한 줄 요약

게임 연출 215개(레퍼런스 178 + 추천 37)를 무대 4장면에서 켜고 끄며 실시간으로 보고, 켠 조합을 엔진별 구현 지시문으로 복사하고, 쓰인 그림을 PNG·ZIP으로 받는 웹 도구입니다. 빌드 과정 없는 순수 HTML·JS입니다.

## 주소

| 무엇 | 주소 |
|-|-|
| GitHub Pages (공개) | https://psy88620.github.io/gamefx-workbench/ |
| 저장소 (공개) | https://github.com/psy88620/gamefx-workbench |
| Claude 아티팩트 (비공개, 소유자만) | https://claude.ai/artifact/Abw9EyEkcSCbk7TYvQHsq6 (slug `4dc2e701-5c45-4cd5-9af8-d0e3d1cb4bbd`) |
| 원본 폴더 | `C:\claude-code-mastery\gamefx` (이 폴더가 곧 저장소) |
| 출발점(레퍼런스) | gamefx-mixer.pages.dev |

## 지금까지 한 일

1. 레퍼런스 사이트를 재구성: 연출 178개를 묶음 9개로 나누고, 빠진 연출 37개를 추천으로 추가
2. 엔진 에디터 느낌의 어두운 UI로 다시 만듦 (첫 버전이 "초보티"라는 피드백)
3. 추천 37개를 포함해 연출 62개가 무대에서 실제로 보임. 장면 4개: 훈련장, 무리 전투, 퍼즐, 방 생성
4. 레이아웃: 왼쪽 무대는 고정, 오른쪽 메뉴만 자체 스크롤 (변화를 실시간으로 보려고). 900px 아래에서는 무대가 위에 붙음
5. Higgsfield로 실제 게임풍 그림 제작: 배경, 기사, 허수아비, 검, 적 4종, 아이템, 이펙트, 퍼즐 보석, 방 타일 (`art/`)
6. 기사 공격을 자세 4장(준비·예비·스윙·팔로우) 교체 방식으로 바꿈 ("그림 하나 기울이고 검만 도는 건 어색" 피드백)
7. 상자 열 때 빛: 삼각 광선 → 뚜껑 틈새 빛, 열 때 번쩍임, 금빛 빛무리, 떠오르는 반짝이
8. 메뉴 '에셋' 탭: 그림을 누르면 PNG 한 장, '전부 받기'는 PNG 전부 + 지시문.md + README를 ZIP으로
9. 허수아비 피격·사망 자세 3장, 무리 전투 적 4종의 피격·쓰러진 자세 8장
10. 연출 목록에 마우스를 올리면 설명 말풍선
11. GitHub 저장소 생성, Pages 공개
12. (12-10) 그림체 전환 1단계: 무대 위 [일러스트 / 도트] 토글. 도트는 game-assets 그림을 `art/px/`에 복사해 씀. 무리 전투(기사 걷기 4프레임, 적 4종, 경험치)와 퍼즐(보석 5종)만 지원
14. (12-10) 그림체 전환 4단계: 네 장면 모두 도트. 훈련장(성벽 배경, 기사 공격 4자세, 허수아비 4자세, 열린 상자, 도트 동전), 방 생성(16px 던전 타일 6종). 타일·허수아비·배경·열린 상자는 game-assets `tools/draw.py`가 코드로 찍었고, 기사 공격만 gpt_image_2_6으로 생성
13. (12-10) 에셋 탭에 [일러스트 / 도트 팩 · CC0] 전환. 도트 팩 127장을 묶음별로 보여 주고, 무대에 쓰는 그림에 '무대' 표시. 1·2·4배(최근접 확대)로 한 장 또는 ZIP(PNG 전부 + LICENSE + palette.hex + README + 지시문)

15. (12-10) **두 페이지 합치기**: 위쪽 [연출 | 에셋] 탭. 에셋 화면이 game-assets 갤러리 기능을 가져옴(라이브러리·큰 미리보기·확대·재생·방향·팔레트·엔진별 설정·PNG/시트/ZIP 받기, 주소 `#assets`). 예전 메뉴의 '에셋' 필터는 없앰
16. (12-10) **연출 받기**: 지시문 아래 [받기 (ZIP)] [설정 JSON] [불러오기]. ZIP = settings.json + 지시문.md + code/<id>.js(fxlib) + sprites/illust(fx_) + sprites/pixel(도트 이펙트 12종과 시트)
17. (12-10) `fxlib/`: 무대 연출 62개를 순수 JS 모듈로 뺌(서브에이전트 작업, `node fxlib/test.js` 62/62). 무대와 다른 점은 각 파일 머리 주석의 `차이:`
18. (12-10) game-assets 655장: 27종 4방향 걷기, 이펙트 12종, 장식 16, HUD 16 추가 → `node sync-px.js ../game-assets`

## 파일 구조

스크립트는 일반 `<script>`라 맨 위의 let/const가 파일끼리 공유됩니다. 순서가 중요합니다: `data.js → px.js → px-packs.js → core.js → scene-*.js → ui.js → assets.js`.

| 파일 | 하는 일 |
|-|-|
| `index.html` | 화면 틀과 CSS. 왼쪽 `.stage`(탭·캔버스·조작·타임라인·설명·지시문), 오른쪽 `.menu`(찾기·묶음·필터·목록) |
| `data.js` | `GROUPS`, `FX`(215개: id·ko·en·d·g·src), `LIVE`(무대 연출 62개의 [최소, 최대, 기본, 단위]), `SCENES`, `SCENE_OF` |
| `px.js` | 도트 그림 짝 `PX_SRC`(작업대 이름 → game-assets `packs/` 경로), 도트 지원 장면 `PX_SCENES`, 32색 `PX_PAL` |
| `sync-px.js` | `node sync-px.js ../game-assets`: game-assets `packs/`의 PNG 전부를 `px/`로 복사(미리보기 제외), `px-packs.js` 생성, LICENSE·palette.hex 복사, `PX_SRC` 경로와 팔레트 검사 |
| `px-packs.js` | 자동 생성. `PX_PACKS`: 팩 → 묶음 → 파일(`px/` 아래 경로). 아티팩트는 다른 주소를, file://은 fetch를 막아서 JSON 대신 JS |
| `core.js` | 상태(`on` 켠 연출, localStorage `gamefx.v1`), 캔버스 800×450 논리 좌표, 그리기 도구, 그림 로딩 `ART_NAMES`·`spr`·`glow`·`whiteOf`, 소리 |
| `scene-arena.js` | 훈련장: 기사(K)와 허수아비(D), 히트스톱·넉백·크리·상자 등 |
| `scene-horde.js` | 무리 전투: 위에서 본 1600×900 맵, 적 무리·탄·보석·잔해(`bodies`) |
| `scene-puzzle.js` | 7×6 자동 3매치 퍼즐 |
| `scene-rooms.js` | 방 생성 (프리팹 + 무작위) |
| `ui.js` | 장면 탭, 목록, 설명 패널, 지시문, 타임라인, 말풍선 |
| `assets.js` | 에셋 화면(`mode`, `LIB` 묶음 목록, 미리보기 `vloop`, 팔레트, `HOW` 엔진별 설정, 받기) + 연출 받기(설정 JSON·불러오기·ZIP). 무압축 ZIP·`saveFile`(아티팩트에선 downloads 기능) |
| `fxlib/` | 연출 모듈 62개 + `index.json`(id·ko·scene·file·global·needs) + README + `test.js` |
| `check.js` | `node check.js`: 데이터 점검 (id 중복, 범위, 추천은 모두 무대에 있는지 등) |

장면은 `STAGES[name] = { step, draw, tap, phase? }`로 등록하고, 지금 보이는 장면만 `step`이 돕니다.

### 그림(`art/`, webp 50장)

- 이펙트 `fx_*`: 검은 배경. `glow()`로 더하기(lighter) 합성
- 나머지: 투명 배경. `spr(이름, x, y, 크기)`로 그리고, 맞을 때는 `whiteOf()`로 흰 실루엣
- 기사 자세 `kn0~3`, 허수아비 자세 `dm0~2`: 같은 배율이고 발(기둥 밑) 가운데가 기준점. 기준점·크기는 `POSE`, `DPOSE` 배열에 있음
- 적 `en_brute|mage|skel|slime` + `_hit`, `_dead`
- 새 그림은 `core.js`의 `ART_NAMES`에 이름을 넣어야 로드됨. 에셋 탭 묶음은 `assets.js`의 `AGROUPS` 정규식으로 정해짐

### 그림체 전환 (일러스트 / 도트)

- 상태 `artStyle`('paint'|'pixel')은 localStorage에 `art`로 저장
- `ART`는 Proxy: `pxOn()`(도트이고 `PX_SCENES` 장면)이면 `ART[이름]`이 도트 그림을 돌려줌. 짝이 없는 그림(바닥·타일·`_hit`·`_dead`)은 없는 것처럼 보여 도형 대체 그림이 나옴. `fx_` 빛 이펙트는 그대로 씀
- 원본 일러스트는 `ART_PAINT`(에셋 탭 일러스트 쪽은 이것만 씀). 도트 그림은 `px/<PX_SRC 경로>.png`에서 읽음
- 에셋 탭 도트 팩: `assets.js`의 `renderPx`, `savePx`. 묶음 이름은 `PXLAB`. game-assets에 새 팩(타일·UI)이 생기면 `sync-px.js`를 돌리고 `PXLAB`에 한국어 이름을 넣으면 됨
- `spr()`은 도트 그림이면 `imageSmoothingEnabled = false`로 그리고 원래 값으로 되돌림. 훈련장은 기사·허수아비를 32px × 4(+인물 배율 Z)로, 배경 440×225를 2배로, 방 생성은 16px 타일을 1배로 그림. 동전은 `core.js`의 `PXCOIN`으로 직접 찍음. 도트 크기는 32px × 1.5 = 48(경험치 16)
- `pxc(색)`: 가장 가까운 팔레트 색. 무리 전투 입자를 도트에서는 팔레트 색 4px 네모로 그림
- 지시문에 도트일 때 "32px, Point 필터, 정수 배율, 같은 팔레트" 한 줄이 붙음

## 그림 만드는 법

1. Higgsfield `gpt_image_2_6` (quality high, 한 장 약 1.25 크레딧). "transparent" 배경 설정은 실제로 투명이 안 되므로 **흰 배경 시트**(이펙트는 검은 배경)로 받는다
2. 일관성이 필요하면 기존 생성 job을 `image_references`로 넣는다. 주요 job: 기사(배경 제거) `ee822748-2369-46cd-a858-4d2c5b138cc0`, 허수아비 `40c61496-88a7-432d-bb34-3995329db9a4`, 적 시트 `5f39fb4d-1824-438c-b066-be7a076d2ff4`, 기사 자세 시트 `87745cc7-6368-4493-b0a9-ed5f0633194c`
3. 내려받은 시트를 PIL로 자름: 가장자리에서 흰색을 채워 배경을 찾고, 덩어리별로 잘라 투명 PNG → webp. 붙어 있는 덩어리는 세로로 가장 비는 열에서 자르고, 격자 시트는 칸으로 자른다. 바닥선이 있으면 먼저 지운다
4. **크레딧이 없을 때**: Higgsfield 웹의 Seedream 4.5 무제한 모드를 Aside 브라우저 에이전트로 돌린다 (`https://higgsfield.ai/ko/ai/image?model=seedream_v4_5`, 무제한 스위치 켜기, 레퍼런스는 에셋 선택기의 '생성' 탭). 장당 몇 분 걸림. 2026-12-09 현재 크레딧 0이고, 무제한 생성 때 크레딧이 깎이지 않는 것을 확인함

## 수정·공개 순서

1. `gamefx/`에서 수정
2. `node check.js`
3. 브라우저로 `file:///C:/claude-code-mastery/gamefx/index.html`을 열어 확인
   - 백그라운드 탭은 rAF가 느려져 순간 연출이 잘 안 찍힘. 콘솔에서 `STAGES.arena.step`을 빈 함수로 바꿔 두고 원래 함수를 직접 여러 번 불러 프레임을 넘긴 뒤 `draw()` 하면 원하는 순간을 볼 수 있음
   - 각 장면 상태(K, D 등)는 IIFE 안에 있어 콘솔에서 바로 안 보임. 필요하면 잠깐 `window.__D = D`로 열고 확인 후 지움
   - file://에서는 캔버스가 오염돼 PNG 변환·ZIP 저장은 시험할 수 없음 (Pages나 아티팩트에서는 됨)
   - `python -m http.server 8765 --bind 127.0.0.1`(백그라운드)는 됨. 받기(ZIP)는 헤드리스 가상 시간에선 안 끝나므로 CDP로 실제 시간 기다려 시험(12-10 세션에선 scratchpad의 `cdp.mjs`)
4. GitHub: `git -c user.name=psy88620 -c user.email=psy88620@users.noreply.github.com commit` 후 `git push` (이 PC에는 git 전역 사용자 설정이 없음). Pages는 1분 안에 반영
5. 아티팩트: **파일 512개 제한**과 "data URI 수백 개면 외부 공유 불가" 경고 때문에 도트 그림은 아틀라스로 묶어 올림.
   `python build-artifact.py <폴더>` → 그 폴더 파일을 `publish_files`로 (한 번에 files+remove 합쳐 256개까지).
   아틀라스는 `pxa/<팩>.png`, 로더 `px-atlas.js`가 잘라 `PX_DATA`를 채운 뒤 나머지 스크립트를 불러옴. 그림 주소는 모두 `pxUrl(rel)`을 거침.
   지금 아티팩트에는 낱장 `px/*.png`가 없음(LICENSE·palette만). 안 올린 파일은 그대로 남음. 아티팩트는 `downloads` 기능이 선언돼 있어야 저장이 됨. Pages에서는 `<a download>`로 받음
6. **두 곳(GitHub·아티팩트) 모두 반영**하는 것이 원칙

## 다음에 할 일

우선순위 순입니다.

0. **도트 그림체 남은 것**: 무리 전투 적 4종의 피격·쓰러짐 도트(지금은 흰 번쩍임·연기만), 무대의 도트 모드에서 `fx_` 대신 `px/effects/*` 쓰기(그림은 준비됨), 무리 전투 바닥 타일, 무리 전투 기사를 4방향 걷기(`knight_walk4`)로
1. **무리 전투의 플레이어 기사**: 일러스트는 아직 서 있는 그림 한 장(56px)이라 이동·회피·피격 때 자세가 없음(도트는 걷기 4프레임 있음). 걷기·회피 대시·피격 자세를 기사 레퍼런스로 만들기
2. **허수아비·적 그림 정리**: 무리 전투 적은 3/4 위쪽 시점인데 피격 자세는 몸을 젖히는 그림이라 작게 보면 구분이 약할 수 있음. 실제 화면에서 크기·지속 시간(지금 0.16초)을 조정
3. **무대에 없는 연출 153개**: 지금은 설명만 있음. 자주 쓰는 것부터 장면에 붙이기 (말풍선에 '설명용'으로 표시됨)
4. **에셋 추가**: 전투 자세(공격·피격·쓰러짐), UI 9분할 창·버튼, 지형 오토타일 → game-assets에서 만들고 sync
5. **크레딧**: Higgsfield 약 175 남음(12-10). 시트 한 장 약 0.75
6. **파일 크기**: `scene-arena.js` 361줄로 커지는 중. 기사·허수아비 그리기를 따로 빼는 것을 고려

## 사용자 취향 (작업할 때 지킬 것)

- 보고·안내는 한국어
- 초보티 나는 UI는 싫어함. 엔진 에디터처럼 차분하고 정돈된 화면
- 무대는 항상 보여야 함 (스크롤해도 무대 고정, 메뉴만 스크롤)
- 그림은 "진짜 게임처럼". 한 장을 기울이는 식의 가짜 동작은 어색하다고 봄. 자세를 바꾸는 방식을 선호
- 크레딧이 부족하면 Aside의 무제한 모델로 대신 만들기
- 변경 후 아티팩트와 GitHub 둘 다 올리기
