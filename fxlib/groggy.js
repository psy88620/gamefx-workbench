/* FX_groggy — 그로기 게이지 (stagger / poise meter)
 * 설명: 체력과 별개로 버티는 힘 게이지. 다 깎이면 크게 휘청이고 추가 피해
 * 호스트가 줄 것: 타격 이벤트, 피해량 배율 적용, 몸 기울기(휘청임), 2D 캔버스(게이지·별), 게임 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-arena.js): 그로기가 아닐 때 맞을 때마다 게이지 +18 (100 만점), 1.5초 유지 뒤
 *   초당 60씩 회복. 100이 되면 그로기 1.6초: 받는 피해 ×1.5, 몸이 sin(시간·9)·0.15 rad로 흔들리고
 *   머리 위로 노란 별 3개가 빙빙 돔. 게이지 바는 그로기 동안 흰색으로 남은 시간 표시.
 *   패리 성공(FX_parry)은 게이지와 상관없이 바로 그로기
 */
var FX_groggy = (function () {
  var defaults = { perHit: 18, hold: 1.5, regen: 60, duration: 1.6, damageMul: 1.5 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var gg = 0, ggT = 0, groggy = 0, time = 0;
    var api = {
      // 맞을 때 부름. 돌려주는 값: 이번 타격의 피해 배율
      trigger: function () {
        var mul = groggy > 0 ? o.damageMul : 1;
        if (groggy <= 0) { gg = Math.min(100, gg + o.perHit); ggT = o.hold; if (gg >= 100) { groggy = o.duration; gg = 0; if (o.onBreak) o.onBreak(); } }
        return mul;
      },
      breakNow: function () { groggy = o.duration; gg = 0; },
      update: function (g) {
        time += g;
        if (ggT > 0) ggT -= g; else gg = Math.max(0, gg - o.regen * g);
        if (groggy > 0) groggy -= g;
      },
      isGroggy: function () { return groggy > 0; },
      tilt: function () { return groggy > 0 ? Math.sin(time * 9) * 0.15 : 0; },
      gauge: function () { return groggy > 0 ? groggy / o.duration : gg / 100; },
      // x, y: 게이지 왼쪽 위 / 별은 headX, headY 둘레
      draw: function (ctx, x, y, headX, headY) {
        x = x || 0; y = y || 0;
        ctx.fillStyle = '#11163a'; ctx.fillRect(x - 2, y - 1, 84, 7);
        ctx.fillStyle = groggy > 0 ? '#ffffff' : '#ffe14d'; ctx.fillRect(x, y, 80 * api.gauge(), 4);
        if (groggy > 0 && headX != null) {
          ctx.fillStyle = '#ffe14d';
          for (var i = 0; i < 3; i++) { var t = time * 4 + i * 2.1; ctx.beginPath(); ctx.arc(headX + Math.cos(t) * 28, headY + Math.sin(t) * 6, 4, 0, Math.PI * 2); ctx.fill(); }
        }
      }
    };
    return api;
  }

  return { id: 'groggy', needs: ['타격 이벤트', '피해 배율 적용', '몸 기울기', '2D 캔버스', '게임 dt'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_groggy;

/* 사용 예
 * var poise = FX_groggy.create({ onBreak: function () { radial.trigger(...); } });
 * onHit: dmg *= poise.trigger();
 * frame: poise.update(g); enemy.rotation = poise.tilt(); poise.draw(ctx, ex - 40, ey - 133, ex, ey - 192);
 */
