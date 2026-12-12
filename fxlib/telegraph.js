/* FX_telegraph — 공격 예고 (attack telegraph)
 * 설명: 치기 전 바닥에 위험 범위 표시
 * 호스트가 줄 것: 공격 실행 콜백, 2D 캔버스(바닥), 게임 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-horde.js drawWarn/bossAttack): 보스가 공격을 정하면 0.7초 예고. 원(내려찍기 반경 110) 또는 부채꼴(쏘는 방향, 길이 260, 반각 0.42)이
 *   8단계로 차오르고 머리 위 느낌표. 예고 동안 보스는 멈춤. 끝나는 순간 공격 실행. 끄면 바로 공격
 */
var FX_telegraph = (function () {
  var defaults = { warn: 0.7, radius: 110, length: 260, halfAngle: 0.42, color: '255,40,60' };
  function create(opts) {
    var o = Object.assign({}, defaults, opts), list = [];
    return {
      list: list,
      // kind: 'circle' | 'cone', angle: 부채꼴 방향(라디안), data: onFire에 그대로 넘김
      trigger: function (x, y, kind, angle, data) { list.push({ x: x || 0, y: y || 0, kind: kind || 'circle', a: angle || 0, t: 0, data: data }); },
      update: function (g) { for (var i = list.length - 1; i >= 0; i--) { var w = list[i]; w.t += g; if (w.t >= o.warn) { list.splice(i, 1); if (o.onFire) o.onFire(w); } } },
      draw: function (ctx) {
        list.forEach(function (w) {
          var u = w.t / o.warn, step = Math.min(7, Math.floor(u * 8)) / 7;   // 8단계로 차오름
          ctx.fillStyle = 'rgba(' + o.color + ',' + (0.15 + 0.3 * step) + ')'; ctx.strokeStyle = 'rgba(' + o.color + ',.9)'; ctx.lineWidth = 2;
          ctx.beginPath();
          if (w.kind === 'cone') { ctx.moveTo(w.x, w.y); ctx.arc(w.x, w.y, o.length * step, w.a - o.halfAngle, w.a + o.halfAngle); ctx.closePath(); }
          else ctx.arc(w.x, w.y, o.radius * step, 0, Math.PI * 2);
          ctx.fill(); ctx.beginPath();
          if (w.kind === 'cone') { ctx.moveTo(w.x, w.y); ctx.arc(w.x, w.y, o.length, w.a - o.halfAngle, w.a + o.halfAngle); ctx.closePath(); } else ctx.arc(w.x, w.y, o.radius, 0, Math.PI * 2);
          ctx.stroke();
        });
      }
    };
  }
  return { id: 'telegraph', needs: ['공격 실행 콜백', '2D 캔버스(바닥)', '게임 dt'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_telegraph;

/* 사용 예
 * var tg = FX_telegraph.create({ onFire: function (w) { boss.attack(w.data); } });
 * boss decides: tg.trigger(boss.x, boss.y, 'cone', Math.atan2(py - by, px - bx), 'fireball');
 * frame: tg.update(g); tg.draw(ctx) (바닥 위, 캐릭터 아래)
 */
