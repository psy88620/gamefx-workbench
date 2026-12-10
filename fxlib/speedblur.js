/* FX_speedblur — 속도 블러 (motion blur on dash)
 * 설명: 대시·돌진 중 진행 방향으로 화면이나 캐릭터를 번지게
 * 호스트가 줄 것: 대시 중인지와 그 방향(라디안), 캐릭터 위치, 2D 캔버스
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-horde.js draw): 대시 중에만
 *   ① 캐릭터 뒤로 속도선 5개: 진행 방향에 수직으로 6px 간격(-2~2), 몸 뒤 14px에서 시작해 뒤로 뻗음.
 *      흰색 55%, 굵기 2
 *   ② 캐릭터를 진행 방향으로 돌려 1.5배 늘이고 0.75배 납작하게(늘어진 덩어리)
 * 차이: 작업대 코드의 선 끝점은 x축만 길이가 60-6|i|, y축은 60으로 섞여 있음(사소한 실수로 보임).
 *   여기서는 두 축 모두 60 - 6|i| 로 통일(가운데 선이 가장 김)
 */
var FX_speedblur = (function () {
  var defaults = { lines: 5, gap: 6, start: 14, length: 60, color: 'rgba(255,255,255,.55)', stretch: 1.5, squash: 0.75 };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var dir = null;
    return {
      // 대시 방향(라디안), 대시가 아니면 null
      trigger: function (angle) { dir = angle === undefined ? 0 : angle; },
      update: function () { },
      // 속도선 (캐릭터 그리기 전에)
      draw: function (ctx, x, y) {
        if (dir == null) return;
        var c = Math.cos(dir), s = Math.sin(dir), h = (o.lines - 1) / 2;
        ctx.strokeStyle = o.color; ctx.lineWidth = 2;
        for (var i = -h; i <= h; i++) {
          var ox = -s * i * o.gap, oy = c * i * o.gap, L = o.length - Math.abs(i) * 6;
          ctx.beginPath(); ctx.moveTo(x + ox - c * o.start, y + oy - s * o.start); ctx.lineTo(x + ox - c * L, y + oy - s * L); ctx.stroke();
        }
      },
      // 캐릭터를 그리기 직전 (ctx.translate(x, y) 뒤)에 부르면 늘어진 모양
      applyStretch: function (ctx) { if (dir == null) return; ctx.rotate(dir); ctx.scale(o.stretch, o.squash); }
    };
  }

  return { id: 'speedblur', needs: ['대시 상태·방향', '캐릭터 위치', '2D 캔버스'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_speedblur;

/* 사용 예 (FX_dodge와 함께)
 * var sb = FX_speedblur.create();
 * frame: sb.trigger(dg.dashDir()); sb.draw(ctx, player.x, player.y);
 *        ctx.save(); ctx.translate(player.x, player.y); sb.applyStretch(ctx); drawPlayerAtOrigin(); ctx.restore();
 */
