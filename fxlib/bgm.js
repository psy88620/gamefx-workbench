/* FX_bgm — 배경음악 루프 (music loops + crossfade)
 * 설명: 장면마다 마을·던전 곡을 이어 틀고, 보스가 나오면 보스 곡으로 겹쳐 넘김
 * 호스트가 줄 것: Web Audio AudioContext, 곡 AudioBuffer 목록(이름 → 버퍼)
 * 파라미터: 음량 volume 10~100% (기본 60)
 * 작업대 원본(core.js bgm): 같은 곡이면 아무것도 안 함. 바뀌면 이전 곡은 0.25초 시정수로 줄여 1.2초 뒤 멈추고,
 *   새 곡은 loop=true로 0에서 0.8초 동안 volume/100×0.35까지 올림. null이면 끔
 */
var FX_bgm = (function () {
  var defaults = { volume: 60, fadeIn: 0.8, fadeOut: 0.25, scale: 0.35 };
  function create(opts) {
    var o = Object.assign({}, defaults, opts), ac = o.audioContext, bufs = o.buffers || {}, now = null, src = null, gain = null;
    function play(name) {
      if (name === now) return true;
      if (!ac || ac.state !== 'running') return false;
      var t = ac.currentTime;
      if (src) { var s = src; gain.gain.setTargetAtTime(0, t, o.fadeOut); setTimeout(function () { try { s.stop(); } catch (e) { /* 이미 멈춤 */ } }, o.fadeOut * 5000); }
      now = name; src = gain = null;
      if (!name || !bufs[name]) return !name;
      src = ac.createBufferSource(); gain = ac.createGain(); src.buffer = bufs[name]; src.loop = true;
      gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(o.volume / 100 * o.scale, t + o.fadeIn);
      src.connect(gain); gain.connect(o.destination || ac.destination); src.start(); return true;
    }
    return {
      play: play, now: function () { return now; }, gain: function () { return gain; },   // gain: 덕킹(FX_duck)에 넘길 버스
      trigger: function (name) { return play(name || null); },
      update: function () { }
    };
  }
  return { id: 'bgm', needs: ['Web Audio AudioContext', '곡 AudioBuffer 목록(이름 → 버퍼)'], liveParam: 'volume', defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_bgm;

/* 사용 예
 * var music = FX_bgm.create({ audioContext: ac, buffers: { town: townBuf, dungeon: dunBuf, boss: bossBuf } });
 * frame: music.play(boss ? 'boss' : 'dungeon');
 */
