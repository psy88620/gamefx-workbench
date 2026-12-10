/* FX_prefabroom — 손으로 만든 방 조합 (handmade room stitching)
 * 설명: 직접 만든 방 조각을 규칙대로 이어 붙여 무작위와 디자인을 함께
 * 호스트가 줄 것: 방 조각 목록(문자열 줄 배열), 타일 그리기(또는 2D 캔버스), (선택) 시드 고정 난수 함수
 * 파라미터: 켜기/끄기 (LIVE 단위 'on')
 * 작업대 원본(scene-rooms.js gen/corridor): 42×22 격자. 40번 시도해 최대 6개 방을 놓음.
 *   prefab 모드: 조각 5개(보물방·가시 복도·연못방·기둥방·작은 방) 중 무작위를 그대로 찍음.
 *   random 모드: 너비 5~11, 높이 4~8 벽 사각형.
 *   위치 x ∈ [1, GW-w-2], y ∈ [1, GH-h-2]. 다른 방과 2칸 여백 안에 겹치면 버림.
 *   방을 가운데 x 순으로 정렬해 이웃끼리 ㄱ자 복도(가로 먼저, 세로 나중)로 이음.
 *   복도는 빈칸·벽만 '='로 팜(방 안 장식은 보존). 기호: # 벽 . 바닥 c 상자 t 횃불 s 가시 w 물 = 복도
 */
var FX_prefabroom = (function () {
  var PREFAB = [
    ['보물방', ['#########', '#t.....t#', '#.......#', '#...c...#', '#.......#', '#t.....t#', '#########']],
    ['가시 복도', ['###########', '#.........#', '#.s.s.s.s.#', '#.........#', '###########']],
    ['연못방', ['#########', '#.......#', '#.wwwww.#', '#.wwwww.#', '#.......#', '#########']],
    ['기둥방', ['#########', '#.......#', '#.#...#.#', '#.......#', '#.#...#.#', '#.......#', '#########']],
    ['작은 방', ['#######', '#.....#', '#..t..#', '#.....#', '#######']]
  ];
  var COLORS = { '#': '#3a4bb8', '.': '#1d2668', '=': '#2a3478', c: '#c99a00', t: '#ffaa3c', s: '#a1a1a6', w: '#2b6fd6' };
  var defaults = { width: 42, height: 22, attempts: 40, maxRooms: 6, gap: 2, prefabs: PREFAB, mode: 'prefab', random: Math.random };

  // 순수 함수: 던전 하나 만들기 → { grid: [[문자]], rooms: [{x,y,w,h,name,cx,cy}] }
  function generate(opts) {
    var o = Object.assign({}, defaults, opts), R = o.random, GW = o.width, GH = o.height;
    var grid = [], rooms = [], y, x;
    for (y = 0; y < GH; y++) { grid.push([]); for (x = 0; x < GW; x++) grid[y].push(' '); }
    for (var k = 0; k < o.attempts && rooms.length < o.maxRooms; k++) {
      var w, h, tpl = null, name = '';
      if (o.mode === 'prefab') { var p = o.prefabs[Math.floor(R() * o.prefabs.length)]; name = p[0]; tpl = p[1]; h = tpl.length; w = tpl[0].length; }
      else { w = 5 + Math.floor(R() * 7); h = 4 + Math.floor(R() * 5); }
      if (w + 3 > GW || h + 3 > GH) continue;
      x = 1 + Math.floor(R() * (GW - w - 2)); y = 1 + Math.floor(R() * (GH - h - 2));
      var g = o.gap, hit = rooms.some(function (r) { return x < r.x + r.w + g && x + w + g > r.x && y < r.y + r.h + g && y + h + g > r.y; });
      if (hit) continue;
      for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) grid[y + j][x + i] = tpl ? tpl[j][i] : (i === 0 || j === 0 || i === w - 1 || j === h - 1 ? '#' : '.');
      rooms.push({ x: x, y: y, w: w, h: h, name: name, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2) });
    }
    rooms.sort(function (a, b) { return a.cx - b.cx; });
    function dig(px, py) { var c = grid[py][px]; if (c === ' ' || c === '#') grid[py][px] = '='; }
    for (var n = 1; n < rooms.length; n++) {
      var a = rooms[n - 1], b = rooms[n], cx = a.cx, cy = a.cy;
      while (cx !== b.cx) { dig(cx, cy); cx += Math.sign(b.cx - cx); }
      while (cy !== b.cy) { dig(cx, cy); cy += Math.sign(b.cy - cy); }
    }
    return { grid: grid, rooms: rooms };
  }

  function create(opts) {
    var o = Object.assign({}, defaults, opts);
    var map = null, reveal = 0;
    var api = {
      trigger: function (mode) { map = generate(Object.assign({}, o, mode ? { mode: mode } : {})); reveal = 0; return map; },
      map: function () { return map; },
      // 타일이 하나씩 깔리는 연출: 초당 90 × 4 칸
      update: function (dt) { reveal += dt * 90; },
      // drawTile(ctx, ch, px, py, T)를 주면 그것으로, 아니면 색 칸
      draw: function (ctx, ox, oy, T, drawTile) {
        if (!map) api.trigger();
        ox = ox || 0; oy = oy || 0; T = T || 18; var n = 0;
        for (var y = 0; y < map.grid.length; y++) for (var x = 0; x < map.grid[y].length; x++) {
          var c = map.grid[y][x]; if (c === ' ') continue; if (n++ > reveal * 4) continue;
          if (drawTile) { drawTile(ctx, c, ox + x * T, oy + y * T, T); continue; }
          ctx.fillStyle = COLORS[c] || '#1d2668'; ctx.fillRect(ox + x * T, oy + y * T, T - 1, T - 1);
        }
      }
    };
    return api;
  }

  return { id: 'prefabroom', needs: ['방 조각(문자열 줄)', '타일 그리기(또는 2D 캔버스)', '(선택) 시드 난수'], liveParam: null, defaults: defaults, create: create, generate: generate, PREFAB: PREFAB };
})();
if (typeof module !== 'undefined') module.exports = FX_prefabroom;

/* 사용 예
 * var map = FX_prefabroom.generate({ mode: 'prefab' });          // 한 번만 만들기
 * map.grid[y][x] === '#' 이면 벽 타일, 'c'면 상자 생성 ...
 * 애니메이션: var pr = FX_prefabroom.create(); pr.trigger(); frame: pr.update(dt); pr.draw(ctx, 22, 20, 18);
 */
