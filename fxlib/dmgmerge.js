/* FX_dmgmerge — 연타 숫자 합산 (damage number stacking)
 * 설명: 짧은 간격의 연타 피해를 숫자 하나로 합쳐 키움. 적이 많은 게임에서 화면이 숫자로 덮이지 않음
 * 호스트가 줄 것: 대상(적)마다 하나의 키(객체 또는 id), 2D 캔버스(글자), 게임 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-arena.js / scene-horde.js): 같은 대상의 마지막 숫자가 생긴 지 0.45초 안이면
 *   새 숫자를 만들지 않고 그 숫자에 더함. 이때 숫자의 나이(t)와 pop을 0으로 되돌려 다시 튀고
 *   수명이 연장됨. 치명타가 한 번이라도 섞이면 치명타 표시. 나머지 움직임은 FX_dmgnum과 같음
 */
var FX_dmgmerge = (function () {
  var defaults = { window: 0.45, life: 0.9, rise: 40, size: 30, font: "'Black Han Sans', sans-serif" };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var nums = [], last = typeof Map !== 'undefined' ? new Map() : null;
    return {
      nums: nums,
      // key: 대상 식별자(같은 key끼리 합침)
      trigger: function (x, y, amount, crit, key) {
        amount = amount == null ? 10 : amount; key = key === undefined ? 'default' : key;
        var n = last.get(key);
        if (n && nums.indexOf(n) >= 0 && n.t < o.window) { n.n += amount; n.t = 0; n.pop = 0; n.crit = n.crit || !!crit; return n; }
        n = { x: x || 0, y: y || 0, n: amount, crit: !!crit, t: 0, pop: 0 };
        nums.push(n); last.set(key, n); return n;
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
          var k = n.pop < 0.18 ? 1 + 0.6 * Math.sin(n.pop / 0.18 * Math.PI) : 1, size = o.size * k * (n.crit ? 1.5 : 1);
          ctx.globalAlpha = n.t > 0.6 ? Math.max(0, 1 - (n.t - 0.6) / 0.3) : 1;
          ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.font = Math.round(size) + 'px ' + o.font;
          ctx.lineWidth = Math.max(3, size / 5); ctx.strokeStyle = '#11163a'; ctx.strokeText(String(n.n), n.x, n.y);
          ctx.fillStyle = n.crit ? '#ffe14d' : '#fff'; ctx.fillText(String(n.n), n.x, n.y);
        });
        ctx.globalAlpha = 1;
      }
    };
  }

  return { id: 'dmgmerge', needs: ['대상별 키', '2D 캔버스(글자)', '게임 dt'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_dmgmerge;

/* 사용 예
 * var dm = FX_dmgmerge.create();
 * onHit(enemy, dmg, crit): dm.trigger(enemy.x, enemy.y - 16, dmg, crit, enemy);
 * frame: dm.update(g); dm.draw(ctx);
 */
