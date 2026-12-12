/* 맵 생성: 16px 타일 50×28칸 맵을 몇 초마다 새로 만들며 만드는 과정을 단계별로 보여 줌. 누르면 다시 만들기
   생성기(prefabroom·cave·walk·bsp·wfc·noise, 방 조각은 mapgen-rooms.js)는 켜진 것을 한 판씩 돌아가며 씀. 하나도 없으면 무작위 사각형 방(복도 없음)
   뒤처리(map_flood → map_connect → map_biome → poisson → map_exit)는 켜진 것만 생성 뒤에 0.5초씩 덧붙음
   autotile은 네모 타일 대신 동굴·풀·물가 오토타일, seed는 시드 3개를 돌려 같은 맵이 되풀이됨. 도트 그림만 씀 */
(() => {
const TS = 16, GW = 50, GH = 28, OY = 1;              // 타일 크기, 칸 수(800×448), 위 여백
const GEN_T = 1.6, POST_T = 0.5, HOLD = 1.8;           // 생성 과정, 뒤처리 한 단계, 다 만든 뒤 보여 주는 시간(초)
const SEEDS = [1234, 5678, 9012];                      // 시드 고정: 이 셋을 차례로 → 3판마다 같은 맵
const CAVE_FILL = 0.45, CAVE_ITER = 5, WALK_FILL = 0.38, POIS_R = 3, SMALL = 20;   // 동굴 처음 벽 비율·반복, 걷기로 팔 비율, 포아송 최소 거리(칸), connect와 함께일 때 flood가 지우는 구역 크기(칸 미만)
const GENS = [['prefabroom', '손으로 만든 방 조각'], ['cave', '셀룰러 오토마타 동굴'], ['walk', '랜덤 워크'], ['bsp', 'BSP 던전'], ['wfc', 'WFC'], ['noise', '노이즈 지형']];
const IDS = ['prefabroom', 'seed', 'noise', 'map_biome', 'cave', 'walk', 'bsp', 'wfc', 'poisson', 'map_flood', 'map_connect', 'autotile', 'map_exit'];
// 칸 값: -1 아직 안 정함, 0 벽, 1 바닥(땅), 2 물, 3 산, 4 모래
const WALK = v => v === 1 || v === 4;
const BIOME = [['숲', '#5fc45a'], ['사막', '#f0c85a'], ['눈', '#eef4ff']];
const OBJ = { dungeon: ['decor/crate', 'decor/barrel', 'decor/pot', 'decor/rocks'], 0: ['decor/oak_tree', 'decor/pine_tree', 'decor/bush'], 1: ['decor/rocks', 'decor/boulder', 'decor/stump'], 2: ['tree_seasons/tree_winter', 'decor/pine_tree', 'decor/rocks'] };
const WORKER = 'characters/blacksmith_walk4/blacksmith_';
// 쓸 그림을 미리 불러 둠(켰을 때 처음 부르면 늦게 와서 첫 판에 안 보임)
const AUTO = ['nw', 'n', 'ne', 'w', 'c', 'e', 'sw', 's', 'se', 'in_ne', 'in_nw', 'in_se', 'in_sw'];
[...AUTO.flatMap(k => ['cave/cave_', 'grass/grass_', 'shore/shore_'].map(p => 'tiles/' + p + k)), ...['floor', 'wall', 'stairs_up'].map(k => 'tiles/dungeon/' + k),
  'tiles/grass/dirt', 'tiles/town/stone_floor', ...[1, 2, 3, 4].flatMap(i => ['tiles/water_anim/water_anim_' + i, 'objects/exit_portal/exit_portal_' + i, ...['down', 'up', 'left', 'right'].map(d => WORKER + d + '_' + i)]),
  ...Object.values(OBJ).flat().map(r => 'objects/' + r)].forEach(r => pxi(r));

// ── 난수: 시드가 있는 작은 난수기(같은 시드면 같은 수열) ──
const mul = s => () => { s = s + 0x6D2B79F5 | 0; let z = Math.imul(s ^ s >>> 15, 1 | s); z = z + Math.imul(z ^ z >>> 7, 61 | z) ^ z; return ((z ^ z >>> 14) >>> 0) / 4294967296; };
let R = Math.random;
const ri = n => Math.floor(R() * n);
const grid = f => Array.from({ length: GH }, (_, y) => Array.from({ length: GW }, (_, x) => f(x, y)));
const copy = g => g.map(r => r.slice());
const at = (c, x, y) => x < 0 || y < 0 || x >= GW || y >= GH ? null : c[y][x];
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// 값 노이즈 3옥타브(격자점 난수를 부드럽게 이음) → 0~1로 펼침
function vnoise(sc) {
  const sm = u => u * u * (3 - 2 * u);
  const oct = [[sc, 0.6], [sc / 2, 0.3], [sc / 4, 0.1]].map(([s, a]) => { const lw = Math.ceil(GW / s) + 2, lh = Math.ceil(GH / s) + 2; return { s, a, lw, L: Array.from({ length: lw * lh }, () => R()) }; });
  const f = grid((x, y) => oct.reduce((v, o) => {
    const fx = x / o.s, fy = y / o.s, i = Math.floor(fx), j = Math.floor(fy), u = sm(fx - i), w = sm(fy - j), g = (a, b) => o.L[b * o.lw + a];
    return v + o.a * ((g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - w) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * w);
  }, 0));
  const all = f.flat(), lo = Math.min(...all), hi = Math.max(...all);
  return f.map(r => r.map(v => (v - lo) / (hi - lo || 1)));
}
// 2칸 폭 L자 복도(오토타일 조각에 1칸 폭이 없어서). dug에 새로 판 칸을 순서대로 넣음
function corridor(c, x0, y0, x1, y1, dug) {
  const put = (x, y) => { x = Math.max(1, Math.min(GW - 2, x)); y = Math.max(1, Math.min(GH - 2, y)); if (!WALK(c[y][x])) { c[y][x] = 1; if (dug) dug.push([x, y]); } };
  let x = x0, y = y0;
  while (x !== x1) { put(x, y); put(x, y + 1); x += Math.sign(x1 - x); }
  while (y !== y1) { put(x, y); put(x + 1, y); y += Math.sign(y1 - y); }
  put(x, y); put(x + 1, y); put(x, y + 1); put(x + 1, y + 1);
}

// ── 생성기: 모두 과정 장면(frames: {cells, label, ...})을 돌려줌. 마지막 장면이 결과 ──
function genRooms() {   // 기본: 무작위 사각형 방(복도 없음) + 작은 외톨이 방
  const c = grid(() => 0), F = [], rs = [];
  for (let k = 0; k < 200 && rs.length < 10; k++) {
    const tiny = rs.length >= 7, w = tiny ? 2 : 4 + ri(6), h = tiny ? 2 : 3 + ri(4), x = 1 + ri(GW - w - 2), y = 1 + ri(GH - h - 2);
    if (rs.some(r => x < r.x + r.w + 2 && x + w + 2 > r.x && y < r.y + r.h + 2 && y + h + 2 > r.y)) continue;
    rs.push({ x, y, w, h }); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) c[y + j][x + i] = 1;
    F.push({ cells: copy(c), label: `방 ${rs.length}개 (서로 안 이어짐)` });
  }
  return F;
}
function genCave() {   // 셀룰러 오토마타: 무작위 벽 45% → 둘레 8칸 중 벽 5칸 이상이면 벽, 3칸 이하면 바닥, 5번
  let c = grid((x, y) => x === 0 || y === 0 || x === GW - 1 || y === GH - 1 || R() < CAVE_FILL ? 0 : 1);
  const F = [{ cells: c, label: `무작위 점 (벽 ${CAVE_FILL * 100}%)` }];
  for (let k = 1; k <= CAVE_ITER; k++) {
    c = grid((x, y) => {
      if (x === 0 || y === 0 || x === GW - 1 || y === GH - 1) return 0;
      let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if ((i || j) && !WALK(at(c, x + i, y + j))) n++;
      return n >= 5 ? 0 : n <= 3 ? 1 : c[y][x];
    });
    F.push({ cells: c, label: `다듬기 ${k}/${CAVE_ITER}회` });
  }
  return F;
}
function genWalk() {   // 랜덤 워크: 일꾼이 비틀비틀 걸으며 2×2로 팜, 바닥이 38%가 될 때까지
  const c = grid(() => 0), F = [], goal = Math.floor(GW * GH * WALK_FILL), every = goal / 40;
  let x = GW >> 1, y = GH >> 1, d = 0, dug = 0, next = every;
  const DIR = ['right', 'left', 'down', 'up'];
  for (let i = 0; i < 30000 && dug < goal; i++) {
    for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) if (!c[y + j][x + k]) { c[y + j][x + k] = 1; dug++; }
    if (R() < 0.45) d = ri(4);   // 절반쯤은 가던 방향 그대로
    x = Math.max(1, Math.min(GW - 3, x + D4[d][0])); y = Math.max(1, Math.min(GH - 3, y + D4[d][1]));
    if (dug >= next) { next += every; F.push({ cells: copy(c), wx: x, wy: y, dir: DIR[d], label: `판 칸 ${dug}/${goal}` }); }
  }
  F.push({ cells: copy(c), wx: x, wy: y, dir: 'down', label: `판 칸 ${dug}/${goal}` });
  return F;
}
function genBsp() {   // BSP: 공간을 40~60% 자리에서 반씩 4단계까지 쪼갬 → 잎마다 방 → 형제끼리 복도
  const c = grid(() => 0), F = [], lines = [], root = { x: 1, y: 1, w: GW - 2, h: GH - 2, d: 0 }, q = [root], inner = [];
  while (q.length) {
    const r = q.shift(), cv = r.w >= 16, ch = r.h >= 12;
    if ((!cv && !ch) || r.d >= 4) continue;
    const vert = cv && (!ch || r.w / r.h > 1.6 || R() < 0.5);
    if (vert) { const s = Math.floor(r.w * (0.4 + R() * 0.2)); r.kids = [{ x: r.x, y: r.y, w: s, h: r.h }, { x: r.x + s, y: r.y, w: r.w - s, h: r.h }]; lines.push([r.x + s, r.y, r.x + s, r.y + r.h]); }
    else { const s = Math.floor(r.h * (0.4 + R() * 0.2)); r.kids = [{ x: r.x, y: r.y, w: r.w, h: s }, { x: r.x, y: r.y + s, w: r.w, h: r.h - s }]; lines.push([r.x, r.y + s, r.x + r.w, r.y + s]); }
    r.kids.forEach(k => { k.d = r.d + 1; q.push(k); }); inner.push(r);
    F.push({ cells: copy(c), lines: lines.slice(), label: `반씩 나눔 ${lines.length}번` });
  }
  const leaves = []; (function walk(n) { if (n.kids) n.kids.forEach(walk); else leaves.push(n); })(root);
  leaves.forEach((l, i) => {
    const w = Math.max(2, Math.min(l.w - 2, Math.floor(l.w * (0.5 + R() * 0.3)))), h = Math.max(2, Math.min(l.h - 2, Math.floor(l.h * (0.5 + R() * 0.3))));
    const x = l.x + 1 + ri(l.w - 1 - w), y = l.y + 1 + ri(l.h - 1 - h);
    for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) c[y + j][x + k] = 1;
    l.room = [x + (w >> 1), y + (h >> 1)];
    F.push({ cells: copy(c), lines, label: `방 ${i + 1}/${leaves.length}` });
  });
  const ctr = n => n.room || ctr(n.kids[R() < 0.5 ? 0 : 1]);
  inner.reverse().forEach(n => { const a = ctr(n.kids[0]), b = ctr(n.kids[1]); corridor(c, a[0], a[1], b[0], b[1]); });
  F.push({ cells: copy(c), lines, label: '형제 방끼리 복도' });
  return F;
}
function genWfc() {   // WFC: 물<모래<풀<산, 옆 칸과 한 단계까지만 차이 나게. 가능한 폭이 가장 좁은 칸부터 하나씩 확정
  const lo = grid(() => 0), hi = grid(() => 3), c = grid(() => -1), jit = grid(() => R() * 0.5), V = [2, 4, 1, 3], W = [2, 2, 7, 2], F = [];
  const left = []; for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) left.push([x, y]);
  const lv = grid(() => -1);
  for (let n = 1; left.length; n++) {
    let bi = 0, be = 9; left.forEach(([x, y], i) => { const e = hi[y][x] - lo[y][x] + jit[y][x]; if (e < be) { be = e; bi = i; } });
    const [x, y] = left[bi]; left[bi] = left[left.length - 1]; left.pop();
    const nb = D4.map(([i, j]) => at(lv, x + i, y + j)), wk = k => W[k] * (1 + 2 * nb.filter(v => v === k).length);   // 이웃과 같은 타일일수록 잘 뽑힘(덩어리지게)
    let s = 0, v; for (let k = lo[y][x]; k <= hi[y][x]; k++) s += wk(k);
    let r = R() * s; for (v = lo[y][x]; v < hi[y][x]; v++) if ((r -= wk(v)) < 0) break;
    lv[y][x] = v; c[y][x] = V[v];
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {   // 거리 d칸 안은 v±d로 좁힘 → 모순이 생기지 않음
      const d = Math.abs(i) + Math.abs(j), X = x + i, Y = y + j; if (d > 3 || X < 0 || Y < 0 || X >= GW || Y >= GH) continue;
      lo[Y][X] = Math.max(lo[Y][X], v - d); hi[Y][X] = Math.min(hi[Y][X], v + d);
    }
    if (n % 35 === 0 || !left.length) F.push({ cells: copy(c), label: `확정 ${n}/${GW * GH}칸` });
  }
  return F;
}
function genNoise(h) {   // 노이즈 지형: 높이 0.35 아래 물, 0.42까지 모래, 0.72 위 산, 그 사이 땅. 왼쪽부터 나눔
  const v = (x, y) => h[y][x] < 0.35 ? 2 : h[y][x] < 0.42 ? 4 : h[y][x] > 0.72 ? 3 : 1;
  const F = [{ cells: grid(() => -1), label: '높이맵 (밝을수록 높음)' }];
  for (let k = 1; k <= 20; k++) F.push({ cells: grid((x, y) => x < GW * k / 20 ? v(x, y) : -1), label: '높이로 물·모래·땅·산 나눔' });
  return F;
}

// ── 뒤처리 도우미 ──
function regions(c) {   // 4방향으로 이어진 갈 수 있는 구역들(큰 것부터)
  const seen = grid(() => false), out = [];
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    if (seen[y][x] || !WALK(c[y][x])) continue;
    const r = [[x, y]]; seen[y][x] = true;
    for (let i = 0; i < r.length; i++) D4.forEach(([a, b]) => { const X = r[i][0] + a, Y = r[i][1] + b; if (WALK(at(c, X, Y)) && !seen[Y][X]) { seen[Y][X] = true; r.push([X, Y]); } });
    out.push(r);
  }
  return out.sort((a, b) => b.length - a.length);
}
function bfs(c, sx, sy) {
  const d = grid(() => -1), q = [[sx, sy]]; d[sy][sx] = 0; let far = [sx, sy];
  for (let i = 0; i < q.length; i++) { const [x, y] = q[i]; far = q[i]; D4.forEach(([a, b]) => { const X = x + a, Y = y + b; if (WALK(at(c, X, Y)) && d[Y][X] < 0) { d[Y][X] = d[y][x] + 1; q.push([X, Y]); } }); }
  return { d, far };
}
const biomeOf = (x, y) => M.h[y][x] > 0.66 ? 2 : M.m[y][x] < 0.42 ? 1 : 0;

// ── 한 판 만들기: 생성 과정 + 켜진 뒤처리 단계를 전부 미리 계산(step·draw는 재생만) ──
let M = null, t = 0, n = 0, key = '';
function build() {
  const gens = GENS.filter(g => val(g[0])), g = gens.length ? gens[n % gens.length] : ['rooms', '무작위 사각형 방'];
  const seed = val('seed') ? SEEDS[n % SEEDS.length] : Math.floor(Math.random() * 1e9);
  R = mul(seed); n++; t = 0;
  if (g[0] === 'prefabroom' && window.ROOMS) { M = { gen: g[0], name: g[1], ext: true, end: 4.2, steps: [] }; ROOMS.gen(); return; }   /* 방 조각은 mapgen-rooms.js가 만들고 그림(뒤처리 단계 없음) */
  M = { gen: g[0], name: g[1], seed, over: g[0] === 'wfc' || g[0] === 'noise', h: vnoise(12), m: vnoise(9), steps: [] };
  M.frames = { rooms: genRooms, cave: genCave, walk: genWalk, bsp: genBsp, wfc: genWfc, noise: () => genNoise(M.h) }[g[0]]();
  let cur = M.frames[M.frames.length - 1].cells;
  const S = (k, label, after, extra) => { M.steps.push({ k, label, before: cur, after: after || cur, ...extra }); cur = after || cur; };
  if (val('map_flood')) {
    const rs = regions(cur), rem = rs.slice(1).filter(r => !val('map_connect') || r.length < SMALL), nc = copy(cur);
    rem.flat().forEach(([x, y]) => { nc[y][x] = M.over ? 2 : 0; });
    S('flood', rem.length ? `고립 구역 ${rem.length}곳(${rem.flat().length}칸)을 ${M.over ? "물" : "벽"}로 메움` : '고립 구역 없음', nc, { rem: rem.flat() });
  }
  if (val('map_connect')) {
    const nc = copy(cur), dug = [], rs = regions(nc); let main = rs.shift() || [], joined = 0;
    for (let it = 0; it < 12 && rs.length; it++) {   // 큰 구역에 가장 가까운 구역부터 복도로
      let best = null;
      rs.forEach((r, ri_) => r.forEach(([x, y]) => main.forEach(([a, b]) => { const d = Math.abs(x - a) + Math.abs(y - b); if (!best || d < best.d) best = { d, ri_, p: [x, y], q: [a, b] }; })));
      const before = dug.length; corridor(nc, best.p[0], best.p[1], best.q[0], best.q[1], dug);
      main = main.concat(rs.splice(best.ri_, 1)[0], dug.slice(before)); joined++;
    }
    S('connect', joined ? `끊긴 구역 ${joined}곳을 복도 ${dug.length}칸으로 이음` : '끊긴 구역 없음', nc, { dug });
  }
  if (val('map_biome')) S('biome', '높이·습도 노이즈로 숲·사막·눈 칠하기');
  if (val('poisson')) {   // 포아송 원판: 아무 바닥 칸이나 600번 던져 기존 물건과 3칸 이상 떨어진 것만
    const objs = [];
    for (let k = 0; k < 600 && objs.length < 60; k++) {
      const x = 1 + ri(GW - 2), y = 1 + ri(GH - 2); if (!WALK(cur[y][x])) continue;
      if (objs.some(o => (o.x - x) ** 2 + (o.y - y) ** 2 < POIS_R * POIS_R)) continue;
      const set = val('map_biome') ? OBJ[biomeOf(x, y)] : M.over ? OBJ[0] : OBJ.dungeon;
      objs.push({ x, y, rel: 'objects/' + set[ri(set.length)] });
    }
    S('poisson', `물건 ${objs.length}개를 서로 ${POIS_R}칸 이상 떨어뜨려 배치`, null, { objs });
  }
  if (val('map_exit')) {
    const main = regions(cur)[0];
    if (main) { const a = bfs(cur, ...main[0]).far, r = bfs(cur, ...a), md = r.d[r.far[1]][r.far[0]]; S('exit', `가장 먼 두 곳: 입구→출구 ${md}칸`, null, { a, b: r.far, dist: r.d, md }); }
  }
  M.end = GEN_T + M.steps.length * POST_T + HOLD;
}

function step(dt) {
  const k = IDS.map(val).join('');
  if (k !== key || !M) { key = k; build(); }   // 스위치를 바꾸면 바로 다시 만듦
  t += dt; if (M.ext) ROOMS.step(dt); if (t > M.end) build();
}

// ── 그리기 ──
function tile(rel, x, y, a) { const im = pxi(rel); if (im) ctx.drawImage(im, x * TS, OY + y * TS, TS, TS); else { ctx.fillStyle = a || '#2a2733'; ctx.fillRect(x * TS, OY + y * TS, TS, TS); } }
function wash(x, y, col, a) { ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(x * TS, OY + y * TS, TS, TS); ctx.globalAlpha = 1; }
// 오토타일 조각 고르기: out(i, j)가 참이면 그쪽 이웃은 바깥
function autoK(out) {
  const n = out(0, -1), s = out(0, 1), w = out(-1, 0), e = out(1, 0);
  return n && w ? 'nw' : n && e ? 'ne' : s && w ? 'sw' : s && e ? 'se' : n ? 'n' : s ? 's' : w ? 'w' : e ? 'e'
    : out(1, -1) ? 'in_ne' : out(-1, -1) ? 'in_nw' : out(1, 1) ? 'in_se' : out(-1, 1) ? 'in_sw' : 'c';
}
function drawCells(c, biomeCols) {
  const auto = val('autotile'), wf = 1 + Math.floor(performance.now() / 250) % 4;
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const v = c[y][x], X = x * TS, Y = OY + y * TS, nb = (i, j) => at(c, x + i, y + j);
    if (v < 0) {   // 아직 안 정한 칸: 노이즈는 높이를 회색으로, WFC는 어두운 빈칸
      if (M.gen === 'noise') { const g = Math.round(M.h[y][x] * 230 + 15); ctx.fillStyle = `rgb(${g},${g},${g})`; } else ctx.fillStyle = (x + y) % 2 ? '#0d0f16' : '#12151e';
      ctx.fillRect(X, Y, TS, TS); continue;
    }
    if (biomeCols > x && WALK(v)) {   // 바이옴: 숲 = 풀, 사막 = 흙 + 노랑, 눈 = 돌바닥 + 흰빛
      const b = biomeOf(x, y);
      tile(['tiles/grass/grass_c', 'tiles/grass/dirt', 'tiles/town/stone_floor'][b], x, y, BIOME[b][1]);
      if (b) wash(x, y, BIOME[b][1], b === 2 ? 0.6 : 0.4);
      if (auto) {   // 오토타일과 함께면 벽 쪽 가장자리에 어두운 테두리
        ctx.fillStyle = '#1a1420';
        if (!WALK(nb(0, -1))) ctx.fillRect(X, Y, TS, 3); if (!WALK(nb(0, 1))) ctx.fillRect(X, Y + TS - 3, TS, 3);
        if (!WALK(nb(-1, 0))) ctx.fillRect(X, Y, 3, TS); if (!WALK(nb(1, 0))) ctx.fillRect(X + TS - 3, Y, 3, TS);
      }
      continue;
    }
    if (v === 2) {   // 물: 오토타일이면 물가 조각(가운데는 출렁이는 물)
      const k = auto ? autoK((i, j) => { const o = nb(i, j); return o != null && o !== 2; }) : 'c';
      tile(k === 'c' ? 'tiles/water_anim/water_anim_' + wf : 'tiles/shore/shore_' + k, x, y, '#2b6fd6');
    } else if (v === 3) { tile('tiles/dungeon/wall', x, y); wash(x, y, '#7a6a5a', 0.35); }
    else if (v === 4) tile('tiles/grass/dirt', x, y, '#b08850');
    else if (v === 1) {
      if (!auto) tile(M.over ? 'tiles/grass/grass_c' : 'tiles/dungeon/floor', x, y);
      else if (M.over) tile('tiles/grass/grass_' + autoK((i, j) => nb(i, j) === 4), x, y);   // 풀이 모래와 만나는 곳에 흙 가장자리
      else tile('tiles/cave/cave_' + autoK((i, j) => !WALK(nb(i, j))), x, y);              // 동굴 바닥 둘레에 바위 가장자리
    } else if (auto) { ctx.fillStyle = '#1a1420'; ctx.fillRect(X, Y, TS, TS); }   // 벽: 오토타일이면 가장자리 조각 바깥의 어두운 바위
    else tile('tiles/dungeon/wall', x, y);
  }
}
function draw() {
  base(); ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0d0f16'; ctx.fillRect(0, 0, VW, VH);
  if (!M) return;
  if (M.ext) { ROOMS.draw(); return; }
  // 지금 어느 단계인지: si = -1 생성 중, 0.. 뒤처리 단계, steps.length = 완성
  const inGen = t < GEN_T, si = inGen ? -1 : Math.min(M.steps.length, Math.floor((t - GEN_T) / POST_T)), sp = inGen ? t / GEN_T : (t - GEN_T) / POST_T - si;
  const st = M.steps[si], done = k => M.steps.findIndex(s => s.k === k) < si && M.steps.some(s => s.k === k);
  const fr = inGen ? M.frames[Math.min(M.frames.length - 1, Math.floor(sp * M.frames.length))] : null;
  let cells = fr ? fr.cells : st ? st.before : M.steps.length ? M.steps[M.steps.length - 1].after : M.frames[M.frames.length - 1].cells;
  if (st && st.k === 'flood' && sp > 0.6) cells = st.after;
  if (st && st.k === 'connect') { cells = copy(st.before); st.dug.slice(0, Math.ceil(st.dug.length * sp)).forEach(([x, y]) => { cells[y][x] = 1; }); }
  drawCells(cells, done('biome') ? GW : st && st.k === 'biome' ? sp * GW * 1.1 : 0);
  // 단계별 덧그림
  if (fr && fr.lines) { ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2; fr.lines.forEach(([a, b, c, d]) => { ctx.beginPath(); ctx.moveTo(a * TS, OY + b * TS); ctx.lineTo(c * TS, OY + d * TS); ctx.stroke(); }); }
  if (fr && fr.wx != null) sprPx(WORKER + fr.dir + '_' + (1 + Math.floor(t * 10) % 4), fr.wx * TS + TS, OY + fr.wy * TS + TS / 2, 32);
  if (st && st.k === 'flood' && sp <= 0.6) st.rem.forEach(([x, y]) => wash(x, y, '#ff3040', 0.45 + 0.35 * Math.sin(sp * 30)));
  if (st && st.k === 'connect') st.dug.slice(0, Math.ceil(st.dug.length * sp)).forEach(([x, y]) => wash(x, y, '#ffe14d', 0.5));
  const ex = M.steps.find(s => s.k === 'exit'), exAct = st && st.k === 'exit';
  if (exAct) {   // 입구에서 퍼지는 거리 물결
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const d = st.dist[y][x]; if (d >= 0 && d <= sp * 1.4 * st.md) wash(x, y, `hsl(${200 - 160 * d / st.md},90%,55%)`, 0.5); }
  }
  const po = M.steps.find(s => s.k === 'poisson'), poAct = st && st.k === 'poisson';
  if (po && (poAct || done('poisson'))) {
    const list = poAct ? po.objs.slice(0, Math.ceil(po.objs.length * sp)) : po.objs;
    ctx.strokeStyle = poAct ? 'rgba(120,220,255,.9)' : 'rgba(120,220,255,.3)'; ctx.lineWidth = 1.5;
    list.forEach(o => { ctx.beginPath(); ctx.arc(o.x * TS + TS / 2, OY + o.y * TS + TS / 2, POIS_R * TS / 2, 0, 7); ctx.stroke(); });
    list.forEach(o => sprPx(o.rel, o.x * TS + TS / 2, OY + o.y * TS, 32));
  }
  if (ex && (done('exit') || exAct && sp > 0.5)) {
    const [ax, ay] = ex.a, [bx, by] = ex.b;
    sprPx('tiles/dungeon/stairs_up', ax * TS + TS / 2, OY + ay * TS + TS / 2, 24);
    pxLoop('objects/exit_portal/exit_portal', 4, bx * TS + TS / 2, OY + by * TS, 32, 8);
    ctx.imageSmoothingEnabled = true;
    gtext('입구', ax * TS + TS / 2, OY + ay * TS - 10, 13, '#7fe0ff'); gtext('출구', bx * TS + TS / 2, OY + by * TS - 18, 13, '#ffb84d');
    gnum('거리 ', ex.md, bx * TS + TS / 2, OY + by * TS + 30, 13, '#fff');
  }
  // 글자
  ctx.imageSmoothingEnabled = true;
  ctx.fillStyle = 'rgba(8,10,18,.6)'; ctx.fillRect(0, 0, VW, 52);
  gtext(`생성기: ${M.name}`, 12, 22, 17, '#fff', 'left');
  gtext(fr ? fr.label : st ? st.label : '완성 · 누르면 다시 만들기', 12, 44, 14, st ? (st.k === 'flood' ? '#ff8a96' : '#ffe14d') : '#cfe3ff', 'left');
  if (val('seed')) gtext(`시드 ${M.seed} · 같은 시드 = 같은 맵 (3판마다 되풀이)`, VW - 12, 22, 14, '#7fe0ff', 'right');
  // 뒤처리 순서표: 지난 것 흐리게, 지금 것 노랗게
  const NAME = { flood: '고립 제거', connect: '복도 잇기', biome: '바이옴', poisson: '포아송', exit: '입구·출구' };
  let lx = VW - 12; [...M.steps].reverse().forEach((s, i) => { const j = M.steps.length - 1 - i, c = j === si ? '#ffe14d' : j < si ? '#9fb0c8' : '#5a6478'; ctx.font = "13px 'Black Han Sans',sans-serif"; gtext(NAME[s.k], lx, 44, 13, c, 'right'); lx -= ctx.measureText(NAME[s.k]).width + 14; });
  if (M.steps.some(s => s.k === 'biome') && (done('biome') || st && st.k === 'biome')) BIOME.forEach(([nm, col], i) => { ctx.fillStyle = col; ctx.fillRect(VW - 160 + i * 52, VH - 22, 12, 12); gtext(nm, VW - 144 + i * 52, VH - 11, 12, '#fff', 'left'); });
}
STAGES.mapgen = { step, draw, tap: () => build() };
})();
