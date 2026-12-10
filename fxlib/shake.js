/* FX_shake — 화면 흔들림 (trauma screen shake)
 * 설명: 충격량을 쌓았다가 제곱 곡선으로 흔들고 서서히 가라앉힘
 * 호스트가 줄 것: 카메라 오프셋(x, y)과 회전. 2D 캔버스라면 apply(ctx, w, h)로 바로 적용
 * 파라미터: amount 기본 45 (최소 10 ~ 최대 100, 단위 없음 — 한 번 맞을 때 trauma += amount/100)
 * 작업대 원본(scene-arena.js): trauma는 0~1, 초당 1.6씩 줄어듦. 세기 = trauma².
 *   x = noise(t,1)·30·세기, y = noise(t,7)·30·세기, 회전 = noise(t,4)·0.026·세기 (라디안)
 *   noise는 사인 두 개를 섞은 매끄러운 값(무작위보다 덜 어지러움). 치명타는 +0.2 더 쌓임.
 *   무리 전투 장면은 maxOffset 14px를 씀
 */
var FX_shake = (function () {
  var defaults = { amount: 45, decay: 1.6, maxOffset: 30, maxAngle: 0.026, critBonus: 0.2 };
  function noise(t, s) { return Math.sin(t * 31 + s) * 0.6 + Math.sin(t * 57 + s * 3) * 0.4; }

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var trauma = 0, time = 0;
    var api = {
      // add(): 기본 세기. add({ crit:true }) 또는 add(0.15)처럼 직접 양을 줄 수도 있음
      trigger: function (info) {
        var a = typeof info === 'number' ? info : o.amount / 100 + (info && info.crit ? o.critBonus : 0);
        trauma = Math.min(1, trauma + a);
      },
      update: function (dt) { time += dt; trauma = Math.max(0, trauma - o.decay * dt); },
      offset: function () {
        var amt = trauma * trauma;
        return { x: noise(time, 1) * o.maxOffset * amt, y: noise(time, 7) * o.maxOffset * amt, rot: noise(time, 4) * o.maxAngle * amt };
      },
      // 화면 가운데를 축으로 흔듦 (ctx.save() 뒤에 부르고, 다 그린 뒤 ctx.restore())
      apply: function (ctx, w, h) {
        var f = api.offset();
        ctx.translate(w / 2, h / 2); ctx.rotate(f.rot); ctx.translate(-w / 2 + f.x, -h / 2 + f.y);
      },
      trauma: function () { return trauma; }
    };
    api.add = api.trigger;
    return api;
  }

  return { id: 'shake', needs: ['카메라 오프셋·회전 (또는 2D 캔버스 ctx)'], liveParam: 'amount', defaults: defaults, create: create, noise: noise };
})();
if (typeof module !== 'undefined') module.exports = FX_shake;

/* 사용 예
 * var shake = FX_shake.create({ amount: 45 });
 * onHit(function (h) { shake.trigger({ crit: h.crit }); });
 * function frame(dt) {
 *   shake.update(dt);
 *   ctx.save(); shake.apply(ctx, 800, 450); drawWorld(); ctx.restore(); drawHud();
 * }
 */
