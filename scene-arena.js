/* 훈련장: 기사가 허수아비를 벰. 타격감·몸놀림·보상 연출 대부분이 여기서 보임 */
(() => {
const GY = 360, KX = 350, DX = 480, Z = 1.25; // Z: 인물 확대 배율
const K = { x: KX, wx: 0, ph: 'idle', t: 0, a: -1, lean: 0, sx: 1, sy: 1, rx: 0, rv: 0, ghosts: [], prevA: -1, kf: 1, walk: null, elem: 'fire', from: 0 };
const D = { x: 0, v: 0, ay: 0, avy: 0, hp: 60, lag: 60, lagT: 0, flash: 0, sx: 1, sy: 1, svx: 0, tilt: 0, dead: 0, gg: 0, ggT: 0, groggy: 0, ctr: null, st: null };
let P = [], rings = [], nums = [], coins = [], flies = [], marks = [], dists = [], puffs = [], words = [], steps = [], sndv = null;
const REWARD_IDS = ['beam', 'levelup', 'rarity', 'shine', 'btnpress', 'cooldown', 'countup', 'popup', 'stagger', 'toast', 'ease', 'arc'];   // reward.js 연출
let rewardT = 0, freeze = 0, slowT = 0, slowS = 1, trauma = 0, kickX = 0, zoomP = 0, radialT = 0, invT = 0, whiteT = 0, kill = 0, time = 0, autoT = 0.6;
let comboN = 0, comboT = 0, comboP = 0, gold = 0, goldP = 0, lastHit = { x: 452, y: 268 }, nAtk = 0, pips = 0, queued = false, ignoreT = 0, chest = null;
const PFX = pxFxList();   // 도트: 8프레임 베기·타격·치명타
const wallX = () => DX + 40 + Math.max(24, val('knock') * 0.6);
const say = (s, x, y, c) => words.push({ s, x, y, c: c || '#fff', t: 0 });
const dust = (x, y, n, dir) => { for (let i = 0; i < n; i++) puffs.push({ x, y, vx: rnd(-60, 60) + (dir || 0) * 80, vy: rnd(-70, -20), r: rnd(5, 9), t: 0, life: rnd(0.35, 0.55), c: 'rgba(200,210,255,' }); };

function start() { K.ph = 'wind'; K.t = 0; nAtk++; }
function attack(manual) {
  if (D.dead || D.ctr || K.walk) return;
  if (K.ph === 'idle') {
    if (val('parry') && nAtk > 0 && nAtk % 4 === 0 && !manual) { nAtk++; D.ctr = { ph: 'tele', t: 0 }; return; }
    start(); return;
  }
  if (!manual) return;
  if (val('cancel')) queued = true; else ignoreT = 0.6;
}

function hit() {
  const crit = on.crit != null && Math.random() * 100 < on.crit, gro = D.groggy > 0;
  let dmg = Math.round(rnd(6, 12) * (crit ? 2 : 1) * (gro ? 1.5 : 1));
  const hx = DX - 28, hy = 268 + D.ay; lastHit = { x: hx, y: hy };
  comboN = comboT > 0 ? comboN + 1 : 1; comboT = 1.5; comboP = 1;
  let boom = crit;
  if (val('stackpip')) { pips++; if (pips >= 5) { pips = 0; dmg += 15; boom = true; say('표식 폭발', DX, 132, '#c9a6ff'); rings.push({ x: DX, y: 262 + D.ay, max: 180, t: 0, c: '201,166,255' }); } }
  if (val('elemreact') || val('cleanse')) {
    const el = K.elem; K.elem = el === 'fire' ? 'ice' : 'fire';
    if (D.st && D.st.el !== el && val('elemreact')) { dmg += 12; boom = true; D.st = null; say('증기 폭발', DX, 132, '#ffffff'); for (let i = 0; i < 14; i++) puffs.push({ x: DX + rnd(-30, 30), y: 262 + D.ay + rnd(-30, 20), vx: rnd(-120, 120), vy: rnd(-160, -40), r: rnd(10, 18), t: 0, life: rnd(0.5, 0.9), c: 'rgba(255,255,255,' }); }
    else { D.st = { el, t: 2.2 }; snd(el === 'ice' ? 'freeze' : 'fireball', 0.25, 1.4); }
  }
  D.hp = Math.max(0, D.hp - dmg); D.lagT = val('hpbar') ? on.hpbar / 1000 : 0;
  const killing = D.hp === 0;
  if (val('hitstop')) freeze = on.hitstop / 1000 * (crit ? 2 : 1) * (killing ? 1.5 : 1);
  if (val('shake')) trauma = Math.min(1, trauma + on.shake / 100 + (crit ? 0.2 : 0));
  if (val('kick')) kickX += on.kick;
  if (val('knock')) D.v = on.knock * 14 * (crit ? 1.4 : 1);
  if (val('recoil')) K.rv = -on.recoil * 12;
  if (val('flash')) D.flash = on.flash / 1000;
  D.hitT = 0.24; D.heavy = crit;
  if (val('squash')) { D.sx = 1 + 0.3 * on.squash / 100; D.sy = 1 - 0.25 * on.squash / 100; }
  if (val('spark')) for (let i = 0; i < on.spark; i++) { const a = (Math.random() - 0.5) * 1.6, sp = rnd(400, 1000); P.push({ x: hx, y: hy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rnd(0.2, 0.32), t: 0 }); }
  if (val('wave')) rings.push({ x: hx, y: hy, max: on.wave * (crit ? 1.3 : 1), t: 0, c: '255,255,255' });
  if (val('dmgnum')) {
    const last = nums[nums.length - 1];
    if (val('dmgmerge') && last && last.t < 0.45) { last.n += dmg; last.t = 0; last.pop = 0; last.crit = last.crit || crit; }
    else nums.push({ x: DX + rnd(-15, 15), y: 180 + D.ay, n: dmg, crit, t: 0, pop: 0 });
  }
  if (val('hitmark')) { marks.push({ x: hx, y: hy, t: 0, kill: killing }); tone(killing ? 1800 : 3000, killing ? 1800 : 3000, 0.03, 0.12, 'square'); }
  if (val('juggle')) { if (D.ay < 0) D.avy = Math.min(D.avy, -240); else if (comboN % 5 === 0) { D.avy = -620; say('띄우기', DX, 132, '#9fe0ff'); } }
  if (val('slowmo') && (crit || killing)) { slowT = 0.3; slowS = on.slowmo / 100; }
  if (val('zoom')) zoomP = Math.max(zoomP, (on.zoom - 100) / 100 * (crit ? 1.6 : 1));
  if (val('radial') && (crit || killing || gro)) radialT = 0.14;
  if (val('scrflash') && (crit || killing)) { if (crit) invT = 0.06; else whiteT = 0.05; }
  if (val('distort') && (boom || killing)) dists.push({ x: hx, y: hy, t: 0 });
  if (val('groggy') && !gro) { D.gg = Math.min(100, D.gg + 18); D.ggT = 1.5; if (D.gg >= 100) { D.groggy = 1.6; D.gg = 0; } }
  PFX.add('effects/slash_8f/slash_8f', 8, hx - 6, hy - 14, 176, 28);
  PFX.add(crit ? 'effects/critical_hit_8f/critical_hit_8f' : 'effects/hit_spark_8f/hit_spark_8f', 8, hx, hy, crit ? 176 : 120, 22);
  hitSound(crit, killing);
  if (killing) {
    D.dead = 0.0001; pips = 0; D.st = null; snd('break_wood', 0.6);
    if (val('killcam')) { kill = 0.7; slowT = 0; }
    if (REWARD_IDS.some(val)) rewardT = val('chest') ? 1.5 : 0.5;   /* 보상 화면(상자가 열린 뒤) */
    if (val('chest')) chest = { x: DX + D.x, y: 160, vy: 0, ph: 'fall', t: 0 };
    else if (val('coinburst')) burstCoins(DX, 262, on.coinburst);
    if (val('turnflip') || val('stepsync')) K.walk = { t: 0, f0: 1, next: 0 };
  }
}
const burstCoins = (x, y, n) => { for (let i = 0; i < n; i++) coins.push({ x, y, vx: rnd(-230, 230), vy: rnd(-640, -320), t: 0, st: 'air' }); };
function parry() {
  freeze = 0.22; trauma = Math.min(1, trauma + 0.3 * calmK()); D.v = 420; D.ctr = null; whiteT = calm ? 0 : 0.04;
  if (val('groggy')) { D.groggy = 1.6; D.gg = 0; }
  say('패리', 430, 150, '#ffe14d'); rings.push({ x: 430, y: 250, max: 140, t: 0, c: '255,225,77' });
  if (val('distort')) dists.push({ x: 430, y: 250, t: 0 });
  for (let i = 0; i < 22; i++) { const a = rnd(0, 6.3), sp = rnd(300, 900); P.push({ x: 430, y: 250, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rnd(0.2, 0.35), t: 0 }); }
  if (!snd('parry', 0.5)) { tone(2400, 2300, 0.5, 0.25, 'triangle'); tone(3600, 3500, 0.35, 0.12, 'sine'); }   // game-assets 쇳소리, 파일을 못 읽으면 합성음
}

// 걷기 동선: 돌아서서 세 걸음 물러났다가 다시 돌아와 원위치
const WALK = [[0, 0.12, 'turn', -1], [0.12, 0.72, 'go', -1], [0.72, 0.84, 'turn', 1], [0.84, 1.44, 'go', 1]];
function stepWalk(g) {
  const w = K.walk; w.t += g;
  const seg = WALK.find(s => w.t >= s[0] && w.t < s[1]);
  if (!seg) { K.walk = null; K.kf = 1; K.wx = 0; return; }
  const u = (w.t - seg[0]) / (seg[1] - seg[0]);
  if (seg[2] === 'turn') {
    const from = -seg[3];
    if (val('turnflip')) { K.kf = from * Math.cos(Math.PI * u); K.sy = 1 + 0.18 * Math.sin(Math.PI * u); } else K.kf = seg[3];
  } else {
    K.kf = seg[3]; K.sy = 1;
    K.wx = seg[3] < 0 ? -60 * u : -60 * (1 - u);
    const c = Math.floor(u * 3 + 0.5);
    if (c > w.next - (seg[3] < 0 ? 0 : 3) && c <= 3) {
      w.next = (seg[3] < 0 ? 0 : 3) + c;
      const fx = K.x + K.wx;
      if (val('stepsync')) { dust(fx, GY, 4, -seg[3]); snd('step', 0.35) || hiss(500, 0.05, 0.25); }
      else steps.push({ t: rnd(0.06, 0.15) });
    }
  }
}

function step(dt) {
  time += dt; PFX.step(dt); bgm('dungeon');
  if (window.REWARD) { if (rewardT > 0 && (rewardT -= dt) <= 0) REWARD.open(); REWARD.step(dt); }
  if (sndv) sndv.t += dt;
  trauma = Math.max(0, trauma - 1.6 * dt); kickX *= Math.exp(-28 * dt); zoomP *= Math.exp(-10 * dt);
  radialT -= dt; invT -= dt; whiteT -= dt; ignoreT -= dt;
  if (comboT > 0) comboT -= dt; comboP *= Math.exp(-9 * dt); goldP *= Math.exp(-9 * dt);
  music(dt, comboT > 0 ? Math.min(1, comboN / 8) : 0);
  steps = steps.filter(s => (s.t -= dt) > 0 || (snd('step', 0.35) || hiss(500, 0.05, 0.25), false));
  let g;
  if (freeze > 0) { freeze -= dt; g = 0; }
  else { let s = 1; if (kill > 0) { kill -= dt; s = 0.2; } else if (slowT > 0) { slowT -= dt; s = slowS; } g = dt * s; }
  // 기사
  K.t += g; K.prevA = K.a;
  const A = val('anti') ? on.anti / 100 : 0, SQ = val('squash') ? on.squash / 100 : 0, FO = val('follow') ? on.follow / 100 : 0;
  if (D.ctr) { K.ph = 'idle'; K.a += (-1.5 - K.a) * Math.min(1, 14 * g); K.lean *= Math.exp(-8 * g); }
  else if (K.ph === 'idle') { K.a += (-1 - K.a) * Math.min(1, 10 * g); K.lean *= Math.exp(-8 * g); K.sx += (1 - K.sx) * Math.min(1, 12 * g); if (!K.walk) K.sy += (1 - K.sy) * Math.min(1, 12 * g); }
  else if (K.ph === 'wind') { const d = 0.06 + 0.16 * A, u = Math.min(1, K.t / d); K.a = -1 - 1.4 * u * Math.max(0.2, A); K.lean = -0.25 * A * u; K.sx = 1 + 0.12 * SQ * u; K.sy = 1 - 0.12 * SQ * u; if (u >= 1) { K.ph = 'swing'; K.t = 0; K.from = K.a; snd('slash', 0.3); } }
  else if (K.ph === 'swing') { const u = Math.min(1, K.t / 0.07); K.a = K.from + (0.7 - K.from) * ease3(u); K.lean = 0.2; K.sx = 1 - 0.1 * SQ; K.sy = 1 + 0.12 * SQ; if (val('trail')) { K.ghosts.push(K.a); if (K.ghosts.length > on.trail) K.ghosts.shift(); } if (u >= 1) { K.ph = 'follow'; K.t = 0; hit(); } }
  else if (K.ph === 'follow') { const u = Math.min(1, K.t / 0.28); K.a = 0.7 + 0.6 * FO * Math.sin(u * Math.PI) * (1 - u * 0.4); K.lean = 0.2 + 0.15 * FO * Math.sin(u * Math.PI); if (queued && u > 0.5 && !D.dead) { queued = false; start(); } else if (u >= 1) { K.ph = 'rec'; K.t = 0; } }
  else if (K.ph === 'rec') { if (queued && !D.dead) { queued = false; start(); } else if (K.t > 0.25) K.ph = 'idle'; }
  if (K.ph !== 'swing' && g > 0 && K.t > 0.08) K.ghosts.shift();
  if (K.walk && g > 0) stepWalk(g);
  K.rx += K.rv * g; K.rv *= Math.exp(-12 * g); K.rx += (0 - K.rx) * Math.min(1, 6 * g);
  // 반격(패리 시연)
  if (D.ctr && g > 0) { D.ctr.t += g; if (D.ctr.ph === 'tele') { D.tilt = 0.25 * Math.min(1, D.ctr.t / 0.2); if (D.ctr.t > 0.5) { D.ctr.ph = 'lunge'; D.ctr.t = 0; } } else { D.tilt = 0.25 - 0.6 * Math.min(1, D.ctr.t / 0.09); if (D.ctr.t > 0.09) parry(); } }
  // 허수아비
  D.x += D.v * g; D.v *= Math.exp(-14 * g); if (Math.abs(D.v) < 20) D.x += (0 - D.x) * Math.min(1, 3 * g);
  if (val('wallsplat') && DX + D.x + 40 > wallX() && D.v > 0) {
    D.x = wallX() - DX - 40; D.v = -D.v * 0.35; D.sx = 0.55; D.svx = 0; freeze = Math.max(freeze, 0.06);
    trauma = Math.min(1, trauma + 0.15); dust(wallX(), 280 + D.ay, 8, -1); snd('hit_heavy', 0.6) || tone(90, 40, 0.15, 0.5);
  }
  if (D.ay < 0 || D.avy < 0) { D.avy += 1400 * (val('juggle') ? 0.45 : 1) * g; D.ay += D.avy * g; if (D.ay >= 0) { D.ay = 0; D.avy = 0; dust(DX + D.x, GY, 6); D.sx = 1.25; } }
  D.flash -= dt; D.hitT = (D.hitT || 0) - dt;
  D.svx += ((1 - D.sx) * 300 - D.svx * 14) * g; D.sx += D.svx * g; D.sy = 1 / Math.max(0.5, D.sx);
  if (D.ggT > 0) D.ggT -= g; else D.gg = Math.max(0, D.gg - 60 * g);
  if (D.groggy > 0) D.groggy -= g;
  if (D.lagT > 0) D.lagT -= g; else D.lag += (D.hp - D.lag) * Math.min(1, 8 * g);
  if (!val('hpbar')) D.lag = D.hp;
  if (D.st) { D.st.t -= g; if (D.st.t <= 0) { if (val('cleanse')) { const c = D.st.el === 'fire' ? 'rgba(255,138,61,' : 'rgba(127,214,255,'; for (let i = 0; i < 16; i++) { const a = rnd(0, 6.3); puffs.push({ x: DX + D.x, y: 262 + D.ay, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220, r: rnd(4, 7), t: 0, life: 0.45, c }); } rings.push({ x: DX + D.x, y: 262 + D.ay, max: 90, t: 0, c: '255,255,255' }); say('정화', DX, 132, '#dff6ff'); } D.st = null; } }
  if (D.dead) { D.dead += g; D.tilt = Math.min(1.45, D.tilt + 6 * g); if (D.dead > 1.4 && !chest) Object.assign(D, { hp: 60, lag: 60, dead: 0, tilt: 0, x: 0, ay: 0, avy: 0, sx: 0.4, svx: 0, gg: 0, groggy: 0 }); }
  else if (!D.ctr) D.tilt = D.groggy > 0 ? Math.sin(time * 9) * 0.15 : D.tilt * Math.exp(-10 * g);
  // 상자
  if (chest) {
    chest.t += g;
    if (chest.ph === 'fall') { chest.vy += 1800 * g; chest.y += chest.vy * g; if (chest.y >= GY) { chest.y = GY; chest.ph = 'shake'; chest.t = 0; dust(chest.x, GY, 6); snd('kenney/impactWood_heavy_000', 0.5) || tone(110, 60, 0.12, 0.4); } }
    else if (chest.ph === 'shake' && chest.t > 0.55) { chest.ph = 'glow'; chest.t = 0; tone(600, 1200, 0.45, 0.08, 'triangle'); }
    else if (chest.ph === 'glow' && chest.t > 0.45) { chest.ph = 'open'; chest.t = 0; burstCoins(chest.x, GY - 30, val('coinburst') ? on.coinburst : 8); snd('chest_open', 0.6) || tone(880, 1760, 0.2, 0.15, 'square'); }
    else if (chest.ph === 'open' && chest.t > 1.6) chest = null;
  }
  // 입자
  P = P.filter(p => (p.t += g) < p.life); P.forEach(p => { p.x += p.vx * g; p.y += p.vy * g; p.vx *= 0.9; p.vy *= 0.9; });
  puffs = puffs.filter(p => (p.t += g) < p.life); puffs.forEach(p => { p.x += p.vx * g; p.y += p.vy * g; p.vx *= 0.92; p.vy *= 0.92; });
  rings = rings.filter(r => (r.t += g) < 0.35);
  marks = marks.filter(m => (m.t += dt) < 0.2);
  dists = dists.filter(d => (d.t += dt) < 0.35);
  words = words.filter(w => (w.t += dt) < 0.9);
  nums = nums.filter(n => (n.t += g) < 0.9); nums.forEach(n => { n.pop += g; if (n.t > 0.18) n.y -= 40 * g; });
  coins.forEach(c => {
    c.t += g;
    if (c.st === 'air' || c.st === 'rest') { c.vy += 1400 * g; c.x += c.vx * g; c.y += c.vy * g; if (c.y > GY - 6) { c.y = GY - 6; c.vy *= -0.45; c.vx *= 0.7; if (Math.abs(c.vy) < 60) { c.vy = 0; c.st = 'rest'; } } }
    const dx = K.x + K.wx - c.x, dy = 320 - c.y, d = Math.hypot(dx, dy);
    if (c.st === 'mag' && !(val('magnet') && d < on.magnet)) c.st = 'air';
    if (val('magnet') && c.t > 0.45 && d < on.magnet) { c.st = 'mag'; c.vx += dx / d * 2600 * g; c.vy += dy / d * 2600 * g; c.vx *= 0.94; c.vy *= 0.94; c.x += c.vx * g; c.y += c.vy * g; }
    if ((c.st === 'mag' && d < 24) || (c.st === 'rest' && c.t > 1.8)) { c.st = 'done'; if (val('flyhud')) flies.push({ x: c.x, y: c.y, t: 0, dur: on.flyhud / 1000 * rnd(0.85, 1.15) }); else { gold++; goldP = 1; sfxCoin(gold); } }
  });
  coins = coins.filter(c => c.st !== 'done');
  flies = flies.filter(f => { f.t += dt; if (f.t >= f.dur) { gold++; goldP = 1; sfxCoin(gold); return false; } return true; });
  if (auto) { autoT -= dt; if (autoT <= 0) { attack(false); autoT = 1.25; } }
}

function draw() {
  const W = VW, H = VH, ck = calmK();
  base();
  ctx.fillStyle = '#0d1640'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  const amt = trauma * trauma * ck, kz = kill > 0 ? 0.22 : 0;
  const ox = noise(time, 1) * 30 * amt + kickX * ck, oy = noise(time, 7) * 30 * amt;
  const z = 1 + zoomP * ck + kz, fx = kz ? DX : W / 2, fy = kz ? 280 : H / 2;
  ctx.translate(W / 2, H / 2); ctx.rotate(noise(time, 4) * 0.026 * amt); ctx.scale(z, z); ctx.translate(-fx + ox, -fy + oy);
  const blur = val('focus') && (kill > 0 || (chest && chest.ph !== 'fall' && chest.ph !== 'open') || D.ctr);
  if (blur) ctx.filter = 'blur(4px) brightness(.8)';
  // 배경 그림은 땅선(그림 높이의 79.8%)이 GY에 오도록, 흔들림 여유로 조금 크게
  if (pxOn() && ART.bg) { ctx.imageSmoothingEnabled = false; ctx.drawImage(ART.bg, -40, GY - 360, 880, 450); ctx.imageSmoothingEnabled = true; } // 도트: 440×225를 2배, 땅선 180행
  else if (ART.bg) ctx.drawImage(ART.bg, -40, GY - 0.798 * 492, 880, 492);
  if (pxOn() && ART.bg) arenaProps();
  else if (!ART.bg) {
    const sky = ctx.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#1d33c9'); sky.addColorStop(1, '#6f86ff'); ctx.fillStyle = sky; ctx.fillRect(-80, -60, W + 160, H + 120);
    ctx.fillStyle = '#121c78'; ctx.fillRect(-80, GY, W + 160, H);
  }
  ctx.filter = 'none';
  if (val('wallsplat')) { const wx = wallX(); ctx.fillStyle = '#3b4157'; ctx.fillRect(wx, 150, 44, GY - 150); ctx.fillStyle = '#5a6180'; ctx.fillRect(wx, 150, 6, GY - 150); ctx.fillStyle = '#2a2f40'; for (let y = 170; y < GY; y += 26) ctx.fillRect(wx + 6, y, 38, 3); }
  rings.forEach(r => {
    const u = r.t / 0.35, R = r.max * (1 - (1 - u) ** 3);
    const img = glow('fx_ring', r.x, r.y, R * 2.15, 1 - u);
    ctx.strokeStyle = `rgba(${r.c},${(img ? 0.6 : 1) * (1 - u)})`; ctx.lineWidth = img ? 3 : 10 * (1 - u) + 1; ctx.beginPath(); ctx.arc(r.x, r.y, R, 0, 7); ctx.stroke();
  });
  if (chest) drawChest();
  drawDummy(); drawKnight();
  // 연기·증기·불·얼음 조각: 색으로 그림을 고름
  puffs.forEach(p => {
    const u = p.t / p.life, n = p.c.includes('255,138') ? 'fx_fire' : p.c.includes('127,214') ? 'fx_ice' : p.c.includes('255,255,255') ? 'fx_steam' : 'fx_smoke';
    if (glow(n, p.x, p.y, p.r * 4.5 * (1 + u), 0.75 * (1 - u), p.r)) return;
    ctx.fillStyle = p.c + (0.7 * (1 - u)) + ')'; circ(p.x, p.y, p.r * (1 + u));
  });
  PFX.draw();
  ctx.strokeStyle = '#fff6c2'; ctx.lineCap = 'round';
  P.forEach(p => { const u = 1 - p.t / p.life; ctx.lineWidth = 4 * u; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.025, p.y - p.vy * 0.025); ctx.stroke(); });
  if (P.length && P[0].t < 0.12 && glow('fx_spark', lastHit.x, lastHit.y, 40 + 110 * (1 - P[0].t / 0.12), 1, P[0].t * 4)) { }
  else if (P.length && P[0].t < 0.12) { const s = 30 * (1 - P[0].t / 0.12); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(lastHit.x - s, lastHit.y); ctx.lineTo(lastHit.x, lastHit.y - s * 0.3); ctx.lineTo(lastHit.x + s, lastHit.y); ctx.lineTo(lastHit.x, lastHit.y + s * 0.3); ctx.fill(); }
  marks.forEach(m => { ctx.strokeStyle = m.kill ? '#ff3b5c' : '#ffffff'; ctx.lineWidth = 3; const g = 6, l = 9 + 4 * (1 - m.t / 0.2); for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { ctx.beginPath(); ctx.moveTo(m.x + sx * g, m.y + sy * g); ctx.lineTo(m.x + sx * (g + l), m.y + sy * (g + l)); ctx.stroke(); } });
  coins.forEach(c => coin(c.x, c.y, 1));
  nums.forEach(n => { const k = n.pop < 0.18 ? 1 + 0.6 * Math.sin(n.pop / 0.18 * Math.PI) : 1; ctx.globalAlpha = n.t > 0.6 ? 1 - (n.t - 0.6) / 0.3 : 1; const z = 30 * on.dmgnum / 100 * k * (n.crit ? 1.5 : 1); if (!(pxOn() && pxNum(n.n, n.x, n.y, z, 'center', n.crit ? '#f2c14e' : null))) gtext(n.n, n.x, n.y, z, n.crit ? '#ffe14d' : '#fff'); });
  words.forEach(w => { ctx.globalAlpha = w.t > 0.6 ? 1 - (w.t - 0.6) / 0.3 : 1; gtext(w.s, w.x, w.y - w.t * 30, 24 * (w.t < 0.12 ? 1 + 0.5 * Math.sin(w.t / 0.12 * Math.PI) : 1), w.c); });
  ctx.globalAlpha = 1;
  const kx = K.x + K.wx;
  if (queued) gtext('선입력', kx, 190, 16, '#9fe0ff');
  else if (ignoreT > 0) { ctx.globalAlpha = Math.min(1, ignoreT * 3); gtext('입력 무시', kx, 190, 16, '#a1a1a6'); ctx.globalAlpha = 1; }
  ctx.restore();
  flies.forEach(f => { const u = f.t / f.dur, e = u * u * (3 - 2 * u); coin(f.x + (750 - f.x) * e, f.y + (40 - f.y) * e - Math.sin(u * Math.PI) * 80, 1 - 0.3 * u); });
  hud();
  if (!calm) dists.forEach(d => refract(d.x, d.y, 30 + d.t / 0.35 * 220, 1.035));
  const cw = cv.width, ch = cv.height;
  if (radialT > 0 && ck === 1) { ctx.setTransform(1, 0, 0, 1, 0, 0); const cx = DX * sc * dpr, cy = 262 * sc * dpr; ctx.globalAlpha = 0.28; for (const k of [1.04, 1.09]) ctx.drawImage(cv, cx - cx * k, cy - cy * k, cw * k, ch * k); ctx.globalAlpha = 1; }
  if (invT > 0 && !calm) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cw, ch); ctx.globalCompositeOperation = 'source-over'; }
  if (whiteT > 0 && !calm) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(0, 0, cw, ch); }
  if (window.REWARD) { base(); REWARD.draw(); }
}
// 기사 공격 자세 4장(Higgsfield): [발 가운데 x, 높이, 너비] — 모두 같은 배율(서 있는 자세 키 360)
const POSE = [[81.8, 361, 189], [92.5, 393, 195], [121.2, 329, 373], [128.2, 309, 377]];
const poseOf = () => K.walk || D.ctr ? 0 : K.ph === 'wind' ? 1 : K.ph === 'swing' ? 2 : K.ph === 'follow' ? 3 : 0;
let frNow = 0, frPrev = 0, frAt = -1;
function pose(i, a, white) {
  const im = ART['kn' + i]; if (!im) return; const k = 150 / 360, [ax, h, w] = POSE[i];
  ctx.globalAlpha = a;
  if (im._px) { ctx.imageSmoothingEnabled = false; ctx.drawImage(white ? whiteOf(im) : im, -64, -128, 128, 128); ctx.imageSmoothingEnabled = true; } // 도트 32px × 4, 발밑이 땅
  else ctx.drawImage(white ? whiteOf(im) : im, -ax * k, -h * k, w * k, h * k);
  ctx.globalAlpha = 1;
}
function drawKnightPoses(jit) {
  const f = poseOf(); if (f !== frNow) { frPrev = frNow; frNow = f; frAt = time; }
  const fade = Math.min(1, (time - frAt) / 0.06), bob = K.walk ? -Math.abs(Math.sin(K.walk.t * 16)) * 7 : K.ph === 'idle' ? Math.sin(time * 3) * 1.2 : 0;
  ctx.save(); ctx.translate(K.x + K.wx + K.rx + jit, GY); ctx.rotate(K.lean * 0.15); ctx.scale(K.kf * K.sx * Z, K.sy * Z);
  ctx.fillStyle = 'rgba(0,0,30,.35)'; ctx.beginPath(); ctx.ellipse(frNow >= 2 ? 14 : 0, 2, frNow >= 2 ? 44 : 30, 6, 0, 0, 7); ctx.fill();
  ctx.translate(0, bob);
  // 잔상: 앞 자세들을 흰 실루엣으로 옅게
  if (val('trail') && (K.ph === 'swing' || (K.ph === 'follow' && K.t < 0.12))) { pose(1, 0.14, true); pose(2, 0.26, true); }
  if (fade < 1) pose(frPrev, 1 - fade);
  pose(frNow, fade < 1 ? fade : 1);
  if (val('smear') && (K.ph === 'swing' || (K.ph === 'follow' && K.t < 0.08))) glow('fx_slash', 70, -78, 150, K.ph === 'swing' ? 0.95 : 0.6, -0.15);
  if ((val('elemreact') || val('cleanse')) && frNow >= 2) glow(K.elem === 'fire' ? 'fx_fire' : 'fx_ice', 120, frNow === 2 ? -88 : -30, 46, 0.55);
  ctx.restore();
}
function drawKnight() {
  const jit = freeze > 0 && val('hitjit') ? (Math.random() - 0.5) * on.hitjit / 1.5 : 0;
  if (ART.kn0 && ART.kn1 && ART.kn2 && ART.kn3) { drawKnightPoses(jit); return; }
  const walking = K.walk && Math.abs(K.kf) === 1, leg = walking ? Math.sin(K.walk.t * 31) * 5 : 0;
  ctx.save(); ctx.translate(K.x + K.wx + K.rx + jit, GY); ctx.rotate(K.lean); ctx.scale(K.kf * K.sx * Z, K.sy * Z);
  ctx.fillStyle = 'rgba(0,0,30,.35)'; ctx.beginPath(); ctx.ellipse(0, 2, 30, 6, 0, 0, 7); ctx.fill();
  const hx = ART.knight ? 32 : 14, hy = ART.knight ? -107 : -46, L = ART.knight ? 96 : 82, tint = val('elemreact') || val('cleanse') ? (K.elem === 'fire' ? '#ffb27d' : '#bdeaff') : '#ffffff';
  if (ART.knight) { const k = 150 / 360; ctx.drawImage(ART.knight, -88.5 * k, -360 * k - Math.abs(leg) * 0.6, 177 * k, 360 * k); }
  else {
  ctx.strokeStyle = '#ff2e74'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-6, -62); ctx.quadraticCurveTo(-26, -60 + Math.sin(time * 6) * 4, -38 - K.lean * 40, -52 + Math.sin(time * 6 + 1) * 6); ctx.stroke();
  ctx.fillStyle = '#c9d2ff'; rr(-17, -64 - Math.abs(leg) * 0.4, 34, 46, 9); ctx.fillStyle = '#e9edff'; rr(-17, -64 - Math.abs(leg) * 0.4, 12, 46, 6);
  ctx.fillStyle = '#5160c8'; ctx.fillRect(-13 + leg, -20, 10, 20); ctx.fillRect(4 - leg, -20, 10, 20);
  ctx.fillStyle = '#e9edff'; circ(0, -80, 17); ctx.fillStyle = '#11163a'; ctx.fillRect(2, -84, 15, 5);
  ctx.fillStyle = '#ff2e74'; ctx.beginPath(); ctx.moveTo(-6, -96); ctx.quadraticCurveTo(-20, -112, -30, -104); ctx.quadraticCurveTo(-18, -100, -10, -92); ctx.fill();
  }
  K.ghosts.forEach((a, i) => { ctx.globalAlpha = 0.12 + 0.35 * i / K.ghosts.length; sword(hx, hy, a, L, '#9fb0ff'); });
  ctx.globalAlpha = 1;
  if (val('smear') && K.ph === 'swing' && ART.fx_slash) { const m = (K.prevA + K.a) / 2; glow('fx_slash', hx + Math.cos(m) * L * 0.62, hy + Math.sin(m) * L * 0.62, L * 1.5, 0.95, m + Math.PI * 0.62); }
  else if (val('smear') && K.ph === 'swing') { ctx.fillStyle = 'rgba(235,240,255,.85)'; ctx.beginPath(); ctx.arc(hx, hy, L, Math.min(K.prevA, K.a) - 0.9, Math.max(K.prevA, K.a)); ctx.arc(hx, hy, L * 0.45, Math.max(K.prevA, K.a), Math.min(K.prevA, K.a) - 0.9, true); ctx.fill(); }
  sword(hx, hy, K.a, L, tint);
  ctx.restore();
}
function sword(x, y, a, L, c) {
  if (ART.sword) { // 그림: 손잡이 (35,29)를 손에 두고 칼끝이 L에 닿게
    const s = L / 208; ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.drawImage(ART.sword, -35 * s, -29 * s, 243 * s, 60 * s);
    if (c !== '#ffffff') { ctx.strokeStyle = c; ctx.globalAlpha *= 0.55; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(L - 6, 0); ctx.stroke(); }
    ctx.restore(); return;
  }
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(10, -4); ctx.lineTo(L - 10, -4); ctx.lineTo(L, 0); ctx.lineTo(L - 10, 4); ctx.lineTo(10, 4); ctx.fill(); ctx.fillStyle = '#ffe14d'; ctx.fillRect(4, -10, 6, 20); ctx.fillStyle = '#7a4a1a'; ctx.fillRect(-8, -3, 12, 6); ctx.restore(); }
// 허수아비 피격·사망 자세(dm0 맞음, dm1 크게 맞음, dm2 부서짐): [기둥 밑 x, 높이, 너비], 서 있는 허수아비와 같은 배율
const DPOSE = [[76.9, 369, 275], [62.6, 389, 279], [213.5, 114, 320]];
function drawDummy() {
  const jit = freeze > 0 && val('hitjit') ? (Math.random() - 0.5) * 2 * on.hitjit : 0;
  const white = D.flash > 0, a = D.dead ? Math.max(0, 1 - (D.dead - 0.8) / 0.6) : 1, C = n => white ? '#ffffff' : n;
  const dp = D.dead ? (D.dead < 0.12 ? 1 : 2) : D.hitT > 0 ? (D.heavy ? 1 : 0) : -1, dim = dp >= 0 && ART['dm' + dp];
  // 자세 그림이 이미 기울어 있으니 회전·찌그러짐은 조금만
  const tl = !dim ? D.tilt : dp === 2 ? 0 : D.tilt * 0.3, ss = v => dim ? 1 + (v - 1) * 0.3 : v;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(DX + D.x + jit, GY + D.ay); ctx.rotate(tl); ctx.scale(ss(D.sx) * Z, ss(D.sy) * Z);
  ctx.fillStyle = 'rgba(0,0,30,.35)'; ctx.beginPath(); ctx.ellipse(0, 2, 28, 6, 0, 0, 7); ctx.fill();
  if (pxOn() && ART.dummy) { const im = dim || ART.dummy; ctx.imageSmoothingEnabled = false; ctx.drawImage(white ? whiteOf(im) : im, -64, -122, 128, 128); ctx.imageSmoothingEnabled = true; } // 도트 32px × 4, 받침 밑이 땅
  else if (dim) { const k = 150 / 380, [ax, h, w] = DPOSE[dp]; ctx.drawImage(white ? whiteOf(dim) : dim, -ax * k, -h * k, w * k, h * k); }
  else if (ART.dummy) { const k = 150 / 380; ctx.drawImage(white ? whiteOf(ART.dummy) : ART.dummy, -104 * k, -150, 218 * k, 150); }
  else {
  ctx.fillStyle = C('#8a5a2b'); ctx.fillRect(-4, -40, 8, 40); ctx.fillRect(-40, -84, 80, 7);
  ctx.fillStyle = C('#f2c14e'); ctx.beginPath(); ctx.ellipse(0, -66, 26, 32, 0, 0, 7); ctx.fill();
  ctx.fillStyle = C('#d9a232'); ctx.fillRect(-26, -72, 52, 5); ctx.fillRect(-24, -52, 48, 5);
  ctx.fillStyle = C('#f6d27a'); circ(0, -112, 19);
  }
  if (D.st && !white && pxOn() && pxLoop(`effects/status_${D.st.el === 'fire' ? 'burn' : 'freeze'}/status_${D.st.el === 'fire' ? 'burn' : 'freeze'}`, 4, 0, -64, 104, 8)) { }   // 도트: 상태이상 반복 이펙트
  else if (D.st && !white && ART.fx_fire) { const f = D.st.el === 'fire', fl = 0.75 + 0.25 * Math.sin(time * 23);
    if (f) { glow('fx_fire', -8, -52, 70 * fl, 0.85); glow('fx_fire', 12, -96, 50 * fl, 0.7); } else { glow('fx_ice', 0, -48, 80, 0.9); glow('fx_ice', -10, -100, 46, 0.6); } }
  else if (D.st && !white) { const f = D.st.el === 'fire'; ctx.fillStyle = f ? 'rgba(255,120,40,.38)' : 'rgba(120,210,255,.42)'; ctx.beginPath(); ctx.ellipse(0, -80, 30, 54, 0, 0, 7); ctx.fill();
    ctx.fillStyle = f ? '#ff8a3d' : '#dff6ff'; for (let i = 0; i < 3; i++) { const u = (time * 1.6 + i / 3) % 1, x = -14 + i * 14; if (f) { ctx.beginPath(); ctx.moveTo(x - 5, -40 - u * 70); ctx.lineTo(x, -54 - u * 70); ctx.lineTo(x + 5, -40 - u * 70); ctx.fill(); } else ctx.fillRect(x - 3, -100 + i * 18, 6, 6); } }
  ctx.strokeStyle = C('#11163a'); ctx.lineWidth = 3; ctx.lineCap = 'round';
  if (!ART.dummy && (D.dead || D.flash > -0.15)) { [[-8, -116], [8, -116]].forEach(([x, y]) => { ctx.beginPath(); ctx.moveTo(x - 4, y - 4); ctx.lineTo(x + 4, y + 4); ctx.moveTo(x + 4, y - 4); ctx.lineTo(x - 4, y + 4); ctx.stroke(); }); }
  else if (!ART.dummy) { ctx.fillStyle = '#11163a'; ctx.fillRect(-10, -118, 4, 6); ctx.fillRect(6, -118, 4, 6); }
  if (D.ctr && D.ctr.ph === 'tele' && Math.floor(time * 16) % 2 === 0) { ctx.fillStyle = '#ff3b5c'; ctx.beginPath(); ctx.moveTo(-44, -94); ctx.lineTo(-38, -82); ctx.lineTo(-50, -82); ctx.fill(); circ(-42, -80, 8); }
  ctx.restore();
  const cx = DX + D.x;
  if (D.groggy > 0 && !D.dead && pxOn() && pxLoop('effects/status_stun/status_stun', 4, cx, 160 + D.ay, 72, 8)) { }
  else if (D.groggy > 0 && !D.dead) { ctx.fillStyle = '#ffe14d'; for (let i = 0; i < 3; i++) { const t = time * 4 + i * 2.1; circ(cx + Math.cos(t) * 28, 168 + D.ay + Math.sin(t) * 6, 4); } }
  if (D.dead) return;
  const bx = cx - 40, by = 156 + D.ay;
  if (!(pxOn() && pxBar(bx - 4, by - 2, 88, D.hp / 60, 'red', D.lag / 60, 1))) {
    ctx.fillStyle = '#11163a'; ctx.fillRect(bx - 2, by - 2, 84, 12);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(bx, by, 80 * D.lag / 60, 8);
    ctx.fillStyle = '#ff2e74'; ctx.fillRect(bx, by, 80 * D.hp / 60, 8); }
  if (val('groggy')) { ctx.fillStyle = '#11163a'; ctx.fillRect(bx - 2, by + 11, 84, 7); ctx.fillStyle = D.groggy > 0 ? '#ffffff' : '#ffe14d'; ctx.fillRect(bx, by + 12, 80 * (D.groggy > 0 ? D.groggy / 1.6 : D.gg / 100), 4); }
  if (val('stackpip')) for (let i = 0; i < 5; i++) { const x = bx + 8 + i * 16, y = by - 12; ctx.fillStyle = '#11163a'; ctx.beginPath(); ctx.moveTo(x, y - 7); ctx.lineTo(x + 7, y); ctx.lineTo(x, y + 7); ctx.lineTo(x - 7, y); ctx.fill(); if (i < pips) { ctx.fillStyle = '#c9a6ff'; ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x + 5, y); ctx.lineTo(x, y + 5); ctx.lineTo(x - 5, y); ctx.fill(); } }
}
// 도트 훈련장 소품: 성벽 횃불(움직임), 땅 위 통·상자·표지판. 사물은 32px를 2배, (x, y)가 밑동
const ARENA_PROPS = [['decor/barrel', 60, GY + 4], ['decor/crate', 112, GY + 6], ['decor/signpost', 760, GY + 4]];
function arenaProps() {
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  [[232, 334], [606, 334]].forEach(([x, y], i) => { const im = pxi(`objects/torch_flame/torch_flame_${1 + Math.floor(time * 7 + i * 2) % 4}`); if (im) ctx.drawImage(im, x - 32, y - 64, 64, 64); });
  ARENA_PROPS.forEach(([n, x, y]) => { const im = pxi('objects/' + n); if (im) ctx.drawImage(im, x - 32, y - 64, 64, 64); });
  ctx.imageSmoothingEnabled = sm;
}
// 상자 빛: 열기 전엔 뚜껑 틈으로 새는 빛, 열 때 번쩍임 → 은은한 빛무리 → 떠오르는 반짝이
function bloom(x, y, rx, ry, a) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(255,214,120,${a})`); g.addColorStop(0.4, `rgba(255,170,60,${a * 0.45})`); g.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, 7); ctx.fill(); ctx.restore();
}
function chestLight(c, open) {
  const seam = -44;
  if (c.ph === 'glow') {
    const k = c.t / 0.45, fl = 0.8 + 0.2 * Math.sin(c.t * 40);
    bloom(0, seam, 44, 7 + 4 * k, 0.9 * k * fl);          // 틈으로 새는 가는 빛
    bloom(0, seam - 6, 60, 30, 0.25 * k);                   // 주변이 은은히 밝아짐
    for (let i = 0; i < 4; i++) { const u = (c.t * 2.2 + i / 4) % 1; glow('fx_spark', -24 + i * 16, seam - 4 - u * 26, 10 * (1 - u), (1 - u) * k, i); }
  }
  if (!open) return;
  const t = c.t;
  if (t < 0.18) glow('fx_spark', 0, seam - 6, 160 * (1 - t / 0.18) + 30, 1 - t / 0.18);   // 여는 순간 번쩍
  bloom(0, seam, 90, 60, 0.7 * Math.max(0, 1 - t / 1.1));                                // 금빛 빛무리가 천천히 식음
  bloom(0, seam - 30, 26, 70, 0.35 * Math.max(0, 1 - t / 0.8));                          // 위로 솟는 빛기둥(부드럽게)
  for (let i = 0; i < 12; i++) {                                                         // 반짝이가 흔들리며 떠오름
    const d = (i * 0.37) % 1, u = (t - d * 0.4) / 1.1; if (u <= 0 || u >= 1) continue;
    const x = Math.sin(i * 2.3) * 30 + Math.sin(t * 5 + i) * 6, y = seam - 6 - u * (60 + (i % 3) * 22);
    glow('fx_spark', x, y, (6 + (i % 4) * 3) * (0.6 + 0.4 * Math.sin(t * 25 + i)), 1 - u, i + t * 3);
  }
}
function drawChest() {
  const c = chest, sh = c.ph === 'shake' ? Math.sin(c.t * 60) * 3 * Math.min(1, c.t * 3) : 0, open = c.ph === 'open';
  const fade = open && c.t > 1.2 ? 1 - (c.t - 1.2) / 0.4 : 1;
  ctx.save(); ctx.globalAlpha = Math.max(0, fade); ctx.translate(c.x + sh, c.y);
  if (ART.it_chest) {
    ctx.save(); ctx.rotate(c.ph === 'shake' ? Math.sin(c.t * 50) * 0.06 : 0);
    const fr = c.ph === 'glow' ? 2 : open ? (c.t < 0.08 ? 3 : 4) : 1;   // 도트: 상자 열기 4프레임(닫힘 → 틈 → 반 → 활짝)
    if (!(pxOn() && sprPx(`icons/chest_opening/chest_opening_${fr}`, 0, -30, 64))) spr(open && c.t > 0.05 ? 'it_chestopen' : 'it_chest', 0, -30, pxOn() ? 64 : 72);
    ctx.restore();
    chestLight(c, open); ctx.restore(); return;
  }
  ctx.fillStyle = '#7a4a1a'; rr(-30, -34, 60, 34, 5); ctx.fillStyle = '#ffe14d'; ctx.fillRect(-30, -20, 60, 5); ctx.fillRect(-4, -26, 8, 12);
  ctx.save(); ctx.translate(-30, -34); if (open) ctx.rotate(-1.9 * ease3(Math.min(1, c.t / 0.15))); else if (c.ph === 'glow') ctx.rotate(-0.12);
  ctx.fillStyle = '#93602a'; rr(0, -16, 60, 16, 6); ctx.restore();
  ctx.restore();
}
// 소리 연출: 음높이 흔들기(±8%), 효과음 세 겹(어택·몸통·꼬리), 진동(navigator.vibrate). 무엇이 났는지 왼쪽 아래 표시판에 보임
function hitSound(crit, killing) {
  const rate = val('sfxpitch') ? rnd(0.92, 1.08) : 1;
  sfxHit(comboN, crit, rate);
  if (val('sfxlayer') && live()) { tone(4200 * rate, 2600 * rate, 0.025, 0.18, 'square'); tone(70, 38, killing ? 0.5 : 0.3, 0.35); hiss(900, killing ? 0.45 : 0.25, 0.12); }
  const vib = crit || killing ? [40, 30, 70] : [22];
  if (val('haptic') && navigator.vibrate) navigator.vibrate(vib);
  sndv = { t: 0, rate, crit: crit || killing, vib };
}
function soundPanel() {
  if (!sndv || !(val('sfxpitch') || val('sfxlayer') || val('haptic'))) return;
  const t = sndv.t, a = Math.max(0, 1 - t / 0.9); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(18, VH - 118);
  ctx.fillStyle = 'rgba(10,12,24,.72)'; rr(0, 0, 214, 100, 8);
  let y = 20;
  if (val('sfxlayer')) {   // 세 겹이 서로 다른 길이로 줄어듦
    [['어택', '#ffe14d', 0.06], ['몸통', '#ff7a59', sndv.crit ? 0.5 : 0.3], ['꼬리', '#7fb8ff', sndv.crit ? 0.45 : 0.25]].forEach(([n, c, d], i) => {
      gtext(n, 12, y + i * 14, 11, '#cfd6ff', 'left'); ctx.fillStyle = c; ctx.fillRect(48, y + i * 14 - 8, 90 * Math.max(0, 1 - t / d), 8);
    });
    y += 44;
  }
  if (val('sfxpitch')) { gtext('음높이 ×' + sndv.rate.toFixed(2), 12, y, 12, '#fff', 'left'); ctx.fillStyle = '#9fe0ff'; ctx.fillRect(110 + (sndv.rate - 1) * 600, y - 10, 3, 12); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(62, y - 4, 96, 1); y += 18; }
  if (val('haptic')) {   // 패드 그림이 떨리고, 진동 패턴(ms)을 막대로
    const j = t < sndv.vib.reduce((s, v) => s + v, 0) / 1000 ? (Math.random() - 0.5) * 6 : 0;
    ctx.fillStyle = '#e8ecff'; rr(150 + j, 22, 50, 26, 10); ctx.fillStyle = '#1a1f3a'; circ(163 + j, 35, 4); circ(187 + j, 35, 4);
    gtext('진동 ' + sndv.vib.join('·') + 'ms', 150, 66, 10, '#cfd6ff', 'left');
  }
  ctx.restore();
}
// 소리만 바꾸는 연출은 귀로만 알 수 있어서, 켜져 있으면 오른쪽 아래에 지금 나는 소리를 눈으로 보여 줌(맞는 순간 반짝)
const AUDIO_IDS = [['bgm', '배경음악'], ['dynmusic', '음악 강도'], ['duck', '덕킹'], ['sfxhit', '타격음'], ['sfxbass', '저음 쿵'], ['combopitch', '연타 음높이'], ['reverb', '잔향']];
function audioPanel() {
  const rows = AUDIO_IDS.filter(([id]) => val(id)); if (!rows.length) return;
  const hit = sndv ? Math.max(0, 1 - sndv.t / 0.35) : 0, lv = comboT > 0 ? Math.min(1, comboN / 8) : 0;
  ctx.save(); ctx.translate(VW - 214, VH - 22 - rows.length * 16);
  ctx.fillStyle = 'rgba(10,12,24,.72)'; rr(0, -14, 200, rows.length * 16 + 12, 8);
  rows.forEach(([id, name], i) => {
    const y = i * 16; let w = 0, txt = '';
    if (id === 'bgm') { w = on.bgm / 100 * (val('duck') ? 1 - 0.7 * hit : 1); txt = 'dungeon ' + on.bgm + '%'; }
    else if (id === 'dynmusic') { w = lv; txt = '층 ' + (1 + Math.round(lv * 2)); }
    else if (id === 'duck') { w = 1 - 0.7 * hit; txt = hit > 0 ? '−70%' : ''; }
    else if (id === 'sfxhit') { w = hit * on.sfxhit / 100; txt = on.sfxhit + '%'; }
    else if (id === 'sfxbass') { w = hit * on.sfxbass / 100; txt = on.sfxbass + '%'; }
    else if (id === 'combopitch') { const st = Math.min(12, comboN); w = st / 12; txt = '+' + st + '반음'; }
    else { w = sndv ? Math.max(0, 1 - sndv.t / 1.2) : 0; txt = '꼬리 1.2초'; }
    gtext(name, 10, y, 11, '#cfd6ff', 'left'); ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(80, y - 8, 70, 7);
    ctx.fillStyle = '#9fe0ff'; ctx.fillRect(80, y - 8, 70 * Math.max(0, Math.min(1, w)), 7); gtext(txt, 192, y, 10, '#fff', 'right');
  });
  ctx.restore();
}
function hud() {
  soundPanel(); audioPanel();
  coin(750, 40, 1.4); if (!(pxOn() && pxNum(gold, 732, 52, 28 * (1 + goldP * 0.4), 'right'))) gtext(gold, 732, 50, 28 * (1 + goldP * 0.4), '#fff', 'right');
  if (val('combo') && comboT > 0 && comboN > 1) {
    ctx.save(); ctx.translate(30 + (Math.random() - 0.5) * 6 * comboP, 64); ctx.scale(1 + comboP * 0.5, 1 + comboP * 0.5); ctx.globalAlpha = Math.min(1, comboT * 2);
    if (pxOn() && pxNum(comboN, 0, 4, 44, 'left', '#f2c14e')) gtext('연타', pxNumW(comboN, 44) + 6, 0, 20, '#fff', 'left');
    else { gtext(comboN, 0, 0, 44, '#ffe14d', 'left'); ctx.font = "44px 'Black Han Sans',sans-serif"; gtext('연타', ctx.measureText(comboN).width + 8, 0, 20, '#fff', 'left'); }
    ctx.restore();
  }
  if (kill > 0 && val('killcam')) { ctx.fillStyle = '#11163a'; ctx.fillRect(0, 0, VW, 34 * Math.min(1, kill * 4)); ctx.fillRect(0, VH - 34 * Math.min(1, kill * 4), VW, 40); }
}

STAGES.arena = { step, draw, tap: () => attack(true), phase: () => freeze > 0 ? 'stop' : K.ph === 'idle' ? '' : K.ph };
})();
