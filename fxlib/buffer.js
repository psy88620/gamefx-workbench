/* FX_buffer — 점프 선입력 (jump buffer)
 * 설명: 착지 직전에 누른 점프도 착지하자마자 나감
 * 호스트가 줄 것: 점프 입력, 땅에 닿았는지, 게임 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-runner.js step): 누른 입력을 0.13초 기억했다가 그 안에 땅에 닿으면 바로 점프. 끄면 누른 그 프레임(약 0.017초)만
 */
var FX_buffer = (function () {
  var defaults = { window: 0.13 };
  function create(opts) {
    var o = Object.assign({}, defaults, opts), since = Infinity;
    return {
      trigger: function () { since = 0; },   // 점프 버튼을 누른 순간
      // 매 프레임: 지금 점프해야 하면 true(입력을 씀)
      update: function (g, onGround) { since += g; if (onGround && since <= o.window) { since = Infinity; return true; } return false; },
      pending: function () { return since <= o.window; }
    };
  }
  return { id: 'buffer', needs: ['점프 입력', '땅에 닿았는지', '게임 dt'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_buffer;

/* 사용 예
 * var bf = FX_buffer.create();
 * onJumpDown: bf.trigger();
 * frame: if (bf.update(g, player.onGround)) player.vy = -JUMP;
 */
