/* FX_zoom — 줌 펀치 (zoom punch)
 * 설명: 강타 순간 화면을 살짝 확대했다 되돌림
 * 호스트가 줄 것: 카메라 배율(줌). 2D 캔버스라면 apply(ctx, w, h)
 * 파라미터: zoomPct 기본 106 (최소 102 ~ 최대 115, 단위 % — 순간 최대 배율)
 * 작업대 원본(scene-arena.js): p = max(p, (zoomPct-100)/100 × (치명타 1.6)),
 *   매 프레임 p *= exp(-10·dt) (실제 시간). 배율 = 1 + p, 화면 가운데 기준
 */
var FX_zoom = (function () {
  var defaults = { zoomPct: 106, critMul: 1.6, decay: 10 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var p = 0;
    var api = {
      trigger: function (info) { p = Math.max(p, (o.zoomPct - 100) / 100 * (info && info.crit ? o.critMul : 1)); },
      update: function (dt) { p *= Math.exp(-o.decay * dt); },
      scale: function () { return 1 + p; },
      // cx, cy: 확대 중심(기본 화면 가운데)
      apply: function (ctx, w, h, cx, cy) {
        var z = 1 + p; cx = cx == null ? w / 2 : cx; cy = cy == null ? h / 2 : cy;
        ctx.translate(cx, cy); ctx.scale(z, z); ctx.translate(-cx, -cy);
      }
    };
    return api;
  }

  return { id: 'zoom', needs: ['카메라 줌(배율)'], liveParam: 'zoomPct', defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_zoom;

/* 사용 예
 * var zp = FX_zoom.create({ zoomPct: 106 });
 * onHit(function (h) { zp.trigger({ crit: h.crit }); });
 * frame: zp.update(dt); ctx.save(); zp.apply(ctx, 800, 450); drawWorld(); ctx.restore();
 */
