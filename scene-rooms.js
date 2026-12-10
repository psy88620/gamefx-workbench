/* 방 생성: 손으로 만든 방 조각을 이어 붙이기 vs 무작위 사각형 */
(() => {
const T0 = 18, GW = 42, GH = 22, OY = 20;
// 손으로 그린 방 틀: # 벽, . 바닥, c 상자, t 횃불, s 가시, w 물
const PREFAB = [
  ['보물방', ['#########', '#t.....t#', '#.......#', '#...c...#', '#.......#', '#t.....t#', '#########']],
  ['가시 복도', ['###########', '#.........#', '#.s.s.s.s.#', '#.........#', '###########']],
  ['연못방', ['#########', '#.......#', '#.wwwww.#', '#.wwwww.#', '#.......#', '#########']],
  ['기둥방', ['#########', '#.......#', '#.#...#.#', '#.......#', '#.#...#.#', '#.......#', '#########']],
  ['작은 방', ['#######', '#.....#', '#..t..#', '#.....#', '#######']],
];
let grid, rooms, t = 0, reveal = 0, mode = null;
function gen() {
  grid = Array.from({ length: GH }, () => Array(GW).fill(' ')); rooms = []; reveal = 0;
  mode = val('prefabroom') ? 'prefab' : 'random';
  for (let k = 0; k < 40 && rooms.length < 6; k++) {
    let w, h, tpl = null, name = '';
    if (mode === 'prefab') { const p = PREFAB[Math.floor(Math.random() * PREFAB.length)]; name = p[0]; tpl = p[1]; h = tpl.length; w = tpl[0].length; }
    else { w = 5 + Math.floor(Math.random() * 7); h = 4 + Math.floor(Math.random() * 5); }
    const x = 1 + Math.floor(Math.random() * (GW - w - 2)), y = 1 + Math.floor(Math.random() * (GH - h - 2));
    if (rooms.some(r => x < r.x + r.w + 2 && x + w + 2 > r.x && y < r.y + r.h + 2 && y + h + 2 > r.y)) continue;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) grid[y + j][x + i] = tpl ? tpl[j][i] : (i === 0 || j === 0 || i === w - 1 || j === h - 1 ? '#' : '.');
    rooms.push({ x, y, w, h, name, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2) });
  }
  rooms.sort((a, b) => a.cx - b.cx);
  for (let i = 1; i < rooms.length; i++) corridor(rooms[i - 1], rooms[i]);
  // 벽을 뚫은 칸(D) 중 양옆(또는 위아래)이 벽인 곳만 문, 나머지는 통로
  const at = (x, y) => (grid[y] || [])[x];
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (grid[y][x] === 'D') grid[y][x] = (at(x - 1, y) === '#' && at(x + 1, y) === '#') || (at(x, y - 1) === '#' && at(x, y + 1) === '#') ? 'd' : '=';
}
function dig(x, y) { const c = grid[y][x]; if (c === ' ') grid[y][x] = '='; else if (c === '#') grid[y][x] = 'D'; }
function corridor(a, b) {
  let x = a.cx, y = a.cy;
  while (x !== b.cx) { dig(x, y); x += Math.sign(b.cx - x); }
  while (y !== b.cy) { dig(x, y); y += Math.sign(b.cy - y); }
}
const TILE = { '#': 'tl_wall', '.': 'tl_floor', '=': 'tl_corr', d: 'tl_corr', c: 'tl_floor', t: 'tl_brazier', s: 'tl_spike', w: 'tl_water' };
const PAL = { '#': '#3a4bb8', '.': '#1d2668', '=': '#2a3478', d: '#2a3478', c: '#1d2668', t: '#1d2668', s: '#1d2668', w: '#2b6fd6' };
// 도트: 물은 물가 오토타일(가운데는 출렁이는 물), 횃불·상자·문은 32px 사물을 칸 밑에 세워 그림
function shoreTile(x, y) {
  const O = (i, j) => (grid[y + j] || [])[x + i] !== 'w', n = O(0, -1), s = O(0, 1), w = O(-1, 0), e = O(1, 0);
  return n && w ? 'nw' : n && e ? 'ne' : s && w ? 'sw' : s && e ? 'se' : n ? 'n' : s ? 's' : w ? 'w' : e ? 'e'
    : O(1, -1) ? 'in_ne' : O(-1, -1) ? 'in_nw' : O(1, 1) ? 'in_se' : O(-1, 1) ? 'in_sw' : 'c';
}
function step(dt) {
  t += dt; reveal += dt * 90;
  if (t > 3.2 || mode !== (val('prefabroom') ? 'prefab' : 'random')) { t = 0; gen(); }
}
function draw() {
  base(); ctx.fillStyle = pxOn() ? '#1a1420' : '#070a1c'; ctx.fillRect(0, 0, VW, VH);
  // 도트: 16px 타일을 그대로(1배) 깔아 픽셀이 흐려지지 않게
  const px = pxOn(), T = px ? 16 : T0, OX = (800 - GW * T) / 2;
  if (px) ctx.imageSmoothingEnabled = false;
  let n = 0; const objs = []; objs.push = (rel, x, y) => Array.prototype.push.call(objs, [rel, x, y]);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const c = grid[y][x]; if (c === ' ') continue; if (n++ > reveal * 4) continue;
    const px = OX + x * T, py = OY + y * T, tile = TILE[c];
    if (pxOn()) {
      const born = n / 4 / 90, fr = k => 1 + Math.max(0, Math.min(3, Math.floor((t - born) / k)));   // 드러난 뒤 지난 시간으로 프레임
      if (c === 'w') { const k = shoreTile(x, y), im = k === 'c' ? pxi(`tiles/water_anim/water_anim_${1 + Math.floor(t * 6 + x * 0.3) % 4}`) : pxi('tiles/shore/shore_' + k); if (im) { ctx.drawImage(im, px, py, T, T); continue; } }
      if ('tcd'.includes(c) && ART[tile === 'tl_brazier' ? 'tl_floor' : tile]) {
        ctx.drawImage(ART[tile === 'tl_brazier' ? 'tl_floor' : tile], px, py, T, T);
        objs.push(c === 't' ? `objects/torch_flame/torch_flame_${1 + Math.floor(t * 7 + x) % 4}` : c === 'c' ? `icons/chest_opening/chest_opening_${fr(0.25)}` : `objects/door_opening/door_opening_${fr(0.18)}`, px + T / 2, py + T);
        continue;
      }
    }
    if (tile && ART[tile]) { ctx.drawImage(ART[tile], px, py, T, T); if (c === 'c') spr('it_chest', px + T / 2, py + T / 2, T + 2); if (c === 't') glow('fx_fire', px + T / 2, py + T / 2 - 2, T * (1.1 + 0.15 * Math.sin(t * 14 + x)), pxOn() ? 0.3 : 0.5); continue; }
    ctx.fillStyle = PAL[c]; ctx.fillRect(px, py, T - 1, T - 1);
    if (c === 'c') { ctx.fillStyle = '#c99a00'; ctx.fillRect(px + 2, py + 3, T - 5, T - 7); }
    else if (c === 't') { ctx.fillStyle = `rgba(255,170,60,${0.6 + 0.3 * Math.sin(t * 12 + x)})`; circ(px + T / 2, py + T / 2, 4); }
    else if (c === 's') { ctx.fillStyle = '#a1a1a6'; ctx.beginPath(); ctx.moveTo(px + 2, py + T - 3); ctx.lineTo(px + T / 2, py + 2); ctx.lineTo(px + T - 3, py + T - 3); ctx.fill(); }
  }
  objs.forEach(([rel, x, y]) => { const im = pxi(rel); if (im) ctx.drawImage(im, Math.round(x - 16), Math.round(y - 32), 32, 32); });   // 사물은 칸보다 커서 타일을 다 깐 뒤에
  ctx.imageSmoothingEnabled = true;
  if (mode === 'prefab' && reveal > 120) rooms.forEach(r => gtext(r.name, OX + (r.x + r.w / 2) * T, OY + r.y * T - 4, 12, '#ffe14d'));
  gtext(mode === 'prefab' ? '손으로 만든 방을 이어 붙임' : '무작위 사각형 방', 400, VH - 12, 15, '#fff');
}
gen();
STAGES.rooms = { step, draw, tap: () => { t = 0; gen(); } };
})();
