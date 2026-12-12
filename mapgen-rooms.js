/* 맵 생성의 'prefabroom' 생성기: 손으로 만든 방 조각을 이어 붙임(장치·상자·문·열쇠까지 그림).
   window.ROOMS = { gen(), step(dt), draw() } — scene-mapgen.js가 이 생성기 차례일 때 부름 */
(() => {
const T0 = 18, GW = 42, GH = 22, OY = 20;
// 손으로 그린 방 틀: # 벽, . 바닥, c·v·g 나무·은·금 상자, t 횃불, s 가시, w 물, L 용암, p 독 늪, > 계단, x 함정, b 부서지는 상자, o 출구 포탈, l 레버, P 깨지는 항아리, K 열쇠(주우면 사라짐)
const PREFAB = [
  ['보물방', ['#########', '#t.....t#', '#.......#', '#...c...#', '#.......#', '#t.....t#', '#########']],
  ['가시 복도', ['###########', '#.........#', '#.s.s.s.s.#', '#.........#', '###########']],
  ['연못방', ['#########', '#.......#', '#.wwwww.#', '#.wwwww.#', '#.......#', '#########']],
  ['기둥방', ['#########', '#.......#', '#.#...#.#', '#.......#', '#.#...#.#', '#.......#', '#########']],
  ['작은 방', ['#######', '#.....#', '#..t..#', '#.....#', '#######']],
];
PREFAB.push(
  ['항아리 방', ['#########', '#P.....P#', '#...K...#', '#P.....P#', '#########']],
  ['용암 다리', ['###########', '#LLL...LLL#', '#LLL.b.LLL#', '#LLL...LLL#', '###########']],
  ['독 늪', ['#########', '#ppp..pp#', '#p..x..p#', '#pp.v.pp#', '#########']],
  ['보물 창고', ['#########', '#t.g.c.t#', '#.......#', '#b.....b#', '#########']],
  ['출구방', ['#######', '#..o..#', '#.....#', '#l.>..#', '#######']]);
let grid, rooms, t = 0, reveal = 0, mode = null, genPx = false, heard = 0, rang = new Set();
function gen() {
  grid = Array.from({ length: GH }, () => Array(GW).fill(' ')); rooms = []; reveal = 0; genPx = pxOn(); heard = 0; rang = new Set();
  mode = 'prefab';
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
  // 문 하나는 잠긴 문(마지막 방으로 가는 쪽에 가장 가까운 문)
  const doors = []; for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (grid[y][x] === 'd') doors.push([x, y]);
  if (doors.length > 1) { const [x, y] = doors.reduce((a, b) => b[0] > a[0] ? b : a); grid[y][x] = 'k'; }
}
function dig(x, y) { const c = grid[y][x]; if (c === ' ') grid[y][x] = '='; else if (c === '#') grid[y][x] = 'D'; }
function corridor(a, b) {
  let x = a.cx, y = a.cy;
  while (x !== b.cx) { dig(x, y); x += Math.sign(b.cx - x); }
  while (y !== b.cy) { dig(x, y); y += Math.sign(b.cy - y); }
}
const SND_OF = { d: 'door_open', k: 'door_locked', o: 'portal', l: 'lever', x: 'arrow_shoot', c: 'chest_open', g: 'coin', p: 'poison', b: 'kenney/chop', '>': 'step', P: 'break_pot', K: 'key_pickup' };
const TILE = { '#': 'tl_wall', '.': 'tl_floor', '=': 'tl_corr', d: 'tl_corr', k: 'tl_corr', c: 'tl_floor', v: 'tl_floor', g: 'tl_floor', b: 'tl_floor', o: 'tl_floor', l: 'tl_floor', P: 'tl_floor', K: 'tl_floor', '>': 'tl_stairs', x: 'tl_trap', L: 'tl_lava', p: 'tl_poison', t: 'tl_brazier', s: 'tl_spike', w: 'tl_water' };
const PAL = { '#': '#3a4bb8', '.': '#1d2668', '=': '#2a3478', d: '#2a3478', k: '#c99a00', c: '#1d2668', v: '#1d2668', g: '#1d2668', b: '#1d2668', P: '#1d2668', K: '#1d2668', o: '#7a3ec0', l: '#1d2668', '>': '#11163a', x: '#1d2668', t: '#1d2668', s: '#1d2668', w: '#2b6fd6', L: '#e8524a', p: '#2f8a3a' };
// 도트: 물은 물가 오토타일(가운데는 출렁이는 물), 횃불·상자·문은 32px 사물을 칸 밑에 세워 그림
function shoreTile(x, y) {
  const O = (i, j) => (grid[y + j] || [])[x + i] !== 'w', n = O(0, -1), s = O(0, 1), w = O(-1, 0), e = O(1, 0);
  return n && w ? 'nw' : n && e ? 'ne' : s && w ? 'sw' : s && e ? 'se' : n ? 'n' : s ? 's' : w ? 'w' : e ? 'e'
    : O(1, -1) ? 'in_ne' : O(-1, -1) ? 'in_nw' : O(1, 1) ? 'in_se' : O(-1, 1) ? 'in_sw' : 'c';
}
function step(dt) {
  t += dt; reveal += dt * 90;
  // 드러나는 칸에 장치가 있으면 종류마다 한 번씩 소리
  let n = 0;
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const c = grid[y][x]; if (c === ' ') continue; if (n++ > reveal * 4) break; if (n <= heard) continue;
    heard = n; const s = SND_OF[c]; if (!s || rang.has(c)) continue; rang.add(c); snd(s, 0.35);
    if (c === 'k') { setTimeout(() => snd('key_pickup', 0.35), 700); setTimeout(() => snd('unlock', 0.4), 1300); }   // 열쇠를 줍고 문을 엶
  }
  if (genPx !== pxOn()) { t = 0; gen(); }
}
function draw() {
  bgm('dungeon'); base(); ctx.fillStyle = pxOn() ? '#1a1420' : '#070a1c'; ctx.fillRect(0, 0, VW, VH);
  // 도트: 16px 타일을 그대로(1배) 깔아 픽셀이 흐려지지 않게
  const px = pxOn(), T = px ? 16 : T0, OX = (800 - GW * T) / 2;
  if (px) ctx.imageSmoothingEnabled = false;
  let n = 0; const objs = []; objs.push = (rel, x, y) => Array.prototype.push.call(objs, [rel, x, y]);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const c = grid[y][x]; if (c === ' ') continue; if (n++ > reveal * 4) continue;
    const px = OX + x * T, py = OY + y * T, tile = TILE[c];
    if (pxOn()) {
      const born = n / 4 / 90, fr = (k, wait = 0) => 1 + Math.max(0, Math.min(3, Math.floor((t - born - wait) / k)));   // 드러난 뒤(wait초 더 기다려) 지난 시간으로 프레임
      const flow = k => `tiles/${k}_anim/${k}_anim_${1 + Math.floor(t * 6 + x * 0.3) % 4}`;
      const T16 = { L: flow('lava'), p: flow('poison'), '>': 'tiles/dungeon/stairs_down', x: 'tiles/dungeon/trap_plate' }[c];
      if (T16) { const im = pxi(T16); if (im) { ctx.drawImage(im, px, py, T, T); continue; } }
      if (c === 'w') { const k = shoreTile(x, y), im = k === 'c' ? pxi(`tiles/water_anim/water_anim_${1 + Math.floor(t * 6 + x * 0.3) % 4}`) : pxi('tiles/shore/shore_' + k); if (im) { ctx.drawImage(im, px, py, T, T); continue; } }
      const OBJ = { t: `objects/torch_flame/torch_flame_${1 + Math.floor(t * 7 + x) % 4}`, c: `objects/chest_wood/chest_wood_${fr(0.25, 0.4)}`, v: `objects/chest_silver/chest_silver_${fr(0.25, 0.6)}`,
        g: `objects/chest_gold/chest_gold_${fr(0.25, 0.8)}`, d: `objects/door_wood/door_wood_${fr(0.18)}`, k: `objects/door_locked/door_locked_${fr(0.3, 1)}`, o: `objects/exit_portal/exit_portal_${1 + Math.floor(t * 8) % 4}`,
        b: `objects/break_crate/break_crate_${fr(0.1, 1.5)}`, l: `objects/lever/lever_${fr(0.15, 0.8)}`, P: `objects/break_pot/break_pot_${fr(0.1, 1.2)}`,
        K: t - born < 1.1 ? 'icons/keys/key_gold' : null }[c], under = ART[tile === 'tl_brazier' ? 'tl_floor' : tile];
      if (c === 'K') { if (under) ctx.drawImage(under, px, py, T, T); if (OBJ) objs.push(OBJ, px + T / 2, py + T - 4 - Math.abs(Math.sin((t - born) * 6)) * 6); continue; }   // 열쇠: 통통 튀다 주워짐
      if (OBJ && under) { ctx.drawImage(under, px, py, T, T); objs.push(OBJ, px + T / 2, py + T); continue; }
    }
    // 일러스트: 장치는 바닥을 깔고 그 위에 그림(드러난 뒤 조금 지나면 상자는 열리고 잠긴 문·항아리·상자·열쇠는 사라짐)
    const born = n / 4 / 90, after = w => t - born > w, PAINT = { v: after(0.6) ? 'it_chest_silver_open' : 'it_chest_silver', g: after(0.8) ? 'it_chest_gold_open' : 'it_chest_gold',
      c: after(0.4) ? 'it_chestopen' : 'it_chest', o: 'ob_portal', l: 'ob_lever', k: after(1.3) ? null : 'ob_door_locked', b: after(1.5) ? null : 'ob_crate', P: after(1.2) ? null : 'ob_pot', K: after(1.1) ? null : 'it_key' };
    if (!pxOn() && c in PAINT) { const f = ART[TILE[c]] || ART.tl_floor; if (f) ctx.drawImage(f, px, py, T, T); if (PAINT[c]) Array.prototype.push.call(objs, ['@' + PAINT[c], px + T / 2, py + T / 2, c]); continue; }
    if (tile && ART[tile]) { ctx.drawImage(ART[tile], px, py, T, T); if (c === 't') glow('fx_fire', px + T / 2, py + T / 2 - 2, T * (1.1 + 0.15 * Math.sin(t * 14 + x)), pxOn() ? 0.3 : 0.5); continue; }
    ctx.fillStyle = PAL[c]; ctx.fillRect(px, py, T - 1, T - 1);
    if (c === 'c') { ctx.fillStyle = '#c99a00'; ctx.fillRect(px + 2, py + 3, T - 5, T - 7); }
    else if (c === 't') { ctx.fillStyle = `rgba(255,170,60,${0.6 + 0.3 * Math.sin(t * 12 + x)})`; circ(px + T / 2, py + T / 2, 4); }
    else if (c === 's') { ctx.fillStyle = '#a1a1a6'; ctx.beginPath(); ctx.moveTo(px + 2, py + T - 3); ctx.lineTo(px + T / 2, py + 2); ctx.lineTo(px + T - 3, py + T - 3); ctx.fill(); }
  }
  objs.forEach(([rel, x, y, c]) => {
    if (rel[0] === '@') { const k = { o: 2.4, k: 1.6, K: 1.1 }[c] || 1.5, bob = c === 'K' ? -Math.abs(Math.sin(t * 6)) * 5 : 0; spr(rel.slice(1), x, y - T * (k - 1) / 2 + bob, T * k); return; }   // 일러스트 장치: 칸 밑에 맞춰 세움
    const im = pxi(rel); if (im) ctx.drawImage(im, Math.round(x - 16), Math.round(y - 32), 32, 32); });   // 사물은 칸보다 커서 타일을 다 깐 뒤에
  ctx.imageSmoothingEnabled = true;
  if (mode === 'prefab' && reveal > 120) rooms.forEach(r => gtext(r.name, OX + (r.x + r.w / 2) * T, OY + r.y * T - 4, 12, '#ffe14d'));
  gtext(mode === 'prefab' ? '손으로 만든 방을 이어 붙임' : '무작위 사각형 방', 400, VH - 12, 15, '#fff');
}
gen();
window.ROOMS = { gen: () => { t = 0; gen(); }, step, draw };
})();
