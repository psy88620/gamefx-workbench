/* FX_scrflash — 화면 번쩍임 (impact frame)
 * 설명: 화면 전체를 한 프레임 하얗게 또는 색 반전
 * 호스트가 줄 것: 2D 캔버스(맨 마지막에 화면 전체 위에 그림). 엔진이면 전체 화면 오버레이/포스트 효과
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-arena.js): 치명타면 0.06초 색 반전(globalCompositeOperation 'difference' + 흰색),
 *   처치면 0.05초 흰색 75% 덮기. 실제 시간 기준. 멀미 줄이기(calm) 모드에서는 끔
 */
var FX_scrflash = (function () {
  var defaults = { invertSec: 0.06, whiteSec: 0.05, whiteAlpha: 0.75 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var invT = 0, whiteT = 0;
    return {
      // kind: 'invert'(치명타) | 'white'(처치). info 객체 { crit, kill }도 받음
      trigger: function (kind) {
        if (kind && typeof kind === 'object') kind = kind.crit ? 'invert' : kind.kill ? 'white' : null;
        if (kind === 'invert') invT = o.invertSec; else whiteT = o.whiteSec;
      },
      update: function (dt) { invT -= dt; whiteT -= dt; },
      draw: function (ctx, w, h) {
        if (invT > 0) { ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'source-over'; }
        if (whiteT > 0) { ctx.fillStyle = 'rgba(255,255,255,' + o.whiteAlpha + ')'; ctx.fillRect(0, 0, w, h); }
      }
    };
  }

  return { id: 'scrflash', needs: ['2D 캔버스(전체 화면 위)'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_scrflash;

/* 사용 예
 * var sf = FX_scrflash.create();
 * onHit(function (h) { if (h.crit) sf.trigger('invert'); else if (h.kill) sf.trigger('white'); });
 * frame: sf.update(dt); drawEverything(); sf.draw(ctx, canvas.width, canvas.height);
 */
