/* FX_squash — 스쿼시·스트레치 (squash & stretch)
 * 설명: 뛸 땐 길쭉, 내릴 땐 납작했다 복귀, 부피는 유지
 * 호스트가 줄 것: 캐릭터 그리기 배율(sx, sy) — 발밑을 기준점으로 scale, 게임 dt
 * 파라미터: amountPct 기본 100 (최소 50 ~ 최대 200, 단위 %)
 * 작업대 원본(scene-arena.js): 맞은 쪽은 sx = 1 + 0.3·k (k = amountPct/100) 로 퍼졌다가
 *   용수철로 복귀: svx += ((1-sx)·300 - svx·14)·g, sx += svx·g. sy = 1/max(0.5, sx) 로 부피 유지.
 *   착지는 sx = 1.25, 벽꽝은 sx = 0.55, 다시 일어날 때 sx = 0.4 를 같은 용수철에 넣음.
 *   공격자 쪽 자세 배율은 attackerScale(): 예비 동작 중 (1+0.12k·u, 1-0.12k·u), 스윙 중 (1-0.1k, 1+0.12k)
 */
var FX_squash = (function () {
  var defaults = { amountPct: 100, stiffness: 300, damping: 14 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var sx = 1, svx = 0;
    return {
      // 맞았을 때 (가로로 퍼짐)
      trigger: function () { sx = 1 + 0.3 * o.amountPct / 100; },
      land: function () { sx = 1.25; },
      // 직접 값 넣기 (0.55 = 벽에 납작, 0.4 = 길쭉하게 솟음)
      set: function (v) { sx = v; svx = 0; },
      update: function (g) {
        svx += ((1 - sx) * o.stiffness - svx * o.damping) * g; sx += svx * g;
      },
      scale: function () { return { sx: sx, sy: 1 / Math.max(0.5, sx) }; },
      // phase: 'wind'(u 0~1) | 'swing' | 기타
      attackerScale: function (phase, u) {
        var k = o.amountPct / 100;
        if (phase === 'wind') return { sx: 1 + 0.12 * k * u, sy: 1 - 0.12 * k * u };
        if (phase === 'swing') return { sx: 1 - 0.1 * k, sy: 1 + 0.12 * k };
        return { sx: 1, sy: 1 };
      }
    };
  }

  return { id: 'squash', needs: ['캐릭터 그리기 배율(발밑 기준)', '게임 dt'], liveParam: 'amountPct', defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_squash;

/* 사용 예
 * var sq = FX_squash.create({ amountPct: 100 });
 * onHit: sq.trigger();  onLand: sq.land();
 * frame: sq.update(g); var s = sq.scale();
 *        ctx.save(); ctx.translate(e.x, e.groundY); ctx.scale(s.sx, s.sy); drawEnemyFeetAtOrigin(); ctx.restore();
 */
