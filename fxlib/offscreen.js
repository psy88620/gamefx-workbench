/* FX_offscreen — 화면 밖 표시 (off-screen indicator)
 * 설명: 화면 밖 적·아이템을 가장자리 화살표로 가리킴
 * 호스트가 줄 것: 대상 목록(월드 좌표), 카메라 왼쪽 위 좌표와 화면 크기, 2D 캔버스(HUD)
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-horde.js draw): 화면 좌표가 화면 밖(여유 8px)인 대상마다
 *   화면 안쪽 16px 테두리로 위치를 잘라(clamp) 그 점에 삼각형 화살표를 대상 쪽으로 돌려 그림.
 *   크기 s = max(4, 10 - 거리/60) (멀수록 작게). 색은 종류별(원거리 보라 #b48cff, 근접 빨강 #ff5a6e)
 */
var FX_offscreen = (function () {
  var defaults = { margin: 16, slack: 8, color: '#ff5a6e' };

  // 순수 함수: 화면 좌표 (sx, sy)에 대한 화살표 위치·각도·크기. 화면 안이면 null
  function indicator(sx, sy, w, h, o) {
    o = o || defaults;
    if (sx > -o.slack && sx < w + o.slack && sy > -o.slack && sy < h + o.slack) return null;
    var cx = Math.max(o.margin, Math.min(w - o.margin, sx)), cy = Math.max(o.margin, Math.min(h - o.margin, sy));
    var d = Math.hypot(sx - cx, sy - cy);
    return { x: cx, y: cy, angle: Math.atan2(sy - cy, sx - cx), size: Math.max(4, 10 - d / 60), dist: d };
  }

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    return {
      indicator: function (sx, sy, w, h) { return indicator(sx, sy, w, h, o); },
      update: function () { },
      // targets: [{x, y, color?}], camX, camY: 카메라 왼쪽 위
      draw: function (ctx, targets, camX, camY, w, h) {
        (targets || []).forEach(function (e) {
          var r = indicator(e.x - (camX || 0), e.y - (camY || 0), w || 800, h || 450, o); if (!r) return;
          var s = r.size;
          ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.angle); ctx.fillStyle = e.color || o.color;
          ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(-s, -s * 0.8); ctx.lineTo(-s, s * 0.8); ctx.fill(); ctx.restore();
        });
      }
    };
  }

  return { id: 'offscreen', needs: ['대상 목록(월드 좌표)', '카메라 위치·화면 크기', '2D 캔버스(HUD)'], liveParam: null, defaults: defaults, create: create, indicator: indicator };
})();
if (typeof module !== 'undefined') module.exports = FX_offscreen;

/* 사용 예
 * var os = FX_offscreen.create();
 * frame(HUD): os.draw(ctx, enemies, cam.x, cam.y, 800, 450);
 */
