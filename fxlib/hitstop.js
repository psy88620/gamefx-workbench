/* FX_hitstop — 히트스톱 (hit stop)
 * 설명: 닿는 순간 공격자·피격자를 몇 프레임 멈춰 충격을 읽히게 함
 * 호스트가 줄 것: 게임 시간 배율. 매 프레임 실제 dt를 넣고 돌려받은 값(게임 dt)으로 게임을 진행
 * 파라미터: durationMs 기본 90 (최소 20 ~ 최대 300, 단위 ms)
 * 작업대 원본(scene-arena.js hit/step): 치명타는 2배, 처치 타격은 1.5배.
 *   멈춘 동안에도 실제 시간으로 줄어들며, 멈춘 동안 게임 dt는 0
 */
var FX_hitstop = (function () {
  var defaults = { durationMs: 90, critMul: 2, killMul: 1.5 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var freeze = 0;
    return {
      // info: { crit, kill } — 새 타격은 남은 정지를 덮어씀(작업대와 같음)
      trigger: function (info) {
        info = info || {};
        freeze = o.durationMs / 1000 * (info.crit ? o.critMul : 1) * (info.kill ? o.killMul : 1);
      },
      // 다른 효과(벽꽝 등)가 "최소 이만큼" 멈추게 할 때
      atLeast: function (sec) { freeze = Math.max(freeze, sec); },
      // 실제 dt → 게임 dt (멈춘 동안 0)
      update: function (dt) {
        if (freeze > 0) { freeze -= dt; return 0; }
        return dt;
      },
      isFrozen: function () { return freeze > 0; },
      remaining: function () { return Math.max(0, freeze); }
    };
  }

  return { id: 'hitstop', needs: ['게임 시간 배율(game dt)'], liveParam: 'durationMs', defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_hitstop;

/* 사용 예
 * var stop = FX_hitstop.create({ durationMs: 90 });
 * onHit(function (hit) { stop.trigger({ crit: hit.crit, kill: hit.kill }); });
 * function frame(dt) { var g = stop.update(dt); world.update(g); }
 */
