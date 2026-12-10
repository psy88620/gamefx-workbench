/* FX_dynmusic — 전투 강도 음악 (adaptive music layers)
 * 설명: 적 수·위기도에 따라 드럼·베이스 층을 더하고 뺌
 * 호스트가 줄 것: 강도 0~1 (예: 적 수/40, 연타 수/8), Web Audio AudioContext, 실제 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(core.js music): 0.25초마다 한 박(120 BPM 8분음표).
 *   강도 > 0.2: 짝수 박에 킥(사인 150→45Hz 0.16초, 0.5)
 *   강도 > 0.5: 홀수 박에 하이햇(잡음 대역통과 7000Hz 0.04초, 0.12)
 *   강도 > 0.8: 4박마다 베이스(톱니파 55Hz 0.22초, 0.25)
 *   훈련장은 강도 = min(1, 연타/8), 무리 전투는 min(1, 적 수/40)
 */
var FX_dynmusic = (function () {
  var defaults = { beat: 0.25, kickAt: 0.2, hatAt: 0.5, bassAt: 0.8 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var ac = o.audioContext, beatT = 0, beatN = 0, level = 0, noiseBuf = null, played = [];
    function out() { return o.output || ac.destination; }
    function tone(f0, f1, dur, vol, type) {
      var osc = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
      osc.type = type || 'sine'; osc.frequency.setValueAtTime(f0, t); if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g); g.connect(out()); osc.start(); osc.stop(t + dur + 0.02);
    }
    function hiss(freq, dur, vol) {
      if (!noiseBuf) { noiseBuf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.12), ac.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2); }
      var n = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
      n.buffer = noiseBuf; bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 0.8;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      n.connect(bp); bp.connect(g); g.connect(out()); n.start();
    }
    return {
      // 강도 0~1
      trigger: function (lv) { level = Math.max(0, Math.min(1, lv == null ? 1 : lv)); },
      // 이번 박에 낸 층 이름들(디버그·시각화용)
      lastBeat: function () { return played; },
      update: function (dt) {
        beatT -= dt; if (beatT > 0) return; beatT += o.beat; beatN++;
        played = [];
        if (level > o.kickAt && beatN % 2 === 0) played.push('kick');
        if (level > o.hatAt && beatN % 2 === 1) played.push('hat');
        if (level > o.bassAt && beatN % 4 === 0) played.push('bass');
        if (!ac || ac.state !== 'running') return;
        if (played.indexOf('kick') >= 0) tone(150, 45, 0.16, 0.5);
        if (played.indexOf('hat') >= 0) hiss(7000, 0.04, 0.12);
        if (played.indexOf('bass') >= 0) tone(55, 55, 0.22, 0.25, 'sawtooth');
      }
    };
  }

  return { id: 'dynmusic', needs: ['강도 0~1', 'Web Audio AudioContext'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_dynmusic;

/* 사용 예
 * var dm = FX_dynmusic.create({ audioContext: ac });
 * frame: dm.trigger(Math.min(1, enemies.length / 40)); dm.update(dt);
 */
