/* FX_hitmark — 히트마커 (hit marker)
 * 설명: 원거리 명중 때 조준점에 짧은 X와 틱 소리, 처치는 다른 색
 * 호스트가 줄 것: 명중 위치(조준점), 처치 여부, 2D 캔버스, Web Audio(선택), 실제 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-arena.js): 0.2초 동안 X 모양 선 4개 — 가운데 6px 비우고 길이 9 + 4·(1-u) (줄어듦),
 *   굵기 3. 일반 흰색, 처치 빨강(#ff3b5c). 소리: 사각파 3000Hz(처치 1800Hz) 0.03초, 크기 0.12
 */
var FX_hitmark = (function () {
  var defaults = { life: 0.2, gap: 6, length: 9, color: '#ffffff', killColor: '#ff3b5c' };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var ac = o.audioContext, marks = [];
    return {
      trigger: function (x, y, kill) {
        marks.push({ x: x || 0, y: y || 0, t: 0, kill: !!kill });
        if (ac && ac.state === 'running') {
          var f = kill ? 1800 : 3000, osc = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
          osc.type = 'square'; osc.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
          osc.connect(g); g.connect(o.output || ac.destination); osc.start(); osc.stop(t + 0.05);
        }
      },
      update: function (dt) { for (var i = marks.length - 1; i >= 0; i--) if ((marks[i].t += dt) >= o.life) marks.splice(i, 1); },
      draw: function (ctx) {
        ctx.lineWidth = 3;
        marks.forEach(function (m) {
          ctx.strokeStyle = m.kill ? o.killColor : o.color;
          var g = o.gap, l = o.length + 4 * (1 - m.t / o.life);
          [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (s) {
            ctx.beginPath(); ctx.moveTo(m.x + s[0] * g, m.y + s[1] * g); ctx.lineTo(m.x + s[0] * (g + l), m.y + s[1] * (g + l)); ctx.stroke();
          });
        });
      }
    };
  }

  return { id: 'hitmark', needs: ['명중 위치(조준점)', '2D 캔버스', 'Web Audio(선택)'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_hitmark;

/* 사용 예
 * var hm = FX_hitmark.create({ audioContext: ac });
 * onBulletHit(e): hm.trigger(crosshair.x, crosshair.y, e.hp <= 0);
 * frame: hm.update(dt); hm.draw(ctx);
 */
