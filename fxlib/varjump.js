/* FX_varjump — 가변 점프 (variable jump height)
 * 설명: 짧게 누르면 낮게, 길게 누르면 높게
 * 호스트가 줄 것: 점프 버튼이 눌려 있는지, 세로 속도, 게임 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-runner.js step): 버튼을 떼는 순간(누른 시간이 지나면) 올라가던 속도를 반으로. 한 점프에 한 번만.
 *   작업대는 짧은 땅 다음은 0.15초, 보통은 0.3초 누름(점프 속도 760, 중력 1900)
 */
var FX_varjump = (function () {
  var defaults = { cut: 0.5 };
  function create(opts) {
    var o = Object.assign({}, defaults, opts), done = true;
    return {
      trigger: function () { done = false; },   // 점프 시작
      // 매 프레임: 새 세로 속도를 돌려줌(위가 음수)
      update: function (g, held, vy) { vy = vy || 0; if (!done && !held && vy < 0) { done = true; return vy * o.cut; } if (vy >= 0) done = true; return vy; }
    };
  }
  return { id: 'varjump', needs: ['점프 버튼이 눌려 있는지', '세로 속도', '게임 dt'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_varjump;

/* 사용 예
 * var vj = FX_varjump.create();
 * onJump: player.vy = -JUMP; vj.trigger();
 * frame: player.vy = vj.update(g, input.jumpHeld, player.vy);
 */
