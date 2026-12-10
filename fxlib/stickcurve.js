/* FX_stickcurve — 스틱 응답 곡선 (deadzone & response curve)
 * 설명: 패드 데드존과 곡선으로 미세 조작과 빠른 회전을 함께
 * 호스트가 줄 것: 아날로그 스틱 원값(x, y, 각각 -1~1). 결과를 이동·카메라 회전에 사용
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-horde.js hud): 원형(방사형) 데드존 0.18.
 *   기울기 r < 0.18 이면 0, 아니면 ((r - 0.18) / (1 - 0.18))^1.8 — 데드존 밖을 0부터 다시 펴고
 *   지수 1.8로 작은 기울기는 더 작게(미세 조작), 끝은 그대로 1(빠른 회전). 방향(각도)은 그대로 둠
 */
var FX_stickcurve = (function () {
  var defaults = { deadzone: 0.18, exponent: 1.8 };

  // 크기(0~1) 하나에 곡선 적용
  function curve(r, dz, ex) {
    dz = dz == null ? defaults.deadzone : dz; ex = ex == null ? defaults.exponent : ex;
    r = Math.min(1, Math.abs(r));
    return r < dz ? 0 : Math.pow((r - dz) / (1 - dz), ex);
  }
  // 2축 스틱: 방사형 데드존 + 곡선, 방향 유지
  function apply(x, y, dz, ex) {
    var r = Math.hypot(x, y); if (r === 0) return { x: 0, y: 0, mag: 0 };
    var m = curve(r, dz, ex);
    return { x: x / r * m, y: y / r * m, mag: m };
  }

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    return {
      apply: function (x, y) { return apply(x, y, o.deadzone, o.exponent); },
      curve: function (r) { return curve(r, o.deadzone, o.exponent); },
      update: function () { }
    };
  }

  return { id: 'stickcurve', needs: ['아날로그 스틱 원값'], liveParam: null, defaults: defaults, create: create, curve: curve, apply: apply };
})();
if (typeof module !== 'undefined') module.exports = FX_stickcurve;

/* 사용 예
 * var pad = navigator.getGamepads()[0];
 * var s = FX_stickcurve.apply(pad.axes[0], pad.axes[1]);
 * player.vx = s.x * maxSpeed; player.vy = s.y * maxSpeed;
 */
