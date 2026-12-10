/* FX_knock — 넉백 (knockback)
 * 설명: 맞은 쪽이 공격 방향으로 확 밀렸다 마찰로 멈춤
 * 호스트가 줄 것: 피격자 위치 오프셋(제자리 기준 x). 게임 dt(히트스톱 중엔 0)
 * 파라미터: distance 기본 46 (최소 10 ~ 최대 120, 단위 px — 실제 초속은 distance×14)
 * 작업대 원본(scene-arena.js): 맞으면 v = 46×14 (치명타 ×1.4).
 *   매 프레임 x += v·g, v *= exp(-14·g). 속도가 20 아래로 떨어지면 x를 제자리(0)로 되돌림(3/s)
 *   총 밀림 ≈ v/14 = distance px (60fps 프레임 적분이라 실제로는 약 1.12배, 46 → 약 52px)
 */
var FX_knock = (function () {
  var defaults = { distance: 46, friction: 14, critMul: 1.4, returnHome: true, returnRate: 3 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var s = { x: 0, v: 0 };
    return {
      state: s,
      // dir: +1 오른쪽, -1 왼쪽
      trigger: function (info) {
        info = info || {};
        var dir = info.dir == null ? 1 : info.dir;
        s.v = dir * o.distance * o.friction * (info.crit ? o.critMul : 1);
      },
      push: function (velocity) { s.v = velocity; },
      update: function (g) {
        s.x += s.v * g; s.v *= Math.exp(-o.friction * g);
        if (o.returnHome && Math.abs(s.v) < 20) s.x += (0 - s.x) * Math.min(1, o.returnRate * g);
      },
      offset: function () { return s.x; }
    };
  }

  return { id: 'knock', needs: ['피격자 위치 오프셋', '게임 dt'], liveParam: 'distance', defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_knock;

/* 사용 예
 * var kb = FX_knock.create({ distance: 46 });
 * onHit(function (h) { kb.trigger({ dir: Math.sign(enemy.x - player.x), crit: h.crit }); });
 * frame: kb.update(g); drawEnemy(enemy.homeX + kb.offset(), enemy.y);
 * (이동하는 게임이면 returnHome:false로 두고 offset 대신 kb.state.v를 적 속도에 더하세요)
 */
