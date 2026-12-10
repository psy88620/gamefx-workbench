/* FX_spark — 히트 스파크 (hit sparks)
 * 설명: 닿은 점에서 빛 조각이 공격 방향으로 튐
 * 호스트가 줄 것: 2D 캔버스, 맞은 점 좌표와 공격 방향, 게임 dt
 * 파라미터: count 기본 16 (최소 4 ~ 최대 40, 단위 개)
 * 작업대 원본(scene-arena.js hit/draw): 각도 = 공격 방향 ± 0.8 rad(부채꼴 1.6), 속도 400~1000,
 *   수명 0.2~0.32초, 매 프레임 속도 ×0.9(60fps 기준). 선 굵기 4→0, 길이 = 속도×0.025 (속도 방향 꼬리).
 *   첫 0.12초는 맞은 점에 가로로 긴 마름모 섬광(반지름 30→0)
 */
var FX_spark = (function () {
  var defaults = { count: 16, spread: 1.6, speedMin: 400, speedMax: 1000, lifeMin: 0.2, lifeMax: 0.32, color: '#fff6c2', flash: true };
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var P = [], hit = null;
    return {
      particles: P,
      // dir: 공격 방향 각도(라디안, 기본 0 = 오른쪽)
      trigger: function (x, y, dir, count) {
        x = x || 0; y = y || 0; dir = dir || 0;
        var n = count == null ? o.count : count;
        for (var i = 0; i < n; i++) {
          var a = dir + (Math.random() - 0.5) * o.spread, sp = rnd(o.speedMin, o.speedMax);
          P.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rnd(o.lifeMin, o.lifeMax), t: 0 });
        }
        hit = { x: x, y: y, t: 0 };
      },
      update: function (g) {
        var k = Math.pow(0.9, g * 60);
        for (var i = P.length - 1; i >= 0; i--) {
          var p = P[i]; p.t += g;
          if (p.t >= p.life) { P.splice(i, 1); continue; }
          p.x += p.vx * g; p.y += p.vy * g; p.vx *= k; p.vy *= k;
        }
        if (hit) { hit.t += g; if (hit.t > 0.12) hit = null; }
      },
      draw: function (ctx) {
        ctx.strokeStyle = o.color; ctx.lineCap = 'round';
        P.forEach(function (p) {
          var u = 1 - p.t / p.life; ctx.lineWidth = 4 * u;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.025, p.y - p.vy * 0.025); ctx.stroke();
        });
        if (o.flash && hit) {
          var s = 30 * (1 - hit.t / 0.12); ctx.fillStyle = '#fff'; ctx.beginPath();
          ctx.moveTo(hit.x - s, hit.y); ctx.lineTo(hit.x, hit.y - s * 0.3); ctx.lineTo(hit.x + s, hit.y); ctx.lineTo(hit.x, hit.y + s * 0.3); ctx.fill();
        }
      }
    };
  }

  return { id: 'spark', needs: ['2D 캔버스', '맞은 점·공격 방향', '게임 dt'], liveParam: 'count', defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_spark;

/* 사용 예
 * var sparks = FX_spark.create({ count: 16 });
 * onHit(function (h) { sparks.trigger(h.x, h.y, Math.atan2(h.dirY, h.dirX)); });
 * frame: sparks.update(g); sparks.draw(ctx);
 */
