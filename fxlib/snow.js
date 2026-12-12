/* FX_snow — 눈 (snow)
 * 설명: 눈송이가 좌우로 흔들리며 내림
 * 호스트가 줄 것: 2D 캔버스(화면 위), 게임 dt, 화면 크기
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-village.js drawWeather): 겨울에 켜짐. 32px 이어 붙는 눈 타일 두 겹(앞: 초당 40px, 좌우 sin 흔들림, 0.9 / 뒤: 초당 64px, 0.6)을 깔아 깊이를 냄.
 *   이 모듈은 타일 대신 크기·속도가 다른 눈송이 두 겹을 그림
 */
var FX_snow = (function () {
  var defaults = { flakes: 90, speed: 40, sway: 18, width: 800, height: 450 };
  function create(opts) {
    var o = Object.assign({}, defaults, opts), list = [], t = 0;
    for (var i = 0; i < o.flakes; i++) { var near = i % 2; list.push({ x: Math.random() * o.width, y: Math.random() * o.height, r: near ? 2 : 1, v: o.speed * (near ? 1.6 : 1), ph: Math.random() * 6.28 }); }
    return {
      trigger: function () { },
      update: function (g) { t += g; list.forEach(function (f) { f.y += f.v * g; if (f.y > o.height + 4) { f.y = -4; f.x = Math.random() * o.width; } }); },
      draw: function (ctx) {
        ctx.fillStyle = 'rgba(244,241,232,.9)';
        list.forEach(function (f) { var x = (f.x + Math.sin(t * 1.2 + f.ph) * o.sway + o.width) % o.width; ctx.fillRect(Math.round(x), Math.round(f.y), f.r, f.r); });
      }
    };
  }
  return { id: 'snow', needs: ['2D 캔버스(화면 위)', '게임 dt', '화면 크기'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_snow;

/* 사용 예
 * var snow = FX_snow.create({ width: 800, height: 450 });
 * frame: snow.update(g); snow.draw(ctx);
 */
