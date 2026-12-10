/* FX_kick — 카메라 킥 (directional camera kick)
 * 설명: 공격 방향으로 화면을 한 번 툭 밀었다 0.1초 안에 복귀
 * 호스트가 줄 것: 카메라 오프셋(x, y)
 * 파라미터: distancePx 기본 16 (최소 4 ~ 최대 40, 단위 px)
 * 작업대 원본(scene-arena.js): 맞을 때 kickX += 16, 매 프레임 kickX *= exp(-28·dt)
 *   (지수 감쇠라 약 0.1초면 거의 0). 흔들림과 달리 무작위 없이 한 방향
 */
var FX_kick = (function () {
  var defaults = { distancePx: 16, decay: 28 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var x = 0, y = 0;
    return {
      // dirX, dirY: 공격 방향(기본 오른쪽). 길이는 정규화함
      trigger: function (dirX, dirY) {
        if (dirX == null) { dirX = 1; dirY = 0; }
        var l = Math.hypot(dirX, dirY || 0) || 1;
        x += dirX / l * o.distancePx; y += (dirY || 0) / l * o.distancePx;
      },
      update: function (dt) { var k = Math.exp(-o.decay * dt); x *= k; y *= k; },
      offset: function () { return { x: x, y: y }; },
      apply: function (ctx) { ctx.translate(x, y); }
    };
  }

  return { id: 'kick', needs: ['카메라 오프셋'], liveParam: 'distancePx', defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_kick;

/* 사용 예
 * var kick = FX_kick.create({ distancePx: 16 });
 * onHit(function (h) { kick.trigger(h.dirX, h.dirY); });
 * frame: kick.update(dt); ctx.save(); kick.apply(ctx); drawWorld(); ctx.restore();
 */
