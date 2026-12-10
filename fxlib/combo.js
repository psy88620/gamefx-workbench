/* FX_combo — 콤보 카운터 (combo counter)
 * 설명: 연타 수가 커지며 흔들리고 끊기면 사라짐
 * 호스트가 줄 것: 타격 이벤트, 2D 캔버스(HUD), 실제 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-arena.js hud): 1.5초 안에 다시 맞히면 연타 +1, 아니면 1부터.
 *   맞힐 때 pop = 1 → exp(-9·dt)로 줄어듦. 그리기: 2타 이상일 때만, 위치 x를 ±3·pop 무작위로 흔들고
 *   크기 1 + 0.5·pop, 투명도 min(1, 남은시간·2) (끊기기 0.5초 전부터 사라짐). 숫자 44px 노랑 + '연타'
 */
var FX_combo = (function () {
  var defaults = { window: 1.5, label: '연타', font: "'Black Han Sans', sans-serif", color: '#ffe14d', outline: '#11163a' };

  function gtext(ctx, str, x, y, size, fill, o) {
    ctx.textAlign = 'left'; ctx.lineJoin = 'round'; ctx.font = Math.round(size) + 'px ' + o.font;
    ctx.lineWidth = Math.max(3, size / 5); ctx.strokeStyle = o.outline; ctx.strokeText(str, x, y); ctx.fillStyle = fill; ctx.fillText(str, x, y);
  }

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var n = 0, t = 0, pop = 0;
    return {
      trigger: function () { n = t > 0 ? n + 1 : 1; t = o.window; pop = 1; return n; },
      update: function (dt) { if (t > 0) t -= dt; pop *= Math.exp(-9 * dt); },
      count: function () { return t > 0 ? n : 0; },
      draw: function (ctx, x, y) {
        if (!(t > 0 && n > 1)) return;
        x = x == null ? 30 : x; y = y == null ? 64 : y;
        ctx.save(); ctx.translate(x + (Math.random() - 0.5) * 6 * pop, y); ctx.scale(1 + pop * 0.5, 1 + pop * 0.5);
        ctx.globalAlpha = Math.min(1, t * 2);
        gtext(ctx, String(n), 0, 0, 44, o.color, o);
        ctx.font = '44px ' + o.font; var w = ctx.measureText(String(n)).width || 0;
        gtext(ctx, o.label, w + 8, 0, 20, '#fff', o);
        ctx.restore();
      }
    };
  }

  return { id: 'combo', needs: ['타격 이벤트', '2D 캔버스(HUD)'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_combo;

/* 사용 예
 * var combo = FX_combo.create();
 * onHit: var n = combo.trigger();   // n을 콤보 피치(FX_combopitch) 등에 넘길 수 있음
 * frame: combo.update(dt); combo.draw(ctx, 30, 64);
 */
