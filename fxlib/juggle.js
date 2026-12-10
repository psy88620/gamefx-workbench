/* FX_juggle — 띄우기 (launch & juggle)
 * 설명: 올려 치면 공중에 떠서 추가타 동안 낙하가 느려짐
 * 호스트가 줄 것: 피격자 높이 오프셋(ay, 위가 음수), 타격 이벤트와 연타 수, 착지 때 쓸 먼지·납작(콜백), 게임 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-arena.js): 땅에 있을 때 연타 5의 배수 타격이면 띄우기: 위로 초속 620.
 *   공중에서 맞으면 위 속도를 최소 240으로 다시 올려 줌(체공 연장).
 *   중력 1400 × 0.45 (띄우기 켠 상태의 '느린 낙하'). 땅(ay ≥ 0)에 닿으면 멈추고 먼지 6개, sx = 1.25 착지 납작
 */
var FX_juggle = (function () {
  var defaults = { launchSpeed: 620, rehitSpeed: 240, gravity: 1400, floatMul: 0.45, launchEvery: 5 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var ay = 0, avy = 0;
    return {
      // 맞을 때 부름. combo: 지금 연타 수. force: 무조건 띄우기(올려 치기 기술). 띄웠으면 'launch', 체공 연장이면 'keep'
      trigger: function (combo, force) {
        if (ay < 0) { avy = Math.min(avy, -o.rehitSpeed); return 'keep'; }
        if (force || (combo && combo % o.launchEvery === 0)) { avy = -o.launchSpeed; return 'launch'; }
        return null;
      },
      update: function (g) {
        if (ay < 0 || avy < 0) {
          avy += o.gravity * o.floatMul * g; ay += avy * g;
          if (ay >= 0) { ay = 0; avy = 0; if (o.onLand) o.onLand(); }
        }
      },
      height: function () { return ay; },
      airborne: function () { return ay < 0 || avy < 0; }
    };
  }

  return { id: 'juggle', needs: ['피격자 높이 오프셋', '타격 이벤트·연타 수', '착지 콜백', '게임 dt'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_juggle;

/* 사용 예
 * var jg = FX_juggle.create({ onLand: function () { sq.land(); dust(enemy.x, groundY, 6); } });
 * onHit: if (jg.trigger(combo.count()) === 'launch') showText('띄우기');
 * frame: jg.update(g); drawEnemy(enemy.x, groundY + jg.height());
 */
