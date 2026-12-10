/* FX_hitjit — 정지 중 떨림 (hitstop shake)
 * 설명: 히트스톱 동안 맞은 쪽만 좌우로 덜덜 떨림
 * 호스트가 줄 것: 지금 히트스톱 중인지(true/false), 캐릭터 그리기 x 오프셋
 * 파라미터: amplitudePx 기본 6 (최소 2 ~ 최대 14, 단위 px)
 * 작업대 원본(scene-arena.js drawDummy/drawKnight): 매 프레임 무작위.
 *   피격자는 ±amplitude, 공격자는 그 1/3 (±amplitude/3) 만큼만 떨림
 */
var FX_hitjit = (function () {
  var defaults = { amplitudePx: 6, attackerRatio: 1 / 3 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    return {
      // 그릴 때마다 부름. role: 'victim' | 'attacker'
      offset: function (frozen, role) {
        if (!frozen) return 0;
        var r = (Math.random() - 0.5) * 2 * o.amplitudePx;
        return role === 'attacker' ? r * o.attackerRatio : r;
      },
      update: function () { }
    };
  }

  return { id: 'hitjit', needs: ['히트스톱 상태', '캐릭터 그리기 x 오프셋'], liveParam: 'amplitudePx', defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_hitjit;

/* 사용 예 (FX_hitstop과 함께)
 * var jit = FX_hitjit.create({ amplitudePx: 6 });
 * drawEnemy(enemy.x + jit.offset(stop.isFrozen(), 'victim'), enemy.y);
 * drawPlayer(player.x + jit.offset(stop.isFrozen(), 'attacker'), player.y);
 */
