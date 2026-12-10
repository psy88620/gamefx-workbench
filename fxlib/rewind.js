/* FX_rewind — 되감기 (undo rewind)
 * 설명: 실수를 되돌릴 때 칸들이 거꾸로 날아 제자리
 * 호스트가 줄 것: 되돌릴 게임 상태(JSON으로 복사 가능한 객체), 상태를 되돌리는 함수(restore), 2D 캔버스(연출), Web Audio(선택), 실제 dt
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-puzzle.js): 4수마다 판·남은 수·점수를 JSON 깊은 복사로 저장(snapshot).
 *   되감기를 시작하면 0.6초 동안 연출 후 저장 상태로 한 번에 되돌리고 '되감기 완료' 글자.
 *   연출: 판에 ctx.filter = hue-rotate((0.6 - 남은시간)·300 deg) saturate(.5), 칸마다 x를
 *   sin(시간·60 + 행)·3 px 떨게 함, 화면 전체에 6px 간격 흰 가로줄(6%)이 아래로 흐름, 가운데 '◀◀'.
 *   소리: 잡음 대역통과 900Hz 0.5초(0.15) + 톱니파 900→300Hz 0.5초(0.06) — 테이프 되감는 소리
 * 차이: 설명처럼 '칸이 거꾸로 날아가는' 보간은 작업대에도 없음(떨림+색 돌리기 후 한 번에 복귀).
 *   여기서는 progress()(0→1)를 제공하니, 칸 위치를 저장 전/후 사이에서 보간하면 그 연출을 만들 수 있음.
 *   또 저장을 하나만 두던 것을 history(최대 maxHistory개) 스택으로 바꿈
 */
var FX_rewind = (function () {
  var defaults = { every: 4, duration: 0.6, maxHistory: 8 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var ac = o.audioContext, stack = [], moves = 0, rt = 0, target = null, time = 0, noiseBuf = null;
    function sound() {
      if (!ac || ac.state !== 'running') return;
      var t = ac.currentTime;
      if (!noiseBuf) { noiseBuf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.12), ac.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2); }
      var n = ac.createBufferSource(), bp = ac.createBiquadFilter(), g1 = ac.createGain();
      n.buffer = noiseBuf; bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.8;
      g1.gain.setValueAtTime(0.15, t); g1.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); n.connect(bp); bp.connect(g1); g1.connect(o.output || ac.destination); n.start();
      var osc = ac.createOscillator(), g2 = ac.createGain(); osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(900, t); osc.frequency.exponentialRampToValueAtTime(300, t + 0.5);
      g2.gain.setValueAtTime(0.06, t); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); osc.connect(g2); g2.connect(o.output || ac.destination); osc.start(); osc.stop(t + 0.52);
    }
    var api = {
      // 한 수를 두기 직전에 부름. every수마다 상태를 저장
      record: function (state) {
        moves++;
        if (moves % o.every === 0) { stack.push(JSON.parse(JSON.stringify(state))); if (stack.length > o.maxHistory) stack.shift(); return true; }
        return false;
      },
      save: function (state) { stack.push(JSON.parse(JSON.stringify(state))); if (stack.length > o.maxHistory) stack.shift(); },
      canRewind: function () { return stack.length > 0 && rt <= 0; },
      // 되감기 시작. 끝나면 o.restore(저장 상태)
      trigger: function () {
        if (!stack.length || rt > 0) return false;
        target = stack.pop(); rt = o.duration; sound(); return true;
      },
      active: function () { return rt > 0; },
      progress: function () { return rt > 0 ? 1 - rt / o.duration : 1; },
      update: function (dt) {
        time += dt;
        if (rt > 0) { rt -= dt; if (rt <= 0) { var s = target; target = null; if (o.restore) o.restore(s); } }
      },
      // 판을 그리기 전에 ctx.filter에 넣을 값
      filter: function () { return rt > 0 ? 'hue-rotate(' + ((o.duration - rt) * 300).toFixed(1) + 'deg) saturate(.5)' : 'none'; },
      // 칸마다 x 떨림(row: 행 번호)
      jitter: function (row) { return rt > 0 ? Math.sin(time * 60 + (row || 0)) * 3 : 0; },
      // 화면 위 덮개(줄무늬 + ◀◀)
      draw: function (ctx, w, h) {
        if (rt <= 0) return;
        w = w || 800; h = h || 450;
        ctx.fillStyle = 'rgba(255,255,255,.06)';
        for (var y = 0; y < h; y += 6) ctx.fillRect(0, y + (time * 300 % 6), w, 2);
        ctx.font = "60px 'Black Han Sans', sans-serif"; ctx.textAlign = 'center'; ctx.lineWidth = 12; ctx.strokeStyle = '#11163a';
        ctx.strokeText('◀◀', w / 2, h * 0.555); ctx.fillStyle = '#fff'; ctx.fillText('◀◀', w / 2, h * 0.555);
      }
    };
    return api;
  }

  return { id: 'rewind', needs: ['복사 가능한 게임 상태', '상태 복원 함수', '2D 캔버스', 'Web Audio(선택)'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_rewind;

/* 사용 예 (퍼즐)
 * var rw = FX_rewind.create({ audioContext: ac, restore: function (s) { board = s.board; moves = s.moves; score = s.score; } });
 * beforeMove: rw.record({ board: board, moves: moves, score: score });
 * onUndoButton: rw.trigger();
 * frame: rw.update(dt); ctx.filter = rw.filter(); drawBoard(function (row) { return rw.jitter(row); }); ctx.filter = 'none'; rw.draw(ctx, 800, 450);
 */
