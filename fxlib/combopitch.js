/* FX_combopitch — 콤보 피치 상승 (combo pitch ramp)
 * 설명: 연타할수록 타격음·획득음 음높이를 조금씩 올림
 * 호스트가 줄 것: 연타 수(또는 획득 순번), 소리를 내는 쪽에서 detune/주파수를 받는 구조.
 *   획득음을 여기서 바로 내려면 Web Audio AudioContext
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(core.js sfxHit/sfxCoin): 타격음은 detune = min(12, 연타)·100 cents (반음씩, 최대 한 옥타브).
 *   획득음은 1320Hz × (1 + (순번 % 6)·0.06) 로 6개마다 처음으로 돌아가는 계단. 사각파 0.08초, 크기 0.06
 */
var FX_combopitch = (function () {
  var defaults = { maxSteps: 12, centsPerStep: 100, coinBase: 1320, coinStep: 0.06, coinCycle: 6 };

  function hitCents(combo, o) { o = o || defaults; return Math.min(o.maxSteps, combo || 0) * o.centsPerStep; }
  function coinFreq(i, o) { o = o || defaults; return o.coinBase * (1 + ((i || 0) % o.coinCycle) * o.coinStep); }

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var ac = o.audioContext, n = 0;
    return {
      hitCents: function (combo) { return hitCents(combo, o); },
      coinFreq: function (i) { return coinFreq(i, o); },
      // 획득음 한 번 (순번 i, 안 주면 내부 카운터)
      trigger: function (i) {
        i = i == null ? ++n : i;
        var f = coinFreq(i, o);
        if (!ac || ac.state !== 'running') return f;
        var osc = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
        osc.type = 'square'; osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
        osc.connect(g); g.connect(o.output || ac.destination); osc.start(); osc.stop(t + 0.1);
        return f;
      },
      update: function () { }
    };
  }

  return { id: 'combopitch', needs: ['연타 수', '소리 detune(또는 AudioContext)'], liveParam: null, defaults: defaults, create: create, hitCents: hitCents, coinFreq: coinFreq };
})();
if (typeof module !== 'undefined') module.exports = FX_combopitch;

/* 사용 예
 * var cp = FX_combopitch.create({ audioContext: ac });
 * onHit: hitSnd.trigger(crit, cp.hitCents(combo.trigger()));   // FX_sfxhit의 cents 인자
 * onCoin: cp.trigger(gold);
 */
