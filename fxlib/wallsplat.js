/* FX_wallsplat — 벽꽝 바운스 (wall splat)
 * 설명: 넉백된 적이 벽에 부딪혀 납작해졌다 튕겨 나옴
 * 호스트가 줄 것: 넉백 중인 몸({x, v} — 오른쪽으로 밀리는 속도 v), 몸 반너비, 벽 x 좌표,
 *   부딪힐 때 쓸 히트스톱·흔들림·납작(콜백), 2D 캔버스(먼지), Web Audio(선택), 게임 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-arena.js step): 몸 오른쪽 끝이 벽을 넘고 v > 0이면
 *   x를 벽에 붙이고 v = -v × 0.35 (튕김), 가로 배율 sx = 0.55 (FX_squash 용수철이 되돌림),
 *   히트스톱 최소 0.06초, trauma +0.15, 벽 아래쪽 먼지 8개(벽 반대 방향으로), 둔탁한 소리 90→40Hz 0.15초(0.5).
 *   작업대에서는 벽 위치를 넉백 거리에 맞춰 둠: 벽 x = 적 x + 40 + max(24, knock×0.6)
 * 차이: 왼쪽 벽은 작업대에 없음. 여기서는 dir 옵션(+1 오른쪽 벽, -1 왼쪽 벽)으로 양쪽 지원
 */
var FX_wallsplat = (function () {
  var defaults = { bounce: 0.35, squashTo: 0.55, minFreeze: 0.06, trauma: 0.15, dust: 8, halfWidth: 40, dir: 1 };
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var ac = o.audioContext, puffs = [];
    function thud() {
      if (!ac || ac.state !== 'running') return;
      var osc = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      osc.frequency.setValueAtTime(90, t); osc.frequency.exponentialRampToValueAtTime(40, t + 0.15);
      g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      osc.connect(g); g.connect(o.output || ac.destination); osc.start(); osc.stop(t + 0.17);
    }
    var api = {
      puffs: puffs,
      // body = { x, v }, wallX: 벽 x, dustY: 먼지 y. 부딪혔으면 true
      check: function (body, wallX, dustY) {
        var d = o.dir, edge = body.x + d * o.halfWidth;
        if (!(d > 0 ? edge > wallX && body.v > 0 : edge < wallX && body.v < 0)) return false;
        body.x = wallX - d * o.halfWidth; body.v = -body.v * o.bounce;
        api.trigger(wallX, dustY);
        if (o.onSplat) o.onSplat({ squash: o.squashTo, freeze: o.minFreeze, trauma: o.trauma });
        return true;
      },
      // 먼지와 소리만
      trigger: function (x, y) {
        x = x || 0; y = y || 0;
        for (var i = 0; i < o.dust; i++) puffs.push({ x: x, y: y, vx: rnd(-60, 60) - o.dir * 80, vy: rnd(-70, -20), r: rnd(5, 9), t: 0, life: rnd(0.35, 0.55) });
        thud();
      },
      update: function (g) {
        var k = Math.pow(0.92, g * 60);
        for (var i = puffs.length - 1; i >= 0; i--) { var p = puffs[i]; if ((p.t += g) >= p.life) { puffs.splice(i, 1); continue; } p.x += p.vx * g; p.y += p.vy * g; p.vx *= k; p.vy *= k; }
      },
      draw: function (ctx) {
        puffs.forEach(function (p) { var u = p.t / p.life; ctx.fillStyle = 'rgba(200,210,255,' + (0.7 * (1 - u)) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + u), 0, Math.PI * 2); ctx.fill(); });
      }
    };
    return api;
  }

  return { id: 'wallsplat', needs: ['넉백 중인 몸(x, 속도)', '벽 위치', '히트스톱·흔들림·납작 콜백', '2D 캔버스', 'Web Audio(선택)', '게임 dt'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_wallsplat;

/* 사용 예 (FX_knock·FX_squash·FX_hitstop·FX_shake와 함께)
 * var ws = FX_wallsplat.create({ audioContext: ac, onSplat: function (r) { sq.set(r.squash); stop.atLeast(r.freeze); shake.trigger(r.trauma); } });
 * frame: var body = { x: enemy.x, v: kb.state.v }; if (ws.check(body, wallX, 280)) { enemy.x = body.x; kb.state.v = body.v; }
 *        ws.update(g); ws.draw(ctx);
 */
