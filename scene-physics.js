/* 물리 놀이터: 옆에서 본 바위 턱 위의 물리 소품들 + 앞 땅을 걸어다니는 절차적 도마뱀
   물리: bounce·friction·rope·cloth·ragdoll·water·phys_buoy·phys_jelly·phys_blast·trajpreview
   생물: ikleg·tail·lookat·lean·eyes·creature_breath·creature_bob·creature_blink
   사건(대포 조준·발사, 상자 밀기, 해골 쓰러짐, 슬라임 점프, 폭탄, 바람, 걷기·멈춤)은 스위치와 상관없이 4초마다 늘 돌고,
   스위치는 반응만 바꿈(그래서 하나만 켜도 차이가 보임). 물리는 1/120초 고정 보조 스텝 */
(() => {
// ── 수치(fxspec 설명과 같은 값) ──
const H = 1 / 120, G = 900, CYC = 4;                       // 보조 스텝, 중력(px/s²), 사건 주기(초)
const LY = 320, P0 = 256, P1 = 384, WL = 334, PB = 384;    // 턱 윗면, 웅덩이 x 범위, 수면, 웅덩이 바닥
const E_BALL = 0.62, ROLL = 240, MU = 520, KICK = 360;     // 반발계수, 구름 감속, 마찰 감속(px/s²), 상자 미는 속도
const BX = 300, BY = 300, BR = 300, BS = 900;              // 폭탄: 위치, 반경, 세기(px/s) — 세기 × (1 - 거리/반경)²
const TX = 400, TY = 300, TR = 340, TS = 700;              // 누르기 충격
const ROPE_N = 10, ROPE_L = 13, RA = [120, 44];            // 사슬 점 개수·간격, 매단 곳
const CW = 9, CH = 6, CS = 8, POLE = [22, 146];            // 깃발 천 격자(9×6, 8px)
const RAG = [215, LY];                                     // 해골 발 위치
const JX = 430, JR = [24, 18], JUMP = 480, JK = 0.1;       // 슬라임: 자리, 반지름, 점프 속도, 모양 복원 세기(보조 스텝마다)
const SPD = 75, ACC = 220, STRIDE = 20, BOB = 5, LEAN = 0.25, BREATH = 1.5, LOOK = 3.5, L1 = 16, L2 = 16;
const MZ = [62, LY - 16], BAR = 34;                        // 대포 축, 포신 길이
const gnd = x => 412 - 5 * Math.sin(x * 0.021 + 1) - 3 * Math.sin(x * 0.057);   // 앞 땅(울퉁불퉁)
const ledge = x => x > P0 && x < P1 ? PB : LY;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const K = { ink: '#1a1420', bone: '#f4f1e8', boneD: '#c2c3cc', wood: '#7a4a2e', woodL: '#a8703f', iron: '#3b2d3f', ironL: '#5a5866',
  red: '#b52a32', redD: '#6e1a25', redL: '#e8524a', gold: '#f2c14e', slime: '#6cc04a', slimeD: '#2f8a3a', slimeL: '#b8e070',
  water: '#2f5fd0', waterL: '#a8e4f8', liz: '#6cc04a', lizD: '#2f8a3a', lizF: '#1f4d2c', belly: '#fff0a0', grass: '#6cc04a', wing: '#e8863a', wing2: '#f2c14e' };
const FXN = ['explosion', 'water_splash', 'landing_dust', 'smoke', 'shockwave', 'death_poof', 'footstep_dust'];
['objects/decor/boulder', 'objects/decor/crate', 'objects/decor/barrel', 'icons/tools/lantern', 'tiles/grass/dirt',
  ...['n', 'c', 'ne', 'nw', 'e', 'w'].map(k => 'tiles/cave/cave_' + k), ...['far', 'mid', 'near'].map(k => 'backgrounds/forest/forest_' + k),
  ...FXN.flatMap(k => [1, 2, 3, 4].map(i => `effects/${k}/${k}_${i}`))].forEach(pxi);   // 미리 불러 둠

// ── verlet 도우미 ──
const P = (x, y) => ({ x, y, ox: x, oy: y });
function verlet(p, ax, ay, damp) { const vx = (p.x - p.ox) * damp, vy = (p.y - p.oy) * damp; p.ox = p.x; p.oy = p.y; p.x += vx + ax * H * H; p.y += vy + ay * H * H; }
function stick(a, b, len, wa, wb) { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6, k = (d - len) / d; a.x += dx * k * wa; a.y += dy * k * wa; b.x -= dx * k * wb; b.y -= dy * k * wb; }
const kick = (p, vx, vy) => { p.ox -= vx * H; p.oy -= vy * H; };   // 속도 더하기

// ── 해골·슬라임 모양 ──
const RREST = [[0, -62], [0, -50], [0, -26], [-3, -13], [-6, 0], [4, -13], [7, 0], [-8, -38], [-10, -26], [8, -38], [11, -26]];   // 머리 목 골반 무릎L 발L 무릎R 발R 팔꿈치L 손L 팔꿈치R 손R
const RST = [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [1, 7], [7, 8], [1, 9], [9, 10], [0, 2]].map(([a, b]) => [a, b, Math.hypot(RREST[a][0] - RREST[b][0], RREST[a][1] - RREST[b][1])]);
const JN = 12, JREST = Array.from({ length: JN }, (_, i) => { const a = i / JN * Math.PI * 2; return [Math.cos(a) * JR[0], Math.sin(a) * JR[1]]; });
// 생물: 목(0)·몸통(1~4)·꼬리(5~9) 마디. 다리: s = 붙는 마디, o = 앞뒤 자리, far = 먼 쪽(어둡게), p = 걸음 짝, kd = 무릎 방향(앞다리 뒤로, 뒷다리 앞으로)
const SEGL = [13, 13, 13, 13, 12, 11, 10, 9, 8], SEGR = [10, 13, 14, 13, 11, 8, 6, 5, 4, 3];
const LEGDEF = [{ s: 1, o: 5, far: 0, p: 0, kd: -1 }, { s: 1, o: -3, far: 1, p: 1, kd: -1 }, { s: 4, o: 4, far: 0, p: 1, kd: 1 }, { s: 4, o: -4, far: 1, p: 0, kd: 1 }];

let t, acc, words, fx, rings, ball, aim, crate, barrel, water, rope, cloth, rag, jel, cr, chain, legs, bf, blink, surp;
function reset() {
  t = acc = 0; words = []; fx = []; rings = []; ball = null; aim = shot(715);
  crate = { x: 520, vx: 0 }; barrel = { x: 322, y: 190, vx: 0, vy: 0 };
  water = { h: new Array(33).fill(0), v: new Array(33).fill(0) };
  rope = Array.from({ length: ROPE_N }, (_, i) => P(RA[0], RA[1] + i * ROPE_L));
  cloth = []; for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) cloth.push(P(POLE[0] + i * CS, POLE[1] + j * CS));
  ragReset(); jel = JREST.map(([x, y]) => P(JX + x, LY - JR[1] + y));
  cr = { rx: 200, dir: 1, v: 0, a: 0, st: 0, state: 'walk', dist: 0, lean: 0, head: 0, br: 0, hx: 230, hy: 380, fdir: 1 };
  chain = SEGR.map((_, i) => ({ x: 230 - i * 13, y: 384 }));
  legs = LEGDEF.map(d => ({ ...d, x: 0, y: 0, u: -1, fx: 0, fy: 0, tx: 0, ty: 0, init: true }));
  bf = { x: 300, y: 350 }; blink = { next: 0.4, t: 0 }; surp = { t: 0, x: 0, y: 0 };
}
const ragReset = () => { rag = { alive: true, th: 0, om: 0, pts: RREST.map(([x, y]) => P(RAG[0] + x, RAG[1] + y)) }; };
const say = (s, x, y, col = '#fff') => words.push({ s, x, y, col, t: 0 });
const addFx = (k, x, y, s, fps = 12) => fx.push({ k, x, y, s, fps, t: 0 });

// 대포: 꼭짓점 높이 80에서 떨어져 lx에 닿는 속도(포구 위치는 각도에 따라 바뀌므로 두 번 맞춤)
function shot(lx) {
  let a = -0.9, o;
  for (let k = 0; k < 2; k++) {
    const sx = MZ[0] + Math.cos(a) * BAR, sy = MZ[1] + Math.sin(a) * BAR, vy = -Math.sqrt(2 * G * (sy - 80)), tt = -vy / G + Math.sqrt(2 * (LY - 12 - 80) / G);
    o = { lx, sx, sy, vx: (lx - sx) / tt, vy }; a = Math.atan2(o.vy, o.vx);
  }
  return { ...o, a };
}
function fire() {
  ball = { x: aim.sx, y: aim.sy, vx: aim.vx, vy: aim.vy, rot: 0, n: 0 };
  addFx('smoke', aim.sx + 8, aim.sy - 4, 48); surp = { t: 0.9, x: aim.sx, y: aim.sy };
  if (!snd('hit_heavy', 0.3, 0.6)) tone(110, 40, 0.25, 0.25);
}
function die(vx, vy) {
  rag.alive = false; rag.om = vx > 0 ? 1.4 : -1.4;
  rag.pts.forEach((p, i) => kick(p, vx * (i === 0 ? 1.5 : i < 3 ? 1.1 : 0.5), vy * (i < 3 ? 1 : 0.5)));
  say(val('ragdoll') ? '털썩! (관절)' : '쿵 (통째로)', RAG[0], LY - 80, '#c2c3cc');
}
// 거리에 따라 줄어드는 방사형 밀기: 세기 × (1 - 거리/반경)², 살짝 위로
function boom(cx, cy, R, S, bomb) {
  const f = (x, y, m = 1) => { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1, k = Math.max(0, 1 - d / R) ** 2 * S * m; return [dx / d * k, dy / d * k - k * 0.35]; };
  if (ball) { const [ix, iy] = f(ball.x, ball.y); ball.vx += ix; ball.vy += iy; }
  crate.vx += f(crate.x, LY - 16)[0];
  { const [ix, iy] = f(barrel.x, barrel.y, 0.6); barrel.vx += ix; barrel.vy += iy; }
  if (rag.alive) { const [ix, iy] = f(RAG[0], LY - 30); if (Math.hypot(ix, iy) > 60) die(ix, iy); }
  else if (val('ragdoll')) rag.pts.forEach(p => kick(p, ...f(p.x, p.y))); else rag.om += f(RAG[0], LY - 30)[0] * 0.006;
  jel.forEach(p => kick(p, ...f(p.x, p.y)));
  rope.forEach((p, i) => i && kick(p, ...f(p.x, p.y, 0.6)));
  cloth.forEach((p, i) => i % CW && kick(p, ...f(p.x, p.y, 0.4)));
  water.v.forEach((_, i) => { water.v[i] += Math.hypot(...f(P0 + i * 4, WL)) * 0.35; });
  surp = { t: 0.9, x: cx, y: cy }; rings.push({ x: cx, y: cy, R, t: 0 });
  if (bomb) { addFx('explosion', cx, cy, 128); say('펑!', cx, cy - 50, '#f2c14e'); if (!snd('hit_heavy', 0.5, 0.7)) hiss(300, 0.4, 0.4); }
  else { addFx('shockwave', cx, cy, 96, 14); say('밀기!', cx, cy - 40); hiss(900, 0.15, 0.2); }
}
const splash = (x, amt) => { const i = Math.round((x - P0) / 4); for (let k = -2; k <= 2; k++) if (water.v[i + k] != null) water.v[i + k] += amt * (1 - Math.abs(k) / 3); };

// ── 보조 스텝(1/120초) ──
function sub() {
  const w = 260 * Math.sin(t * 1.25) + 120 * Math.sin(t * 2.9 + 1);   // 바람(px/s²)
  // 공: 닿을 때 반발계수만큼 되튀고 구르며 느려짐. 끄면 닿는 순간 멈춤
  if (ball) {
    const b = ball, e = val('bounce') ? E_BALL : 0;
    b.vy += G * H; b.x += b.vx * H; b.y += b.vy * H;
    const gy = ledge(b.x) - 12;
    if (b.y > gy) {
      b.y = gy;
      if (b.vy > 60) {
        if (!b.n++) { surp = { t: 0.9, x: b.x, y: b.y }; addFx('landing_dust', b.x, LY - 8, 64); }
        if (e && b.vy > 150) say('통!', b.x, b.y - 30, '#fff0a0'); else if (!e && b.n === 1) say('툭', b.x, b.y - 30, '#c2c3cc');
        tone(200, 90, 0.08, 0.12);
      }
      b.vy = Math.abs(b.vy) * e < 50 ? 0 : -b.vy * e; b.vx *= e ? 0.85 : 0;
    }
    if (b.vy === 0 && b.y >= gy) b.vx -= Math.sign(b.vx) * Math.min(Math.abs(b.vx), ROLL * H);
    if (b.x > 788) { b.x = 788; b.vx = -Math.abs(b.vx) * 0.5; }
    b.rot += b.vx * H / 12;
  }
  // 상자: 마찰이 있으면 감속해 멈춤, 없으면 벽에 부딪혀 오가며 계속 미끄러짐
  if (val('friction')) crate.vx -= Math.sign(crate.vx) * Math.min(Math.abs(crate.vx), MU * H);
  crate.x += crate.vx * H;
  if (crate.x < 480) { crate.x = 480; crate.vx = Math.abs(crate.vx) * 0.6; }
  if (crate.x > 784) { crate.x = 784; crate.vx = -Math.abs(crate.vx) * 0.6; }
  // 통(부력): 잠긴 비율만큼 위로(밀도 0.5 → 절반 잠겨 뜸). 끄면 물 저항만 받고 바닥까지 가라앉음
  {
    const b = barrel, s = clamp((b.y + 14 - WL) / 28, 0, 1), py = b.y;
    b.vy += G * H;
    if (s > 0) { if (val('phys_buoy')) b.vy -= G * 2 * s * H; const dr = Math.exp(-(val('phys_buoy') ? 2.5 : 5) * s * H); b.vx *= dr; b.vy *= dr; }
    b.x = clamp(b.x + b.vx * H, P0 + 16, P1 - 16); b.y += b.vy * H;
    if (py + 14 < WL && b.y + 14 >= WL) { splash(b.x, b.vy * 0.3); addFx('water_splash', b.x, WL - 12, 64); say('풍덩', b.x, WL - 50, '#a8e4f8'); }
    if (b.y > PB - 14) { b.y = PB - 14; b.vy = 0; }
  }
  // 물 표면: 기둥마다 스프링(-k·h) + 감쇠 + 이웃으로 퍼짐
  { const { h, v } = water, n = h.length;
    for (let i = 0; i < n; i++) v[i] += (-60 * h[i] - 1.5 * v[i] + 2600 * (h[Math.max(0, i - 1)] + h[Math.min(n - 1, i + 1)] - 2 * h[i])) * H;
    for (let i = 0; i < n; i++) h[i] += v[i] * H; }
  // 사슬: 점 10개 verlet, 끝(등불)은 무겁게
  for (let i = 1; i < ROPE_N; i++) verlet(rope[i], w * 0.5, G, 0.996);
  for (let k = 0; k < 8; k++) for (let i = 1; i < ROPE_N; i++) stick(rope[i - 1], rope[i], ROPE_L, i === 1 ? 0 : i === ROPE_N - 1 ? 0.75 : 0.5, i === 1 ? 1 : i === ROPE_N - 1 ? 0.25 : 0.5);
  // 깃발 천: 9×6 격자, 왼쪽 줄은 깃대에 고정. 바람 + 펄럭임
  for (let j = 0; j < CH; j++) for (let i = 1; i < CW; i++) verlet(cloth[j * CW + i], 650 + 300 * Math.sin(t * 4.3 + i * 0.9 - j * 0.5) + w * 0.6, 140 + 300 * Math.sin(t * 5.7 + i * 1.3 + j * 0.7), 0.97);
  for (let k = 0; k < 3; k++) for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) {
    const p = cloth[j * CW + i];
    if (i < CW - 1) stick(p, cloth[j * CW + i + 1], CS, i ? 0.5 : 0, i ? 0.5 : 1);
    if (j < CH - 1) stick(p, cloth[(j + 1) * CW + i], CS, i ? 0.5 : 0, i ? 0.5 : 0);
  }
  // 해골: 켜면 관절마다 verlet, 끄면 발을 축으로 통째로 넘어짐
  if (!rag.alive) {
    if (val('ragdoll')) {
      rag.pts.forEach(p => verlet(p, 0, G, 0.995));
      for (let k = 0; k < 6; k++) RST.forEach(([a, b, l]) => stick(rag.pts[a], rag.pts[b], l, 0.5, 0.5));
      rag.pts.forEach(p => { p.x = clamp(p.x, 6, P0 - 6); if (p.y > LY - 3) { p.y = LY - 3; p.oy = p.y; p.ox = p.x - (p.x - p.ox) * 0.4; } });
    } else {
      rag.om += G / 40 * Math.sin(rag.th) * H; rag.th += rag.om * H;
      if (Math.abs(rag.th) > Math.PI / 2) { rag.th = Math.sign(rag.th) * Math.PI / 2; rag.om = Math.abs(rag.om) < 0.4 ? 0 : -rag.om * 0.25; }
    }
  }
  // 슬라임: 점 12개를 무게중심 + 원래 모양 쪽으로 당김(모양 맞추기). 끄면 당김 1 = 굳은 덩어리
  {
    jel.forEach(p => verlet(p, 0, G, 0.996));
    const cx = jel.reduce((s, p) => s + p.x, 0) / JN, cy = jel.reduce((s, p) => s + p.y, 0) / JN, k = val('phys_jelly') ? JK : 1;
    jel.forEach((p, i) => { p.x += (cx + JREST[i][0] - p.x) * k; p.y += (cy + JREST[i][1] - p.y) * k; });
    if (k < 1) jel.forEach(p => { if (p.y > LY) { p.y = LY; p.oy = p.y; p.ox = p.x - (p.x - p.ox) * 0.6; } });
    else { const my = Math.max(...jel.map(p => p.y)); if (my > LY) jel.forEach(p => { p.y -= my - LY; p.oy = p.y; p.ox = p.x - (p.x - p.ox) * 0.6; }); }
    jel.forEach(p => { if (p.x < P1 + 8) { p.x = P1 + 8; p.ox = p.x; } if (p.x > 792) { p.x = 792; p.ox = p.x; } });
  }
}

// ── 생물(프레임마다) ──
function crStep(dt) {
  const c = cr; c.st += dt;
  const go = s => { c.state = s; c.st = 0; };
  if (c.state === 'walk') { if (c.st > 2.2 || (c.dir > 0 ? c.rx > 680 : c.rx < 120)) go('stop'); }
  else if (c.state === 'stop') { if (c.st > 1.4) go((c.dir > 0 ? c.rx > 520 : c.rx < 280) ? 'turn' : 'walk'); }
  else if (c.st > 0.6) { c.dir = -c.dir; go('walk'); }
  const tv = c.state === 'walk' ? SPD : 0, pv = c.v;
  c.v += clamp(tv - c.v, -ACC * dt, ACC * dt); c.rx += c.dir * c.v * dt; c.dist += c.v * dt;
  c.a += ((c.v - pv) / dt - c.a) * Math.min(1, dt * 12);
  c.lean += ((val('lean') ? clamp(c.a * 0.0016, -LEAN, LEAN) : 0) - c.lean) * Math.min(1, dt * 10);   // 가속하면 앞으로, 서면 뒤로
  const bob = val('creature_bob') ? BOB * Math.abs(Math.sin(Math.PI * c.dist / STRIDE)) * Math.min(1, c.v / SPD) : 0;
  c.br = val('creature_breath') ? Math.sin(t * 2 * Math.PI / BREATH) * (c.v < 5 ? 1 : 0.3) : 0;
  const lift = y => y + bob - c.br * 3, baseY = lift(gnd(c.rx) - 26), turning = c.state === 'turn', u = turning ? c.st / 0.6 : 0;
  c.fdir = turning && u > 0.5 ? -c.dir : c.dir;
  // 목 자리: 돌아설 때는 위로 반원을 그리며 반대쪽으로. 기울기만큼 (rx, baseY) 둘레로 돌림
  let nx = c.rx + 30 * (turning ? c.dir * Math.cos(Math.PI * u) : c.dir), ny = baseY - 4 - (turning ? 24 * Math.sin(Math.PI * u) : 0);
  const ang = c.lean * c.dir, ca = Math.cos(ang), sa = Math.sin(ang), dx = nx - c.rx, dy = ny - baseY;
  chain[0].x = c.rx + dx * ca - dy * sa; chain[0].y = baseY + dx * sa + dy * ca;
  if (val('tail')) {   // 앞 마디를 거리 제약으로 따라옴. 몸통은 땅 높이로 받치고 꼬리는 처짐
    const f = Math.min(1, dt * 12);
    for (let i = 1; i < chain.length; i++) {
      const p = chain[i], q = chain[i - 1];
      if (i <= 4) p.y += (lift(gnd(p.x) - 26) - p.y) * f; else p.y += 60 * dt;
      const ddx = p.x - q.x, ddy = p.y - q.y, d = Math.hypot(ddx, ddy) || 1;
      p.x = q.x + ddx / d * SEGL[i - 1]; p.y = Math.min(q.y + ddy / d * SEGL[i - 1], gnd(p.x) - SEGR[i] * 0.8);
    }
  } else {             // 한 막대로 굳은 몸: 앞 방향 반대로 곧게
    const ux = -c.fdir * ca, uy = -c.fdir * sa;
    for (let i = 1; i < chain.length; i++) { chain[i].x = chain[i - 1].x + ux * SEGL[i - 1]; chain[i].y = chain[i - 1].y + uy * SEGL[i - 1]; }
  }
  // 날벌레(바라볼 대상)
  bf.x = c.rx + c.dir * 60 + 55 * Math.sin(t * 0.9); bf.y = gnd(bf.x) - 55 + 22 * Math.sin(t * 2.3);
  // 머리: 시선 추적이면 대상 쪽으로(±0.8rad, 초당 3.5rad까지)
  const baseA = Math.atan2(chain[0].y - chain[1].y, chain[0].x - chain[1].x);
  if (val('lookat')) { let d = Math.atan2(bf.y - c.hy, bf.x - c.hx) - baseA; d = Math.atan2(Math.sin(d), Math.cos(d)); c.head += clamp(clamp(d, -0.8, 0.8) - c.head, -LOOK * dt, LOOK * dt); } else c.head = 0;
  c.A = baseA + c.head; c.hx = chain[0].x + Math.cos(c.A) * 14; c.hy = chain[0].y + Math.sin(c.A) * 14;
  // 다리: IK 켜면 발이 땅을 짚고 있다가 이상 자리에서 보폭 이상 멀어지면 한 걸음(0.15초, 8px 들어 올림). 대각선 두 짝이 번갈아
  const moving = c.v > 5;
  const ideal = L => { const x = chain[L.s].x + c.fdir * (L.o + 4 + (moving ? STRIDE * 0.35 : 0)); return { x, y: gnd(x) }; };
  legs.forEach(L => {
    if (!val('ikleg') || L.init) { const id = ideal(L); L.x = id.x; L.y = id.y; L.u = -1; L.init = false; return; }
    if (L.u < 0) return;
    L.u += dt / 0.15; const k = Math.min(1, L.u);
    L.x = L.fx + (L.tx - L.fx) * k; L.y = L.fy + (L.ty - L.fy) * k - Math.sin(Math.PI * k) * 8;
    if (L.u >= 1) { L.u = -1; L.y = L.ty; }
  });
  if (val('ikleg')) legs.forEach(L => {
    if (L.u >= 0 || legs.some(M => M.u >= 0 && M.p !== L.p)) return;
    const id = ideal(L);
    if (Math.abs(L.x - id.x) > (moving ? STRIDE : 5)) { L.fx = L.x; L.fy = L.y; L.tx = id.x + c.fdir * (moving ? STRIDE * 0.4 : 0); L.ty = gnd(L.tx); L.u = 0; }
  });
  // 깜빡임: 늘 타이머를 돌리고(난수 순서 유지) 그릴 때만 스위치를 봄. 첫 번은 0.4초, 다음은 2~5초 뒤, 0.2초 감음
  blink.next -= dt; if (blink.next <= 0) { blink.t = 0.2; blink.next = rnd(2, 5); } blink.t = Math.max(0, blink.t - dt);
}

function step(dt) {
  const pt = t; t += dt; const n = Math.floor(t / CYC), ph = t % CYC, pph = pt % CYC;
  const at = s => pph <= ph ? pph < s && s <= ph : s > pph || s <= ph;
  bgm('town');
  if (at(0.05)) aim = shot(rnd(690, 740));
  if (at(0.2) && n > 0 && n % 3 === 0) { barrel.x = 322; barrel.y = 190; barrel.vx = barrel.vy = 0; }   // 12초마다 통을 다시 던짐
  if (at(0.4)) { crate.vx = crate.x > 632 ? -KICK : KICK; addFx('footstep_dust', crate.x - Math.sign(crate.vx) * 20, LY - 10, 48); say('밀기', crate.x, LY - 44); }
  if (at(0.9)) fire();
  if (at(1.0) && rag.alive) die(-150, -90);
  if (at(2.0)) { jel.forEach(p => kick(p, 0, -JUMP)); }
  if (at(3.0) && val('phys_blast')) boom(BX, BY, BR, BS, true);
  if (at(3.9)) { if (!rag.alive) addFx('death_poof', RAG[0], LY - 30, 64); ragReset(); }
  if (rag.alive) rag.pts.forEach((p, i) => { p.x = p.ox = RAG[0] + RREST[i][0] + Math.sin(t * 2.2) * 1.5 * (-RREST[i][1] / 62); p.y = p.oy = RAG[1] + RREST[i][1]; });
  acc += dt; while (acc >= H * 0.999) { acc -= H; sub(); }
  crStep(dt);
  surp.t = Math.max(0, surp.t - dt);
  fx = fx.filter(e => (e.t += dt) * e.fps < 4); words = words.filter(w => (w.t += dt) < 1); rings = rings.filter(r => (r.t += dt) < 0.6);
}

// ── 그리기 ──
const tile = (rel, x, y) => { const im = pxi(rel); if (im) ctx.drawImage(im, x, y, 32, 32); };
function line(pts, w, col) { ctx.lineWidth = w; ctx.strokeStyle = col; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke(); }
function blob(x, y, r, col) { ctx.fillStyle = col; circ(x, y, r); }
function drawWorld() {
  ctx.fillStyle = '#5fb0f0'; ctx.fillRect(0, 0, VW, VH);
  ['far', 'mid'].forEach(k => { const im = pxi('backgrounds/forest/forest_' + k); if (im) ctx.drawImage(im, 0, 0, 880, 450); });
  ctx.fillStyle = 'rgba(26,20,32,0.25)'; ctx.fillRect(0, 0, VW, VH);   // 소품이 돋보이게 배경을 살짝 어둡게
  // 사슬 걸이(나무 기둥과 들보)
  ctx.lineCap = 'butt';
  ctx.fillStyle = K.ink; ctx.fillRect(94, 30, 88, 14); ctx.fillRect(162, 30, 16, LY - 30);
  ctx.fillStyle = K.wood; ctx.fillRect(96, 32, 84, 10); ctx.fillRect(164, 32, 12, LY - 32);
  ctx.fillStyle = K.woodL; ctx.fillRect(96, 32, 84, 3); ctx.fillRect(164, 32, 3, LY - 32);
  // 깃대
  ctx.fillStyle = K.ink; ctx.fillRect(POLE[0] - 5, POLE[1] - 10, 7, LY - POLE[1] + 10); ctx.fillStyle = K.woodL; ctx.fillRect(POLE[0] - 4, POLE[1] - 9, 5, LY - POLE[1] + 9);
  blob(POLE[0] - 1.5, POLE[1] - 12, 5, K.ink); blob(POLE[0] - 1.5, POLE[1] - 12, 3.5, K.gold);
}
function drawLedge() {
  ctx.fillStyle = '#1e5a55'; ctx.fillRect(P0, LY, P1 - P0, PB - LY);   // 웅덩이 안쪽 벽
  for (let x = 0; x < VW; x += 32) for (let y = LY; y < 416; y += 32) {
    const inPool = x >= P0 && x < P1; if (inPool && y < PB) continue;
    let k = y === LY || (inPool && y === PB) ? 'n' : 'c';
    if (x === P0 - 32 && y < PB) k = y === LY ? 'ne' : 'e'; if (x === P1 && y < PB) k = y === LY ? 'nw' : 'w';
    tile('tiles/cave/cave_' + k, x, y);
  }
  ctx.fillStyle = K.ink; ctx.fillRect(0, LY - 2, P0, 2); ctx.fillRect(P1, LY - 2, VW - P1, 2);
}
function drawRope() {
  const pts = val('rope') ? rope : rope.map((_, i) => ({ x: RA[0], y: RA[1] + i * ROPE_L }));
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; line(pts, 5, K.ink); line(pts, 3, K.ironL);
  pts.forEach((p, i) => { if (i % 2) { ctx.fillStyle = K.boneD; ctx.fillRect(p.x - 1, p.y - 1, 2, 2); } });
  const a = pts[ROPE_N - 1], b = pts[ROPE_N - 2], r = Math.atan2(a.y - b.y, a.x - b.x) - Math.PI / 2, lx = a.x - Math.sin(r) * 13, ly = a.y + Math.cos(r) * 13;
  const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, 70); g.addColorStop(0, 'rgba(242,193,78,0.45)'); g.addColorStop(1, 'rgba(242,193,78,0)');
  ctx.fillStyle = g; ctx.fillRect(lx - 70, ly - 70, 140, 140);
  sprPx('icons/tools/lantern', lx, ly, 32, false, false, r);
}
function drawCloth() {
  const on = val('cloth'), p = (i, j) => on ? cloth[j * CW + i] : { x: POLE[0] + i * CS, y: POLE[1] + j * CS };
  for (let j = 0; j < CH - 1; j++) for (let i = 0; i < CW - 1; i++) {
    const a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1), d = p(i, j + 1), sh = clamp((b.x - a.x) / CS, 0, 1);   // 접힌 곳은 어둡게
    const emb = i >= 3 && i <= 4 && j >= 1 && j <= 3;
    ctx.fillStyle = emb ? (sh > 0.7 ? K.gold : '#e8863a') : sh > 0.8 ? K.redL : sh > 0.45 ? K.red : K.redD;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1; ctx.stroke();
  }
  const edge = [];
  for (let i = 0; i < CW; i++) edge.push(p(i, 0)); for (let j = 1; j < CH; j++) edge.push(p(CW - 1, j));
  for (let i = CW - 2; i >= 0; i--) edge.push(p(i, CH - 1));
  ctx.lineJoin = 'round'; line(edge, 2, K.ink);
}
function drawCannon() {
  const ph = t % CYC, a = ph < 0.9 ? -0.3 + (aim.a + 0.3) * ease3(Math.min(1, ph / 0.5)) : aim.a, rec = ph >= 0.9 && ph < 1.1 ? 5 * (1 - (ph - 0.9) / 0.2) : 0;
  ctx.save(); ctx.translate(MZ[0], MZ[1]); ctx.rotate(a); ctx.translate(-rec, 0);
  ctx.fillStyle = K.ink; rr(-12, -9, BAR + 16, 18, 6); ctx.fillStyle = K.iron; rr(-10, -7, BAR + 12, 14, 5);
  ctx.fillStyle = K.ironL; ctx.fillRect(-6, -5, BAR + 2, 3); ctx.fillStyle = K.ink; ctx.fillRect(BAR - 2, -8, 4, 16);
  ctx.restore();
  blob(MZ[0], LY - 10, 11, K.ink); blob(MZ[0], LY - 10, 9, K.wood); blob(MZ[0], LY - 10, 3, K.woodL);
  ctx.strokeStyle = K.ink; ctx.lineWidth = 2; for (let k = 0; k < 4; k++) { const s = k * Math.PI / 4 + t; ctx.beginPath(); ctx.moveTo(MZ[0] + Math.cos(s) * 8, LY - 10 + Math.sin(s) * 8); ctx.lineTo(MZ[0] - Math.cos(s) * 8, LY - 10 - Math.sin(s) * 8); ctx.stroke(); }
}
// 포물선 미리보기: 조준하는 0.1~0.9초 동안 0.05초 간격 점선(흘러가는 무늬)과 떨어질 자리 표시
function drawTraj() {
  const ph = t % CYC; if (!val('trajpreview') || ph < 0.1 || ph >= 0.9) return;
  const off = (t * 4) % 1;
  for (let k = 0; ; k++) {
    const tt = (k + off) * 0.05, x = aim.sx + aim.vx * tt, y = aim.sy + aim.vy * tt + G * tt * tt / 2;
    if (y > LY - 12 && tt > 0.3) break;
    blob(x, y, 4, K.ink); blob(x, y, 2.5, k % 2 ? K.belly : '#fff');
  }
  const x = aim.lx; ctx.strokeStyle = K.ink; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - 7, LY - 19); ctx.lineTo(x + 7, LY - 5); ctx.moveTo(x + 7, LY - 19); ctx.lineTo(x - 7, LY - 5); ctx.stroke();
  ctx.strokeStyle = K.redL; ctx.lineWidth = 3; ctx.stroke();
}
function drawPool() {
  sprPx('objects/decor/barrel', Math.round(barrel.x), Math.round(barrel.y), 32, false, false, clamp(barrel.vx * 0.003, -0.4, 0.4));
  const on = val('water'), sy = i => WL + (on ? water.h[i] + Math.sin(i * 0.6 + t * 3) * 0.8 : 0);
  ctx.beginPath(); ctx.moveTo(P0, PB); water.h.forEach((_, i) => ctx.lineTo(P0 + i * 4, sy(i))); ctx.lineTo(P1, PB); ctx.closePath();
  ctx.globalAlpha = 0.72; ctx.fillStyle = K.water; ctx.fill(); ctx.globalAlpha = 1;
  ctx.beginPath(); water.h.forEach((_, i) => i ? ctx.lineTo(P0 + i * 4, sy(i)) : ctx.moveTo(P0, sy(0)));
  ctx.lineWidth = 3; ctx.strokeStyle = K.waterL; ctx.stroke();
}
function drawRag() {
  let pts = rag.pts;
  if (!rag.alive && !val('ragdoll')) {   // 굳은 몸: 쉬는 자세를 발 둘레로 돌림(땅 아래로 들어가면 올림)
    const c = Math.cos(rag.th), s = Math.sin(rag.th);
    pts = RREST.map(([x, y]) => ({ x: RAG[0] + x * c - y * s, y: RAG[1] + x * s + y * c }));
    const dy = Math.max(0, Math.max(...pts.map(p => p.y)) - (LY - 3)); pts.forEach(p => { p.y -= dy; });
  }
  ctx.lineCap = 'round';
  RST.slice(0, 10).forEach(([a, b]) => { line([pts[a], pts[b]], 7, K.ink); });
  RST.slice(0, 10).forEach(([a, b]) => { line([pts[a], pts[b]], 4, K.bone); });
  const n = pts[1], pl = pts[2], hd = pts[0], ux = pl.x - n.x, uy = pl.y - n.y, ul = Math.hypot(ux, uy) || 1;
  for (let k = 1; k <= 3; k++) { const cx = n.x + ux * k / 4.5, cy = n.y + uy * k / 4.5, w = 8 - k; line([{ x: cx - uy / ul * w, y: cy + ux / ul * w }, { x: cx + uy / ul * w, y: cy - ux / ul * w }], 5, K.ink); line([{ x: cx - uy / ul * w, y: cy + ux / ul * w }, { x: cx + uy / ul * w, y: cy - ux / ul * w }], 2.5, K.bone); }
  blob(pl.x, pl.y, 6, K.ink); blob(pl.x, pl.y, 4, K.boneD);
  const ha = Math.atan2(hd.y - n.y, hd.x - n.x) + Math.PI / 2;
  blob(hd.x, hd.y, 10, K.ink); blob(hd.x, hd.y, 8, K.bone);
  ctx.fillStyle = K.ink; [-3.5, 3.5].forEach(e => circ(hd.x + Math.cos(ha) * e + Math.sin(ha) * 1, hd.y + Math.sin(ha) * e - Math.cos(ha) * 1, 2.2));
}
function drawJelly() {
  const cx = jel.reduce((s, p) => s + p.x, 0) / JN, cy = jel.reduce((s, p) => s + p.y, 0) / JN;
  ctx.globalAlpha = 0.35; ctx.fillStyle = K.ink; ctx.beginPath(); ctx.ellipse(cx, LY - 1, 22, 4, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  ctx.beginPath();
  jel.forEach((p, i) => { const q = jel[(i + 1) % JN], mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2; if (!i) { const z = jel[JN - 1]; ctx.moveTo((z.x + p.x) / 2, (z.y + p.y) / 2); } ctx.quadraticCurveTo(p.x, p.y, mx, my); });
  ctx.closePath(); ctx.fillStyle = K.slime; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = K.ink; ctx.stroke();
  const top = jel[9], h = (cy - top.y) / JR[1];   // 찌그러진 만큼 눈도 따라 내려옴
  blob(cx - 8, cy - 8 * h + 6, 5, K.slimeL);
  ctx.fillStyle = K.ink; ctx.beginPath(); ctx.ellipse(cx - 7, cy - 4 * h, 2.5, 3.5 * h, 0, 0, 7); ctx.ellipse(cx + 7, cy - 4 * h, 2.5, 3.5 * h, 0, 0, 7); ctx.fill();
}
function drawBomb() {
  const ph = t % CYC; if (!val('phys_blast') || ph < 2.4 || ph >= 3) return;
  const u = ph - 2.4, y = -20 + 0.5 * 889 * u * u * 2;
  blob(BX, y, 12, K.ink); blob(BX, y, 10, K.iron); blob(BX - 3, y - 3, 3, K.ironL);
  line([{ x: BX + 4, y: y - 9 }, { x: BX + 8, y: y - 16 }], 3, K.woodL);
  blob(BX + 8, y - 17, 3 + (Math.floor(t * 20) % 2) * 2, K.gold);
  ctx.globalAlpha = 0.6; ctx.setLineDash([6, 6]); ctx.strokeStyle = K.redL; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(BX, BY, BR * u / 0.6, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
}
function drawGround() {
  ctx.beginPath(); ctx.moveTo(0, VH); for (let x = 0; x <= VW; x += 8) ctx.lineTo(x, gnd(x)); ctx.lineTo(VW, VH); ctx.closePath();
  ctx.save(); ctx.clip(); for (let x = 0; x < VW; x += 32) for (let y = 384; y < VH; y += 32) tile('tiles/grass/dirt', x, y); ctx.restore();
  const top = []; for (let x = 0; x <= VW; x += 8) top.push({ x, y: gnd(x) + 2 });
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; line(top, 9, K.ink); line(top, 5, K.grass);
}
// 다리 하나: 엉덩이~발 두 마디 IK(길이 16, 16). 무릎은 앞다리는 뒤로, 뒷다리는 앞으로
function drawLeg(L) {
  const c = cr, h = { x: chain[L.s].x, y: chain[L.s].y + 5 }, fx = L.x, fy = L.y, dx = fx - h.x, dy = fy - h.y, d = clamp(Math.hypot(dx, dy), 1, L1 + L2 - 0.5);
  const a = Math.atan2(dy, dx), b = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const k1 = { x: h.x + Math.cos(a + b) * L1, y: h.y + Math.sin(a + b) * L1 }, k2 = { x: h.x + Math.cos(a - b) * L1, y: h.y + Math.sin(a - b) * L1 };
  const want = L.kd * c.fdir, kn = Math.sign(k1.x - (h.x + fx) / 2) === want ? k1 : k2, ft = { x: fx, y: fy };
  const col = L.far ? K.lizF : K.liz;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; line([h, kn, ft], 9, K.ink); line([h, kn, ft], 5, col);
  for (let k = -1; k <= 1; k++) line([ft, { x: fx + c.fdir * (5 + k * 1.5) + k * 2, y: fy + 1 }], 3, K.ink);
}
function drawCreature() {
  const c = cr, sc = i => SEGR[i] * (i >= 1 && i <= 4 ? 1 + 0.12 * c.br : 1);
  ctx.globalAlpha = 0.3; ctx.fillStyle = K.ink; ctx.beginPath(); ctx.ellipse(c.rx - c.fdir * 10, gnd(c.rx) + 2, 60, 5, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  legs.filter(L => L.far).forEach(drawLeg);
  for (let i = chain.length - 1; i >= 1; i--) blob(chain[i].x, chain[i].y, sc(i) + 2.5, K.ink);
  for (let i = chain.length - 1; i >= 1; i--) blob(chain[i].x, chain[i].y, sc(i), K.liz);
  for (let i = 1; i <= 4; i++) blob(chain[i].x, chain[i].y + sc(i) * 0.45, sc(i) * 0.5, K.belly);
  for (let i = 1; i < chain.length - 2; i++) blob(chain[i].x, chain[i].y - sc(i) * 0.55, Math.max(1.5, sc(i) * 0.25), K.lizD);
  legs.filter(L => !L.far).forEach(drawLeg);
  // 머리(왼쪽을 보면 위아래 뒤집어 그림)
  const fl = Math.cos(c.A) < 0 ? -1 : 1, ca = Math.cos(c.A), sa = Math.sin(c.A), W = (lx, ly) => ({ x: c.hx + lx * ca - ly * fl * sa, y: c.hy + lx * sa + ly * fl * ca });
  ctx.save(); ctx.translate(c.hx, c.hy); ctx.rotate(c.A); ctx.scale(1, fl);
  ctx.fillStyle = K.ink; ctx.beginPath(); ctx.ellipse(2, 0, 20, 13, 0, 0, 7); ctx.fill();
  ctx.fillStyle = K.liz; ctx.beginPath(); ctx.ellipse(2, 0, 17.5, 10.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = K.belly; ctx.beginPath(); ctx.ellipse(4, 6, 12, 3.5, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = K.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(6, 3); ctx.quadraticCurveTo(13, 5, 19, 2); ctx.stroke();
  ctx.fillStyle = K.ink; ctx.fillRect(15, -4, 2, 2);
  ctx.restore();
  // 눈: 켜면 흰자+눈동자가 대상을 봄, 놀라면 커짐. 끄면 까만 점. 깜빡이면 감은 눈
  const e = W(1, -5), s = surp.t > 0 && val('eyes'), tg = surp.t > 0 ? surp : bf;
  if (val('creature_blink') && blink.t > 0) { blob(e.x, e.y, 6, K.liz); line([{ x: e.x - 6, y: e.y }, { x: e.x + 6, y: e.y }], 3, K.ink); }
  else if (val('eyes')) {
    const r = s ? 8.5 : 6.5, pr = s ? 4.6 : 3, a = Math.atan2(tg.y - e.y, tg.x - e.x), o = r - pr - 1;
    blob(e.x, e.y, r + 1.5, K.ink); blob(e.x, e.y, r, '#fff'); blob(e.x + Math.cos(a) * o, e.y + Math.sin(a) * o, pr, K.ink);
    blob(e.x + Math.cos(a) * o - 1, e.y + Math.sin(a) * o - 1.2, 1, '#fff');
  } else blob(e.x, e.y, 3.2, K.ink);
  if (s) gtext('!', e.x, e.y - 18, 22, K.gold);
  // 날벌레
  const fw = Math.abs(Math.sin(t * 16)) * 7;
  ctx.fillStyle = K.ink; ctx.fillRect(bf.x - 1, bf.y - 4, 2, 8);
  ctx.fillStyle = K.wing; ctx.fillRect(bf.x - 1 - fw, bf.y - 5, fw, 5); ctx.fillRect(bf.x + 1, bf.y - 5, fw, 5);
  ctx.fillStyle = K.wing2; ctx.fillRect(bf.x - 1 - fw * 0.7, bf.y, fw * 0.7, 3); ctx.fillRect(bf.x + 1, bf.y, fw * 0.7, 3);
}
function draw() {
  base(); ctx.imageSmoothingEnabled = false;
  drawWorld(); drawRope(); drawCloth();
  drawLedge(); drawPool(); drawRag(); drawJelly();
  sprPx('objects/decor/crate', Math.round(crate.x), LY - 16, 32);
  if (val('friction') && Math.abs(crate.vx) > 30) sprPx(`effects/footstep_dust/footstep_dust_${1 + Math.floor(t * 12) % 4}`, Math.round(crate.x - Math.sign(crate.vx) * 18), LY - 8, 32);
  if (ball) sprPx('objects/decor/boulder', Math.round(ball.x), Math.round(ball.y), 32, false, false, ball.rot);
  drawCannon(); drawTraj(); drawBomb();
  fx.forEach(e => sprPx(`effects/${e.k}/${e.k}_${1 + Math.floor(e.t * e.fps)}`, Math.round(e.x), Math.round(e.y), e.s));
  rings.forEach(r => { ctx.globalAlpha = 1 - r.t / 0.6; ctx.strokeStyle = K.belly; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(r.x, r.y, r.R * ease3(Math.min(1, r.t / 0.4)), 0, 7); ctx.stroke(); ctx.globalAlpha = 1; });
  drawGround(); drawCreature();
  words.forEach(w => { ctx.globalAlpha = 1 - w.t * w.t; gtext(w.s, w.x, w.y - w.t * 30, 18, w.col); ctx.globalAlpha = 1; });
  gtext('누르면 가운데에서 밀기', VW - 10, 24, 15, '#fff', 'right');
}
reset();
STAGES.physics = { step, draw, tap: () => boom(TX, TY, TR, TS, false) };
})();
