/* FX_smear — 스미어 프레임 (smear frame)
 * 설명: 빠른 베기를 늘어진 덩어리 모양으로 한두 프레임 그림
 * 호스트가 줄 것: 2D 캔버스, 무기 회전축(손) 위치, 지금 각도, 무기 길이. 스윙 중인지
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-arena.js drawKnight): 스윙 중에만, 지난 프레임 각도와 지금 각도 사이를
 *   바깥 반지름 L, 안쪽 반지름 0.45·L 인 부채꼴 띠로 칠함. 시작각은 0.9 rad 더 뒤에서부터(늘어진 꼬리).
 *   색 rgba(235,240,255,.85). (그림이 있으면 fx_slash 빛 그림을 더하기 합성으로 대신 그림)
 */
var FX_smear = (function () {
  var defaults = { tail: 0.9, inner: 0.45, color: 'rgba(235,240,255,.85)' };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var prevA = null, a = null, active = false;
    return {
      // 매 프레임 지금 각도를 알려 줌. swinging: 스윙 중인지
      trigger: function (angle, swinging) { prevA = a == null ? angle : a; a = angle == null ? 0 : angle; active = swinging !== false; },
      update: function () { },
      draw: function (ctx, hx, hy, L) {
        if (!active || a == null) return;
        L = L || 80; hx = hx || 0; hy = hy || 0;
        var lo = Math.min(prevA, a) - o.tail, hi = Math.max(prevA, a);
        ctx.fillStyle = o.color; ctx.beginPath();
        ctx.arc(hx, hy, L, lo, hi); ctx.arc(hx, hy, L * o.inner, hi, lo, true); ctx.fill();
      }
    };
  }

  return { id: 'smear', needs: ['2D 캔버스', '무기 회전축·각도·길이'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_smear;

/* 사용 예 (FX_anti와 함께)
 * var sm = FX_smear.create();
 * frame: sm.trigger(atk.angle(), atk.phase() === 'swing');
 *        ctx.save(); ctx.translate(knight.x, knight.y); sm.draw(ctx, handX, handY, 96); drawSword(); ctx.restore();
 */
