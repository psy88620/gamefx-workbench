/* FX_sfxhit — 타격음 (hit sound)
 * 설명: 닿는 순간 짧고 단단한 소리
 * 호스트가 줄 것: Web Audio AudioContext (사용자 클릭 뒤 resume된 것), 출력 노드(선택)
 * 파라미터: volumePct 기본 70 (최소 10 ~ 최대 100, 단위 %)
 * 작업대 원본(core.js sfxHit): 녹음 파일 없이 합성.
 *   ① 잡음 0.12초(뒤로 갈수록 (1-i/n)² 로 작아지는 백색잡음) → 대역 통과 2200Hz(치명타 3200Hz), Q 0.8
 *   ② 삼각파 900Hz → 260Hz 0.07초 미끄러짐, 크기는 ①의 절반, 0.08초 감쇠
 *   크기 v = volumePct/100 × 0.6. 소리 끝은 지수 감쇠(0.0001까지). cents를 주면 둘 다 음높이를 올림(콤보 피치)
 */
var FX_sfxhit = (function () {
  var defaults = { volumePct: 70 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var ac = o.audioContext, out = o.output, noiseBuf = null;
    function ready() { return ac && ac.state === 'running'; }
    function env(node, peak, dur) {
      var g = ac.createGain(), t = ac.currentTime;
      g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      node.connect(g); g.connect(out || ac.destination); return g;
    }
    function noise() {
      if (noiseBuf) return noiseBuf;
      noiseBuf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.12), ac.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
      return noiseBuf;
    }
    return {
      // crit: 더 날카로운 소리, cents: 음높이 올림(100 = 반음)
      trigger: function (crit, cents) {
        if (!ready()) return false;
        cents = cents || 0;
        var v = o.volumePct / 100 * 0.6, t = ac.currentTime;
        var n = ac.createBufferSource(), bp = ac.createBiquadFilter();
        n.buffer = noise(); n.detune.value = cents; bp.type = 'bandpass'; bp.frequency.value = crit ? 3200 : 2200; bp.Q.value = 0.8;
        n.connect(bp); env(bp, v, 0.12); n.start();
        var osc = ac.createOscillator(); osc.type = 'triangle';
        osc.frequency.setValueAtTime(900, t); osc.frequency.exponentialRampToValueAtTime(260, t + 0.07); osc.detune.value = cents;
        env(osc, v * 0.5, 0.08); osc.start(); osc.stop(t + 0.1);
        return true;
      },
      update: function () { }
    };
  }

  return { id: 'sfxhit', needs: ['Web Audio AudioContext'], liveParam: 'volumePct', defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_sfxhit;

/* 사용 예
 * var ac = new AudioContext();  // 첫 클릭 때 ac.resume()
 * var hitSnd = FX_sfxhit.create({ audioContext: ac, volumePct: 70 });
 * onHit(function (h) { hitSnd.trigger(h.crit); });
 */
