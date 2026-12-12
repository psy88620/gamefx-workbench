/* FX_rain — 비 (rain)
 * 설명: 빗줄기와 바닥 물보라
 * 호스트가 줄 것: 2D 캔버스(화면 위), 게임 dt, 화면 크기
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-village.js drawWeather): 여름에 켜짐. 32px 이어 붙는 비 타일(4프레임, 초당 12장)을 (-40t, 260t)만큼 흘려 화면 전체에 0.8 투명도로 깔고,
 *   초당 30개 물보라(16px 4프레임, 0.25초)를 아무 데나. 이 모듈은 타일 대신 빗줄기 선을 그림
 */
var FX_rain = (function () {
  var defaults = { drops: 120, speed: 520, slant: -0.15, splashPerSec: 30, width: 800, height: 450 };
  function create(opts) {
    var o = Object.assign({}, defaults, opts), drops = [], splash = [], acc = 0;
    for (var i = 0; i < o.drops; i++) drops.push({ x: Math.random() * o.width, y: Math.random() * o.height, l: 8 + Math.random() * 10 });
    return {
      trigger: function () { },
      update: function (g) {
        drops.forEach(function (d) { d.y += o.speed * g; d.x += o.speed * o.slant * g; if (d.y > o.height) { d.y -= o.height + 20; d.x = Math.random() * o.width; } if (d.x < 0) d.x += o.width; });
        for (acc += g * o.splashPerSec; acc >= 1; acc--) splash.push({ x: Math.random() * o.width, y: 40 + Math.random() * (o.height - 40), t: 0 });
        for (var i = splash.length - 1; i >= 0; i--) if ((splash[i].t += g) > 0.25) splash.splice(i, 1);
      },
      draw: function (ctx) {
        ctx.strokeStyle = 'rgba(170,210,255,.55)'; ctx.lineWidth = 1; ctx.beginPath();
        drops.forEach(function (d) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + d.l * o.slant, d.y + d.l); }); ctx.stroke();
        splash.forEach(function (s) { var u = s.t / 0.25; ctx.strokeStyle = 'rgba(190,225,255,' + (1 - u) + ')'; ctx.beginPath(); ctx.ellipse(s.x, s.y, 2 + 6 * u, 1 + 2 * u, 0, 0, Math.PI * 2); ctx.stroke(); });
      }
    };
  }
  return { id: 'rain', needs: ['2D 캔버스(화면 위)', '게임 dt', '화면 크기'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_rain;

/* 사용 예
 * var rain = FX_rain.create({ width: 800, height: 450 });
 * frame: rain.update(g); ...장면 그리기...; rain.draw(ctx);
 */
