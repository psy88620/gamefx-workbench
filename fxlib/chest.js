/* FX_chest — 상자 열기 기대감 (chest open anticipation)
 * 설명: 흔들림→틈새로 빛→팡 열림 3단계로 뜸 들이기, 등급이 높을수록 길게
 * 호스트가 줄 것: 상자 그리기(닫힘/열림 그림 — 없으면 도형), 바닥 y, 열릴 때 보상 생성(콜백, 예: FX_coinburst),
 *   2D 캔버스, Web Audio(선택), 게임 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-arena.js chest/drawChest/chestLight):
 *   fall: 중력 1800으로 떨어져 바닥에 닿으면 먼지·쿵 소리(110→60Hz)
 *   shake 0.55초: x 흔들림 sin(t·60)·3·min(1, 3t), 회전 sin(t·50)·0.06
 *   glow 0.45초: 뚜껑 틈(seam, 상자 위 44px)에서 가는 빛(가로 44, 세로 7+4k)과 은은한 빛무리,
 *     작은 반짝이 4개가 떠오름. 소리 600→1200Hz 삼각파
 *   open 1.6초: 처음 0.18초 큰 섬광, 금빛 빛무리가 1.1초 동안 식고, 빛기둥 0.8초, 반짝이 12개가 흔들리며 떠오름.
 *     열리는 순간 onOpen(보상), 소리 880→1760Hz 사각파. 1.2초부터 0.4초 동안 사라짐
 * 차이: 작업대에는 등급이 없음(항상 위 시간). 여기서는 rarity 배율로 shake·glow 시간을 늘림(기본 1 = 작업대와 같음).
 *   빛 그림(fx_spark)은 원형 그라디언트 점으로 대신 그림
 */
var FX_chest = (function () {
  var defaults = { groundY: 360, gravity: 1800, shakeTime: 0.55, glowTime: 0.45, openTime: 1.6, rarity: 1, seam: -44 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var ac = o.audioContext, c = null;
    function tone(f0, f1, dur, vol, type) {
      if (!ac || ac.state !== 'running') return;
      var osc = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      osc.type = type || 'sine'; osc.frequency.setValueAtTime(f0, t); osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g); g.connect(o.output || ac.destination); osc.start(); osc.stop(t + dur + 0.02);
    }
    function bloom(ctx, x, y, rx, ry, a) {
      if (a <= 0) return;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.scale(1, ry / rx);
      var g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, 'rgba(255,214,120,' + a + ')'); g.addColorStop(0.4, 'rgba(255,170,60,' + a * 0.45 + ')'); g.addColorStop(1, 'rgba(255,140,40,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    function sparkle(ctx, x, y, r, a) { bloom(ctx, x, y, Math.max(1, r), Math.max(1, r), Math.max(0, Math.min(1, a))); }
    var api = {
      // x: 상자 x, y: 떨어지기 시작할 높이. rarity: 1 보통, 2면 기다림 2배
      trigger: function (x, y, rarity) { c = { x: x || 0, y: y == null ? 160 : y, vy: 0, ph: 'fall', t: 0, k: rarity || o.rarity }; },
      phase: function () { return c ? c.ph : null; },
      // 초점 이동(FX_focus)을 켤 구간: 흔들림·빛 단계
      wantsFocus: function () { return !!c && (c.ph === 'shake' || c.ph === 'glow'); },
      update: function (g) {
        if (!c) return;
        c.t += g;
        if (c.ph === 'fall') { c.vy += o.gravity * g; c.y += c.vy * g; if (c.y >= o.groundY) { c.y = o.groundY; c.ph = 'shake'; c.t = 0; tone(110, 60, 0.12, 0.4); if (o.onLand) o.onLand(c.x, c.y); } }
        else if (c.ph === 'shake' && c.t > o.shakeTime * c.k) { c.ph = 'glow'; c.t = 0; tone(600, 1200, 0.45, 0.08, 'triangle'); }
        else if (c.ph === 'glow' && c.t > o.glowTime * c.k) { c.ph = 'open'; c.t = 0; tone(880, 1760, 0.2, 0.15, 'square'); if (o.onOpen) o.onOpen(c.x, o.groundY - 30); }
        else if (c.ph === 'open' && c.t > o.openTime) c = null;
      },
      // drawBox(ctx, open): 원점(상자 밑 가운데)에 상자를 그리는 함수(선택)
      draw: function (ctx, drawBox) {
        if (!c) return;
        var open = c.ph === 'open', sh = c.ph === 'shake' ? Math.sin(c.t * 60) * 3 * Math.min(1, c.t * 3) : 0;
        var fade = open && c.t > 1.2 ? 1 - (c.t - 1.2) / 0.4 : 1, seam = o.seam;
        ctx.save(); ctx.globalAlpha = Math.max(0, fade); ctx.translate(c.x + sh, c.y);
        ctx.save(); if (c.ph === 'shake') ctx.rotate(Math.sin(c.t * 50) * 0.06);
        if (drawBox) drawBox(ctx, open && c.t > 0.05);
        else {
          ctx.fillStyle = '#7a4a1a'; ctx.fillRect(-30, -34, 60, 34); ctx.fillStyle = '#ffe14d'; ctx.fillRect(-30, -20, 60, 5); ctx.fillRect(-4, -26, 8, 12);
          ctx.save(); ctx.translate(-30, -34);
          if (open) ctx.rotate(-1.9 * (1 - Math.pow(1 - Math.min(1, c.t / 0.15), 3))); else if (c.ph === 'glow') ctx.rotate(-0.12);
          ctx.fillStyle = '#93602a'; ctx.fillRect(0, -16, 60, 16); ctx.restore();
        }
        ctx.restore();
        var i, u;
        if (c.ph === 'glow') {
          var k = c.t / (o.glowTime * c.k), fl = 0.8 + 0.2 * Math.sin(c.t * 40);
          bloom(ctx, 0, seam, 44, 7 + 4 * k, 0.9 * k * fl);
          bloom(ctx, 0, seam - 6, 60, 30, 0.25 * k);
          for (i = 0; i < 4; i++) { u = (c.t * 2.2 + i / 4) % 1; sparkle(ctx, -24 + i * 16, seam - 4 - u * 26, 5 * (1 - u), (1 - u) * k); }
        }
        if (open) {
          var t = c.t;
          if (t < 0.18) sparkle(ctx, 0, seam - 6, (160 * (1 - t / 0.18) + 30) / 2, 1 - t / 0.18);
          bloom(ctx, 0, seam, 90, 60, 0.7 * Math.max(0, 1 - t / 1.1));
          bloom(ctx, 0, seam - 30, 26, 70, 0.35 * Math.max(0, 1 - t / 0.8));
          for (i = 0; i < 12; i++) {
            var d = (i * 0.37) % 1; u = (t - d * 0.4) / 1.1; if (u <= 0 || u >= 1) continue;
            var x = Math.sin(i * 2.3) * 30 + Math.sin(t * 5 + i) * 6, y = seam - 6 - u * (60 + (i % 3) * 22);
            sparkle(ctx, x, y, (3 + (i % 4) * 1.5) * (0.6 + 0.4 * Math.sin(t * 25 + i)), 1 - u);
          }
        }
        ctx.restore();
      }
    };
    return api;
  }

  return { id: 'chest', needs: ['상자 그림(선택)', '바닥 높이', '보상 생성 콜백', '2D 캔버스', 'Web Audio(선택)', '게임 dt'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_chest;

/* 사용 예
 * var ch = FX_chest.create({ audioContext: ac, groundY: 360, onOpen: function (x, y) { coins.trigger(x, y, 8); } });
 * onKill(e): ch.trigger(e.x, 160, e.isBoss ? 2 : 1);
 * frame: ch.update(g); ch.draw(ctx, function (c, open) { c.drawImage(open ? chestOpenImg : chestImg, -36, -66, 72, 72); });
 */
