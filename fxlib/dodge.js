/* FX_dodge — 구르기 잔상 (dodge roll + i-frames)
 * 설명: 회피 중 무적과 잔상 3~4장, 끝에 먼지
 * 호스트가 줄 것: 플레이어 위치({x, y}), 회피 방향(또는 가장 가까운 위협 위치), 이동에 더할 속도, 2D 캔버스, Web Audio(선택), 게임 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-horde.js): 회피 = 초속 720으로 0.22초 대시(원래 이동 속도에 더함), 무적 0.3초,
 *   재사용 대기 1.2초. 대시 중 0.04초마다 그 자리에 잔상(수명 0.25초, 투명도 0.4·(1-u)), 처음 5장은 매 프레임.
 *   끝나면 발밑 먼지 8개(초속 최대 120). 소리: 잡음 대역통과 1200Hz 0.12초(0.15).
 *   자동 회피: 가장 가까운 적이 70px 안이면 그 반대 방향으로 (autoCheck)
 *   무적 중 깜빡임: 1/20초마다 투명도 0.45
 */
var FX_dodge = (function () {
  var defaults = { speed: 720, duration: 0.22, iframes: 0.3, cooldown: 1.2, ghostEvery: 0.04, ghostLife: 0.25, autoRange: 70 };
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var ac = o.audioContext, dash = null, inv = 0, cd = 0, ghosts = [], parts = [], time = 0, noiseBuf = null;
    function whoosh() {
      if (!ac || ac.state !== 'running') return;
      if (!noiseBuf) { noiseBuf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.12), ac.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2); }
      var n = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
      n.buffer = noiseBuf; bp.type = 'bandpass'; bp.frequency.value = 1200; bp.Q.value = 0.8;
      g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      n.connect(bp); bp.connect(g); g.connect(o.output || ac.destination); n.start();
    }
    var api = {
      // angle: 회피 방향(라디안). 대기 중이면 false
      trigger: function (angle, force) {
        if (dash || (cd > 0 && !force)) return false;
        angle = angle == null ? rnd(0, Math.PI * 2) : angle;
        dash = { t: 0, vx: Math.cos(angle) * o.speed, vy: Math.sin(angle) * o.speed }; inv = o.iframes; cd = o.cooldown; whoosh();
        return true;
      },
      // 가장 가까운 위협이 가까우면 자동 회피
      autoCheck: function (px, py, tx, ty) {
        if (Math.hypot(px - tx, py - ty) < o.autoRange) return api.trigger(Math.atan2(py - ty, px - tx));
        return false;
      },
      // player: {x, y}. 돌려주는 값: 이번 프레임 더할 속도 {vx, vy}
      update: function (g, player) {
        time += g; inv -= g; cd -= g;
        var add = { vx: 0, vy: 0 };
        if (dash) {
          dash.t += g; add.vx = dash.vx; add.vy = dash.vy;
          if (player && (ghosts.length < 5 || dash.t % o.ghostEvery < g)) ghosts.push({ x: player.x, y: player.y, t: 0 });
          if (dash.t > o.duration) {
            dash = null;
            if (player) for (var i = 0; i < 8; i++) { var a = rnd(0, Math.PI * 2), v = rnd(0.3, 1) * 120; parts.push({ x: player.x, y: player.y + 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: rnd(0.25, 0.5) }); }
          }
        }
        for (var j = ghosts.length - 1; j >= 0; j--) if ((ghosts[j].t += g) >= o.ghostLife) ghosts.splice(j, 1);
        var k = Math.pow(0.9, g * 60);
        for (var m = parts.length - 1; m >= 0; m--) { var p = parts[m]; if ((p.t += g) >= p.life) { parts.splice(m, 1); continue; } p.x += p.vx * g; p.y += p.vy * g; p.vx *= k; p.vy *= k; }
        return add;
      },
      dashing: function () { return !!dash; },
      dashDir: function () { return dash ? Math.atan2(dash.vy, dash.vx) : null; },
      invulnerable: function () { return inv > 0; },
      // 플레이어를 그릴 때 곱할 투명도(무적 깜빡임)
      blinkAlpha: function () { return inv > 0 && Math.floor(time * 20) % 2 ? 0.45 : 1; },
      // drawGhost(ctx, x, y, alpha) 를 주면 그 그림으로 잔상, 아니면 원
      draw: function (ctx, drawGhost) {
        ghosts.forEach(function (gh) {
          var a = 0.4 * (1 - gh.t / o.ghostLife);
          if (drawGhost) drawGhost(ctx, gh.x, gh.y, a);
          else { ctx.fillStyle = 'rgba(159,176,255,' + a + ')'; ctx.beginPath(); ctx.arc(gh.x, gh.y, 13, 0, Math.PI * 2); ctx.fill(); }
        });
        parts.forEach(function (p) { ctx.globalAlpha = 1 - p.t / p.life; ctx.fillStyle = '#c8d2ff'; ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2); ctx.fill(); });
        ctx.globalAlpha = 1;
      }
    };
    return api;
  }

  return { id: 'dodge', needs: ['플레이어 위치·속도', '회피 방향(또는 위협 위치)', '2D 캔버스', 'Web Audio(선택)', '게임 dt'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_dodge;

/* 사용 예
 * var dg = FX_dodge.create({ audioContext: ac });
 * onDodgeButton: dg.trigger(Math.atan2(stickY, stickX));
 * frame: var add = dg.update(g, player); player.x += (player.vx + add.vx) * g; player.y += (player.vy + add.vy) * g;
 *        dg.draw(ctx); ctx.globalAlpha = dg.blinkAlpha(); drawPlayer(); ctx.globalAlpha = 1;
 *        if (!dg.invulnerable()) checkDamage();
 */
