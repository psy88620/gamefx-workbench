/* FX_coinburst — 코인 분수 (coin burst)
 * 설명: 처치하면 코인이 사방으로 튀어 통통 튐
 * 호스트가 줄 것: 2D 캔버스(또는 코인 스프라이트 그리기 함수), 바닥 y, 게임 dt
 * 파라미터: count 기본 8 (최소 3 ~ 최대 20, 단위 개)
 * 작업대 원본(scene-arena.js burstCoins/step): 초속도 vx -230~230, vy -640~-320 (위로),
 *   중력 1400. 바닥(groundY)에 닿으면 vy ×-0.45, vx ×0.7 로 튀고, |vy| < 60이면 멈춤(rest).
 *   멈춘 코인은 1.8초 뒤 자동으로 주운 것으로 처리(onCollect). 자석(FX_magnet)과 함께 쓰면 빨려 옴
 */
var FX_coinburst = (function () {
  var defaults = { count: 8, gravity: 1400, bounce: 0.45, friction: 0.7, groundY: 354, autoCollect: 1.8 };
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var coins = [];
    var api = {
      coins: coins,
      trigger: function (x, y, n) {
        n = n == null ? o.count : n;
        for (var i = 0; i < n; i++) coins.push({ x: x || 0, y: y || 0, vx: rnd(-230, 230), vy: rnd(-640, -320), t: 0, st: 'air' });
      },
      // 다른 모듈(자석)이 st를 'mag'로 바꾸면 여기서는 물리를 건너뜀
      update: function (g) {
        for (var i = coins.length - 1; i >= 0; i--) {
          var c = coins[i]; c.t += g;
          if (c.st === 'air' || c.st === 'rest') {
            c.vy += o.gravity * g; c.x += c.vx * g; c.y += c.vy * g;
            if (c.y > o.groundY) { c.y = o.groundY; c.vy *= -o.bounce; c.vx *= o.friction; if (Math.abs(c.vy) < 60) { c.vy = 0; c.st = 'rest'; } }
          }
          if (c.st === 'rest' && c.t > o.autoCollect) c.st = 'done';
          if (c.st === 'done') { coins.splice(i, 1); if (o.onCollect) o.onCollect(c); }
        }
      },
      draw: function (ctx) {
        coins.forEach(function (c) {
          if (o.drawCoin) { o.drawCoin(ctx, c.x, c.y); return; }
          ctx.fillStyle = '#c99a00'; ctx.beginPath(); ctx.arc(c.x, c.y + 1.5, 7, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffe14d'; ctx.beginPath(); ctx.arc(c.x, c.y, 7, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff7c4'; ctx.fillRect(c.x - 2, c.y - 4, 2, 5);
        });
      }
    };
    return api;
  }

  return { id: 'coinburst', needs: ['2D 캔버스(또는 코인 그리기 함수)', '바닥 높이', '게임 dt'], liveParam: 'count', defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_coinburst;

/* 사용 예
 * var coins = FX_coinburst.create({ count: 8, groundY: 354, onCollect: function () { gold++; } });
 * onKill: coins.trigger(enemy.x, enemy.y - 100);
 * frame: coins.update(g); coins.draw(ctx);
 */
