/* FX_flyhud — HUD로 날아가기 (fly to HUD)
 * 설명: 주운 것이 화면 구석 카운터로 날아가 꽂힘
 * 호스트가 줄 것: 주운 위치(화면 좌표), HUD 카운터 위치, 2D 캔버스(또는 아이콘 그리기 함수), 실제 dt
 * 파라미터: durationMs 기본 550 (최소 300 ~ 최대 1000, 단위 ms)
 * 작업대 원본(scene-arena.js): 비행 시간 = duration × 0.85~1.15 (조금씩 달라 줄지어 도착).
 *   위치 = 시작 + (목표-시작)·smoothstep(u), y는 sin(π·u)·80 만큼 위로 휘어 날아감, 크기 1 → 0.7.
 *   도착하면 카운터 +1 과 pop(=1, exp(-9·dt)로 줄어듦) → 숫자가 1+0.4·pop 배로 튐
 */
var FX_flyhud = (function () {
  var defaults = { durationMs: 550, targetX: 750, targetY: 40, arc: 80 };
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var flies = [], count = 0, pop = 0;
    return {
      trigger: function (x, y) { flies.push({ x: x || 0, y: y || 0, t: 0, dur: o.durationMs / 1000 * rnd(0.85, 1.15) }); },
      update: function (dt) {
        pop *= Math.exp(-9 * dt);
        for (var i = flies.length - 1; i >= 0; i--) {
          var f = flies[i]; f.t += dt;
          if (f.t >= f.dur) { flies.splice(i, 1); count++; pop = 1; if (o.onArrive) o.onArrive(count); }
        }
      },
      count: function () { return count; },
      pop: function () { return pop; },   // 카운터 숫자 배율: 1 + 0.4·pop
      draw: function (ctx) {
        flies.forEach(function (f) {
          var u = f.t / f.dur, e = u * u * (3 - 2 * u);
          var x = f.x + (o.targetX - f.x) * e, y = f.y + (o.targetY - f.y) * e - Math.sin(u * Math.PI) * o.arc, s = 1 - 0.3 * u;
          if (o.drawIcon) { o.drawIcon(ctx, x, y, s); return; }
          ctx.fillStyle = '#ffe14d'; ctx.beginPath(); ctx.arc(x, y, 7 * s, 0, Math.PI * 2); ctx.fill();
        });
      }
    };
  }

  return { id: 'flyhud', needs: ['HUD 카운터 위치', '2D 캔버스(또는 아이콘 그리기 함수)'], liveParam: 'durationMs', defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_flyhud;

/* 사용 예
 * var fly = FX_flyhud.create({ targetX: 750, targetY: 40, onArrive: function () { playCoinSound(); } });
 * onPickup(coin): fly.trigger(coin.screenX, coin.screenY);
 * frame: fly.update(dt); fly.draw(ctx); drawText(fly.count(), 732, 50, 28 * (1 + fly.pop() * 0.4));
 */
