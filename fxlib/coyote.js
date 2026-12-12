/* FX_coyote — 코요테 타임 (coyote time)
 * 설명: 발판 끝을 지나도 잠깐은 점프가 됨
 * 호스트가 줄 것: 땅에 닿았는지(매 프레임), 점프 함수, 게임 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-runner.js step): 걸어서 땅을 벗어난 뒤(점프로 뜬 게 아니면) 0.1초 동안은 점프 입력을 받음. 끄면 땅 위에서만.
 *   달리기 장면은 4번에 1번 가장자리를 14px 지나서 누름 → 끄면 구덩이에 빠짐
 */
var FX_coyote = (function () {
  var defaults = { window: 0.1 };
  function create(opts) {
    var o = Object.assign({}, defaults, opts), air = 0, grounded = true, jumped = false;
    return {
      // 매 프레임: 땅에 닿았는지 알려 줌
      update: function (g, onGround) { if (onGround === undefined) onGround = grounded; if (onGround) { grounded = true; jumped = false; air = 0; } else { if (grounded) air = 0; grounded = false; air += g; } },
      canJump: function () { return grounded || (!jumped && air <= o.window); },
      // 점프했을 때 부름(공중 점프로 다시 코요테가 생기지 않게)
      trigger: function () { jumped = true; grounded = false; },
      air: function () { return air; }
    };
  }
  return { id: 'coyote', needs: ['땅에 닿았는지(매 프레임)', '점프 함수', '게임 dt'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_coyote;

/* 사용 예
 * var cy = FX_coyote.create();
 * frame: cy.update(g, player.onGround); if (jumpPressed && cy.canJump()) { player.vy = -JUMP; cy.trigger(); }
 */
