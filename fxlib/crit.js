/* FX_crit — 치명타 전용 연출 (critical hit punctuation)
 * 설명: 치명타만 숫자 노란색·1.5배, 히트스톱 2배, 짧은 색 반전으로 일반타와 확실히 구분
 * 호스트가 줄 것: 다른 타격 연출에 넘길 '치명타 여부'. 색 반전은 2D 캔버스(전체 화면)
 * 파라미터: chancePct 기본 25 (최소 0 ~ 최대 50, 단위 % — 치명타 확률)
 * 작업대 원본(scene-arena.js hit): 치명타면 아래 배율을 각 연출에 곱함.
 *   피해 ×2, 히트스톱 ×2, 흔들림 trauma +0.2, 넉백 ×1.4, 충격파 ×1.3, 줌 ×1.6,
 *   숫자 ×1.5 노란색, 타격음 대역 2200→3200Hz, 화면 색 반전 0.06초, 슬로모션·방사 블러 발동
 */
var FX_crit = (function () {
  var defaults = { chancePct: 25, invertSec: 0.06 };
  var MUL = { damage: 2, hitstop: 2, shakeAdd: 0.2, knock: 1.4, wave: 1.3, zoom: 1.6, number: 1.5, numberColor: '#ffe14d', sfxFreq: 3200 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var invT = 0;
    return {
      multipliers: MUL,
      roll: function () { return Math.random() * 100 < o.chancePct; },
      // 치명타 하나를 처리: 반전 시작하고 배율 묶음을 돌려줌
      trigger: function () { invT = o.invertSec; return MUL; },
      update: function (dt) { invT -= dt; },
      draw: function (ctx, w, h) {
        if (invT <= 0) return;
        ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w || 800, h || 450); ctx.globalCompositeOperation = 'source-over';
      }
    };
  }

  return { id: 'crit', needs: ['치명타 여부를 다른 연출에 전달', '2D 캔버스(색 반전)'], liveParam: 'chancePct', defaults: defaults, create: create, multipliers: MUL };
})();
if (typeof module !== 'undefined') module.exports = FX_crit;

/* 사용 예
 * var crit = FX_crit.create({ chancePct: 25 });
 * onHit: var isCrit = crit.roll(); var dmg = base * (isCrit ? crit.multipliers.damage : 1);
 *        if (isCrit) crit.trigger();  stop.trigger({ crit: isCrit }); nums.trigger(x, y, dmg, isCrit);
 * frame: crit.update(dt); ... crit.draw(ctx, 800, 450);
 */
