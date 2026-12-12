# fxlib: 게임 연출 코드 모음

작업대 무대 연출 216개 가운데 72개의 구현을(나머지 144개는 무대와 지시문에만 있음) 하나씩 떼어 낸 코드입니다. 파일 하나가 연출 하나이고, 다른 파일이나 외부 라이브러리를 쓰지 않습니다. 숫자·곡선·시간은 작업대 장면 코드(`scene-arena.js`, `scene-horde.js`, `scene-puzzle.js`, `scene-rooms.js`, `scene-village.js`, `scene-runner.js`, `core.js`)와 같습니다. 작업대와 다르게 만든 곳은 각 파일 머리 주석에 `차이:`로 적어 두었습니다.

- `<id>.js`: 연출 모듈 72개. 전역 이름은 `FX_<id>`
- `index.json`: 모듈 목록(id, 이름, 파일, 필요한 것, 파라미터 범위)
- `test.js`: `node fxlib/test.js`로 모든 모듈 점검

## 공통 규칙

모든 모듈은 같은 모양입니다.

```js
var FX_hitstop = {
  id: 'hitstop',
  needs: ['게임 시간 배율(game dt)'],   // 게임 쪽에서 줘야 하는 것
  liveParam: 'durationMs',              // 작업대 슬라이더에 해당하는 값 이름 (켜기/끄기 연출은 null)
  defaults: { durationMs: 90, ... },    // 기본값. create(opts)로 덮어씀
  create: function (opts) { return { trigger, update, draw, ... }; }
};
```

| 메서드 | 뜻 |
|-|-|
| `create(opts)` | 인스턴스 하나를 만듭니다. `opts`는 `defaults`를 덮어씁니다. 소리를 내는 모듈은 `opts.audioContext`(그리고 선택으로 `opts.output`)를 받습니다 |
| `trigger(...)` | 연출을 한 번 일으킵니다(맞았다, 주웠다, 대시했다). 인자 없이 불러도 기본값으로 동작합니다 |
| `update(dt, ...)` | 매 프레임 부릅니다. 단위는 초입니다 |
| `draw(ctx, ...)` | 눈에 보이는 연출만 있습니다. Canvas 2D 컨텍스트에 그립니다 |
| `on*` 콜백 | `onHit`, `onCollect`, `onLevel`, `spawn`, `restore`처럼 게임 쪽으로 알리는 함수를 `opts`로 넘깁니다 |

**시간 두 가지.** 작업대는 실제 시간 `dt`와 게임 시간 `g`를 나눠 씁니다. 히트스톱·슬로모션·마무리 일격은 `update(dt)`가 게임 시간을 **돌려줍니다**. 그 값을 받아 게임 세계를 움직이세요. 캐릭터에 붙은 연출(넉백, 불꽃, 코인)은 `update(g)`를 받아 정지 중에 함께 멈추고, 화면에 붙은 연출(흔들림, 줌, 화면 번쩍임, HUD)은 실제 `dt`를 받아 정지 중에도 돌아갑니다. 머리 주석의 '호스트가 줄 것'에 어느 쪽인지 적었습니다.

```js
function frame(dt) {
  var g = stop.update(dt);                 // FX_hitstop: 멈춘 동안 0
  if (g > 0) g = slow.update(g);           // FX_slowmo
  world.update(g); sparks.update(g); knock.update(g);
  shake.update(dt); zoom.update(dt); flash.update(dt);
}
```

**소리.** 소리 모듈은 녹음 파일 없이 Web Audio로 합성합니다. AudioContext는 브라우저 규칙상 사용자가 클릭한 뒤 `resume()`해야 소리가 납니다. AudioContext가 없거나 `state !== 'running'`이면 아무 소리 없이 넘어가므로, 서버·테스트 환경에서도 오류가 나지 않습니다.

**프레임 수에 묶인 값.** 작업대는 `속도 *= 0.9`처럼 매 프레임 곱하는 감쇠를 씁니다. 여기서는 `Math.pow(0.9, dt*60)`으로 바꿔 60fps에서는 똑같고 다른 프레임 수에서도 같은 느낌이 나게 했습니다.

## 웹에서 쓰기

`<script>`로 넣으면 전역 `FX_<id>`가 생깁니다. Node나 번들러에서는 `require`로 불러옵니다(`module.exports` 지원).

```html
<canvas id="cv" width="800" height="450"></canvas>
<script src="fxlib/hitstop.js"></script>
<script src="fxlib/shake.js"></script>
<script src="fxlib/spark.js"></script>
<script>
  var ctx = document.getElementById('cv').getContext('2d');
  var stop = FX_hitstop.create({ durationMs: 90 });
  var shake = FX_shake.create({ amount: 45 });
  var sparks = FX_spark.create({ count: 16 });

  function onHit(x, y, crit) {
    stop.trigger({ crit: crit });
    shake.trigger({ crit: crit });
    sparks.trigger(x, y, 0);
  }

  var last = performance.now();
  function loop(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var g = stop.update(dt);
    shake.update(dt); sparks.update(g);
    ctx.clearRect(0, 0, 800, 450);
    ctx.save(); shake.apply(ctx, 800, 450);
    /* 게임 그리기 */ sparks.draw(ctx);
    ctx.restore();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  document.onclick = function () { onHit(480, 268, Math.random() < 0.25); };
</script>
```

```js
// Node / 번들러
var FX_shake = require('./fxlib/shake.js');
```

## 다른 엔진으로 옮기기

로직은 '상태 몇 개 + 매 프레임 갱신 + 곡선'뿐이라 언어만 바꾸면 됩니다. `draw()`는 Canvas 2D 호출이므로 엔진의 스프라이트·파티클·UI로 바꿉니다. 바꾸지 말아야 할 것은 숫자(시간, 감쇠 계수, 곡선 지수)이고, 이것이 손맛을 만듭니다.

**Unity (C#).** 모듈 하나를 `MonoBehaviour` 하나로 옮기고 `defaults`는 `[SerializeField]` 필드로 둡니다. `update(dt)`는 `Update()`에서 `Time.unscaledDeltaTime`(화면 연출)이나 `Time.deltaTime`(캐릭터 연출)으로 부릅니다. 히트스톱·슬로모션은 돌려받은 배율을 `Time.timeScale`에 넣으면 되고, 그때는 화면 연출만 unscaled 시간을 씁니다. 흔들림·킥·줌은 카메라(또는 Cinemachine Impulse) 오프셋, 피격 플래시는 머티리얼 `_FlashAmount` 같은 셰이더 값, 불꽃·코인은 Particle System이나 풀링한 프리팹, 방사 블러·충격 굴절·초점 이동은 URP 후처리(Volume, Renderer Feature)로 옮깁니다. Web Audio 합성음은 AudioClip으로 녹음해 두거나 `OnAudioFilterRead`로 합성합니다.

**Godot (GDScript).** 모듈 하나를 `Node`를 상속한 스크립트 하나로, `defaults`는 `@export var`로 둡니다. `update(dt)`는 `_process(delta)`에서 부르고, 히트스톱은 `Engine.time_scale`을 쓰거나 캐릭터 노드의 `process_mode`를 잠깐 멈춥니다. 카메라 연출은 `Camera2D.offset`, `rotation`, `zoom`, 흰 번쩍임은 `CanvasItem` 셰이더의 uniform 값, 파티클은 `GPUParticles2D`나 직접 만든 노드 풀로 옮깁니다. `draw(ctx)`는 `_draw()` 안의 `draw_line`, `draw_arc`, `draw_circle`과 거의 1:1로 대응합니다. 소리는 `AudioStreamGenerator`로 합성하거나 미리 만든 `.wav`를 `AudioStreamPlayer`로 재생하고, 덕킹·잔향은 Audio Bus(Compressor 사이드체인, Reverb)로 옮깁니다.

**Unreal (C++/블루프린트).** 모듈 하나를 `UActorComponent` 하나로, `defaults`는 `UPROPERTY(EditAnywhere)`로 둡니다. `update(dt)`는 `TickComponent`에서 부릅니다. 히트스톱은 `UGameplayStatics::SetGlobalTimeDilation`이나 액터별 `CustomTimeDilation`으로, 흔들림은 `UCameraShakeBase`(Perlin noise 패턴), 킥·줌은 카메라 매니저의 오프셋과 FOV로 옮깁니다. 흰 번쩍임은 다이나믹 머티리얼 인스턴스의 스칼라 파라미터, 불꽃·코인·먼지는 Niagara, 방사 블러·굴절·초점 이동은 Post Process Material, HUD 연출(데미지 숫자, 피격 방향, 경험치 바)은 UMG로 옮깁니다. 소리는 MetaSounds로 같은 합성 그래프(오실레이터와 엔벌로프, 잡음과 밴드패스)를 만들면 그대로 재현됩니다.

## 모듈 목록 (72개)

| id | 한국어 이름 | 파일 | 작업대 장면 | 파라미터(기본, 범위) | 필요한 것 |
|-|-|-|-|-|-|
| `hitstop` | 히트스톱 | [hitstop.js](hitstop.js) | 훈련장 | durationMs 90 (20~300 ms) | 게임 시간 배율(game dt) |
| `hitjit` | 정지 중 떨림 | [hitjit.js](hitjit.js) | 훈련장 | amplitudePx 6 (2~14 px) | 히트스톱 상태, 캐릭터 그리기 x 오프셋 |
| `shake` | 화면 흔들림 | [shake.js](shake.js) | 훈련장 | amount 45 (10~100) | 카메라 오프셋·회전 (또는 2D 캔버스 ctx) |
| `kick` | 카메라 킥 | [kick.js](kick.js) | 훈련장 | distancePx 16 (4~40 px) | 카메라 오프셋 |
| `knock` | 넉백 | [knock.js](knock.js) | 훈련장 | distance 46 (10~120 px) | 피격자 위치 오프셋, 게임 dt |
| `recoil` | 반동 | [recoil.js](recoil.js) | 훈련장 | distance 12 (4~40 px) | 공격자 그리기 x 오프셋, 게임 dt |
| `flash` | 피격 플래시 | [flash.js](flash.js) | 훈련장 | durationMs 80 (30~200 ms) | 스프라이트 이미지, 2D 캔버스(또는 흰색 머티리얼) |
| `spark` | 히트 스파크 | [spark.js](spark.js) | 훈련장 | count 16 (4~40 개) | 2D 캔버스, 맞은 점·공격 방향, 게임 dt |
| `wave` | 충격파 링 | [wave.js](wave.js) | 훈련장 | radius 150 (60~300 px) | 2D 캔버스, 맞은 점, 게임 dt |
| `dmgnum` | 데미지 숫자 | [dmgnum.js](dmgnum.js) | 훈련장 | sizePct 100 (60~160 %) | 2D 캔버스(글자), 피격 위치, 게임 dt |
| `trail` | 잔상 | [trail.js](trail.js) | 훈련장 | count 6 (2~12 장) | 캐릭터(또는 무기)를 그리는 함수, 게임 dt |
| `slowmo` | 슬로모션 | [slowmo.js](slowmo.js) | 훈련장 | speedPct 35 (20~60 %) | 게임 시간 배율(game dt) |
| `zoom` | 줌 펀치 | [zoom.js](zoom.js) | 훈련장 | zoomPct 106 (102~115 %) | 카메라 줌(배율) |
| `scrflash` | 화면 번쩍임 | [scrflash.js](scrflash.js) | 훈련장 | 켜기/끄기 | 2D 캔버스(전체 화면 위) |
| `anti` | 예비 동작 | [anti.js](anti.js) | 훈련장 | amountPct 100 (50~200 %) | 무기 각도·몸 기울기(또는 자세 그림), 게임 dt, 타격 콜백 |
| `squash` | 스쿼시·스트레치 | [squash.js](squash.js) | 훈련장 | amountPct 100 (50~200 %) | 캐릭터 그리기 배율(발밑 기준), 게임 dt |
| `follow` | 팔로우 스루 | [follow.js](follow.js) | 훈련장 | amountPct 100 (50~200 %) | 무기 각도·몸 기울기, 게임 dt |
| `smear` | 스미어 프레임 | [smear.js](smear.js) | 훈련장 | 켜기/끄기 | 2D 캔버스, 무기 회전축·각도·길이 |
| `hpbar` | 딜레이 체력바 | [hpbar.js](hpbar.js) | 훈련장 | delayMs 600 (200~1500 ms) | 현재·최대 체력, 2D 캔버스, 게임 dt |
| `combo` | 콤보 카운터 | [combo.js](combo.js) | 훈련장 | 켜기/끄기 | 타격 이벤트, 2D 캔버스(HUD) |
| `coinburst` | 코인 분수 | [coinburst.js](coinburst.js) | 훈련장 | count 8 (3~20 개) | 2D 캔버스(또는 코인 그리기 함수), 바닥 높이, 게임 dt |
| `magnet` | 자석 흡수 | [magnet.js](magnet.js) | 훈련장 | radius 320 (100~600 px) | 아이템 목록(위치·속도), 대상(플레이어) 위치, 게임 dt |
| `flyhud` | HUD로 날아가기 | [flyhud.js](flyhud.js) | 훈련장 | durationMs 550 (300~1000 ms) | HUD 카운터 위치, 2D 캔버스(또는 아이콘 그리기 함수) |
| `sfxhit` | 타격음 | [sfxhit.js](sfxhit.js) | 훈련장 | volumePct 70 (10~100 %) | Web Audio AudioContext |
| `sfxbass` | 저음 보강 | [sfxbass.js](sfxbass.js) | 훈련장 | volumePct 60 (10~100 %) | Web Audio AudioContext |
| `crit` | 치명타 전용 연출 | [crit.js](crit.js) | 훈련장 | chancePct 25 (0~50 %) | 치명타 여부를 다른 연출에 전달, 2D 캔버스(색 반전) |
| `dmgmerge` | 연타 숫자 합산 | [dmgmerge.js](dmgmerge.js) | 훈련장 | 켜기/끄기 | 대상별 키, 2D 캔버스(글자), 게임 dt |
| `radial` | 방사 블러 | [radial.js](radial.js) | 훈련장 | 켜기/끄기 | 2D 캔버스(화면 자체를 다시 그림), 강타 지점(픽셀) |
| `killcam` | 마무리 일격 | [killcam.js](killcam.js) | 훈련장 | 켜기/끄기 | 게임 시간 배율, 카메라 줌·초점, 2D 캔버스(영화 띠) |
| `groggy` | 그로기 게이지 | [groggy.js](groggy.js) | 훈련장 | 켜기/끄기 | 타격 이벤트, 피해 배율 적용, 몸 기울기, 2D 캔버스, 게임 dt |
| `combopitch` | 콤보 피치 상승 | [combopitch.js](combopitch.js) | 훈련장 | 켜기/끄기 | 연타 수, 소리 detune(또는 AudioContext) |
| `duck` | 사운드 덕킹 | [duck.js](duck.js) | 훈련장 | 켜기/끄기 | Web Audio AudioContext, 배경음 GainNode |
| `parry` | 패리 성공 | [parry.js](parry.js) | 훈련장 | 켜기/끄기 | 적 공격 시작·플레이어 막기 입력, 히트스톱·흔들림·넉백 콜백, 2D 캔버스, Web Audio(선택), 게임 dt |
| `wallsplat` | 벽꽝 바운스 | [wallsplat.js](wallsplat.js) | 훈련장 | 켜기/끄기 | 넉백 중인 몸(x, 속도), 벽 위치, 히트스톱·흔들림·납작 콜백, 2D 캔버스, Web Audio(선택), 게임 dt |
| `juggle` | 띄우기 | [juggle.js](juggle.js) | 훈련장 | 켜기/끄기 | 피격자 높이 오프셋, 타격 이벤트·연타 수, 착지 콜백, 게임 dt |
| `hitmark` | 히트마커 | [hitmark.js](hitmark.js) | 훈련장 | 켜기/끄기 | 명중 위치(조준점), 2D 캔버스, Web Audio(선택) |
| `stackpip` | 표식 누적 | [stackpip.js](stackpip.js) | 훈련장 | 켜기/끄기 | 타격 이벤트, 추가 피해 적용, 2D 캔버스, 게임 dt |
| `elemreact` | 원소 반응 | [elemreact.js](elemreact.js) | 훈련장 | 켜기/끄기 | 공격 원소, 대상별 상태(인스턴스 하나씩), 추가 피해·글자 콜백, 2D 캔버스, 게임 dt |
| `cleanse` | 정화 | [cleanse.js](cleanse.js) | 훈련장 | 켜기/끄기 | 상태이상 해제 시점·색, 대상 위치, 2D 캔버스, 게임 dt |
| `chest` | 상자 열기 기대감 | [chest.js](chest.js) | 훈련장 | 켜기/끄기 | 상자 그림(선택), 바닥 높이, 보상 생성 콜백, 2D 캔버스, Web Audio(선택), 게임 dt |
| `focus` | 초점 이동 | [focus.js](focus.js) | 훈련장 | 켜기/끄기 | 배경 레이어 분리, 2D 캔버스 ctx.filter (또는 엔진 DoF) |
| `distort` | 충격 굴절 | [distort.js](distort.js) | 훈련장 | 켜기/끄기 | 2D 캔버스(화면 자체를 다시 그림) 또는 굴절 셰이더, 폭발 지점(픽셀) |
| `dynmusic` | 전투 강도 음악 | [dynmusic.js](dynmusic.js) | 훈련장 | 켜기/끄기 | 강도 0~1, Web Audio AudioContext |
| `reverb` | 공간 잔향 | [reverb.js](reverb.js) | 훈련장 | 켜기/끄기 | Web Audio AudioContext, 효과음 노드, 공간 이름 |
| `cancel` | 공격 선입력·캔슬 창 | [cancel.js](cancel.js) | 훈련장 | 켜기/끄기 | 공격 상태·진행도, 다음 공격 시작 함수 |
| `turnflip` | 방향 전환 스쿼시 | [turnflip.js](turnflip.js) | 훈련장 | 켜기/끄기 | 캐릭터 그리기 가로·세로 배율, 게임 dt |
| `stepsync` | 발소리 동기 | [stepsync.js](stepsync.js) | 훈련장 | 켜기/끄기 | 걷기 위상(걸음 수), 발 위치, 2D 캔버스, Web Audio(선택) |
| `hitdir` | 피격 방향 표시 | [hitdir.js](hitdir.js) | 무리 전투 | 켜기/끄기 | 플레이어·공격자 위치, 2D 캔버스(HUD) |
| `offscreen` | 화면 밖 표시 | [offscreen.js](offscreen.js) | 무리 전투 | 켜기/끄기 | 대상 목록(월드 좌표), 카메라 위치·화면 크기, 2D 캔버스(HUD) |
| `lowhp` | 저체력 경고 | [lowhp.js](lowhp.js) | 무리 전투 | 켜기/끄기 | 체력 비율, ctx.filter(채도), 2D 캔버스(HUD), Web Audio(선택) |
| `dodge` | 구르기 잔상 | [dodge.js](dodge.js) | 무리 전투 | 켜기/끄기 | 플레이어 위치·속도, 회피 방향(또는 위협 위치), 2D 캔버스, Web Audio(선택), 게임 dt |
| `graze` | 스침 보상 | [graze.js](graze.js) | 무리 전투 | 켜기/끄기 | 적 탄 목록, 플레이어 위치, 보상 콜백, 2D 캔버스, Web Audio(선택), 게임 dt |
| `aimassist` | 조준 보정 | [aimassist.js](aimassist.js) | 무리 전투 | 켜기/끄기 | 쏘는 위치, 적 목록(위치·속도), 탄 속도 |
| `director` | AI 디렉터 | [director.js](director.js) | 무리 전투 | 켜기/끄기 | 적 생성 콜백, 살아 있는 적 수, 게임 dt, (선택) 긴장도 |
| `spawnwarn` | 스폰 예고 | [spawnwarn.js](spawnwarn.js) | 무리 전투 | 켜기/끄기 | 적 생성 콜백, 생성 위치, 2D 캔버스(바닥), 게임 dt |
| `spatialhash` | 공간 해시 | [spatialhash.js](spatialhash.js) | 무리 전투 | 켜기/끄기 | 몸 목록(위치), 몸 지름, 칸 크기 |
| `xpbar` | 경험치 넘침 | [xpbar.js](xpbar.js) | 무리 전투 | 켜기/끄기 | 경험치 획득 이벤트, 레벨별 필요량, 2D 캔버스(바), 레벨업 콜백 |
| `speedblur` | 속도 블러 | [speedblur.js](speedblur.js) | 무리 전투 | 켜기/끄기 | 대시 상태·방향, 캐릭터 위치, 2D 캔버스 |
| `stickcurve` | 스틱 응답 곡선 | [stickcurve.js](stickcurve.js) | 무리 전투 | 켜기/끄기 | 아날로그 스틱 원값 |
| `rewind` | 되감기 | [rewind.js](rewind.js) | 퍼즐 | 켜기/끄기 | 복사 가능한 게임 상태, 상태 복원 함수, 2D 캔버스, Web Audio(선택) |
| `lastmove` | 마지막 수 경고 | [lastmove.js](lastmove.js) | 퍼즐 | 켜기/끄기 | 남은 수, 판 사각형, 2D 캔버스 |
| `prefabroom` | 손으로 만든 방 조합 | [prefabroom.js](prefabroom.js) | 맵 생성 | 켜기/끄기 | 방 조각(문자열 줄), 타일 그리기(또는 2D 캔버스), (선택) 시드 난수 |
| `telegraph` | 공격 예고 | [telegraph.js](telegraph.js) | 무리 전투 | 켜기/끄기 | 공격 실행 콜백, 2D 캔버스(바닥), 게임 dt |
| `bgm` | 배경음악 루프 | [bgm.js](bgm.js) | 모든 장면 | 음량 60% (10~100) | Web Audio AudioContext, 곡 AudioBuffer 목록(이름 → 버퍼) |
| `rain` | 비 | [rain.js](rain.js) | 마을 | 켜기/끄기 | 2D 캔버스(화면 위), 게임 dt, 화면 크기 |
| `snow` | 눈 | [snow.js](snow.js) | 마을 | 켜기/끄기 | 2D 캔버스(화면 위), 게임 dt, 화면 크기 |
| `fog` | 안개 | [fog.js](fog.js) | 마을 | 켜기/끄기 | 2D 캔버스(화면 위), 게임 dt, 화면 크기 |
| `parallax` | 패럴랙스 | [parallax.js](parallax.js) | 달리기 | 켜기/끄기 | 배경 그림 겹(먼 것부터), 카메라 스크롤 x, 2D 캔버스 |
| `coyote` | 코요테 타임 | [coyote.js](coyote.js) | 달리기 | 켜기/끄기 | 땅에 닿았는지(매 프레임), 점프 함수, 게임 dt |
| `buffer` | 점프 선입력 | [buffer.js](buffer.js) | 달리기 | 켜기/끄기 | 점프 입력, 땅에 닿았는지, 게임 dt |
| `varjump` | 가변 점프 | [varjump.js](varjump.js) | 달리기 | 켜기/끄기 | 점프 버튼이 눌려 있는지, 세로 속도, 게임 dt |
| `landdust` | 점프·착지 먼지 | [landdust.js](landdust.js) | 달리기 | 켜기/끄기 | 점프·착지 순간, 발 위치, 2D 캔버스, 게임 dt |
