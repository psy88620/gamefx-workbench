/* 퍼즐: 저절로 두는 3매치. 되감기·마지막 수 경고가 보임 */
(() => {
const CW = 7, CH = 6, S = 52, OX = 400 - CW * S / 2, OY = 70, COL = ['#ff5a6e', '#ffe14d', '#5dffa8', '#6b82ff', '#c9a6ff'];
let g = [], moves = 12, score = 0, time = 0, busy = 0, snap = null, rewindT = 0, nMove = 0, swap = null, pops = [], words = [];
const rc = () => Math.floor(Math.random() * COL.length);
const fresh = () => { g = []; for (let x = 0; x < CW; x++) { g[x] = []; for (let y = 0; y < CH; y++) g[x][y] = { c: rc(), dy: 0 }; } while (find().length) find().forEach(([x, y]) => g[x][y].c = rc()); moves = 12; };
function find() {
  const m = new Set();
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW - 2; x++) { const c = g[x][y].c; if (c >= 0 && g[x + 1][y].c === c && g[x + 2][y].c === c) [0, 1, 2].forEach(i => m.add((x + i) + ',' + y)); }
  for (let x = 0; x < CW; x++) for (let y = 0; y < CH - 2; y++) { const c = g[x][y].c; if (c >= 0 && g[x][y + 1].c === c && g[x][y + 2].c === c) [0, 1, 2].forEach(i => m.add(x + ',' + (y + i))); }
  return [...m].map(s => s.split(',').map(Number));
}
const sw = (a, b) => { const t = g[a[0]][a[1]]; g[a[0]][a[1]] = g[b[0]][b[1]]; g[b[0]][b[1]] = t; };
function pick() {
  const ok = [];
  for (let x = 0; x < CW; x++) for (let y = 0; y < CH; y++) for (const [dx, dy] of [[1, 0], [0, 1]]) {
    const b = [x + dx, y + dy]; if (b[0] >= CW || b[1] >= CH) continue; sw([x, y], b); if (find().length) ok.push([[x, y], b]); sw([x, y], b);
  }
  return ok.length ? ok[Math.floor(Math.random() * ok.length)] : null;
}
function move() {
  const p = pick(); if (!p) { fresh(); return; }
  nMove++;
  if (val('rewind') && nMove % 4 === 0) { snap = JSON.parse(JSON.stringify({ g, moves, score })); }
  sw(p[0], p[1]); swap = { a: p[0], b: p[1], t: 0 }; moves--; busy = 0.25;
  if (val('lastmove') && moves === 3) words.push({ s: '3수 남음', t: 0 });
}
function clear() {
  const m = find(); if (!m.length) return false;
  m.forEach(([x, y]) => { pops.push({ x: OX + x * S + S / 2, y: OY + y * S + S / 2, c: COL[g[x][y].c], t: 0 }); g[x][y].c = -1; });
  score += m.length * 10; snd('break_crystal', 0.3, 1 + (m.length - 3) * 0.06) || tone(700 + m.length * 60, 900 + m.length * 60, 0.1, 0.08, 'triangle');
  // 남은 칸은 내려온 거리만큼 위에서 출발, 새 칸은 판 위에서 떨어짐
  for (let x = 0; x < CW; x++) {
    const col = g[x].map((c, y) => ({ ...c, y })).filter(c => c.c >= 0), n = CH - col.length;
    g[x] = [...Array.from({ length: n }, (_, i) => ({ c: rc(), dy: -n * S - 40 })), ...col.map((c, i) => ({ c: c.c, dy: c.dy - (n + i - c.y) * S }))];
  }
  return true;
}
function step(dt) {
  time += dt; bgm('town');
  for (let x = 0; x < CW; x++) for (let y = 0; y < CH; y++) g[x][y].dy = Math.min(0, g[x][y].dy + 900 * dt);
  pops = pops.filter(p => (p.t += dt) < 0.35); words = words.filter(w => (w.t += dt) < 1.1);
  if (swap) { swap.t += dt; if (swap.t > 0.2) swap = null; }
  if (rewindT > 0) { rewindT -= dt; if (rewindT <= 0) { g = snap.g; moves = snap.moves; score = snap.score; snap = null; words.push({ s: '되감기 완료', t: 0 }); } return; }
  if ((busy -= dt) > 0) return;
  if (clear()) { busy = 0.35; return; }
  if (snap && val('rewind') && nMove % 4 === 1 && nMove > 1) { rewindT = 0.6; hiss(900, 0.5, 0.15); tone(900, 300, 0.5, 0.06, 'sawtooth'); return; }
  if (moves <= 0) { words.push({ s: '다시 시작', t: 0 }); fresh(); busy = 0.8; return; }
  busy = moves <= 3 && val('lastmove') ? 1.3 : 0.75; move();
}
function draw() {
  base(); ctx.fillStyle = '#121735'; ctx.fillRect(0, 0, VW, VH);
  const warn = val('lastmove') && moves <= 3, pulse = warn ? 0.5 + 0.5 * Math.sin(time * 9) : 0;
  if (!(pxOn() && pxPanel(OX - 14, OY - 14, CW * S + 28, CH * S + 28, 'wood'))) { ctx.fillStyle = '#1b2250'; rr(OX - 12, OY - 12, CW * S + 24, CH * S + 24, 14); }
  // 판: 돌바닥 칸을 어둡게 깔아 보석이 돋보이게
  if (pxOn()) { for (let x = 0; x < CW; x++) for (let y = 0; y < CH; y++) { ctx.fillStyle = '#' + PX_PAL[(x + y) % 2 ? 0 : 1]; ctx.fillRect(OX + x * S + 2, OY + y * S + 2, S - 4, S - 4); } }
  else if (ART.tl_floor) { ctx.save(); ctx.globalAlpha = 0.55; for (let x = 0; x < CW; x++) for (let y = 0; y < CH; y++) ctx.drawImage(ART.tl_floor, OX + x * S + 1, OY + y * S + 1, S - 2, S - 2); ctx.restore(); }
  if (warn) { ctx.strokeStyle = `rgba(255,59,92,${0.4 + 0.6 * pulse})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(OX - 12, OY - 12, CW * S + 24, CH * S + 24, 14); ctx.stroke(); }
  if (rewindT > 0 && !calm) ctx.filter = `hue-rotate(${(0.6 - rewindT) * 300}deg) saturate(.5)`;
  for (let x = 0; x < CW; x++) for (let y = 0; y < CH; y++) {
    const c = g[x][y]; if (c.c < 0) continue;
    let px = OX + x * S, py = OY + y * S + c.dy;
    if (swap) { const u = 1 - swap.t / 0.2, [a, b] = [swap.a, swap.b]; if (a[0] === x && a[1] === y) { px += (b[0] - a[0]) * S * u; py += (b[1] - a[1]) * S * u; } if (b[0] === x && b[1] === y) { px += (a[0] - b[0]) * S * u; py += (a[1] - b[1]) * S * u; } }
    if (rewindT > 0) { px += Math.sin(time * 60 + y) * 3; }
    if (!spr('gem' + c.c, px + S / 2, py + S / 2, pxOn() ? 48 : S - 8)) { ctx.fillStyle = COL[c.c]; rr(px + 5, py + 5, S - 10, S - 10, 10); ctx.fillStyle = 'rgba(255,255,255,.35)'; rr(px + 10, py + 9, S - 24, 8, 4); }
  }
  ctx.filter = 'none';
  pops.forEach(p => { const u = p.t / 0.35; if (glow('fx_spark', p.x, p.y, 30 + 60 * u, 1 - u, p.x + u)) return; ctx.strokeStyle = p.c; ctx.globalAlpha = 1 - u; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, 10 + 26 * u, 0, 7); ctx.stroke(); }); ctx.globalAlpha = 1;
  if (rewindT > 0 && !calm) { ctx.fillStyle = 'rgba(255,255,255,.06)'; for (let y = 0; y < VH; y += 6) ctx.fillRect(0, y + (time * 300 % 6), VW, 2); gtext('◀◀', 400, 250, 60, '#ffffff'); }
  gnum('점수 ', score, OX - 12, 46, 22, '#fff', 'left');
  ctx.save(); const k = warn ? 1 + 0.25 * pulse : 1; ctx.translate(OX + CW * S + 12, 46 - 8); ctx.scale(k, k); gnum('남은 수 ', moves, 0, 8, 22, warn ? '#e8524a' : '#fff', 'right'); ctx.restore();
  words.forEach(w => { ctx.globalAlpha = w.t > 0.8 ? 1 - (w.t - 0.8) / 0.3 : 1; gtext(w.s, 400, 420 - w.t * 20, 24, '#ffe14d'); }); ctx.globalAlpha = 1;
  if (val('rewind')) gtext(snap ? '저장된 시점 있음' : '4수마다 시점 저장', 400, 440, 13, '#a1a1a6');
}
fresh();
STAGES.puzzle = { step, draw, tap: () => { busy = 0; } };
})();
