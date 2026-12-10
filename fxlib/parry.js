/* FX_parry — 패리 성공 (parry flash + freeze)
 * 설명: 막는 타이밍이 맞으면 섬광·긴 정지·금속음으로 보상
 * 호스트가 줄 것: 적 공격 시작 시점, 플레이어 막기 입력, 성공 때 쓸 히트스톱·흔들림·넉백·그로기(콜백),
 *   2D 캔버스(경고 표시·불꽃·링), Web Audio AudioContext(선택), 게임 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-arena.js D.ctr/parry): 반격 예고(tele) 0.5초 — 빨간 '!'가 1/16초마다 깜빡이고
 *   몸을 0.25 rad 젖힘 → 돌진(lunge) 0.09초 → 패리.
 *   패리 = 정지 0.22초, trauma +0.3, 적을 초속 420으로 밀어냄, 화면 흰색 0.04초, 그로기 즉시,
 *   '패리' 글자, 노란 링(반지름 140), 사방으로 불꽃 22개(초속 300~900, 수명 0.2~0.35),
 *   금속음 = 삼각파 2400→2300Hz 0.5초(0.25) + 사인 3600→3500Hz 0.35초(0.12)
 * 차이: 작업대는 시연용이라 돌진 끝에 '항상' 패리가 성공함. 여기서는 input()을 받아
 *   돌진 시작 전 window초 ~ 돌진 끝 사이 입력만 성공으로 침(auto:true면 작업대처럼 자동 성공)
 */
var FX_parry = (function () {
  var defaults = { teleTime: 0.5, lungeTime: 0.09, window: 0.15, auto: false, freeze: 0.22, trauma: 0.3, pushSpeed: 420, whiteSec: 0.04, sparks: 22, ringRadius: 140 };
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var ac = o.audioContext, ctr = null, P = [], ring = null, white = 0, time = 0, cx = 0, cy = 0;
    function tone(f0, f1, dur, vol, type) {
      if (!ac || ac.state !== 'running') return;
      var osc = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      osc.type = type; osc.frequency.setValueAtTime(f0, t); osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g); g.connect(o.output || ac.destination); osc.start(); osc.stop(t + dur + 0.02);
    }
    function success() {
      ctr = null; white = o.whiteSec; ring = { t: 0 };
      for (var i = 0; i < o.sparks; i++) { var a = rnd(0, Math.PI * 2), sp = rnd(300, 900); P.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rnd(0.2, 0.35), t: 0 }); }
      tone(2400, 2300, 0.5, 0.25, 'triangle'); tone(3600, 3500, 0.35, 0.12, 'sine');
      if (o.onParry) o.onParry({ freeze: o.freeze, trauma: o.trauma, pushSpeed: o.pushSpeed, x: cx, y: cy });
    }
    var api = {
      // 적 반격 시작. x, y: 부딪히는 지점(불꽃·링 위치)
      trigger: function (x, y) { ctr = { ph: 'tele', t: 0 }; cx = x || 0; cy = y || 0; },
      // 플레이어 막기 입력. 성공하면 true
      input: function () {
        if (!ctr) return false;
        var ok = ctr.ph === 'lunge' || (ctr.ph === 'tele' && ctr.t > o.teleTime - o.window);
        if (ok) success();
        return ok;
      },
      update: function (g, dt) {
        dt = dt == null ? g : dt; time += dt; white -= dt;
        if (ctr && g > 0) {
          ctr.t += g;
          if (ctr.ph === 'tele' && ctr.t > o.teleTime) { ctr.ph = 'lunge'; ctr.t = 0; }
          else if (ctr.ph === 'lunge' && ctr.t > o.lungeTime) {
            if (o.auto) success(); else { ctr = null; if (o.onFail) o.onFail(); }
          }
        }
        var k = Math.pow(0.9, g * 60);
        for (var i = P.length - 1; i >= 0; i--) { var p = P[i]; p.t += g; if (p.t >= p.life) { P.splice(i, 1); continue; } p.x += p.vx * g; p.y += p.vy * g; p.vx *= k; p.vy *= k; }
        if (ring && (ring.t += g) >= 0.35) ring = null;
      },
      // 적 몸 기울기(예고 때 젖힘, 돌진 때 앞으로)
      tilt: function () {
        if (!ctr) return 0;
        return ctr.ph === 'tele' ? 0.25 * Math.min(1, ctr.t / 0.2) : 0.25 - 0.6 * Math.min(1, ctr.t / o.lungeTime);
      },
      phase: function () { return ctr ? ctr.ph : null; },
      // 월드 그리기: 경고 표시(ex, ey = 적 머리 옆), 불꽃, 링
      draw: function (ctx, ex, ey) {
        if (ctr && ctr.ph === 'tele' && Math.floor(time * 16) % 2 === 0 && ex != null) {
          ctx.fillStyle = '#ff3b5c'; ctx.beginPath(); ctx.moveTo(ex, ey - 14); ctx.lineTo(ex + 6, ey - 2); ctx.lineTo(ex - 6, ey - 2); ctx.fill();
          ctx.beginPath(); ctx.arc(ex, ey, 8, 0, Math.PI * 2); ctx.fill();
        }
        if (ring) { var u = ring.t / 0.35; ctx.strokeStyle = 'rgba(255,225,77,' + (1 - u) + ')'; ctx.lineWidth = 10 * (1 - u) + 1; ctx.beginPath(); ctx.arc(cx, cy, o.ringRadius * (1 - Math.pow(1 - u, 3)), 0, Math.PI * 2); ctx.stroke(); }
        ctx.strokeStyle = '#fff6c2'; ctx.lineCap = 'round';
        P.forEach(function (p) { ctx.lineWidth = 4 * (1 - p.t / p.life); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.025, p.y - p.vy * 0.025); ctx.stroke(); });
      },
      // 화면 전체 흰 번쩍임(HUD 단계)
      drawScreen: function (ctx, w, h) { if (white > 0) { ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(0, 0, w || 800, h || 450); } }
    };
    return api;
  }

  return { id: 'parry', needs: ['적 공격 시작·플레이어 막기 입력', '히트스톱·흔들림·넉백 콜백', '2D 캔버스', 'Web Audio(선택)', '게임 dt'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_parry;

/* 사용 예
 * var pr = FX_parry.create({ audioContext: ac, onParry: function (r) { stop.atLeast(r.freeze); shake.trigger(r.trauma); kb.push(r.pushSpeed); poise.breakNow(); } });
 * enemyStartsAttack: pr.trigger(430, 250);
 * onBlockButton: pr.input();
 * frame: pr.update(g, dt); enemy.rotation = pr.tilt(); pr.draw(ctx, ex - 42, ey - 100); pr.drawScreen(ctx, 800, 450);
 */
