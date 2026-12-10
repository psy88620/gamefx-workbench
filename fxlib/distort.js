/* FX_distort — 충격 굴절 (shockwave distortion)
 * 설명: 폭발 지점에서 화면 자체가 링 모양으로 일그러져 퍼짐(링 그림이 아니라 굴절)
 * 호스트가 줄 것: 다 그린 화면 캔버스를 다시 그릴 수 있는 2D 컨텍스트, 폭발 지점(픽셀 좌표), 실제 dt.
 *   엔진이면 화면 UV를 링 모양으로 밀어내는 후처리 셰이더
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(core.js refract, scene-arena.js): 강타·표식 폭발·원소 반응·처치·패리 때 0.35초.
 *   반지름 r = 30 + (t/0.35)·220. 반지름 r±14 의 고리 모양으로만 잘라(clip), 그 안에
 *   화면 전체를 폭발 지점 기준 1.035배 확대해 다시 그림 → 고리 안쪽만 살짝 밀려 보이는 굴절
 */
var FX_distort = (function () {
  var defaults = { life: 0.35, startR: 30, growR: 220, band: 14, strength: 1.035 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var list = [];
    return {
      // x, y: 픽셀 좌표(캔버스 실제 해상도). pxScale: 논리 좌표 1이 몇 픽셀인지(기본 1)
      trigger: function (x, y) { list.push({ x: x || 0, y: y || 0, t: 0 }); },
      update: function (dt) { for (var i = list.length - 1; i >= 0; i--) if ((list[i].t += dt) >= o.life) list.splice(i, 1); },
      draw: function (ctx, pxScale) {
        var cv = ctx.canvas; if (!cv || !list.length) return;
        var d = pxScale || 1, cw = cv.width, ch = cv.height, k = o.strength;
        list.forEach(function (e) {
          var r = o.startR + e.t / o.life * o.growR;
          ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.beginPath(); ctx.arc(e.x, e.y, (r + o.band) * d, 0, Math.PI * 2); ctx.arc(e.x, e.y, Math.max(0, r - o.band) * d, 0, Math.PI * 2, true); ctx.clip();
          ctx.drawImage(cv, e.x - e.x * k, e.y - e.y * k, cw * k, ch * k);
          ctx.restore();
        });
      }
    };
  }

  return { id: 'distort', needs: ['2D 캔버스(화면 자체를 다시 그림) 또는 굴절 셰이더', '폭발 지점(픽셀)'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_distort;

/* 사용 예
 * var ds = FX_distort.create();
 * onExplosion(x, y): ds.trigger(x * dpr, y * dpr);
 * frame: ds.update(dt); drawEverything(); ds.draw(ctx, dpr);
 */
