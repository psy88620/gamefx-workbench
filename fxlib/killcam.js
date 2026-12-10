/* FX_killcam — 마무리 일격 (finishing blow cam)
 * 설명: 마지막 한 방에서 슬로·확대·정적으로 처치를 기념
 * 호스트가 줄 것: 게임 시간 배율, 카메라 줌·초점(대상 위치), 2D 캔버스(위아래 검은 띠)
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-arena.js): 처치 순간 kill = 0.7초 (다른 슬로모션은 취소).
 *   그동안 게임 속도 20%, 카메라 줌 +0.22 를 대상(처치 지점) 중심으로, 위아래 영화 띠 34px가
 *   min(1, 남은시간·4) 비율로 나왔다 들어감. 초점 이동(FX_focus)과 함께 배경 흐림. 남은 시간은 실제 시간
 */
var FX_killcam = (function () {
  var defaults = { duration: 0.7, speed: 0.2, zoomAdd: 0.22, barHeight: 34, barColor: '#11163a' };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var t = 0, fx = 0, fy = 0;
    return {
      trigger: function (x, y) { t = o.duration; fx = x || 0; fy = y || 0; },
      // 실제 dt → 게임 dt
      update: function (dt) { if (t > 0) { t -= dt; return dt * o.speed; } return dt; },
      active: function () { return t > 0; },
      // 월드 그리기 전에 (ctx.save 뒤)
      apply: function (ctx, w, h) {
        if (t <= 0) return;
        var z = 1 + o.zoomAdd;
        ctx.translate(w / 2, h / 2); ctx.scale(z, z); ctx.translate(-fx, -fy);
      },
      // HUD 단계에서
      draw: function (ctx, w, h) {
        if (t <= 0) return;
        w = w || 800; h = h || 450; var k = Math.min(1, t * 4);
        ctx.fillStyle = o.barColor; ctx.fillRect(0, 0, w, o.barHeight * k); ctx.fillRect(0, h - o.barHeight * k, w, o.barHeight * k + 6);
      }
    };
  }

  return { id: 'killcam', needs: ['게임 시간 배율', '카메라 줌·초점', '2D 캔버스(영화 띠)'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_killcam;

/* 사용 예
 * var kc = FX_killcam.create();
 * onKill(e): kc.trigger(e.x, e.y - 80);
 * frame: var g = kc.update(dt); world.update(g);
 *        ctx.save(); kc.apply(ctx, 800, 450); drawWorld(); ctx.restore(); kc.draw(ctx, 800, 450);
 */
