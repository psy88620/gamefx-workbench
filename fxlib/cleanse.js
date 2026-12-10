/* FX_cleanse — 정화 (cleanse burst)
 * 설명: 상태이상이 풀릴 때 몸에서 색이 빠져나가는 짧은 폭발
 * 호스트가 줄 것: 상태이상이 풀리는 순간과 그 색(또는 원소 이름), 대상 위치, 2D 캔버스, 게임 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-arena.js step): 상태(2.2초)가 끝나는 순간, 상태 색 조각 16개가
 *   사방으로 같은 속도 220으로 퍼짐(반지름 4~7, 수명 0.45, 매 프레임 속도 ×0.92), 흰 링(반지름 90, 0.35초),
 *   '정화' 글자. 불 = rgba(255,138,61), 얼음 = rgba(127,214,255)
 *   상태 지속 자체는 FX_elemreact(또는 호스트)가 관리. 여기 setStatus로 타이머까지 맡길 수도 있음
 */
var FX_cleanse = (function () {
  var defaults = { count: 16, speed: 220, life: 0.45, ringRadius: 90, colors: { fire: '255,138,61', ice: '127,214,255' } };
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var puffs = [], ring = null, timer = null;
    var api = {
      // 상태가 풀리는 순간. color: 'r,g,b' 또는 원소 이름
      trigger: function (x, y, color) {
        x = x || 0; y = y || 0; var c = o.colors[color] || color || '255,255,255';
        for (var i = 0; i < o.count; i++) { var a = rnd(0, Math.PI * 2); puffs.push({ x: x, y: y, vx: Math.cos(a) * o.speed, vy: Math.sin(a) * o.speed, r: rnd(4, 7), t: 0, life: o.life, c: c }); }
        ring = { x: x, y: y, t: 0 };
        if (o.onCleanse) o.onCleanse(color);
      },
      // 선택: 상태 타이머까지 맡기기. getPos()는 풀릴 때 위치를 돌려줌
      setStatus: function (el, dur, getPos) { timer = { el: el, t: dur == null ? 2.2 : dur, getPos: getPos }; },
      update: function (g) {
        if (timer && (timer.t -= g) <= 0) { var p = timer.getPos ? timer.getPos() : { x: 0, y: 0 }; var el = timer.el; timer = null; api.trigger(p.x, p.y, el); }
        var k = Math.pow(0.92, g * 60);
        for (var i = puffs.length - 1; i >= 0; i--) { var q = puffs[i]; if ((q.t += g) >= q.life) { puffs.splice(i, 1); continue; } q.x += q.vx * g; q.y += q.vy * g; q.vx *= k; q.vy *= k; }
        if (ring && (ring.t += g) >= 0.35) ring = null;
      },
      draw: function (ctx) {
        puffs.forEach(function (p) { var u = p.t / p.life; ctx.fillStyle = 'rgba(' + p.c + ',' + (0.7 * (1 - u)) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + u), 0, Math.PI * 2); ctx.fill(); });
        if (ring) { var u = ring.t / 0.35; ctx.strokeStyle = 'rgba(255,255,255,' + (1 - u) + ')'; ctx.lineWidth = 10 * (1 - u) + 1; ctx.beginPath(); ctx.arc(ring.x, ring.y, o.ringRadius * (1 - Math.pow(1 - u, 3)), 0, Math.PI * 2); ctx.stroke(); }
      }
    };
    return api;
  }

  return { id: 'cleanse', needs: ['상태이상 해제 시점·색', '대상 위치', '2D 캔버스', '게임 dt'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_cleanse;

/* 사용 예 (FX_elemreact의 상태 만료와 연결)
 * var cl = FX_cleanse.create({ onCleanse: function () { say('정화'); } });
 * var er = FX_elemreact.create({ onExpire: function (el) { cl.trigger(enemy.x, enemy.y - 100, el); } });
 * frame: er.update(g); cl.update(g); cl.draw(ctx);
 */
