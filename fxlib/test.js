/* fxlib 점검: node fxlib/test.js
 * 1) 무대 연출 72개(data.js LIVE) 모두 파일이 있고, <script>처럼 읽었을 때 전역 FX_<id>가 생기는지
 * 2) require로 읽은 export가 같은 id·defaults·create를 갖는지, LIVE 기본값과 defaults가 맞는지
 * 3) 가짜 캔버스 ctx·가짜 AudioContext로 create → trigger → update(1/60) 여러 번 → draw 가 오류 없이 도는지
 * 4) 몇몇 연출은 값까지 확인(히트스톱 정지, 스틱 곡선, 공간 해시, 방 생성 등)
 */
'use strict';
var fs = require('fs'), path = require('path'), vm = require('vm');
var DIR = __dirname, data = require(path.join(DIR, '..', 'data.js'));
// 코드 모듈이 있는 연출만(index.json). 나머지 무대 연출은 지시문으로만 받음
var ids = require(path.join(DIR, 'index.json')).map(function (e) { return e.id; }), DT = 1 / 60;
ids.forEach(function (id) { if (!data.LIVE[id]) throw new Error('index.json에 있는데 무대 연출이 아님: ' + id); });
var fails = [], passed = 0, asserts = 0;

// ── 가짜 2D 컨텍스트: 어떤 메서드든 아무것도 안 하는 함수, 속성은 저장 ──
function fakeCtx() {
  var store = { canvas: { width: 800, height: 450 }, globalAlpha: 1, filter: 'none', globalCompositeOperation: 'source-over' };
  var grad = { addColorStop: function () { } };
  return new Proxy(store, {
    get: function (t, k) {
      if (k in t) return t[k];
      if (k === 'measureText') return function () { return { width: 10 }; };
      if (k === 'createRadialGradient' || k === 'createLinearGradient' || k === 'createPattern') return function () { return grad; };
      if (k === 'getImageData') return function () { return { data: new Uint8ClampedArray(4) }; };
      return function () { };
    },
    set: function (t, k, v) { t[k] = v; return true; }
  });
}
// ── 가짜 Web Audio ──
function fakeParam(v) { return { value: v || 0, setValueAtTime: function () { }, exponentialRampToValueAtTime: function () { }, linearRampToValueAtTime: function () { }, cancelScheduledValues: function () { } }; }
function fakeNode(extra) {
  var n = { connect: function () { }, disconnect: function () { }, start: function () { }, stop: function () { }, frequency: fakeParam(440), detune: fakeParam(0), gain: fakeParam(1), Q: fakeParam(1), type: '', buffer: null };
  return Object.assign(n, extra || {});
}
function fakeAudio() {
  var ac = {
    state: 'running', currentTime: 0, sampleRate: 8000, destination: fakeNode(), made: 0,
    createOscillator: function () { ac.made++; return fakeNode(); },
    createGain: function () { ac.made++; return fakeNode(); },
    createBiquadFilter: function () { ac.made++; return fakeNode(); },
    createBufferSource: function () { ac.made++; return fakeNode(); },
    createConvolver: function () { ac.made++; return fakeNode(); },
    createBuffer: function (ch, len) { var chans = []; for (var i = 0; i < ch; i++) chans.push(new Float32Array(len)); return { length: len, getChannelData: function (i) { return chans[i]; } }; }
  };
  return ac;
}

function check(cond, msg) { asserts++; if (!cond) throw new Error(msg); }
function run(n, fn) { for (var i = 0; i < n; i++) fn(i); }

// ── 연출별 추가 확인 ──
var SPECIAL = {
  coyote: function (M) {
    var c = M.create(); c.update(DT, true); run(3, function () { c.update(DT, false); });
    check(c.canJump(), '땅을 벗어나 0.05초는 점프 됨'); run(6, function () { c.update(DT, false); }); check(!c.canJump(), '0.15초 뒤엔 안 됨');
    c.update(DT, true); c.trigger(); c.update(DT, false); check(!c.canJump(), '점프로 뜬 건 코요테 아님');
  },
  buffer: function (M) {
    var b = M.create(); b.trigger(); run(5, function () { check(!b.update(DT, false), '공중에선 안 나감'); });
    check(b.update(DT, true), '0.1초 전 입력은 착지하자마자 나감');
    b.trigger(); run(12, function () { b.update(DT, false); }); check(!b.update(DT, true), '0.2초 전 입력은 버려짐');
  },
  varjump: function (M) {
    var v = M.create(); v.trigger(); check(v.update(DT, true, -700) === -700, '누르는 동안 그대로');
    check(v.update(DT, false, -600) === -300, '떼면 반'); check(v.update(DT, false, -300) === -300, '한 번만');
  },
  telegraph: function (M) {
    var fired = null, t = M.create({ onFire: function (w) { fired = w.data; } }); t.trigger(0, 0, 'cone', 0, 'x');
    run(40, function () { t.update(DT); }); check(fired === null, '0.7초 전엔 안 침'); run(4, function () { t.update(DT); }); check(fired === 'x', '예고가 끝나면 침');
  },
  hitstop: function (M) {
    var s = M.create(); s.trigger({ crit: true });
    check(s.update(DT) === 0, '정지 중 game dt는 0이어야 함');
    run(20, function () { s.update(DT); });
    check(s.update(DT) === DT, '정지가 끝나면 dt를 그대로 돌려줘야 함');
  },
  shake: function (M) {
    var s = M.create(); s.trigger(); s.update(DT);
    check(s.trauma() > 0.4 && s.trauma() <= 1, 'trauma 누적');
    run(120, function () { s.update(DT); }); check(s.trauma() === 0, '2초 뒤 trauma 0');
  },
  knock: function (M) {
    var k = M.create({ returnHome: false }); k.trigger({ dir: 1 });
    run(300, function () { k.update(DT); });
    check(k.offset() > 46 && k.offset() < 53, '총 밀림 ≈ distance~1.12배 (' + k.offset().toFixed(2) + ')');
  },
  coinburst: function (M) {
    var got = 0, c = M.create({ onCollect: function () { got++; } }); c.trigger(100, 200, 5);
    run(300, function () { c.update(DT); }); check(got === 5, '멈춘 코인은 1.8초 뒤 자동 획득 (' + got + ')');
  },
  magnet: function (M) {
    var got = 0, m = M.create({ onPickup: function () { got++; } }), items = [{ x: 100, y: 0, vx: 0, vy: 0, t: 1, st: 'rest' }];
    run(120, function () { m.update(DT, items, 0, 0); }); check(got === 1 && items.length === 0, '자석으로 빨려 와 획득');
  },
  dmgmerge: function (M) {
    var d = M.create(); d.trigger(0, 0, 5, false, 'a'); d.update(0.1); d.trigger(0, 0, 7, false, 'a');
    check(d.nums.length === 1 && d.nums[0].n === 12, '0.45초 안의 연타는 합쳐짐');
    d.update(0.5); d.trigger(0, 0, 3, false, 'a'); check(d.nums.length === 2, '창이 지나면 새 숫자');
  },
  groggy: function (M) {
    var g = M.create(); run(6, function () { g.trigger(); }); check(g.isGroggy(), '18×6 ≥ 100 이면 그로기');
    check(g.trigger() === 1.5, '그로기 중 피해 1.5배');
  },
  combopitch: function (M) { check(M.hitCents(20) === 1200 && M.hitCents(3) === 300, '반음씩, 최대 12'); check(Math.abs(M.coinFreq(7) - 1320 * 1.06) < 1e-9, '획득음 계단'); },
  stackpip: function (M) { var s = M.create(), b = 0; run(5, function () { b = s.trigger(); }); check(b === 15 && s.count() === 0, '5번째에 폭발'); },
  elemreact: function (M) { var e = M.create(); check(e.trigger('fire') === null, '첫 원소는 상태만'); var r = e.trigger('ice'); check(r && r.bonus === 12, '불+얼음 = 증기 폭발'); },
  xpbar: function (M) {
    var lv = 0, x = M.create({ onLevel: function (l) { lv = l; } }); x.trigger(13);
    run(120, function () { x.update(DT); }); check(lv === 2 && x.xp() === 2, '넘친 경험치가 다음 레벨로 이어짐');
  },
  stickcurve: function (M) {
    check(M.apply(0.1, 0).mag === 0, '데드존 안은 0');
    check(Math.abs(M.apply(1, 0).x - 1) < 1e-9, '끝까지 밀면 1');
    var h = M.curve(0.59); check(h > 0 && h < 0.5, '중간은 곡선으로 작게 (' + h.toFixed(3) + ')');
  },
  spatialhash: function (M) {
    var list = []; for (var i = 0; i < 300; i++) list.push({ x: Math.random() * 1600, y: Math.random() * 900 });
    var copy = list.map(function (e) { return { x: e.x, y: e.y }; });
    var a = M.create().separate(list), b = M.create({ enabled: false }).separate(copy);
    check(b === 300 * 299 / 2 && a < b / 5, '해시 검사 수가 훨씬 적음 (' + a + ' vs ' + b + ')');
  },
  aimassist: function (M) {
    var a = M.create().aim(0, 0, [{ x: 100, y: 0, vx: 0, vy: 640 }]);
    check(Math.abs(a - Math.atan2(100, 100)) < 1e-9, '리드 조준');
  },
  director: function (M) {
    var n = 0, d = M.create({ spawn: function () { n++; } });
    run(60 * 9, function () { d.update(DT, 0); }); check(d.phase() === 'peak' && n > 5, '8초 뒤 정점');
  },
  prefabroom: function (M) {
    var seed = 1, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var m = M.generate({ random: rnd }); check(m.rooms.length >= 2, '방이 둘 이상');
    check(m.grid.length === 22 && m.grid[0].length === 42, '42×22 격자');
    var corr = 0; m.grid.forEach(function (r) { r.forEach(function (c) { if (c === '=') corr++; }); }); check(corr > 0, '복도가 파짐');
  },
  rewind: function (M) {
    var back = null, r = M.create({ restore: function (s) { back = s; } }), st = { n: 0 };
    for (var i = 1; i <= 4; i++) { st.n = i; r.record(st); }
    st.n = 99; check(r.trigger(), '저장 시점 있음'); run(60, function () { r.update(DT); });
    check(back && back.n === 4, '깊은 복사본으로 복원');
  },
  parry: function (M) {
    var ok = 0, p = M.create({ onParry: function () { ok++; } }); p.trigger(0, 0);
    run(10, function () { p.update(DT); }); check(p.input() === false && ok === 0, '이른 입력은 실패');
    p.trigger(0, 0); run(30, function () { p.update(DT); }); check(p.input() === true && ok === 1, '돌진 직전 입력은 성공');
  },
  cancel: function (M) {
    var c = M.create(); check(c.trigger(true) === 'queued', '공격 중 입력은 선입력');
    check(c.update(DT, 'follow', 0.3) === false && c.update(DT, 'follow', 0.6) === true, 'follow 0.5 이후 이어짐');
  },
  wallsplat: function (M) {
    var w = M.create(), b = { x: 100, v: 500 };
    check(w.check(b, 120) && b.v === -175 && b.x === 80, '벽에 붙고 0.35배로 튕김');
  },
  sfxhit: function (M, ac) { var s = M.create({ audioContext: ac }), before = ac.made; check(s.trigger(true, 300) === true && ac.made > before, '소리 노드를 만듦'); },
  offscreen: function (M) { check(M.indicator(400, 200, 800, 450) === null, '화면 안이면 표시 없음'); var r = M.indicator(1200, 200, 800, 450); check(r && r.x === 784, '가장자리로 잘림'); }
};

ids.forEach(function (id) {
  var file = path.join(DIR, id + '.js');
  try {
    check(fs.existsSync(file), '파일 없음');
    // <script>처럼: module 없이 실행했을 때 전역 FX_<id>
    var sandbox = { Math: Math, Map: Map, WeakMap: WeakMap, JSON: JSON, Object: Object, String: String, Array: Array };
    vm.createContext(sandbox); vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: file });
    var G = sandbox['FX_' + id];
    check(G && G.id === id, '전역 FX_' + id + ' 없음');
    // require
    var M = require(file);
    check(M && M.id === id && typeof M.create === 'function' && M.defaults, 'export 형식');
    check(Array.isArray(M.needs) && M.needs.length, 'needs 없음');
    var L = data.LIVE[id];
    if (L[3] !== 'on') check(M.liveParam && M.defaults[M.liveParam] === L[2], 'LIVE 기본값과 다름');
    // 공통 수명주기
    var ac = fakeAudio(), ctx = fakeCtx();
    var inst = M.create({ audioContext: ac, musicGain: ac.createGain() });
    check(inst && typeof inst.update === 'function', 'update 없음');
    if (inst.trigger) inst.trigger();
    run(120, function (i) { inst.update(DT); if (i === 30 && inst.trigger) inst.trigger(); });
    if (inst.draw) inst.draw(ctx);
    // 소리 없는 환경(AudioContext 없음)에서도 조용히 넘어가는지
    var mute = M.create({});
    if (mute.trigger) mute.trigger();
    run(10, function () { mute.update(DT); });
    if (mute.draw) mute.draw(fakeCtx());
    if (SPECIAL[id]) SPECIAL[id](M, ac);
    passed++;
  } catch (e) {
    fails.push(id + ': ' + (e && e.message));
  }
});

fails.forEach(function (f) { console.log('실패 ' + f); });
console.log('fxlib 점검: 모듈 ' + passed + '/' + ids.length + ' 통과, 값 확인 ' + asserts + '개, 실패 ' + fails.length + '개 (무대 연출 ' + Object.keys(data.LIVE).length + '개 중 나머지는 지시문만)');
process.exit(fails.length ? 1 : 0);
