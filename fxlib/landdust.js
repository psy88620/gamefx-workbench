/* FX_landdust — 점프·착지 먼지 (jump & land dust)
 * 설명: 발밑에서 먼지가 퍼짐
 * 호스트가 줄 것: 점프·착지 순간, 발 위치, 2D 캔버스, 게임 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-runner.js): 뛸 때 footstep_dust, 내릴 때 landing_dust(각 4프레임 0.25초, 64px)를 발밑에.
 *   이 모듈은 그림 대신 좌우로 퍼지는 먼지 알갱이를 그림(착지가 더 넓게)
 */
var FX_landdust = (function () {
  var defaults = { life: 0.25, jumpCount: 4, landCount: 8, color: '194,195,204' };
  function create(opts) {
    var o = Object.assign({}, defaults, opts), parts = [];
    return {
      parts: parts,
      // kind: 'jump' | 'land'
      trigger: function (x, y, kind) {
        var n = kind === 'jump' ? o.jumpCount : o.landCount;
        for (var i = 0; i < n; i++) { var s = i % 2 ? 1 : -1; parts.push({ x: x || 0, y: y || 0, vx: s * (40 + Math.random() * (kind === 'jump' ? 40 : 110)), vy: -10 - Math.random() * 30, t: 0 }); }
      },
      update: function (g) { for (var i = parts.length - 1; i >= 0; i--) { var p = parts[i]; p.t += g; p.x += p.vx * g; p.y += p.vy * g; p.vx *= 0.9; if (p.t > o.life) parts.splice(i, 1); } },
      draw: function (ctx) { parts.forEach(function (p) { var u = p.t / o.life; ctx.fillStyle = 'rgba(' + o.color + ',' + (0.8 * (1 - u)) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, 2 + 4 * u, 0, Math.PI * 2); ctx.fill(); }); }
    };
  }
  return { id: 'landdust', needs: ['점프·착지 순간', '발 위치', '2D 캔버스', '게임 dt'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_landdust;

/* 사용 예
 * var ld = FX_landdust.create();
 * onJump: ld.trigger(p.x, p.footY, 'jump'); onLand: ld.trigger(p.x, p.footY, 'land');
 * frame: ld.update(g); ld.draw(ctx);
 */
