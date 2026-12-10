/* FX_focus — 초점 이동 (depth of field pull)
 * 설명: 대화·보스 등장 때 배경을 흐리고 대상에 초점
 * 호스트가 줄 것: 배경 레이어를 따로 그릴 수 있는 구조(배경 → 인물 순서), 2D 캔버스 ctx.filter 지원(크롬·엣지·파이어폭스).
 *   엔진이면 후처리 피사계 심도(DoF)
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-arena.js draw): 마무리 일격·상자 흔들림/빛 단계·패리 예고 중에만
 *   배경을 그릴 때 ctx.filter = 'blur(4px) brightness(.8)' 를 걸고, 인물은 필터 없이 그림.
 *   작업대는 켜고 끄기가 즉시(한 프레임)
 * 차이: rampTime 옵션(기본 0 = 작업대와 같이 즉시)으로 흐림 정도를 부드럽게 바꿀 수 있게 함
 */
var FX_focus = (function () {
  var defaults = { blurPx: 4, brightness: 0.8, rampTime: 0 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var want = false, k = 0;
    return {
      // 초점 이동이 필요한 동안 true (예: 보스 등장, 상자 열기)
      trigger: function (on) { want = on !== false; },
      update: function (dt) {
        if (!o.rampTime) { k = want ? 1 : 0; return; }
        var s = dt / o.rampTime; k = want ? Math.min(1, k + s) : Math.max(0, k - s);
      },
      amount: function () { return k; },
      filter: function () { return k > 0 ? 'blur(' + (o.blurPx * k).toFixed(2) + 'px) brightness(' + (1 - (1 - o.brightness) * k).toFixed(3) + ')' : 'none'; },
      // 배경 그리기를 감쌈
      drawBackground: function (ctx, drawFn) {
        var prev = ctx.filter; ctx.filter = this.filter(); if (drawFn) drawFn(ctx); ctx.filter = prev || 'none';
      }
    };
  }

  return { id: 'focus', needs: ['배경 레이어 분리', '2D 캔버스 ctx.filter (또는 엔진 DoF)'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_focus;

/* 사용 예
 * var fc = FX_focus.create();
 * frame: fc.trigger(bossIntro || chest.wantsFocus()); fc.update(dt);
 *        fc.drawBackground(ctx, drawBackdrop); drawCharacters();
 */
