/* FX_graze — 스침 보상 (graze)
 * 설명: 탄이 몸을 아슬하게 스치면 불꽃과 게이지 보상
 * 호스트가 줄 것: 적 탄 목록({x, y} — 탄마다 'gz' 표시를 붙임), 플레이어 위치, 보상 처리(콜백), 2D 캔버스, Web Audio(선택), 게임 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-horde.js): 탄과 플레이어 거리 < 10 이면 피격(이 모듈 밖에서 처리),
 *   < 30 이고 그 탄이 아직 스친 적 없으면 스침: 카운터 +1, 하늘색(#9fe0ff) 불꽃 6개(초속 최대 220),
 *   '스침' 글자(플레이어 오른쪽 위), 소리 삼각파 2200→2600Hz 0.06초(0.06). 탄 하나당 한 번만
 */
var FX_graze = (function () {
  var defaults = { hitRadius: 10, grazeRadius: 30, color: '#9fe0ff', label: '스침' };
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var ac = o.audioContext, count = 0, parts = [], words = [];
    var api = {
      // 스침 하나를 직접 일으킴(위치는 플레이어)
      trigger: function (px, py) {
        px = px || 0; py = py || 0; count++;
        for (var i = 0; i < 6; i++) { var a = rnd(0, Math.PI * 2), v = rnd(0.3, 1) * 220; parts.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: rnd(0.25, 0.5) }); }
        words.push({ x: px + 24, y: py - 30, t: 0 });
        if (ac && ac.state === 'running') {
          var osc = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
          osc.type = 'triangle'; osc.frequency.setValueAtTime(2200, t); osc.frequency.exponentialRampToValueAtTime(2600, t + 0.06);
          g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
          osc.connect(g); g.connect(o.output || ac.destination); osc.start(); osc.stop(t + 0.08);
        }
        if (o.onGraze) o.onGraze(count);
      },
      // 탄 목록 검사. 스친 탄 수를 돌려줌
      check: function (bullets, px, py) {
        var n = 0;
        (bullets || []).forEach(function (b) {
          var d = Math.hypot(b.x - px, b.y - py);
          if (d >= o.hitRadius && d < o.grazeRadius && !b.gz) { b.gz = true; api.trigger(px, py); n++; }
        });
        return n;
      },
      count: function () { return count; },
      update: function (g) {
        var k = Math.pow(0.9, g * 60);
        for (var i = parts.length - 1; i >= 0; i--) { var p = parts[i]; if ((p.t += g) >= p.life) { parts.splice(i, 1); continue; } p.x += p.vx * g; p.y += p.vy * g; p.vx *= k; p.vy *= k; }
        for (var j = words.length - 1; j >= 0; j--) if ((words[j].t += g) >= 0.9) words.splice(j, 1);
      },
      draw: function (ctx) {
        ctx.fillStyle = o.color;
        parts.forEach(function (p) { ctx.globalAlpha = 1 - p.t / p.life; ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2); ctx.fill(); });
        words.forEach(function (w) {
          ctx.globalAlpha = w.t > 0.6 ? 1 - (w.t - 0.6) / 0.3 : 1; ctx.font = "18px 'Black Han Sans', sans-serif"; ctx.textAlign = 'center';
          ctx.lineWidth = 4; ctx.strokeStyle = '#11163a'; ctx.strokeText(o.label, w.x, w.y - w.t * 24); ctx.fillStyle = o.color; ctx.fillText(o.label, w.x, w.y - w.t * 24);
        });
        ctx.globalAlpha = 1;
      }
    };
    return api;
  }

  return { id: 'graze', needs: ['적 탄 목록', '플레이어 위치', '보상 콜백', '2D 캔버스', 'Web Audio(선택)', '게임 dt'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_graze;

/* 사용 예
 * var gz = FX_graze.create({ audioContext: ac, onGraze: function () { meter += 5; } });
 * frame: gz.check(enemyBullets, player.x, player.y); gz.update(g); gz.draw(ctx);
 */
