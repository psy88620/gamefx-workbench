/* FX_lastmove — 마지막 수 경고 (last move warning)
 * 설명: 남은 수가 적으면 숫자가 뛰고 판 테두리가 붉게
 * 호스트가 줄 것: 남은 수, 판 사각형(x, y, w, h), 2D 캔버스(테두리·숫자), 실제 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-puzzle.js): 남은 수 ≤ 3 이면 경고.
 *   박동 p = 0.5 + 0.5·sin(시간·9). 판 테두리 빨강 rgba(255,59,92, 0.4 + 0.6·p), 굵기 4, 둥근 모서리 14.
 *   '남은 수' 글자는 빨강(#ff5a6e)이고 1 + 0.25·p 배로 뜀. 정확히 3이 되는 순간 '3수 남음' 알림(onWarn).
 *   경고 중에는 자동 두기 간격을 0.75초 → 1.3초로 늘려 긴장감(pace())
 */
var FX_lastmove = (function () {
  var defaults = { threshold: 3, color: '#ff5a6e', border: '255,59,92', calmPace: 0.75, warnPace: 1.3 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var moves = 99, time = 0;
    var api = {
      // 남은 수가 바뀔 때마다 부름
      trigger: function (n) {
        n = n == null ? o.threshold : n;
        if (n === o.threshold && moves !== n && o.onWarn) o.onWarn(n);
        moves = n;
      },
      warn: function () { return moves <= o.threshold; },
      pulse: function () { return api.warn() ? 0.5 + 0.5 * Math.sin(time * 9) : 0; },
      textScale: function () { return 1 + 0.25 * api.pulse(); },
      textColor: function () { return api.warn() ? o.color : '#fff'; },
      pace: function () { return api.warn() ? o.warnPace : o.calmPace; },
      update: function (dt) { time += dt; },
      // 판 테두리
      draw: function (ctx, x, y, w, h) {
        if (!api.warn()) return;
        ctx.strokeStyle = 'rgba(' + o.border + ',' + (0.4 + 0.6 * api.pulse()) + ')'; ctx.lineWidth = 4;
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x || 0, y || 0, w || 100, h || 100, 14); else ctx.rect(x || 0, y || 0, w || 100, h || 100); ctx.stroke();
      }
    };
    return api;
  }

  return { id: 'lastmove', needs: ['남은 수', '판 사각형', '2D 캔버스'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_lastmove;

/* 사용 예
 * var lm = FX_lastmove.create({ onWarn: function (n) { toast(n + '수 남음'); } });
 * onMove: lm.trigger(movesLeft);
 * frame: lm.update(dt); lm.draw(ctx, boardX - 12, boardY - 12, boardW + 24, boardH + 24);
 *        ctx.save(); ctx.translate(tx, ty); ctx.scale(lm.textScale(), lm.textScale()); drawText('남은 수 ' + movesLeft, lm.textColor()); ctx.restore();
 */
