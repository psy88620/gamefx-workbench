/* FX_aimassist — 조준 보정 (aim assist / magnetism)
 * 설명: 근접 공격·사격 방향을 가까운 적 쪽으로 살짝 끌어 줌
 * 호스트가 줄 것: 쏘는 위치, 적 목록({x, y, vx, vy}), 탄 속도
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-horde.js): 380px 안의 가장 가까운 적을 고르고,
 *   보정 켬: 탄이 닿는 시간 tt = 거리/탄속(640)만큼 적이 움직일 곳(x + vx·tt, y + vy·tt)을 겨눔(리드 조준)
 *   보정 끔: 적 현재 위치를 겨누되 ±0.38 rad 무작위로 빗나감(사람 손 흉내)
 * 추가: 입력 방향이 있는 게임을 위해 magnetize(입력각, ...) — 입력각에서 cone 안의 적에게만
 *   strength 비율만큼 끌어 줌(작업대에는 없는 일반화. 기본 cone 0.5 rad, strength 0.5)
 */
var FX_aimassist = (function () {
  var defaults = { range: 380, bulletSpeed: 640, spread: 0.38, cone: 0.5, strength: 0.5, enabled: true };

  function nearest(x, y, enemies, range) {
    var best = null, bd = range;
    (enemies || []).forEach(function (e) { var d = Math.hypot(e.x - x, e.y - y); if (d < bd) { bd = d; best = e; } });
    return best ? { target: best, dist: bd } : null;
  }
  // 리드 조준 각도
  function leadAngle(x, y, e, speed) {
    var d = Math.hypot(e.x - x, e.y - y), tt = d / speed;
    return Math.atan2(e.y + (e.vy || 0) * tt - y, e.x + (e.vx || 0) * tt - x);
  }

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    return {
      // 자동 사격 방향(라디안). 대상이 없으면 null
      aim: function (x, y, enemies) {
        var n = nearest(x, y, enemies, o.range); if (!n) return null;
        if (o.enabled) return leadAngle(x, y, n.target, o.bulletSpeed);
        return Math.atan2(n.target.y - y, n.target.x - x) + (Math.random() * 2 - 1) * o.spread;
      },
      // 플레이어 입력각을 cone 안의 적 쪽으로 조금 끌어 줌
      magnetize: function (inputAngle, x, y, enemies) {
        var best = null, bdiff = o.cone;
        (enemies || []).forEach(function (e) {
          if (Math.hypot(e.x - x, e.y - y) > o.range) return;
          var a = leadAngle(x, y, e, o.bulletSpeed), diff = Math.atan2(Math.sin(a - inputAngle), Math.cos(a - inputAngle));
          if (Math.abs(diff) < Math.abs(bdiff)) { bdiff = diff; best = e; }
        });
        return best ? inputAngle + bdiff * o.strength : inputAngle;
      },
      update: function () { }
    };
  }

  return { id: 'aimassist', needs: ['쏘는 위치', '적 목록(위치·속도)', '탄 속도'], liveParam: null, defaults: defaults, create: create, nearest: nearest, leadAngle: leadAngle };
})();
if (typeof module !== 'undefined') module.exports = FX_aimassist;

/* 사용 예
 * var aa = FX_aimassist.create({ bulletSpeed: 640 });
 * onAutoFire: var a = aa.aim(player.x, player.y, enemies); if (a != null) fire(Math.cos(a) * 640, Math.sin(a) * 640);
 * 패드 조준: var a = aa.magnetize(Math.atan2(sy, sx), player.x, player.y, enemies);
 */
