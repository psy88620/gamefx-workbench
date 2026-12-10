/* FX_dmgnum — 데미지 숫자 (damage numbers)
 * 설명: 피해량이 튀어나왔다 떠오르며 사라짐, 치명타는 크게
 * 호스트가 줄 것: 2D 캔버스(글자), 피격 위치, 게임 dt
 * 파라미터: sizePct 기본 100 (최소 60 ~ 최대 160, 단위 % — 기본 글자 크기 30px 기준)
 * 작업대 원본(scene-arena.js): 수명 0.9초. 첫 0.18초 크기 1+0.6·sin(π·u)로 '톡' 튀고,
 *   0.18초 뒤부터 초당 40px 위로. 0.6초부터 0.3초 동안 사라짐. 치명타는 1.5배·노란색(#ffe14d).
 *   글자는 진한 테두리(#11163a, 굵기 = 크기/5) + 채움. 등장 x는 ±15px 흔들어 겹침을 줄임
 */
var FX_dmgnum = (function () {
  var defaults = { sizePct: 100, baseSize: 30, life: 0.9, rise: 40, font: "'Black Han Sans', sans-serif", color: '#ffffff', critColor: '#ffe14d', outline: '#11163a' };

  function gtext(ctx, str, x, y, size, fill, o) {
    ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.font = Math.round(size) + 'px ' + o.font;
    ctx.lineWidth = Math.max(3, size / 5); ctx.strokeStyle = o.outline; ctx.strokeText(str, x, y); ctx.fillStyle = fill; ctx.fillText(str, x, y);
  }

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var nums = [];
    return {
      nums: nums,
      trigger: function (x, y, amount, crit) {
        var n = { x: (x || 0) + (Math.random() * 30 - 15), y: y || 0, n: amount == null ? 10 : amount, crit: !!crit, t: 0, pop: 0 };
        nums.push(n); return n;
      },
      update: function (g) {
        for (var i = nums.length - 1; i >= 0; i--) {
          var n = nums[i]; n.t += g; n.pop += g;
          if (n.t >= o.life) { nums.splice(i, 1); continue; }
          if (n.t > 0.18) n.y -= o.rise * g;
        }
      },
      draw: function (ctx) {
        nums.forEach(function (n) {
          var k = n.pop < 0.18 ? 1 + 0.6 * Math.sin(n.pop / 0.18 * Math.PI) : 1;
          ctx.globalAlpha = n.t > 0.6 ? Math.max(0, 1 - (n.t - 0.6) / 0.3) : 1;
          gtext(ctx, String(n.n), n.x, n.y, o.baseSize * o.sizePct / 100 * k * (n.crit ? 1.5 : 1), n.crit ? o.critColor : o.color, o);
        });
        ctx.globalAlpha = 1;
      }
    };
  }

  return { id: 'dmgnum', needs: ['2D 캔버스(글자)', '피격 위치', '게임 dt'], liveParam: 'sizePct', defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_dmgnum;

/* 사용 예
 * var dn = FX_dmgnum.create({ sizePct: 100 });
 * onHit(function (h) { dn.trigger(enemy.x, enemy.y - 80, h.damage, h.crit); });
 * frame: dn.update(g); dn.draw(ctx);
 */
