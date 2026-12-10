/* FX_follow — 팔로우 스루 (follow-through)
 * 설명: 동작이 끝난 뒤에도 한 박자 더 넘어갔다 돌아옴
 * 호스트가 줄 것: 무기 각도·몸 기울기를 받아 그리는 캐릭터, 게임 dt
 * 파라미터: amountPct 기본 100 (최소 50 ~ 최대 200, 단위 %)
 * 작업대 원본(scene-arena.js, follow 단계): 타격 직후 0.28초 동안
 *   각도 = 끝각 + 0.6·F·sin(π·u)·(1 - 0.4·u),  기울기 = 0.2 + 0.15·F·sin(π·u)   (F = amountPct/100)
 *   즉 끝각을 넘어갔다가 돌아오는 반원 곡선. u > 0.5 이후에는 선입력된 다음 공격으로 넘어갈 수 있음
 */
var FX_follow = (function () {
  var defaults = { amountPct: 100, duration: 0.28, overshoot: 0.6, leanBase: 0.2, leanExtra: 0.15 };

  // 순수 함수: u(0~1)에서의 넘어감 양
  function curve(u, amount) { return amount * Math.sin(u * Math.PI) * (1 - u * 0.4); }

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var t = -1, endAngle = 0.7;
    return {
      // 스윙이 끝난 순간 부름. endAngle: 스윙이 멈춘 각도
      trigger: function (angle) { t = 0; endAngle = angle == null ? 0.7 : angle; },
      update: function (g) { if (t >= 0) { t += g; if (t >= o.duration) t = -1; } },
      active: function () { return t >= 0; },
      progress: function () { return t < 0 ? 1 : t / o.duration; },
      angle: function () {
        if (t < 0) return endAngle;
        var F = o.amountPct / 100; return endAngle + o.overshoot * curve(t / o.duration, F);
      },
      lean: function () {
        if (t < 0) return 0;
        var F = o.amountPct / 100; return o.leanBase + o.leanExtra * F * Math.sin(t / o.duration * Math.PI);
      }
    };
  }

  return { id: 'follow', needs: ['무기 각도·몸 기울기', '게임 dt'], liveParam: 'amountPct', defaults: defaults, create: create, curve: curve };
})();
if (typeof module !== 'undefined') module.exports = FX_follow;

/* 사용 예
 * var ft = FX_follow.create({ amountPct: 100 });
 * onSwingEnd: ft.trigger(sword.angle);
 * frame: ft.update(g); if (ft.active()) { sword.angle = ft.angle(); body.lean = ft.lean(); }
 */
