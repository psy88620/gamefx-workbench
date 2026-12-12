/* FX_fog — 안개 (layered fog)
 * 설명: 바닥 안개가 천천히 흐름
 * 호스트가 줄 것: 2D 캔버스(화면 위), 게임 dt, 화면 크기
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-village.js drawWeather): 저녁에 켜짐. 64×32 디더 안개 타일(4프레임, 초당 2장)을 초당 12px로 가로로 흘려 0.45 투명도로 깔음.
 *   이 모듈은 타일 대신 속도가 다른 반투명 띠 세 겹을 흘림
 */
var FX_fog = (function () {
  var defaults = { layers: 3, speed: 12, alpha: 0.18, width: 800, height: 450 };
  function create(opts) {
    var o = Object.assign({}, defaults, opts), t = 0;
    return {
      trigger: function () { },
      update: function (g) { t += g; },
      draw: function (ctx) {
        for (var k = 0; k < o.layers; k++) {
          var y = o.height * (0.55 + 0.15 * k), off = (t * o.speed * (1 + k * 0.6)) % o.width;
          ctx.fillStyle = 'rgba(200,205,220,' + o.alpha + ')';
          for (var x = -o.width + off; x < o.width; x += 160) { ctx.beginPath(); ctx.ellipse(x, y + Math.sin((x + t * 20) / 90) * 6, 120, 22 + 6 * k, 0, 0, Math.PI * 2); ctx.fill(); }
        }
      }
    };
  }
  return { id: 'fog', needs: ['2D 캔버스(화면 위)', '게임 dt', '화면 크기'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_fog;

/* 사용 예
 * var fog = FX_fog.create({ width: 800, height: 450 });
 * frame: fog.update(g); ...바닥·캐릭터...; fog.draw(ctx);
 */
