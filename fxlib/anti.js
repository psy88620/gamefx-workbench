/* FX_anti — 예비 동작 (anticipation)
 * 설명: 휘두르거나 뛰기 전에 반대로 젖혀 힘을 모음
 * 호스트가 줄 것: 무기 각도(또는 자세 번호)와 몸 기울기를 받아 그리는 캐릭터, 게임 dt, 타격 시점 콜백
 * 파라미터: amountPct 기본 100 (최소 50 ~ 최대 200, 단위 %)
 * 작업대 원본(scene-arena.js step, 기사 공격): 상태 wind → swing → follow → rec → idle.
 *   wind(예비): 길이 0.06 + 0.16·A 초 (A = amountPct/100). 칼 각도 -1 - 1.4·u·max(0.2, A),
 *     몸 기울기 -0.25·A·u (뒤로 젖힘)
 *   swing: 0.07초, ease-out cubic으로 각도 → 0.7. 끝에서 onHit()
 *   follow: 0.28초 (FX_follow 참고), rec: 0.25초 뒤 idle. idle에서는 각도 -1로 부드럽게 복귀
 *   phase() 값으로 자세 그림(준비·예비·스윙·팔로우 4장)을 고르면 작업대와 같음
 */
var FX_anti = (function () {
  var defaults = { amountPct: 100, swingTime: 0.07, followTime: 0.28, recoverTime: 0.25, restAngle: -1, hitAngle: 0.7 };
  function ease3(x) { return 1 - Math.pow(1 - x, 3); }

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var s = { ph: 'idle', t: 0, a: o.restAngle, lean: 0, from: 0 };
    return {
      state: s,
      trigger: function () { if (s.ph === 'idle' || s.ph === 'rec') { s.ph = 'wind'; s.t = 0; } },
      update: function (g) {
        var A = o.amountPct / 100;
        s.t += g;
        if (s.ph === 'idle') { s.a += (o.restAngle - s.a) * Math.min(1, 10 * g); s.lean *= Math.exp(-8 * g); }
        else if (s.ph === 'wind') {
          var d = 0.06 + 0.16 * A, u = Math.min(1, s.t / d);
          s.a = o.restAngle - 1.4 * u * Math.max(0.2, A); s.lean = -0.25 * A * u;
          if (u >= 1) { s.ph = 'swing'; s.t = 0; s.from = s.a; }
        } else if (s.ph === 'swing') {
          var v = Math.min(1, s.t / o.swingTime);
          s.a = s.from + (o.hitAngle - s.from) * ease3(v); s.lean = 0.2;
          if (v >= 1) { s.ph = 'follow'; s.t = 0; if (o.onHit) o.onHit(); }
        } else if (s.ph === 'follow') {
          var w = Math.min(1, s.t / o.followTime);
          s.a = o.hitAngle + 0.6 * Math.sin(w * Math.PI) * (1 - w * 0.4); s.lean = 0.2 + 0.15 * Math.sin(w * Math.PI);
          if (w >= 1) { s.ph = 'rec'; s.t = 0; }
        } else if (s.ph === 'rec' && s.t > o.recoverTime) s.ph = 'idle';
      },
      phase: function () { return s.ph; },
      angle: function () { return s.a; },
      lean: function () { return s.lean; },
      // 자세 그림 4장 쓸 때: 0 준비, 1 예비, 2 스윙, 3 팔로우
      poseIndex: function () { return s.ph === 'wind' ? 1 : s.ph === 'swing' ? 2 : s.ph === 'follow' ? 3 : 0; }
    };
  }

  return { id: 'anti', needs: ['무기 각도·몸 기울기(또는 자세 그림)', '게임 dt', '타격 콜백'], liveParam: 'amountPct', defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_anti;

/* 사용 예
 * var atk = FX_anti.create({ amountPct: 100, onHit: function () { dealDamage(); } });
 * onAttackButton: atk.trigger();
 * frame: atk.update(g); ctx.save(); ctx.translate(px, py); ctx.rotate(atk.lean() * 0.15);
 *        drawPose(atk.poseIndex()); drawSword(atk.angle()); ctx.restore();
 */
