/* FX_parallax — 패럴랙스 (parallax)
 * 설명: 먼 배경은 느리게, 앞은 빠르게
 * 호스트가 줄 것: 배경 그림 겹(먼 것부터), 카메라 스크롤 x, 2D 캔버스
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-runner.js layer): 440×225 그림 세 겹을 2배로 가로 이어 붙임. 스크롤 비율 먼 겹 0.12, 가운데 0.4, 앞 0.75(땅은 1).
 *   끄면 모든 겹이 1(같이 움직여 납작해 보임)
 */
var FX_parallax = (function () {
  var defaults = { ratios: [0.12, 0.4, 0.75], scale: 2 };
  function create(opts) {
    var o = Object.assign({}, defaults, opts), scroll = 0;
    // 겹 k의 그림을 width 간격으로 이어 그릴 때 첫 x
    function offset(k, width) { var r = o.enabled === false ? 1 : o.ratios[k] === undefined ? 1 : o.ratios[k]; return -((scroll * r) % width); }
    return {
      offset: offset, scroll: function (v) { if (v !== undefined) scroll = v; return scroll; },
      trigger: function () { },
      update: function (g, speed) { scroll += (speed || 0) * g; },
      draw: function (ctx, images, viewW) {
        (images || []).forEach(function (im, k) { if (!im) return; var w = im.width * o.scale; for (var x = offset(k, w); x < (viewW || 800); x += w) ctx.drawImage(im, Math.round(x), 0, w, im.height * o.scale); });
      }
    };
  }
  return { id: 'parallax', needs: ['배경 그림 겹(먼 것부터)', '카메라 스크롤 x', '2D 캔버스'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_parallax;

/* 사용 예
 * var px = FX_parallax.create();
 * frame: px.update(g, runSpeed); px.draw(ctx, [far, mid, near], 800);
 */
