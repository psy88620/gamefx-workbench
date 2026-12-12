/* 퍼즐: 저절로 두는 3매치. 연출: pz_swap·pz_bad·pz_flash·pz_pop·pz_burst·pz_fall·pz_stagger·pz_combo·pz_score·pz_hint·pz_bomb·pz_shake, 되감기·마지막 수 경고
   늘 보이던 스왑 움직임(pz_swap)·터짐(pz_pop)·떨어짐(pz_fall)도 스위치로 묶음: 끄면 그 부분이 즉시 바뀜 */
(() => {
const CW = 7, CH = 6, S = 52, OX = 400 - CW * S / 2, OY = 70, COL = ['#ff5a6e', '#ffe14d', '#5dffa8', '#6b82ff', '#c9a6ff'];
const SWAP_T = 0.15, BAD_T = 0.45, FLASH_T = 0.14, POP_T = 0.25, FLY_T = 0.6, GRAV = 2600, HINT_WAIT = 4.5, HINT_AT = 3;
let g = [], moves = 8, score = 0, time = 0, busy = 0, snap = null, rewindT = 0, nMove = 0, swap = null, pops = [], words = [];
let bad = null, flashing = null, shards = [], flyers = [], beams = [], comboTx = null, chain = 0, shakeT = 0, shakeA = 0, idle = null, prep = {};
const rc = () => Math.floor(Math.random() * COL.length);
const cell = c => ({ c, dy: 0, vy: 0, w: 0, b: 0 });
const fresh = () => { g = []; for (let x = 0; x < CW; x++) { g[x] = []; for (let y = 0; y < CH; y++) g[x][y] = cell(rc()); } while (find().length) find().forEach(([x, y]) => g[x][y].c = rc()); moves = 8; };
function find() {
  const m = new Set();
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW - 2; x++) { const c = g[x][y].c; if (c >= 0 && g[x + 1][y].c === c && g[x + 2][y].c === c) [0, 1, 2].forEach(i => m.add((x + i) + ',' + y)); }
  for (let x = 0; x < CW; x++) for (let y = 0; y < CH - 2; y++) { const c = g[x][y].c; if (c >= 0 && g[x][y + 1].c === c && g[x][y + 2].c === c) [0, 1, 2].forEach(i => m.add(x + ',' + (y + i))); }
  return [...m].map(s => s.split(',').map(Number));
}
const sw = (a, b) => { const t = g[a[0]][a[1]]; g[a[0]][a[1]] = g[b[0]][b[1]]; g[b[0]][b[1]] = t; };
// 둘 수 있는 수 [a, b, 맞는 칸 수] 전부 / 안 맞는 수 하나(pz_bad 시연용)
function moveList(good) {
  const out = [];
  for (let x = 0; x < CW; x++) for (let y = 0; y < CH; y++) for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const b = [x + dx, y + dy]; if (b[0] >= CW || b[1] >= CH || g[x][y].c === g[b[0]][b[1]].c) continue;
    sw([x, y], b); const n = find().length; sw([x, y], b); if (!!n === good) out.push([[x, y], b, n]);
  }
  return out;
}
function pick() {
  const ok = moveList(true); if (!ok.length) return null;
  const big = val('pz_bomb') ? ok.filter(m => m[2] >= 4) : [];   // 줄 폭탄이 켜지면 4개 이상 맞는 수를 먼저
  const pool = big.length ? big : ok; return pool[Math.floor(Math.random() * pool.length)];
}
function move(p) {
  if (!p) { fresh(); return; }
  nMove++; chain = 0; prep = {};
  if (val('rewind') && nMove % 4 === 0) { snap = JSON.parse(JSON.stringify({ g, moves, score })); }
  sw(p[0], p[1]); swap = val('pz_swap') ? { a: p[0], b: p[1], t: 0 } : null; moves--; busy = 0.25;
  if (val('lastmove') && moves === 3) words.push({ s: '3수 남음', t: 0 });
}
const cxy = (x, y) => [OX + x * S + S / 2, OY + y * S + S / 2];
function clear(m) {
  chain++;
  const set = new Set(m.map(([x, y]) => x + ',' + y));
  // 줄 폭탄: 4개 이상 한 번에 맞추면 그중 한 칸이 폭탄으로 남고, 폭탄이 맞춰지면 그 가로줄 전체가 지워짐
  let keep = null;
  if (val('pz_bomb') && m.length >= 4) { keep = m[Math.floor(m.length / 2)]; set.delete(keep.join(',')); }
  m.forEach(([x, y]) => { if (g[x][y].b && val('pz_bomb')) { beams.push({ y, t: 0 }); for (let i = 0; i < CW; i++) set.add(i + ',' + y); } });
  const cells = [...set].map(s => s.split(',').map(Number)).filter(([x, y]) => g[x][y].c >= 0);
  cells.forEach(([x, y]) => {
    const [px, py] = cxy(x, y), c = g[x][y].c;
    pops.push({ x: px, y: py, c, t: 0 });
    if (val('pz_burst')) for (let i = 0; i < 6; i++) { const a = rnd(0, 6.28), v = rnd(120, 260); shards.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, c, t: 0 }); }
    g[x][y].c = -1;
  });
  if (keep) { const k = g[keep[0]][keep[1]]; k.b = 1; }
  const pts = cells.length * 10 * (val('pz_combo') ? chain : 1);
  const [mx, my] = cxy(cells.reduce((a, [x]) => a + x, 0) / cells.length, cells.reduce((a, [, y]) => a + y, 0) / cells.length);
  if (val('pz_score')) flyers.push({ v: pts, x: mx, y: my, t: 0 }); else score += pts;
  if (val('pz_combo')) comboTx = { n: chain, t: 0 };
  if (val('pz_shake') && (chain >= 2 || cells.length >= 4 || beams.some(b => b.t === 0))) { shakeT = 0.3; shakeA = Math.min(12, 3 + cells.length + chain * 2); }
  snd('break_crystal', 0.3, 1 + (cells.length - 3) * 0.06) || tone(700 + cells.length * 60, 900 + cells.length * 60, 0.1, 0.08, 'triangle');
  // 남은 칸은 내려온 거리만큼 위에서 출발, 새 칸은 판 위에서 떨어짐. pz_stagger면 열마다 0.05초씩 늦게
  for (let x = 0; x < CW; x++) {
    const col = g[x].map((c, y) => ({ ...c, y })).filter(c => c.c >= 0), n = CH - col.length, w = val('pz_stagger') && n ? x * 0.05 : 0;
    g[x] = [...Array.from({ length: n }, () => ({ ...cell(rc()), dy: -n * S - 40, w })), ...col.map((c, i) => ({ c: c.c, b: c.b, vy: 0, w: n ? w : 0, dy: c.dy - (n + i - c.y) * S }))];
  }
}
// pz_fall: 중력으로 떨어져 바닥에서 한 번 통 튐(튀는 힘 28%). 끄면 바로 제자리
function stepFall(dt) {
  for (let x = 0; x < CW; x++) for (let y = 0; y < CH; y++) {
    const c = g[x][y]; if (c.w > 0) { c.w -= dt; continue; }
    if (!val('pz_fall')) { c.dy = 0; c.vy = 0; continue; }
    if (c.dy >= 0 && c.vy === 0) continue;
    c.vy += GRAV * dt; c.dy += c.vy * dt;
    if (c.dy >= 0) { c.dy = 0; c.vy = c.vy > 300 ? -c.vy * 0.28 : 0; }
  }
}
const settling = () => g.some(col => col.some(c => c.w > 0 || c.dy < 0 || c.vy !== 0));
function stepFx(dt) {
  pops = pops.filter(p => (p.t += dt) < POP_T + 0.1); words = words.filter(w => (w.t += dt) < 1.1);
  shards = shards.filter(s => { s.t += dt; s.vy += 900 * dt; s.x += s.vx * dt; s.y += s.vy * dt; return s.t < 0.6; });
  flyers = flyers.filter(f => { if ((f.t += dt) < FLY_T) return true; score += f.v; return false; });
  beams = beams.filter(b => (b.t += dt) < 0.35);
  if (comboTx && (comboTx.t += dt) > 0.9) comboTx = null;
  if (shakeT > 0) shakeT -= dt;
  if (swap && (swap.t += dt) > SWAP_T) swap = null;
  if (bad && (bad.t += dt) > BAD_T) bad = null;
  if (flashing) flashing.t += dt;
  if (idle) idle.t += dt;
}
function step(dt) {
  time += dt; bgm('town');
  stepFall(dt); stepFx(dt);
  if (rewindT > 0) { rewindT -= dt; if (rewindT <= 0) { g = snap.g; moves = snap.moves; score = snap.score; snap = null; words.push({ s: '되감기 완료', t: 0 }); } return; }
  if ((busy -= dt) > 0 || settling()) return;
  const m = find();
  if (m.length) {
    if (val('pz_flash') && !flashing) { flashing = { cells: m, t: 0 }; busy = FLASH_T; return; }   // 맞은 칸을 0.14초 하얗게 번쩍인 뒤 지움
    flashing = null; clear(m); busy = 0.3; return;
  }
  flashing = null;
  if (snap && val('rewind') && nMove % 4 === 1 && nMove > 1) { rewindT = 0.6; hiss(900, 0.5, 0.15); tone(900, 300, 0.5, 0.06, 'sawtooth'); return; }
  if (moves <= 0) { words.push({ s: '다시 시작', t: 0 }); fresh(); busy = 0.8; return; }
  // pz_hint: 5수마다(처음 포함) 4.5초 가만히 → 3초가 지나면 둘 곳이 꿈틀 → 그 수를 둠
  if (val('pz_hint') && nMove % 5 === 0 && !prep.hint) { prep.hint = true; idle = { p: pick(), t: 0 }; busy = HINT_WAIT; return; }
  // pz_bad: 3수마다 먼저 안 맞는 칸을 바꿔 보다가 되돌아옴
  if (val('pz_bad') && nMove % 3 === 0 && !prep.bad) { prep.bad = true; const l = moveList(false); if (l.length) { const [a, b] = l[Math.floor(Math.random() * l.length)]; bad = { a, b, t: 0 }; busy = BAD_T + 0.1; tone(220, 150, 0.12, 0.06, 'square'); return; } }
  const p = idle && idle.p ? idle.p : pick(); idle = null;
  busy = moves <= 3 && val('lastmove') ? 1.3 : 0.75; move(p);
}
// 한 칸의 그림 위치·크기·기울기(스왑·틀린 스왑·힌트·되감기)
function cellPose(x, y, c) {
  let px = OX + x * S, py = OY + y * S + c.dy, rot = 0, k = 1;
  const slide = (a, b, u) => { if (a[0] === x && a[1] === y) { px += (b[0] - a[0]) * S * u; py += (b[1] - a[1]) * S * u; } if (b[0] === x && b[1] === y) { px += (a[0] - b[0]) * S * u; py += (a[1] - b[1]) * S * u; } };
  if (swap) slide(swap.a, swap.b, 1 - swap.t / SWAP_T);
  if (bad) { const u = bad.t / BAD_T, mine = (bad.a[0] === x && bad.a[1] === y) || (bad.b[0] === x && bad.b[1] === y);
    if (u < 2 / 3) slide(bad.a, bad.b, u < 1 / 3 ? u * 3 * 0.6 : (2 / 3 - u) * 3 * 0.6); else if (mine) px += Math.sin(bad.t * 70) * 4; }   // 60%까지 갔다가 돌아와 도리도리
  if (idle && idle.p && idle.t > HINT_AT) { const [a, b] = idle.p; if ((a[0] === x && a[1] === y) || (b[0] === x && b[1] === y)) { rot = Math.sin(idle.t * 14) * 0.22; k = 1 + 0.08 * Math.abs(Math.sin(idle.t * 7)); } }
  if (rewindT > 0) px += Math.sin(time * 60 + y) * 3;
  return [px, py, rot, k];
}
function gem(c, cx, cy, size, rot, white) {
  if (spr('gem' + c, cx, cy, size, rot, white)) return;
  ctx.fillStyle = white ? '#fff' : COL[c]; rr(cx - size / 2 + 3, cy - size / 2 + 3, size - 6, size - 6, 10);
  if (!white) { ctx.fillStyle = 'rgba(255,255,255,.35)'; rr(cx - size / 2 + 8, cy - size / 2 + 7, size - 20, 8, 4); }
}
function drawBoard() {
  const gs = pxOn() ? 48 : S - 8, fl = flashing && new Set(flashing.cells.map(([x, y]) => x + ',' + y));
  ctx.save(); ctx.beginPath(); ctx.rect(OX - 12, OY - 4, CW * S + 24, CH * S + 16); ctx.clip();   // 위에서 떨어지는 보석은 판 안에서만 보임
  if (rewindT > 0 && !calm) ctx.filter = `hue-rotate(${(0.6 - rewindT) * 300}deg) saturate(.5)`;
  for (let x = 0; x < CW; x++) for (let y = 0; y < CH; y++) {
    const c = g[x][y]; if (c.c < 0 || c.w > 0 && !val('pz_fall')) continue;
    const [px, py, rot, k] = cellPose(x, y, c), cx = px + S / 2, cy = py + S / 2;
    gem(c.c, cx, cy, gs * k, rot);
    if (c.b) { ctx.fillStyle = `rgba(255,255,255,${0.55 + 0.35 * Math.sin(time * 8)})`; for (const o of [-9, 0, 9]) ctx.fillRect(px + 8, cy + o - 1.5, S - 16, 3); }   // 줄 폭탄: 가로 줄무늬
    if (fl && fl.has(x + ',' + y)) { ctx.globalAlpha = 0.9 * (1 - flashing.t / FLASH_T * 0.4); gem(c.c, cx, cy, gs * k, rot, true); ctx.globalAlpha = 1; }
  }
  ctx.filter = 'none'; ctx.restore();
  if (bad && bad.t > BAD_T * 2 / 3) { const [ax, ay] = cxy(...bad.a), [bx, by] = cxy(...bad.b); gtext('✕', (ax + bx) / 2, (ay + by) / 2 + 10, 30, '#ff5a6e'); }
  // pz_pop: 부풀었다(0.35까지 1.3배) 쪼그라들며 사라짐 + 빛 고리. 끄면 그냥 없어짐
  if (val('pz_pop')) pops.forEach(p => {
    const u = Math.min(1, p.t / POP_T), k = u < 0.35 ? 1 + 0.3 * u / 0.35 : 1.3 * (1 - (u - 0.35) / 0.65);
    if (k > 0.02) gem(p.c, p.x, p.y, gs * k);
    const v = p.t / (POP_T + 0.1); if (glow('fx_spark', p.x, p.y, 30 + 60 * v, 1 - v, p.x + v)) return;
    ctx.strokeStyle = COL[p.c]; ctx.globalAlpha = 1 - v; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, 10 + 26 * v, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
  });
  shards.forEach(s => { ctx.globalAlpha = 1 - s.t / 0.6; ctx.fillStyle = pxOn() ? pxc(COL[s.c]) : COL[s.c]; ctx.fillRect(Math.round(s.x - 3), Math.round(s.y - 3), 6, 6); }); ctx.globalAlpha = 1;
  beams.forEach(b => { const u = b.t / 0.35, y = OY + b.y * S + S / 2, h = S * (1 - u) * 0.8; ctx.fillStyle = `rgba(255,250,220,${1 - u})`; ctx.fillRect(OX - 10, y - h / 2, CW * S + 20, h); });
}
function draw() {
  base(); ctx.fillStyle = '#121735'; ctx.fillRect(0, 0, VW, VH);
  const warn = val('lastmove') && moves <= 3, pulse = warn ? 0.5 + 0.5 * Math.sin(time * 9) : 0;
  ctx.save();
  if (shakeT > 0) { const a = shakeA * shakeT / 0.3; ctx.translate(Math.round(Math.sin(time * 95) * a), Math.round(Math.cos(time * 71) * a * 0.6)); }   // pz_shake: 판만 덜컹
  if (!(pxOn() && pxPanel(OX - 14, OY - 14, CW * S + 28, CH * S + 28, 'wood'))) { ctx.fillStyle = '#1b2250'; rr(OX - 12, OY - 12, CW * S + 24, CH * S + 24, 14); }
  // 판: 돌바닥 칸을 어둡게 깔아 보석이 돋보이게
  if (pxOn()) { for (let x = 0; x < CW; x++) for (let y = 0; y < CH; y++) { ctx.fillStyle = '#' + PX_PAL[(x + y) % 2 ? 0 : 1]; ctx.fillRect(OX + x * S + 2, OY + y * S + 2, S - 4, S - 4); } }
  else if (ART.tl_floor) { ctx.save(); ctx.globalAlpha = 0.55; for (let x = 0; x < CW; x++) for (let y = 0; y < CH; y++) ctx.drawImage(ART.tl_floor, OX + x * S + 1, OY + y * S + 1, S - 2, S - 2); ctx.restore(); }
  if (warn) { ctx.strokeStyle = `rgba(255,59,92,${0.4 + 0.6 * pulse})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(OX - 12, OY - 12, CW * S + 24, CH * S + 24, 14); ctx.stroke(); }
  drawBoard();
  ctx.restore();
  if (rewindT > 0 && !calm) { ctx.fillStyle = 'rgba(255,255,255,.06)'; for (let y = 0; y < VH; y += 6) ctx.fillRect(0, y + (time * 300 % 6), VW, 2); gtext('◀◀', 400, 250, 60, '#ffffff'); }
  gnum('점수 ', score, OX - 12, 46, 22, '#fff', 'left');
  ctx.save(); const k = warn ? 1 + 0.25 * pulse : 1; ctx.translate(OX + CW * S + 12, 46 - 8); ctx.scale(k, k); gnum('남은 수 ', moves, 0, 8, 22, warn ? '#e8524a' : '#fff', 'right'); ctx.restore();
  // pz_score: +점수가 0.6초 동안 점수판으로 날아가 닿으면 더해짐
  flyers.forEach(f => { const u = ease3(f.t / FLY_T), x = f.x + (OX + 40 - f.x) * u, y = f.y + (40 - f.y) * u - Math.sin(u * Math.PI) * 40; gtext('+' + f.v, x, y, 22 - 6 * u, '#ffe14d'); });
  // pz_combo: 연쇄마다 '연쇄 ×n'이 커짐(점수도 n배)
  if (comboTx) { const u = comboTx.t, n = comboTx.n, s = (20 + 10 * Math.min(4, n - 1)) * (u < 0.12 ? 0.6 + u / 0.3 : 1); ctx.globalAlpha = u > 0.7 ? 1 - (u - 0.7) / 0.2 : 1; gtext(`연쇄 ×${n}`, 400, OY + CH * S / 2 - u * 20, s, ['#ffffff', '#ffe14d', '#ff9a3c', '#ff5a6e', '#c9a6ff'][Math.min(4, n - 1)]); ctx.globalAlpha = 1; }
  if (idle && idle.t > HINT_AT && idle.p) gtext('힌트', 400, OY + CH * S + 28, 15, '#5dffa8');
  words.forEach(w => { ctx.globalAlpha = w.t > 0.8 ? 1 - (w.t - 0.8) / 0.3 : 1; gtext(w.s, 400, 420 - w.t * 20, 24, '#ffe14d'); }); ctx.globalAlpha = 1;
  if (val('rewind')) gtext(snap ? '저장된 시점 있음' : '4수마다 시점 저장', 400, 440, 13, '#a1a1a6');
}
fresh();
STAGES.puzzle = { step, draw, tap: () => { busy = 0; } };
})();
