/* FX_stepsync — 발소리 동기 (footstep sync)
 * 설명: 발이 땅에 닿는 프레임에 발소리·먼지를 정확히 맞춤
 * 호스트가 줄 것: 걷기 진행도(걸은 거리 또는 걷기 애니메이션 위상), 발 위치, 2D 캔버스(먼지), Web Audio(선택)
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-arena.js stepWalk): 0.6초 동안 세 걸음. 발 닿는 칸 c = floor(u·3 + 0.5)가 바뀌는
 *   순간(= 걸음 주기의 반 지점마다)에 먼지 4개(진행 반대쪽으로 튐)와 발소리(잡음 대역통과 500Hz 0.05초, 0.25).
 *   꺼져 있으면 일부러 0.06~0.15초 늦게 소리만 냄(어긋난 비교용)
 * 일반화: 여기서는 '걸음 위상'(0부터 계속 증가, 1 = 한 걸음)을 받아 정수를 넘는 순간을 발 닿음으로 봄.
 *   작업대처럼 반 걸음 어긋나게 하려면 offset 0.5
 */
var FX_stepsync = (function () {
  var defaults = { offset: 0.5, dust: 4, synced: true };
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var ac = o.audioContext, last = null, puffs = [], late = [], noiseBuf = null;
    function stepSound() {
      if (!ac || ac.state !== 'running') return;
      if (!noiseBuf) { noiseBuf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.12), ac.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2); }
      var n = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
      n.buffer = noiseBuf; bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 0.8;
      g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      n.connect(bp); bp.connect(g); g.connect(o.output || ac.destination); n.start();
    }
    var api = {
      puffs: puffs,
      // 발이 닿은 순간 직접 부를 때. dir: 걷는 방향(+1/-1), 먼지는 반대로
      trigger: function (x, y, dir) {
        if (!o.synced) { late.push(rnd(0.06, 0.15)); return; }
        dir = dir || 1;
        for (var i = 0; i < o.dust; i++) puffs.push({ x: x || 0, y: y || 0, vx: rnd(-60, 60) - dir * 80, vy: rnd(-70, -20), r: rnd(5, 9), t: 0, life: rnd(0.35, 0.55) });
        stepSound(); if (o.onStep) o.onStep(x, y);
      },
      // phase: 걸음 위상(걸은 걸음 수). 발 닿는 순간을 찾아 trigger
      update: function (g, phase, x, y, dir) {
        for (var j = late.length - 1; j >= 0; j--) if ((late[j] -= g) <= 0) { late.splice(j, 1); stepSound(); }
        if (phase != null) {
          var c = Math.floor(phase + o.offset);
          if (last != null && c !== last) api.trigger(x, y, dir);
          last = c;
        }
        var k = Math.pow(0.92, g * 60);
        for (var i = puffs.length - 1; i >= 0; i--) { var p = puffs[i]; if ((p.t += g) >= p.life) { puffs.splice(i, 1); continue; } p.x += p.vx * g; p.y += p.vy * g; p.vx *= k; p.vy *= k; }
      },
      draw: function (ctx) {
        puffs.forEach(function (p) { var u = p.t / p.life; ctx.fillStyle = 'rgba(200,210,255,' + (0.7 * (1 - u)) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 + u), 0, Math.PI * 2); ctx.fill(); });
      }
    };
    return api;
  }

  return { id: 'stepsync', needs: ['걷기 위상(걸음 수)', '발 위치', '2D 캔버스', 'Web Audio(선택)'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_stepsync;

/* 사용 예 (걸음 길이 30px)
 * var ss = FX_stepsync.create({ audioContext: ac });
 * frame: walked += Math.abs(vx) * g; ss.update(g, walked / 30, hero.x, groundY, Math.sign(vx)); ss.draw(ctx);
 * (스프라이트 애니메이션이면 phase = 현재 프레임 / 한 걸음 프레임 수)
 */
