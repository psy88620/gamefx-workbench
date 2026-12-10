/* FX_spatialhash — 공간 해시 (spatial hash grid)
 * 설명: 적 수백 마리의 충돌·밀어내기를 칸 단위로 묶어 빠르게
 * 호스트가 줄 것: 몸 목록({x, y}), 몸 지름(밀어내기 거리), 칸 크기
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-horde.js step): 칸 크기 48. 칸 키 = i·1000 + j (Map).
 *   모든 몸을 칸에 넣고, 각 몸은 자기 칸과 이웃 8칸의 몸만 검사. 같은 쌍을 두 번 보지 않게
 *   (x + y·1e-6)가 더 큰 쪽과만 짝지음. 밀어내기: 거리 d < 24 이면 겹친 만큼의 절반씩 서로 반대로.
 *   꺼지면 모든 쌍 검사(n²). checks에 검사 횟수를 세서 비교 표시
 * 주의: 키 i·1000 + j 는 j가 0~999일 때만 겹치지 않음(월드가 48 × 1000 px 넘으면 keyFn을 바꾸세요)
 */
var FX_spatialhash = (function () {
  var defaults = { cell: 48, radius: 24, enabled: true };

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var grid = new Map(), checks = 0;
    var key = o.keyFn || function (i, j) { return i * 1000 + j; };
    function push(a, b) {
      checks++;
      var dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d > 0 && d < o.radius) { var k = (o.radius - d) / d * 0.5; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; }
    }
    var api = {
      build: function (list) {
        grid.clear();
        list.forEach(function (e) { var k = key(Math.floor(e.x / o.cell), Math.floor(e.y / o.cell)); var c = grid.get(k); if (!c) grid.set(k, c = []); c.push(e); });
      },
      // (x, y) 주변 3×3 칸의 몸들
      query: function (x, y) {
        var i = Math.floor(x / o.cell), j = Math.floor(y / o.cell), out = [];
        for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) { var c = grid.get(key(i + a, j + b)); if (c) out.push.apply(out, c); }
        return out;
      },
      // 서로 밀어내기 한 번. 돌려주는 값: 이번 검사 횟수
      separate: function (list, pairFn) {
        checks = 0; var fn = pairFn || push;
        if (!o.enabled) {
          for (var i = 0; i < list.length; i++) for (var j = i + 1; j < list.length; j++) { if (pairFn) checks++; fn(list[i], list[j]); }
          return checks;
        }
        api.build(list);
        list.forEach(function (e) {
          var i = Math.floor(e.x / o.cell), j = Math.floor(e.y / o.cell);
          for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) {
            var c = grid.get(key(i + a, j + b)); if (!c) continue;
            c.forEach(function (q) { if (q !== e && q.x + q.y * 1e-6 > e.x + e.y * 1e-6) { if (pairFn) checks++; fn(e, q); } });
          }
        });
        return checks;
      },
      checks: function () { return checks; },
      trigger: function () { },
      update: function () { },
      // 몸이 있는 칸을 옅게 칠함(디버그)
      draw: function (ctx) {
        ctx.fillStyle = 'rgba(107,130,255,.16)';
        grid.forEach(function (c) { var e = c[0]; ctx.fillRect(Math.floor(e.x / o.cell) * o.cell, Math.floor(e.y / o.cell) * o.cell, o.cell - 1, o.cell - 1); });
      }
    };
    return api;
  }

  return { id: 'spatialhash', needs: ['몸 목록(위치)', '몸 지름', '칸 크기'], liveParam: null, defaults: defaults, create: create };
})();
if (typeof module !== 'undefined') module.exports = FX_spatialhash;

/* 사용 예
 * var sh = FX_spatialhash.create({ cell: 48, radius: 24 });
 * frame: var n = sh.separate(enemies); hudText('충돌 검사 ' + n + '회');
 * 탄 충돌: sh.build(enemies); sh.query(bullet.x, bullet.y).forEach(function (e) { ... });
 */
