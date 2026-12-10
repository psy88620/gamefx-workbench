/* FX_slowmo — 슬로모션 (slow motion)
 * 설명: 결정적인 한 방에서 잠깐 느려졌다 복귀
 * 호스트가 줄 것: 게임 시간 배율. 실제 dt를 넣고 돌려받은 값으로 게임 진행
 * 파라미터: speedPct 기본 35 (최소 20 ~ 최대 60, 단위 % — 느려진 동안의 속도)
 * 작업대 원본(scene-arena.js): 치명타·처치 타격 때만 0.3초 동안 속도 35%.
 *   남은 시간은 실제 시간으로 줄어듦. 히트스톱이 있으면 히트스톱이 먼저(정지가 끝난 뒤 느려짐)
 */
var FX_slowmo = (function () {
  var defaults = { speedPct: 35, duration: 0.3 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var t = 0, s = 1;
    return {
      trigger: function (duration, speedPct) {
        t = duration == null ? o.duration : duration; s = (speedPct == null ? o.speedPct : speedPct) / 100;
      },
      // 실제 dt → 게임 dt
      update: function (dt) {
        if (t > 0) { t -= dt; return dt * s; }
        return dt;
      },
      scale: function () { return t > 0 ? s : 1; },
      cancel: function () { t = 0; }
    };
  }

  return { id: 'slowmo', needs: ['게임 시간 배율(game dt)'], liveParam: 'speedPct', defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_slowmo;

/* 사용 예 (히트스톱과 함께: 정지 중이면 슬로가 줄지 않게)
 * var slow = FX_slowmo.create({ speedPct: 35 });
 * onHit(function (h) { if (h.crit || h.kill) slow.trigger(); });
 * function frame(dt) { var g = stop.isFrozen() ? stop.update(dt) : slow.update(dt); world.update(g); }
 */
