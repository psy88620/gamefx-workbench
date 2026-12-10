/* FX_radial — 방사 블러 (radial blur burst)
 * 설명: 강타 지점을 중심으로 화면이 바깥으로 번지는 한 박자
 * 호스트가 줄 것: 다 그린 화면 캔버스(ctx.canvas)를 자기 자신 위에 다시 그릴 수 있는 2D 컨텍스트, 강타 지점(픽셀)
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-arena.js draw): 치명타·처치·그로기 타격에 0.14초.
 *   다 그린 화면을 강타 지점 기준으로 1.04배, 1.09배 확대해 투명도 0.28로 두 번 겹쳐 그림(값싼 방사 블러)
 */
var FX_radial = (function () {
  var defaults = { duration: 0.14, scales: [1.04, 1.09], alpha: 0.28 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var t = 0, cx = 0, cy = 0;
    return {
      // x, y: 화면 픽셀 좌표(캔버스 실제 해상도 기준)
      trigger: function (x, y) { t = o.duration; cx = x || 0; cy = y || 0; },
      update: function (dt) { t -= dt; },
      active: function () { return t > 0; },
      // 한 프레임을 다 그린 뒤 맨 마지막에 부름
      draw: function (ctx) {
        if (t <= 0 || !ctx.canvas) return;
        var cv = ctx.canvas, cw = cv.width, ch = cv.height;
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = o.alpha;
        o.scales.forEach(function (k) { ctx.drawImage(cv, cx - cx * k, cy - cy * k, cw * k, ch * k); });
        ctx.restore();
      }
    };
  }

  return { id: 'radial', needs: ['2D 캔버스(화면 자체를 다시 그림)', '강타 지점(픽셀)'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_radial;

/* 사용 예
 * var rb = FX_radial.create();
 * onHit(function (h) { if (h.crit || h.kill) rb.trigger(h.screenX * devicePixelRatio, h.screenY * devicePixelRatio); });
 * frame: rb.update(dt); drawEverything(); rb.draw(ctx);
 * 엔진: 후처리(포스트 프로세스) 방사 블러 셰이더를 0.14초 켜면 같은 효과
 */
