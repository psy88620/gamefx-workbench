/* 잠입 AI: 위에서 본 던전(32px 타일, 방 3개·문 2곳). 도적이 몰래 보물까지 가고, 경비 3명이 순찰·시야·청각으로 찾아 쫓음.
   박쥐 떼는 도적을 따라 날아옴. 누르면 무대 아무 곳에서 '탁!' 소리. 잡히거나 보물을 얻으면 1.6초 뒤 처음부터.
   보이는 연출: patrol·vision·top_hear·alert·chase·top_lastseen·fsm·astar·flowfield·boids·top_flank·top_avoid. 도트 그림만 씀 */
(() => {
const T = 32, GW = 25, GH = 14, R = 10;
// '#' 벽, b·c·r 통·상자·바위(장애물), 문: 8열 5~6행, 16열 7~8행
const MAP = [
  '#########################',
  '#.......#.......#.......#',
  '#.......#..b....#.......#',
  '#...c...#.......#.......#',
  '#.......#....r..#.......#',
  '#...............#..b....#',
  '#...............#.......#',
  '#..r....#..c............#',
  '#.......#...............#',
  '#.......#.......#...c...#',
  '#....b..#.......#.......#',
  '#.......#...r...#.......#',
  '#.......#.......#.......#',
  '#########################'];
const OBJ = { b: 'objects/decor/barrel', c: 'objects/decor/crate', r: 'objects/decor/boulder' };
const SNEAK = 78, FLEE = 108, RUN = 84, WALK = 42, BAT = 58;   // 속도(px/s): 도적 몰래·도망, 경비 추격·순찰, 박쥐 (추격을 끄면 경비는 발견해도 제자리에서 바라봄)
const VIEW = 180, FOV = Math.PI / 2, NEAR = 110, HEAR = 170, TAPR = 220;     // 시야 거리·각(90°), 시야 끔일 때 감지 거리, 소리 반경(발소리·누름)
const CALL = 320, SUS_T = 0.45, GRACE = 0.25, LOOK = 1.6, CATCH = 20, NOISE_EVERY = 2.6;  // 의심→발견 시간, 놓침 유예, 두리번 시간, 잡힘 거리, 발소리 간격(초)
const STARTS = [[2, 12], [1, 9], [6, 12]], CHEST = [21, 3];
const GUARDS = [   // 순찰 지점(칸), 순찰을 끄면 첫 지점에 서서 바라보는 방향
  { wp: [[3, 7], [3, 2], [6, 4]], face0: 0.3 },
  { wp: [[12, 9], [12, 2], [14, 6]], face0: Math.PI },
  { wp: [[19, 5], [22, 10], [18, 11]], face0: Math.PI / 2 }];
const COL = ['#ffd27a', '#7ad8ff', '#ff9ad5'];
const NAME = { idle: '순찰', post: '대기', sus: '의심', chase: '추격', search: '수색', ret: '복귀' };
const SCOL = { idle: '#cfe8ff', post: '#cfe8ff', sus: '#ffd84d', chase: '#ff5a5a', search: '#ffa04d', ret: '#a8f0a8' };

const wallAt = (cx, cy) => cx < 0 || cy < 0 || cx >= GW || cy >= GH || MAP[cy][cx] === '#';
const obsAt = (cx, cy) => !wallAt(cx, cy) && !!OBJ[MAP[cy][cx]];
const walkC = (cx, cy) => !wallAt(cx, cy) && !obsAt(cx, cy);
const cell = v => Math.floor(v / T), ctr = c => c * T + 16;
const solid = (x, y) => wallAt(cell(x), cell(y));
const hitWall = (x, y, r) => solid(x - r, y - r) || solid(x + r, y - r) || solid(x - r, y + r) || solid(x + r, y + r);
const OBS = []; MAP.forEach((row, y) => [...row].forEach((ch, x) => { if (OBJ[ch]) OBS.push({ x: ctr(x), y: ctr(y), k: OBJ[ch] }); }));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angD = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const turn = (a, b, k) => a + angD(b, a) * Math.min(1, k);
const dirOf = a => Math.abs(Math.cos(a)) >= Math.abs(Math.sin(a)) ? (Math.cos(a) > 0 ? 'right' : 'left') : (Math.sin(a) > 0 ? 'down' : 'up');

// ── A*: 8방향(모서리 자르기 금지). 칸 목록(출발 칸 다음부터 목표 칸까지) ──
const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
function astar(sx, sy, tx, ty) {
  if (!walkC(tx, ty)) { const n = N8.map(([dx, dy]) => [tx + dx, ty + dy]).find(([x, y]) => walkC(x, y)); if (!n) return null; [tx, ty] = n; }
  const K = (x, y) => y * GW + x, g = new Float32Array(GW * GH).fill(1e9), from = new Int16Array(GW * GH).fill(-1), done = new Uint8Array(GW * GH);
  const h = k => { const dx = Math.abs(k % GW - tx), dy = Math.abs((k / GW | 0) - ty); return Math.max(dx, dy) + 0.414 * Math.min(dx, dy); };
  const s0 = K(sx, sy), open = [s0]; g[s0] = 0;
  while (open.length) {   // ponytail: 열린 목록을 선형으로 훑음(350칸이라 충분), 큰 맵이면 힙으로
    let bi = 0; for (let i = 1; i < open.length; i++) if (g[open[i]] + h(open[i]) < g[open[bi]] + h(open[bi])) bi = i;
    const cur = open.splice(bi, 1)[0]; if (done[cur]) continue; done[cur] = 1;
    const cx = cur % GW, cy = cur / GW | 0;
    if (cx === tx && cy === ty) { const out = []; for (let k = cur; k !== s0 && k >= 0; k = from[k]) out.unshift([k % GW, k / GW | 0]); return out; }
    for (const [dx, dy] of N8) {
      const nx = cx + dx, ny = cy + dy; if (!walkC(nx, ny) || dx && dy && (!walkC(cx + dx, cy) || !walkC(cx, cy + dy))) continue;
      const k = K(nx, ny), ng = g[cur] + (dx && dy ? 1.414 : 1); if (ng < g[k]) { g[k] = ng; from[k] = cur; open.push(k); }
    }
  }
  return null;
}

let t, th, guards, bats, alarm, noises, marks, words, end, noiseT, field, fieldKey, caught = 0, won = 0;
function reset() {
  t = 0; alarm = null; noises = []; marks = []; words = []; end = null; noiseT = 0.7; fieldKey = -1;
  const S = STARTS[Math.floor(Math.random() * STARTS.length)];
  th = { x: ctr(S[0]), y: ctr(S[1]), face: -Math.PI / 4, anim: 0, path: null, pkey: -1, page: 0, flee: false };
  guards = GUARDS.map((d, i) => ({ i, wp: d.wp, face0: d.face0, x: ctr(d.wp[0][0]), y: ctr(d.wp[0][1]), face: d.face0, wi: 1, wait: 0, lookA: d.face0, state: 'idle', sus: 0,
    tgt: null, tT: 0, look: 0, anim: 0, path: null, pkey: -1, page: 0, feel: null, slot: null, saw: false, bang: 0 }));
  bats = Array.from({ length: 7 }, (_, i) => ({ x: ctr(19 + i % 4) + rnd(-8, 8), y: ctr(11 + (i >> 2)) + rnd(-8, 8), vx: 0, vy: 0, ph: rnd(0, 6.28), face: Math.PI }));
}
const say = (s, x, y, col, size = 14) => words.push({ s, x, y, col, size, t: 0 });

// ── 이동: 목표점 → (A* 경로) → (더듬이 회피) → 벽 미끄러짐 + 장애물·서로 밀어냄 ──
function aim(e, tx, ty, dt, useA) {
  if (!useA) { e.path = null; return [tx, ty]; }
  const key = cell(ty) * GW + cell(tx);
  if (e.pkey !== key || (e.page += dt) > 0.5) { e.pkey = key; e.page = 0; const p = astar(cell(e.x), cell(e.y), cell(tx), cell(ty)); e.path = p ? p.map(([x, y]) => [ctr(x), ctr(y)]) : null; if (e.path && e.path.length) e.path[e.path.length - 1] = [tx, ty]; }
  while (e.path && e.path.length > 1 && Math.hypot(e.path[0][0] - e.x, e.path[0][1] - e.y) < 12) e.path.shift();
  return e.path && e.path.length ? e.path[0] : [tx, ty];
}
const blockedAt = (x, y, e) => solid(x, y) || OBS.some(o => Math.hypot(o.x - x, o.y - y) < 18) || guards.some(g => g !== e && Math.hypot(g.x - x, g.y - y) < 20);
function avoid(e, a) {   // 더듬이 3개(앞·좌우 35°, 34px). 막히면 비어 있는 쪽으로 꺾음
  const L = 34, hit = b => blockedAt(e.x + Math.cos(b) * L, e.y + Math.sin(b) * L, e) || blockedAt(e.x + Math.cos(b) * L / 2, e.y + Math.sin(b) * L / 2, e);
  const f = [a, a - 0.6, a + 0.6].map(hit); e.feel = { a, f };
  if (!f[0]) return f[1] && !f[2] ? a + 0.5 : f[2] && !f[1] ? a - 0.5 : a;
  return !f[1] ? a - 1.1 : !f[2] ? a + 1.1 : a + 1.7;
}
function go(e, dx, dy) {
  const ox = e.x, oy = e.y;
  if (!hitWall(e.x + dx, e.y, R)) e.x += dx;
  if (!hitWall(e.x, e.y + dy, R)) e.y += dy;
  for (const o of OBS) { const d = Math.hypot(e.x - o.x, e.y - o.y); if (d < 23 && d > 0.01) { const k = (23 - d) / d, nx = e.x + (e.x - o.x) * k, ny = e.y + (e.y - o.y) * k; if (!hitWall(nx, ny, R)) { e.x = nx; e.y = ny; } } }
  const m = Math.hypot(e.x - ox, e.y - oy); e.anim += m / 9; if (m > 0.2) e.face = turn(e.face, Math.atan2(e.y - oy, e.x - ox), 0.35);
  return m;
}
// 목표까지 남은 거리를 돌려줌
function moveTo(e, tx, ty, sp, dt, guard) {
  const [ax, ay] = aim(e, tx, ty, dt, !guard || val('astar')), d = Math.hypot(ax - e.x, ay - e.y);
  if (d < 1.5) { e.feel = null; return Math.hypot(tx - e.x, ty - e.y); }
  let a = Math.atan2(ay - e.y, ax - e.x);
  if (guard && val('top_avoid')) a = avoid(e, a); else e.feel = null;
  const s = Math.min(sp * dt, d); go(e, Math.cos(a) * s, Math.sin(a) * s);
  return Math.hypot(tx - e.x, ty - e.y);
}
const los = (a, b) => { const d = dist(a, b), n = Math.ceil(d / 6); for (let i = 1; i < n; i++) if (solid(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return false; return true; };
// 시야: 켜면 90° 부채꼴 180px + 벽에 가림, 끄면 둘레 110px(벽 무시)
function sees(g) {
  const d = dist(g, th);
  if (!val('vision')) return d < NEAR;
  return d < VIEW && Math.abs(angD(Math.atan2(th.y - g.y, th.x - g.x), g.face)) < FOV / 2 && los(g, th);
}
function raise(g) {
  if (alarm) { if (g.state !== 'chase') { g.state = 'chase'; g.bang = 0; g.tgt = null; g.called = false; } return; }   // 이미 추격 중이면 합류
  alarm = { x: th.x, y: th.y, lost: 0 }; marks = [];
  guards.forEach(o => { if (o !== g && dist(o, g) > CALL) return; o.state = 'chase'; o.sus = 1; o.bang = 0; o.tgt = null; o.called = o !== g; });   // 가까운 동료만 부름(부름 받은 동료는 직접 볼 때까지 걸어서 옴)
  say('발견!', g.x, g.y - 44, '#ff5a5a', 18); if (!snd('alert', 0.3)) tone(880, 1320, 0.15, 0.06, 'square');
}
function lose() {
  const ls = val('top_lastseen');
  guards.forEach(g => { if (g.state !== 'chase') return; g.slot = null;
    if (ls) { g.state = 'search'; g.tgt = { x: alarm.x, y: alarm.y }; g.tT = 0; g.look = LOOK; } else g.state = 'ret'; });
  if (ls) marks = [{ x: alarm.x, y: alarm.y, t: 0 }];
  say(ls ? '놓침… 마지막 위치로' : '놓침', alarm.x, alarm.y - 26, '#d8d8e8'); alarm = null;
}
function hear(nz) {
  if (!val('top_hear')) return;
  guards.forEach(g => { if (g.state === 'chase' || dist(g, nz) > nz.R) return; g.state = 'sus'; g.tgt = { x: nz.x, y: nz.y }; g.wait = 0.5; g.tT = 0; });
}
function noise(x, y, R, s) { const nz = { x, y, R, s, t: 0 }; noises.push(nz); hear(nz); if (val('top_hear')) say(s, x, y - 18, '#fff', 13); }

function stepGuard(g, dt) {
  g.saw = sees(g); g.bang += dt;
  const ang = Math.atan2(th.y - g.y, th.x - g.x);
  if (g.state !== 'chase') {
    if (g.saw) {   // 보이면 멈추고 쳐다보며 의심이 참
      g.sus = Math.min(1, g.sus + dt / SUS_T); g.face = turn(g.face, ang, dt * 8);
      if (g.state === 'idle' || g.state === 'post' || g.state === 'ret') { g.state = 'sus'; g.tgt = null; }
      if (g.sus >= 1) raise(g);
      return;
    }
    g.sus = Math.max(0, g.sus - dt * 0.8);
  }
  const patrol = val('patrol'), home = patrol ? g.wp[g.wi] : g.wp[0];
  switch (g.state) {
    case 'chase': {
      const free = !alarm || alarm.lost > 0, tg = g.slot && dist(g, th) > 40 ? g.slot : th;
      if (g.saw) g.called = false;
      moveTo(g, tg.x, tg.y, !val('chase') ? 0 : g.called ? WALK : RUN, dt, true);
      if (free || !val('chase')) g.face = turn(g.face, ang, dt * 4);
      break;
    }
    case 'sus':
      if (!g.tgt) { if (g.sus <= 0) g.state = 'ret'; break; }
      if ((g.wait -= dt) > 0) { g.face = turn(g.face, Math.atan2(g.tgt.y - g.y, g.tgt.x - g.x), dt * 9); break; }   // 소리 쪽으로 고개를 돌림
      if (moveTo(g, g.tgt.x, g.tgt.y, WALK, dt, true) < 14 || (g.tT += dt) > 3.5) { g.state = 'search'; g.look = 1.0; g.tT = 9; g.lookA = g.face; }
      break;
    case 'search':
      if (g.tT < 3.5 && dist(g, g.tgt) > 14) { g.tT += dt; moveTo(g, g.tgt.x, g.tgt.y, WALK * 1.4, dt, true); g.lookA = g.face; break; }
      g.tT = 9; g.path = null; g.feel = null; g.face = g.lookA + Math.sin((LOOK - g.look) * 5) * 1.1;   // 두리번
      if ((g.look -= dt) <= 0) { g.state = 'ret'; marks = []; }
      break;
    case 'ret':
      if (moveTo(g, ctr(home[0]), ctr(home[1]), WALK, dt, true) < 6) { g.state = patrol ? 'idle' : 'post'; g.path = null; g.feel = null; }
      break;
    default:   // 순찰 / 제자리
      g.state = patrol ? 'idle' : 'post';
      if (g.wait > 0) { g.wait -= dt; g.face = g.lookA + Math.sin(g.wait * 6) * 0.8; break; }   // 지점에서 두리번
      if (moveTo(g, ctr(home[0]), ctr(home[1]), WALK, dt, true) < 4) {
        g.path = null; g.feel = null;
        if (patrol) { g.wi = (g.wi + 1) % g.wp.length; g.wait = 0.6; g.lookA = g.face; } else g.face = turn(g.face, g.face0, dt * 5);
      }
  }
}
function stepTeam(dt) {
  guards.forEach(g => stepGuard(g, dt));
  for (let i = 0; i < guards.length; i++) for (let j = i + 1; j < guards.length; j++) {   // 서로 겹치면 밀어냄
    const a = guards[i], b = guards[j], d = dist(a, b); if (d < 20 && d > 0.01) { const k = (20 - d) / d / 2; go(a, (a.x - b.x) * k, (a.y - b.y) * k); go(b, (b.x - a.x) * k, (b.y - a.y) * k); }
  }
  if (!alarm) return;
  const ch = guards.filter(g => g.state === 'chase');
  if (ch.some(g => g.saw)) { alarm.x = th.x; alarm.y = th.y; alarm.lost = 0; } else if ((alarm.lost += dt) > GRACE) return lose();
  // 포위: 쫓는 경비를 도적 둘레의 자리(97° 간격, 44px)에 나눠 배치
  if (val('top_flank') && ch.length > 1) {
    const mx = ch.reduce((s, g) => s + g.x, 0) / ch.length, my = ch.reduce((s, g) => s + g.y, 0) / ch.length, a0 = Math.atan2(my - th.y, mx - th.x);
    ch.map(g => ({ g, a: angD(Math.atan2(g.y - th.y, g.x - th.x), a0) })).sort((p, q) => p.a - q.a).forEach((p, k) => {
      const sa = a0 + (k - (ch.length - 1) / 2) * 1.7, sx = th.x + Math.cos(sa) * 44, sy = th.y + Math.sin(sa) * 44;
      p.g.slot = walkC(cell(sx), cell(sy)) && !hitWall(sx, sy, R) ? { x: sx, y: sy } : null;
    });
  } else ch.forEach(g => { g.slot = null; });
  if (val('chase') && ch.some(g => dist(g, th) < CATCH)) { end = { k: 'caught', t: 0 }; caught++; say('잡힘!', th.x, th.y - 40, '#ff5a5a', 22); if (!snd('hit_heavy', 0.35)) tone(220, 80, 0.3, 0.1, 'square'); }
}

function stepThief(dt) {
  if (Math.hypot(th.x - ctr(CHEST[0]), th.y - ctr(CHEST[1]) - 6) < 18) { end = { k: 'won', t: 0 }; won++; say('보물 획득!', th.x, th.y - 40, '#ffe14d', 22); sfxCoin(0); return; }   // 도망 중에도 닿으면 획득
  const ch = alarm && val('chase') ? guards.filter(g => g.state === 'chase' && dist(g, th) < 170) : [];
  if (ch.length) {   // 도망: 16방향 중 가장 가까운 추격자에게서 멀어지는 쪽(막힌 쪽 제외, 방향을 자주 안 바꿈)
    const [rx, ry] = aim(th, ctr(CHEST[0]), ctr(CHEST[1]), dt, true), ra = Math.atan2(ry - th.y, rx - th.x), rw = 30 + Math.max(0, 160 - Math.hypot(th.x - ctr(CHEST[0]), th.y - ctr(CHEST[1]))) * 0.6;   // 보물이 가까우면 무릅쓰고 달려듦
    let best = -1e9, ba = th.face;
    for (let k = 0; k < 16; k++) {
      const a = k * Math.PI / 8, px = th.x + Math.cos(a) * 28, py = th.y + Math.sin(a) * 28;
      if (hitWall(px, py, R) || OBS.some(o => Math.hypot(o.x - px, o.y - py) < 22)) continue;
      const sc = Math.min(...ch.map(g => Math.hypot(px - g.x, py - g.y))) + rw * Math.cos(a - ra) - 6 * Math.abs(angD(a, th.face)); if (sc > best) { best = sc; ba = a; }   // 멀어지되 보물 쪽 길을 따르려 함
    }
    go(th, Math.cos(ba) * FLEE * dt, Math.sin(ba) * FLEE * dt); th.flee = true; return;
  }
  th.flee = false;
  moveTo(th, ctr(CHEST[0]), ctr(CHEST[1]) + 6, SNEAK, dt, false);
}

// ── 박쥐: 플로우 필드(도적 칸에서 퍼지는 BFS, 칸마다 다음 칸 방향) / 직선 추적, 군집(분리·정렬·응집) / 제각각 ──
function buildField() {
  const key = cell(th.y) * GW + cell(th.x); if (key === fieldKey) return; fieldKey = key;
  const D = new Int16Array(GW * GH).fill(-1), q = [key]; D[key] = 0;
  for (let i = 0; i < q.length; i++) { const k = q[i], x = k % GW, y = k / GW | 0; for (const [dx, dy] of N8.slice(0, 4)) { const nx = x + dx, ny = y + dy, nk = ny * GW + nx; if (!wallAt(nx, ny) && D[nk] < 0) { D[nk] = D[k] + 1; q.push(nk); } } }
  field = Array.from({ length: GW * GH }, (_, k) => {
    const x = k % GW, y = k / GW | 0; if (D[k] <= 0) return null; let best = null, bd = D[k] + 0.5;
    for (const [dx, dy] of N8) { const nx = x + dx, ny = y + dy; if (wallAt(nx, ny) || dx && dy && (wallAt(x + dx, y) || wallAt(x, y + dy))) continue; const v = D[ny * GW + nx] + (dx && dy ? 0.4 : 0); if (v < bd) { bd = v; best = [dx / Math.hypot(dx, dy), dy / Math.hypot(dx, dy)]; } }
    return best;
  });
}
function stepBats(dt) {
  buildField(); const ff = val('flowfield'), bo = val('boids');
  bats.forEach(b => {
    let dx = th.x - b.x, dy = th.y - b.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    if (ff) { const f = field[cell(b.y) * GW + cell(b.x)]; if (f) [dx, dy] = f; }
    const near = d < 60 ? d / 60 : 1, wob = bo ? 18 : 55, w = b.ph + t * 2.3;
    let vx = dx * BAT * near + Math.cos(w) * wob, vy = dy * BAT * near + Math.sin(w * 1.37) * wob;
    if (bo) {
      let sx = 0, sy = 0, ax = 0, ay = 0, cx = 0, cy = 0, n = 0;
      bats.forEach(o => { if (o === b) return; const ex = b.x - o.x, ey = b.y - o.y, e = Math.hypot(ex, ey); if (e > 80) return; n++; ax += o.vx; ay += o.vy; cx += o.x; cy += o.y; if (e < 24 && e > 0.01) { sx += ex / e * (24 - e); sy += ey / e * (24 - e); } });
      if (n) { vx += sx * 3 + (ax / n - b.vx) * 0.5 + (cx / n - b.x) * 0.9; vy += sy * 3 + (ay / n - b.vy) * 0.5 + (cy / n - b.y) * 0.9; }
    }
    b.vx += (vx - b.vx) * Math.min(1, dt * 3); b.vy += (vy - b.vy) * Math.min(1, dt * 3);
    const sp = Math.hypot(b.vx, b.vy), mx = BAT * 1.6; if (sp > mx) { b.vx *= mx / sp; b.vy *= mx / sp; }
    if (!hitWall(b.x + b.vx * dt, b.y, 6)) b.x += b.vx * dt; else b.vx *= -0.3;
    if (!hitWall(b.x, b.y + b.vy * dt, 6)) b.y += b.vy * dt; else b.vy *= -0.3;
    if (sp > 5) b.face = Math.atan2(b.vy, b.vx);
  });
}

function step(dt) {
  t += dt; bgm('dungeon');
  words = words.filter(w => (w.t += dt) < 1.1); noises = noises.filter(n => (n.t += dt) < 0.9); marks.forEach(m => { m.t += dt; });
  stepBats(dt);
  if (end) { if ((end.t += dt) > 1.6) reset(); return; }
  if ((noiseT -= dt) <= 0) { noiseT = NOISE_EVERY; noise(th.x, th.y, HEAR, '삐걱'); }   // 도적 발밑 마룻바닥
  stepTeam(dt); if (end) return;
  stepThief(dt);
}
function tap() {
  let cx, cy; do { cx = 1 + Math.floor(Math.random() * (GW - 2)); cy = 1 + Math.floor(Math.random() * (GH - 2)); } while (!walkC(cx, cy));
  noise(ctr(cx), ctr(cy), TAPR, '탁!'); if (!val('top_hear')) say('탁!', ctr(cx), ctr(cy) - 18, '#fff', 13);
  hiss(1800, 0.15, 0.2);
}

// ── 그리기 ──
let bgCv = null;
function bakeBg() {   // 바닥·벽을 한 번만 그려 둠(그림이 다 오면)
  const fl = pxi('tiles/dungeon/floor'), cr = pxi('tiles/dungeon/cracked_floor'), ms = pxi('tiles/dungeon/moss_floor'), wl = pxi('tiles/dungeon/wall');
  if (!fl || !cr || !ms || !wl) return null;
  const c = document.createElement('canvas'); c.width = GW * T; c.height = GH * T; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  for (let y = 0; y < GH; y++) for (let i = 0; i < GW; i++) { const h = (i * 7 + y * 13) % 11; x.drawImage(wallAt(i, y) ? wl : h === 3 ? cr : h === 7 ? ms : fl, i * T, y * T, T, T); }
  x.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < GH; y++) for (let i = 0; i < GW; i++) if (!wallAt(i, y) && wallAt(i, y - 1)) x.fillRect(i * T, y * T, T, 6);   // 벽 아래 그림자
  return c;
}
function dotted(pts, col, w = 2, dash = [4, 5], close = false) {
  if (pts.length < 2) return; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  pts.slice(1).forEach(p => ctx.lineTo(p[0], p[1])); if (close) ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
}
function drawCone(g) {
  const pts = [];
  for (let i = 0; i <= 24; i++) { const a = g.face - FOV / 2 + FOV * i / 24, c = Math.cos(a), s = Math.sin(a); let r = 0; while (r < VIEW && !solid(g.x + c * r, g.y + s * r)) r += 4; pts.push([g.x + c * r, g.y + s * r]); }
  ctx.fillStyle = g.state === 'chase' ? 'rgba(255,70,70,.24)' : g.sus > 0 || g.state === 'sus' ? 'rgba(255,170,60,.22)' : 'rgba(255,240,150,.15)';
  ctx.beginPath(); ctx.moveTo(g.x, g.y); pts.forEach(p => ctx.lineTo(p[0], p[1])); ctx.closePath(); ctx.fill();
}
const arrow = (x, y, dx, dy, L) => { const ex = x + dx * L, ey = y + dy * L; ctx.beginPath(); ctx.moveTo(x - dx * L, y - dy * L); ctx.lineTo(ex, ey); ctx.moveTo(ex, ey); ctx.lineTo(ex - dx * 5 - dy * 3.5, ey - dy * 5 + dx * 3.5); ctx.moveTo(ex, ey); ctx.lineTo(ex - dx * 5 + dy * 3.5, ey - dy * 5 - dx * 3.5); ctx.stroke(); };
function chara(rel, x, y) { sprPx(rel, Math.round(x), Math.round(y - 8), 32); }
function shadow(x, y, w) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x, y + 7, w, w * 0.4, 0, 0, 7); ctx.fill(); }

function draw() {
  base(); ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#14161c'; ctx.fillRect(0, 0, VW, VH);
  if (!bgCv) bgCv = bakeBg(); if (bgCv) ctx.drawImage(bgCv, 0, 0);
  [[4, 0], [12, 0], [20, 0], [0, 6], [24, 9]].forEach(([x, y], i) => { const g = ctx.createRadialGradient(ctr(x), ctr(y), 4, ctr(x), ctr(y), 90); g.addColorStop(0, 'rgba(255,170,80,.16)'); g.addColorStop(1, 'rgba(255,170,80,0)'); ctx.fillStyle = g; ctx.fillRect(ctr(x) - 90, ctr(y) - 90, 180, 180); pxLoop('objects/torch_flame/torch_flame', 4, ctr(x), ctr(y), 32, 8 + i); });
  // 플로우 필드 화살표(칸마다 다음 칸 방향)
  if (val('flowfield') && field) { ctx.strokeStyle = 'rgba(120,230,255,.6)'; ctx.lineWidth = 1.5; field.forEach((f, k) => { if (f) arrow(ctr(k % GW), ctr(k / GW | 0), f[0], f[1], 7); }); }
  // 순찰 경로(점선)와 지점
  if (val('patrol')) guards.forEach(g => { const P = g.wp.map(([x, y]) => [ctr(x), ctr(y)]); dotted(P, COL[g.i] + 'aa', 2, [3, 6], true); P.forEach(([x, y], k) => { ctx.fillStyle = COL[g.i]; ctx.fillRect(x - 4, y - 4, 8, 8); if (k === g.wi && g.state === 'idle') { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.strokeRect(x - 7, y - 7, 14, 14); } }); });
  if (val('vision')) guards.forEach(drawCone);
  // 소리: 퍼지는 원
  if (val('top_hear')) noises.forEach(n => { const k = Math.min(1, n.t / 0.6); ctx.strokeStyle = `rgba(255,255,255,${0.75 * (1 - n.t / 0.9)})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(n.x, n.y, n.R * ease3(k), 0, 7); ctx.stroke(); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(n.x, n.y, n.R * ease3(k) * 0.6, 0, 7); ctx.stroke(); });
  // A* 경로
  if (val('astar')) guards.forEach(g => { if (g.path && g.path.length) { dotted([[g.x, g.y], ...g.path], '#5ff0ff', 2.5, [6, 4]); const l = g.path[g.path.length - 1]; ctx.fillStyle = '#5ff0ff'; ctx.fillRect(l[0] - 3, l[1] - 3, 6, 6); } });
  // 마지막 위치 ×
  marks.forEach(m => { const a = Math.max(0.3, 1 - m.t / 5); ctx.strokeStyle = `rgba(255,80,80,${a})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(m.x - 9, m.y - 9); ctx.lineTo(m.x + 9, m.y + 9); ctx.moveTo(m.x + 9, m.y - 9); ctx.lineTo(m.x - 9, m.y + 9); ctx.stroke(); ctx.globalAlpha = a; gtext('마지막 위치', m.x, m.y + 24, 11, '#ffb0b0'); ctx.globalAlpha = 1; });
  // 포위 자리
  if (val('top_flank')) guards.forEach(g => { if (!g.slot) return; dotted([[g.x, g.y], [g.slot.x, g.slot.y]], COL[g.i], 1.5, [2, 4]); ctx.strokeStyle = COL[g.i]; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(g.slot.x, g.slot.y, 9, 0, 7); ctx.stroke(); });
  // 사물·인물(아래에 있는 것이 앞)
  const items = [...OBS.map(o => ({ y: o.y, d: () => sprPx(o.k, o.x, o.y, 32) })),
    { y: ctr(CHEST[1]), d: () => sprPx(`objects/chest_gold/chest_gold_${end && end.k === 'won' ? 1 + Math.min(3, Math.floor(end.t * 6)) : 1}`, ctr(CHEST[0]), ctr(CHEST[1]), 32) },
    ...guards.map(g => ({ y: g.y, d: () => { shadow(g.x, g.y, 9); chara(`characters/town_guard_walk4/town_guard_${dirOf(g.face)}_${1 + Math.floor(g.anim) % 4}`, g.x, g.y); } })),
    { y: th.y, d: () => { shadow(th.x, th.y, 8);
      if (end && end.k === 'caught') sprPx(`characters/rogue_combat/rogue_death_${1 + Math.min(3, Math.floor(end.t * 5))}`, Math.round(th.x), Math.round(th.y - 8), 32);
      else { if (th.flee) { ctx.globalAlpha = 0.35; chara(`characters/rogue_walk4/rogue_${dirOf(th.face)}_${1 + (Math.floor(th.anim) + 3) % 4}`, th.x - Math.cos(th.face) * 8, th.y - Math.sin(th.face) * 8); ctx.globalAlpha = 1; }
        chara(`characters/rogue_walk4/rogue_${end ? 'down' : dirOf(th.face)}_${1 + Math.floor(th.anim) % 4}`, th.x, th.y); } } }];
  items.sort((a, b) => a.y - b.y).forEach(it => it.d());
  bats.forEach(b => sprPx(`characters/bat_walk4/bat_${dirOf(b.face)}_${1 + Math.floor(t * 10 + b.ph) % 4}`, Math.round(b.x), Math.round(b.y - 10), 32));
  // 더듬이(초록 = 비었음, 빨강 = 막힘)
  if (val('top_avoid')) guards.forEach(g => { if (!g.feel) return; [0, -0.6, 0.6].forEach((o, k) => { ctx.strokeStyle = g.feel.f[k] ? '#ff4d4d' : '#6dff8a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo(g.x + Math.cos(g.feel.a + o) * 34, g.y + Math.sin(g.feel.a + o) * 34); ctx.stroke(); }); });
  // 머리 위: 경계 아이콘(? → !) · 상태 이름
  ctx.imageSmoothingEnabled = true;
  guards.forEach(g => {
    let y = g.y - 30;
    if (val('fsm')) { gtext(NAME[g.state], g.x, y, 12, SCOL[g.state]); y -= 14; }
    if (!val('alert')) return;
    if (g.state === 'chase') { if (!sprPx(`effects/alert_mark/alert_mark_${1 + Math.floor(g.bang * 10) % 4}`, Math.round(g.x), Math.round(y - 10), 32)) gtext('!', g.x, y, 22, '#ff3b5c'); }
    else if (g.sus > 0 || g.state === 'sus' || g.state === 'search') {
      if (!sprPx('ui/emotes/emote_question', Math.round(g.x), Math.round(y - 10), 32)) gtext('?', g.x, y, 20, '#ffd84d');
      if (g.sus > 0) { ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(g.x, y - 10, 15, -Math.PI / 2, -Math.PI / 2 + g.sus * Math.PI * 2); ctx.stroke(); }
    }
  });
  words.forEach(w => { ctx.globalAlpha = Math.min(1, 2.2 - w.t * 2); gtext(w.s, w.x, w.y - w.t * 18, w.size, w.col); }); ctx.globalAlpha = 1;
  // 위·아래 벽 줄에 안내
  gtext('잠입 AI · 도적이 보물까지 몰래 감 · 누르면 소리', 12, 22, 14, '#fff', 'left');
  gnum('잡힘 ', caught, VW - 100, 22, 14, '#ff9aa8', 'right'); gnum('성공 ', won, VW - 12, 22, 14, '#ffe14d', 'right');
  const L = [['patrol', '순찰'], ['vision', '시야'], ['top_hear', '청각'], ['alert', '?!'], ['chase', '추격'], ['top_lastseen', '마지막 위치'], ['fsm', '상태'], ['astar', 'A*'], ['flowfield', '흐름장'], ['boids', '군집'], ['top_flank', '포위'], ['top_avoid', '회피']].filter(([id]) => val(id)).map(([, n]) => n);
  gtext(L.length ? '켜짐: ' + L.join(' · ') : '연출을 켜 보세요(모두 끄면 경비는 서 있고 110px 안만 감지)', 12, VH - 14, 12, 'rgba(255,255,255,.85)', 'left');
}
reset();
STAGES.stealth = { step, draw, tap };
})();
