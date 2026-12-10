/* FX_magnet — 자석 흡수 (pickup magnet)
 * 설명: 반경 안 아이템이 점점 빨라지며 빨려 옴
 * 호스트가 줄 것: 아이템 배열({x, y, vx, vy, t, st}), 끌어당길 대상 위치(플레이어), 게임 dt
 * 파라미터: radius 기본 320 (최소 100 ~ 최대 600, 단위 px)
 * 작업대 원본(scene-arena.js 코인): 생긴 지 0.45초가 지난 아이템이 반경 안이면 st='mag'.
 *   대상 쪽으로 가속 2600 px/s², 매 프레임 속도 ×0.94(60fps 기준) → 멀리선 느리고 가까울수록 빨라짐.
 *   반경을 벗어나면 다시 'air'(물리로 떨어짐). 24px 안에 오면 주움(onPickup).
 *   (무리 전투의 경험치 보석은 반경 radius×0.5, 가속 1800, 16px에서 주움)
 */
var FX_magnet = (function () {
  var defaults = { radius: 320, accel: 2600, damping: 0.94, delay: 0.45, pickupDist: 24 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    return {
      // items: 아이템 배열(직접 수정함), tx, ty: 대상 위치
      update: function (g, items, tx, ty) {
        if (!items) return;
        var k = Math.pow(o.damping, g * 60);
        for (var i = items.length - 1; i >= 0; i--) {
          var c = items[i]; if (c.t == null) c.t = 0; if (c.vx == null) { c.vx = 0; c.vy = 0; }
          var dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy) || 1e-6;
          if (c.st === 'mag' && d >= o.radius) c.st = 'air';
          if (c.t > o.delay && d < o.radius) {
            c.st = 'mag';
            c.vx += dx / d * o.accel * g; c.vy += dy / d * o.accel * g; c.vx *= k; c.vy *= k;
            c.x += c.vx * g; c.y += c.vy * g;
          }
          if (c.st === 'mag' && Math.hypot(tx - c.x, ty - c.y) < o.pickupDist) {
            c.st = 'done'; items.splice(i, 1); if (o.onPickup) o.onPickup(c);
          }
        }
      },
      trigger: function () { }
    };
  }

  return { id: 'magnet', needs: ['아이템 목록(위치·속도)', '대상(플레이어) 위치', '게임 dt'], liveParam: 'radius', defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_magnet;

/* 사용 예 (FX_coinburst와 함께: 코인 물리 다음에 자석)
 * var mag = FX_magnet.create({ radius: 320, onPickup: function (c) { hudFly.trigger(c.x, c.y); } });
 * frame: coins.update(g); mag.update(g, coins.coins, player.x, player.y - 40); coins.draw(ctx);
 */
