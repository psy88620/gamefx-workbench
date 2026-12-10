/* FX_flash — 피격 플래시 (hit flash)
 * 설명: 맞은 몸 전체를 잠깐 흰색으로 덮음
 * 호스트가 줄 것: 스프라이트 이미지(흰 실루엣을 만들 원본), 2D 캔버스. 엔진이면 흰색 셰이더/머티리얼 전환
 * 파라미터: durationMs 기본 80 (최소 30 ~ 최대 200, 단위 ms)
 * 작업대 원본(core.js whiteOf, scene-arena.js): 맞으면 flash = ms/1000, 실제 시간으로 줄어듦.
 *   흰 실루엣은 원본을 오프스크린 캔버스에 그리고 'source-in'으로 흰색을 덮어 한 번만 만들어 둠
 */
var FX_flash = (function () {
  var defaults = { durationMs: 80, color: '#ffffff' };
  var cache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;

  // 흰 실루엣 캔버스 (브라우저 전용). makeCanvas를 주면 다른 환경에서도 씀
  function silhouette(img, color, makeCanvas) {
    if (cache && cache.has(img)) return cache.get(img);
    var c = makeCanvas ? makeCanvas() : (typeof document !== 'undefined' ? document.createElement('canvas') : null);
    if (!c) return img;
    c.width = img.width; c.height = img.height;
    var x = c.getContext('2d');
    x.drawImage(img, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color || '#fff'; x.fillRect(0, 0, c.width, c.height);
    if (cache) cache.set(img, c);
    return c;
  }

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var t = 0;
    return {
      trigger: function () { t = o.durationMs / 1000; },
      update: function (dt) { t -= dt; },
      active: function () { return t > 0; },
      // 원본 대신 그릴 이미지 (번쩍이는 동안 흰 실루엣)
      image: function (img) { return t > 0 ? silhouette(img, o.color, o.makeCanvas) : img; },
      draw: function (ctx, img, x, y, w, h) {
        if (!img) return;
        ctx.drawImage(t > 0 ? silhouette(img, o.color, o.makeCanvas) : img, x, y, w, h);
      }
    };
  }

  return { id: 'flash', needs: ['스프라이트 이미지', '2D 캔버스(또는 흰색 머티리얼)'], liveParam: 'durationMs', defaults: defaults, create: create, silhouette: silhouette };
})();
if (typeof module !== 'undefined') module.exports = FX_flash;

/* 사용 예
 * var fl = FX_flash.create({ durationMs: 80 });
 * onHit(function () { fl.trigger(); });
 * frame: fl.update(dt); fl.draw(ctx, enemyImg, ex - 32, ey - 64, 64, 64);
 */
