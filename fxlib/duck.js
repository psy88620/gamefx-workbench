/* FX_duck — 사운드 덕킹 (audio ducking)
 * 설명: 강타·폭발 순간 배경음을 잠깐 낮춰 타격음이 뚫고 나오게
 * 호스트가 줄 것: Web Audio AudioContext와 배경음(음악) 버스의 GainNode
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(core.js sfxHit): 맞는 순간 배경음 게인을 0.05 → 0.012 (약 -12dB)로 즉시 낮추고
 *   0.35초 동안 직선으로 원래 0.05까지 되돌림. 이전 예약은 취소하고 다시 시작
 */
var FX_duck = (function () {
  var defaults = { normal: 0.05, ducked: 0.012, release: 0.35 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var ac = o.audioContext, bus = o.musicGain;
    return {
      trigger: function () {
        if (!ac || !bus || ac.state !== 'running') return false;
        var t = ac.currentTime;
        bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(o.ducked, t); bus.gain.linearRampToValueAtTime(o.normal, t + o.release);
        return true;
      },
      update: function () { }
    };
  }

  return { id: 'duck', needs: ['Web Audio AudioContext', '배경음 GainNode'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_duck;

/* 사용 예
 * var music = ac.createGain(); music.gain.value = 0.05; music.connect(ac.destination); bgm.connect(music);
 * var duck = FX_duck.create({ audioContext: ac, musicGain: music });
 * onHeavyHit: duck.trigger();
 */
