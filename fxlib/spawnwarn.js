/* FX_spawnwarn — 스폰 예고 (spawn telegraph)
 * 설명: 적이 나오기 0.5~1초 전 바닥 표시로 억울한 피격 방지
 * 호스트가 줄 것: 적 생성 함수(예고가 끝나면 부름), 생성 위치, 2D 캔버스(바닥 표시), 게임 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-horde.js spawn/draw): 바로 만들지 않고 0.75초 예고를 둠.
 *   예고 그림: 반지름 20 빨강 원 테두리(투명도 0.4 → 1), 안쪽이 0 → 20으로 차오르는 반투명 원(0.25),
 *   작업대는 여기에 빛 링 그림(fx_ring, 지름 70 → 44로 조여 듦)을 더함 — 이 모듈은 그 그림 대신
 *   같은 크기로 조여 드는 옅은 원 테두리를 그림. 끝나면 spawn(x, y, data) 호출
 */
var FX_spawnwarn = (function () {
  var defaults = { delay: 0.75, radius: 20, color: '255,59,92' };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var warns = [];
    return {
      warns: warns,
      // data: 나중에 spawn에 그대로 넘길 값(적 종류 등)
      trigger: function (x, y, data) { warns.push({ x: x || 0, y: y || 0, t: 0, data: data }); },
      update: function (g) {
        for (var i = warns.length - 1; i >= 0; i--) {
          var w = warns[i]; w.t += g;
          if (w.t >= o.delay) { warns.splice(i, 1); if (o.spawn) o.spawn(w.x, w.y, w.data); }
        }
      },
      draw: function (ctx) {
        warns.forEach(function (w) {
          var u = w.t / o.delay;
          ctx.strokeStyle = 'rgba(' + o.color + ',' + (0.2 + 0.4 * u) + ')'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(w.x, w.y, (70 - 26 * u) / 2, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = 'rgba(' + o.color + ',' + (0.4 + 0.6 * u) + ')'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(w.x, w.y, o.radius, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = 'rgba(' + o.color + ',.25)'; ctx.beginPath(); ctx.arc(w.x, w.y, o.radius * u, 0, Math.PI * 2); ctx.fill();
        });
      }
    };
  }

  return { id: 'spawnwarn', needs: ['적 생성 콜백', '생성 위치', '2D 캔버스(바닥)', '게임 dt'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_spawnwarn;

/* 사용 예 (FX_director와 함께)
 * var sw = FX_spawnwarn.create({ spawn: function (x, y, kind) { enemies.push(makeEnemy(x, y, kind)); } });
 * var dir = FX_director.create({ spawn: function () { var p = randomSpot(); sw.trigger(p.x, p.y, 'melee'); } });
 * frame: dir.update(g, enemies.length); sw.update(g); sw.draw(ctx);
 */
