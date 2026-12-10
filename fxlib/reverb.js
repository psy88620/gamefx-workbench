/* FX_reverb — 공간 잔향 (reverb zones)
 * 설명: 복도·동굴·교실마다 다른 울림
 * 호스트가 줄 것: Web Audio AudioContext, 효과음 노드(잔향에 보낼 소리), 지금 있는 공간 이름
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(core.js audioOn/env): 임펄스 응답을 녹음 없이 만듦 — 1.6초 길이 스테레오 백색잡음에
 *   (1 - i/길이)³ 감쇠를 곱한 버퍼를 ConvolverNode에 넣고, 젖은 소리 게인 0.55로 출력.
 *   모든 효과음이 원래 소리(dry)와 함께 이 잔향(wet)으로도 보내짐
 * 차이: 작업대는 공간 하나(1.6초)뿐. 여기서는 같은 방식으로 zones 표(길이·감쇠 지수·wet)를 두고
 *   setZone()으로 바꿀 수 있게 함. 'hall' 프리셋이 작업대 값과 같음
 */
var FX_reverb = (function () {
  var defaults = {
    zone: 'hall',
    zones: { hall: { len: 1.6, decay: 3, wet: 0.55 }, corridor: { len: 0.9, decay: 2, wet: 0.45 }, cave: { len: 3.2, decay: 2.2, wet: 0.7 }, classroom: { len: 0.5, decay: 4, wet: 0.3 } }
  };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var ac = o.audioContext, verb = null, wet = null, zone = null;
    function build(z) {
      var len = Math.max(1, Math.floor(ac.sampleRate * z.len)), ir = ac.createBuffer(2, len, ac.sampleRate);
      for (var c = 0; c < 2; c++) { var b = ir.getChannelData(c); for (var i = 0; i < len; i++) b[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, z.decay); }
      return ir;
    }
    var api = {
      // 공간 바꾸기
      setZone: function (name) {
        if (!ac) return; var z = o.zones[name] || o.zones.hall; zone = name;
        if (!verb) { verb = ac.createConvolver(); wet = ac.createGain(); verb.connect(wet); wet.connect(o.output || ac.destination); }
        verb.buffer = build(z); wet.gain.value = z.wet;
      },
      // 효과음 노드를 잔향으로도 보냄 (원래 출력 연결은 그대로 둠)
      send: function (node) { if (!verb) api.setZone(o.zone); if (verb && node) node.connect(verb); },
      input: function () { if (!verb) api.setZone(o.zone); return verb; },
      zone: function () { return zone; },
      trigger: function (name) { api.setZone(name || o.zone); },
      update: function () { }
    };
    return api;
  }

  return { id: 'reverb', needs: ['Web Audio AudioContext', '효과음 노드', '공간 이름'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_reverb;

/* 사용 예
 * var rv = FX_reverb.create({ audioContext: ac });
 * rv.setZone('cave');
 * function playSfx(node) { var g = ac.createGain(); node.connect(g); g.connect(ac.destination); rv.send(g); }
 */
