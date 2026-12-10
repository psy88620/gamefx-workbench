/* FX_trail — 잔상 (afterimage trail)
 * 설명: 빠르게 움직인 자리에 반투명 그림자가 남음
 * 호스트가 줄 것: 그릴 상태(위치·각도·자세 등 아무 값)와 그 상태를 그리는 함수(drawFn), 게임 dt
 * 파라미터: count 기본 6 (최소 2 ~ 최대 12, 단위 장)
 * 작업대 원본(scene-arena.js): 빠른 동작(스윙) 동안 매 프레임 상태를 하나씩 쌓고 최대 count장만 둠.
 *   동작이 끝나면 0.08초 뒤부터 프레임마다 하나씩 지움. 오래된 것일수록 옅게:
 *   투명도 = 0.12 + 0.35·i/장수. (자세 그림 버전은 앞 자세를 흰 실루엣 0.14·0.26으로 겹침)
 */
var FX_trail = (function () {
  var defaults = { count: 6, minAlpha: 0.12, alphaRange: 0.35, holdAfter: 0.08 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var ghosts = [], idle = 0;
    return {
      ghosts: ghosts,
      // 빠르게 움직이는 프레임마다 부름
      trigger: function (state) {
        ghosts.push(state === undefined ? {} : state); idle = 0;
        while (ghosts.length > o.count) ghosts.shift();
      },
      // moving=false인 프레임이면 잠깐 뒤 하나씩 지움
      update: function (g, moving) {
        if (moving || g <= 0) return;
        idle += g; if (idle > o.holdAfter) ghosts.shift();
      },
      // drawFn(ctx, state, alpha)
      draw: function (ctx, drawFn) {
        if (!drawFn) return;
        var a0 = ctx.globalAlpha;
        ghosts.forEach(function (s, i) { ctx.globalAlpha = a0 * (o.minAlpha + o.alphaRange * i / ghosts.length); drawFn(ctx, s, ctx.globalAlpha); });
        ctx.globalAlpha = a0;
      }
    };
  }

  return { id: 'trail', needs: ['캐릭터(또는 무기)를 그리는 함수', '게임 dt'], liveParam: 'count', defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_trail;

/* 사용 예 (검 궤적)
 * var tr = FX_trail.create({ count: 6 });
 * frame: if (swinging) tr.trigger({ angle: sword.angle }); tr.update(g, swinging);
 *        tr.draw(ctx, function (c, s) { drawSword(c, hand.x, hand.y, s.angle, '#9fb0ff'); });
 */
