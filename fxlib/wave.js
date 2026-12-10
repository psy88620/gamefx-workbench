/* FX_wave — 충격파 링 (shockwave ring)
 * 설명: 닿은 점에서 원이 퍼지며 옅어짐
 * 호스트가 줄 것: 2D 캔버스, 맞은 점 좌표, 게임 dt
 * 파라미터: radius 기본 150 (최소 60 ~ 최대 300, 단위 px — 다 퍼졌을 때 반지름)
 * 작업대 원본(scene-arena.js): 수명 0.35초, 반지름 R = max·(1-(1-u)³) (ease-out cubic),
 *   선 굵기 10·(1-u)+1, 투명도 1-u. 치명타는 반지름 ×1.3. 색은 'r,g,b' 문자열
 */
var FX_wave = (function () {
  var defaults = { radius: 150, life: 0.35, critMul: 1.3, color: '255,255,255' };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var rings = [];
    return {
      rings: rings,
      trigger: function (x, y, info) {
        info = info || {};
        rings.push({ x: x || 0, y: y || 0, max: (info.radius || o.radius) * (info.crit ? o.critMul : 1), t: 0, c: info.color || o.color });
      },
      update: function (g) {
        for (var i = rings.length - 1; i >= 0; i--) if ((rings[i].t += g) >= o.life) rings.splice(i, 1);
      },
      draw: function (ctx) {
        rings.forEach(function (r) {
          var u = r.t / o.life, R = r.max * (1 - Math.pow(1 - u, 3));
          ctx.strokeStyle = 'rgba(' + r.c + ',' + (1 - u) + ')'; ctx.lineWidth = 10 * (1 - u) + 1;
          ctx.beginPath(); ctx.arc(r.x, r.y, R, 0, Math.PI * 2); ctx.stroke();
        });
      }
    };
  }

  return { id: 'wave', needs: ['2D 캔버스', '맞은 점', '게임 dt'], liveParam: 'radius', defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_wave;

/* 사용 예
 * var wave = FX_wave.create({ radius: 150 });
 * onHit(function (h) { wave.trigger(h.x, h.y, { crit: h.crit }); });
 * frame: wave.update(g); wave.draw(ctx);
 */
