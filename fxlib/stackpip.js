/* FX_stackpip — 표식 누적 (stack pips)
 * 설명: 같은 효과가 쌓일 때마다 점이 하나씩 차고 다 차면 폭발
 * 호스트가 줄 것: 타격 이벤트, 폭발 때 추가 피해·연출(콜백), 2D 캔버스(점 5개), 게임 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-arena.js): 맞을 때마다 표식 +1, 5개가 되면 0으로 비우고 추가 피해 +15,
 *   '표식 폭발' 글자, 보라 링(반지름 180, 0.35초). 대상이 죽으면 0으로.
 *   그리기: 체력바 위에 마름모 5개(16px 간격), 빈 칸은 남색 7px, 찬 칸은 보라(#c9a6ff) 5px
 */
var FX_stackpip = (function () {
  var defaults = { max: 5, bonusDamage: 15, ringRadius: 180, color: '#c9a6ff' };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var pips = 0, ring = null;
    function diamond(ctx, x, y, r) { ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.fill(); }
    return {
      // 맞을 때. 돌려주는 값: 추가 피해(폭발이면 bonusDamage, 아니면 0)
      trigger: function (x, y) {
        pips++;
        if (pips >= o.max) { pips = 0; ring = { x: x || 0, y: y || 0, t: 0 }; if (o.onBurst) o.onBurst(); return o.bonusDamage; }
        return 0;
      },
      reset: function () { pips = 0; },
      count: function () { return pips; },
      update: function (g) { if (ring && (ring.t += g) >= 0.35) ring = null; },
      // bx, by: 체력바 왼쪽 위
      draw: function (ctx, bx, by) {
        bx = bx || 0; by = by || 0;
        for (var i = 0; i < o.max; i++) {
          var x = bx + 8 + i * 16, y = by - 12;
          ctx.fillStyle = '#11163a'; diamond(ctx, x, y, 7);
          if (i < pips) { ctx.fillStyle = o.color; diamond(ctx, x, y, 5); }
        }
        if (ring) { var u = ring.t / 0.35; ctx.strokeStyle = 'rgba(201,166,255,' + (1 - u) + ')'; ctx.lineWidth = 10 * (1 - u) + 1; ctx.beginPath(); ctx.arc(ring.x, ring.y, o.ringRadius * (1 - Math.pow(1 - u, 3)), 0, Math.PI * 2); ctx.stroke(); }
      }
    };
  }

  return { id: 'stackpip', needs: ['타격 이벤트', '추가 피해 적용', '2D 캔버스', '게임 dt'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_stackpip;

/* 사용 예
 * var sp = FX_stackpip.create({ onBurst: function () { say('표식 폭발'); } });
 * onHit: dmg += sp.trigger(enemy.x, enemy.y - 100);   onKill: sp.reset();
 * frame: sp.update(g); sp.draw(ctx, enemy.x - 40, enemy.y - 204);
 */
