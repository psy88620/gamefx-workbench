/* FX_hitdir — 피격 방향 표시 (damage direction indicator)
 * 설명: 화면 밖에서 맞으면 그 방향 가장자리에 붉은 호
 * 호스트가 줄 것: 플레이어 위치와 공격한 쪽 위치(같은 좌표계), 2D 캔버스(HUD), 화면 가운데, 실제 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-horde.js hurt/draw): 맞을 때 각도 = atan2(공격자 - 플레이어). 0.8초 동안
 *   화면 가운데 기준 반지름 200의 호를 각도 ±0.35 rad로 그림. 굵기 14, 빨강 rgba(255,59,92) 투명도 0.9·(1-u)
 */
var FX_hitdir = (function () {
  var defaults = { life: 0.8, radius: 200, halfArc: 0.35, width: 14 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var arcs = [];
    return {
      trigger: function (fromX, fromY, plX, plY) { arcs.push({ a: Math.atan2((fromY || 0) - (plY || 0), (fromX || 1) - (plX || 0)), t: 0 }); },
      update: function (dt) { for (var i = arcs.length - 1; i >= 0; i--) if ((arcs[i].t += dt) >= o.life) arcs.splice(i, 1); },
      draw: function (ctx, cx, cy) {
        cx = cx == null ? 400 : cx; cy = cy == null ? 225 : cy;
        arcs.forEach(function (r) {
          ctx.strokeStyle = 'rgba(255,59,92,' + (0.9 * (1 - r.t / o.life)) + ')'; ctx.lineWidth = o.width;
          ctx.beginPath(); ctx.arc(cx, cy, o.radius, r.a - o.halfArc, r.a + o.halfArc); ctx.stroke();
        });
      }
    };
  }

  return { id: 'hitdir', needs: ['플레이어·공격자 위치', '2D 캔버스(HUD)'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_hitdir;

/* 사용 예
 * var hd = FX_hitdir.create();
 * onPlayerHurt(src): hd.trigger(src.x, src.y, player.x, player.y);
 * frame: hd.update(dt); hd.draw(ctx, 400, 225);
 */
