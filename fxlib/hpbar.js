/* FX_hpbar — 딜레이 체력바 (delayed health bar)
 * 설명: 깎인 만큼 밝은 잔상 바가 늦게 줄어듦
 * 호스트가 줄 것: 현재·최대 체력, 2D 캔버스(바 위치), 게임 dt
 * 파라미터: delayMs 기본 600 (최소 200 ~ 최대 1500, 단위 ms — 잔상 바가 줄기 시작하기 전 대기)
 * 작업대 원본(scene-arena.js): 맞으면 lagT = delay. lagT가 남아 있으면 기다리고,
 *   끝나면 lag += (hp - lag)·min(1, 8·g) 로 따라 내려감. 회복할 때는 바로 맞춤.
 *   그리기: 남색 테두리 → 흰 잔상(lag) → 분홍 실체력(hp), 80×8px
 */
var FX_hpbar = (function () {
  var defaults = { delayMs: 600, follow: 8, width: 80, height: 8, back: '#11163a', lagColor: '#ffffff', hpColor: '#ff2e74' };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var max = o.max || 60, hp = max, lag = max, lagT = 0;
    return {
      // 체력이 깎일 때 새 체력으로 부름
      trigger: function (newHp) {
        if (newHp == null) newHp = Math.max(0, hp - 10);
        if (newHp < hp) lagT = o.delayMs / 1000;
        hp = newHp; if (lag < hp) lag = hp;
      },
      reset: function (h) { hp = lag = h == null ? max : h; lagT = 0; },
      update: function (g) {
        if (lagT > 0) lagT -= g; else lag += (hp - lag) * Math.min(1, o.follow * g);
      },
      values: function () { return { hp: hp, lag: lag, max: max }; },
      draw: function (ctx, x, y) {
        x = x || 0; y = y || 0; var W = o.width, H = o.height;
        ctx.fillStyle = o.back; ctx.fillRect(x - 2, y - 2, W + 4, H + 4);
        ctx.fillStyle = o.lagColor; ctx.fillRect(x, y, W * lag / max, H);
        ctx.fillStyle = o.hpColor; ctx.fillRect(x, y, W * hp / max, H);
      }
    };
  }

  return { id: 'hpbar', needs: ['현재·최대 체력', '2D 캔버스', '게임 dt'], liveParam: 'delayMs', defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_hpbar;

/* 사용 예
 * var bar = FX_hpbar.create({ delayMs: 600, max: 60 });
 * onDamage: bar.trigger(enemy.hp);
 * frame: bar.update(g); bar.draw(ctx, enemy.x - 40, enemy.y - 120);
 */
