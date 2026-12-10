/* FX_recoil — 반동 (recoil)
 * 설명: 때린 쪽도 반대로 조금 밀려 힘이 오간 느낌
 * 호스트가 줄 것: 공격자 그리기 x 오프셋, 게임 dt
 * 파라미터: distance 기본 12 (최소 4 ~ 최대 40, 단위 px — 초속 = distance×12)
 * 작업대 원본(scene-arena.js): 맞힐 때 rv = -distance×12.
 *   rx += rv·g, rv *= exp(-12·g), 그리고 rx를 0으로 당김(6/s). 넉백보다 짧고 작게 튐
 */
var FX_recoil = (function () {
  var defaults = { distance: 12, damping: 12, spring: 6 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var rx = 0, rv = 0;
    return {
      // dir: 공격 방향(+1 오른쪽). 반동은 그 반대
      trigger: function (dir) { rv = -(dir == null ? 1 : dir) * o.distance * 12; },
      update: function (g) {
        rx += rv * g; rv *= Math.exp(-o.damping * g); rx += (0 - rx) * Math.min(1, o.spring * g);
      },
      offset: function () { return rx; }
    };
  }

  return { id: 'recoil', needs: ['공격자 그리기 x 오프셋', '게임 dt'], liveParam: 'distance', defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_recoil;

/* 사용 예
 * var rc = FX_recoil.create({ distance: 12 });
 * onHit(function () { rc.trigger(player.facing); });
 * frame: rc.update(g); drawPlayer(player.x + rc.offset(), player.y);
 */
