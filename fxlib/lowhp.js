/* FX_lowhp — 저체력 경고 (low HP state)
 * 설명: 심장 박동음·채도 감소·가장자리 박동으로 위기 알림
 * 호스트가 줄 것: 체력 비율(0~1), 월드 그리기에 걸 ctx.filter(채도), 2D 캔버스(HUD 가장자리), Web Audio(선택), 실제 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-horde.js): 체력 25% 미만이면
 *   ① 0.75초마다 심장 박동 두 번: 사인 62→40Hz 0.12초(0.6), 0.16초 뒤 58→38Hz 0.1초(0.45)
 *   ② 월드를 ctx.filter = 'saturate(.3)'로 그림
 *   ③ 화면 가장자리 붉은 비네트: 가운데 반지름 160 투명 → 470에서 rgba(255,0,40, 0.25 + 0.3·p),
 *      p = 0.5 + 0.5·sin(시간·8.4) (약 80 BPM 박동)
 * 차이: 두 번째 박동은 setTimeout 대신 Web Audio 예약 시간(+0.16초)으로 냄
 */
var FX_lowhp = (function () {
  var defaults = { threshold: 0.25, beatEvery: 0.75, saturate: 0.3 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var ac = o.audioContext, ratio = 1, beatT = 0, time = 0;
    function thump(f0, f1, dur, vol, delay) {
      var osc = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (delay || 0);
      osc.frequency.setValueAtTime(f0, t); osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g); g.connect(o.output || ac.destination); osc.start(t); osc.stop(t + dur + 0.02);
    }
    var api = {
      // 체력 비율 알려 주기 (0~1)
      trigger: function (hpRatio) { ratio = hpRatio == null ? 0.1 : hpRatio; },
      low: function () { return ratio < o.threshold; },
      update: function (dt) {
        time += dt;
        if (!api.low() || (beatT -= dt) > 0) return;
        beatT = o.beatEvery;
        if (ac && ac.state === 'running') { thump(62, 40, 0.12, 0.6, 0); thump(58, 38, 0.1, 0.45, 0.16); }
        if (o.onBeat) o.onBeat();
      },
      // 월드를 그릴 때 ctx.filter에 넣을 값
      filter: function () { return api.low() ? 'saturate(' + o.saturate + ')' : 'none'; },
      draw: function (ctx, w, h) {
        if (!api.low()) return;
        w = w || 800; h = h || 450;
        var p = 0.5 + 0.5 * Math.sin(time * 8.4), r0 = Math.min(w, h) * 0.356, r1 = Math.hypot(w, h) / 2 * 1.025;
        var gr = ctx.createRadialGradient(w / 2, h / 2, r0, w / 2, h / 2, r1);
        gr.addColorStop(0, 'rgba(255,0,40,0)'); gr.addColorStop(1, 'rgba(255,0,40,' + (0.25 + 0.3 * p) + ')');
        ctx.fillStyle = gr; ctx.fillRect(0, 0, w, h);
      }
    };
    return api;
  }

  return { id: 'lowhp', needs: ['체력 비율', 'ctx.filter(채도)', '2D 캔버스(HUD)', 'Web Audio(선택)'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_lowhp;

/* 사용 예
 * var lh = FX_lowhp.create({ audioContext: ac });
 * frame: lh.trigger(player.hp / player.maxHp); lh.update(dt);
 *        ctx.filter = lh.filter(); drawWorld(); ctx.filter = 'none'; lh.draw(ctx, 800, 450);
 */
