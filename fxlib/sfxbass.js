/* FX_sfxbass — 저음 보강 (bass thump)
 * 설명: 배에 울리는 저음 한 겹
 * 호스트가 줄 것: Web Audio AudioContext, 출력 노드(선택)
 * 파라미터: volumePct 기본 60 (최소 10 ~ 최대 100, 단위 %)
 * 작업대 원본(core.js sfxHit): 사인파 120Hz → 42Hz 로 0.22초 동안 지수 미끄러짐,
 *   크기 volumePct/100 × 0.9 에서 지수 감쇠. 타격음(FX_sfxhit)과 같은 순간에 겹쳐 냄
 */
var FX_sfxbass = (function () {
  var defaults = { volumePct: 60, from: 120, to: 42, duration: 0.22 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var ac = o.audioContext, out = o.output;
    return {
      trigger: function () {
        if (!ac || ac.state !== 'running') return false;
        var osc = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
        osc.type = 'sine'; osc.frequency.setValueAtTime(o.from, t); osc.frequency.exponentialRampToValueAtTime(o.to, t + o.duration);
        g.gain.setValueAtTime(o.volumePct / 100 * 0.9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + o.duration);
        osc.connect(g); g.connect(out || ac.destination); osc.start(); osc.stop(t + o.duration + 0.02);
        return true;
      },
      update: function () { }
    };
  }

  return { id: 'sfxbass', needs: ['Web Audio AudioContext'], liveParam: 'volumePct', defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_sfxbass;

/* 사용 예
 * var bass = FX_sfxbass.create({ audioContext: ac, volumePct: 60 });
 * onHit(function () { hitSnd.trigger(); bass.trigger(); });
 */
