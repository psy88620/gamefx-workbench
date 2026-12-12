/* 무리 전투: 위에서 보는 서바이버. 적 AI·위기 연출·조작 보정 추천 연출이 여기서 보임 */
(() => {
const WW = 1600, WH = 900;
const pl = { x: 800, y: 450, hp: 100, inv: 0, fl: 0, dash: null, cd: 0, ghosts: [], shotT: 0, vx: 0, vy: 0, atk: 0, atkL: false, shotN: 0 };
let bodies = [], poofs = [], en = [], shots = [], eb = [], warns = [], gems = [], parts = [], nums = [], arcs = [], words = [];
let lowDemo = 3, time = 0, trauma = 0, spawnAcc = 0, xp = 0, lvl = 1, xpShow = 0, lvlFlash = 0, grazeN = 0, checks = 0, beatT = 0;
const dir = { t: 0, ph: 'build', hist: [] };
const PFX = pxFxList();   // 도트: 사망 연기·발먼지·명중·보스 연출
// 보스: 24초마다 드래곤 → 리치 → 킹 슬라임 차례로 나옴. 드래곤·리치는 부채꼴로 쏘고 킹 슬라임은 뛰어 내려찍음
const BOSSES = ['dragon', 'lich', 'slime_king'], BOSS_KO = { dragon: '드래곤', lich: '리치', slime_king: '킹 슬라임' }, BOSS_HP = 160, BOSS_EVERY = 24;
let boss = null, bossT = 0, bossN = 0, dustN = 0;
const WARN = 0.7, SLAM_R = 110, CONE_L = 260;   // 예고 시간(초), 내려찍기 반경, 부채꼴 장판 길이
const NEED = () => 8 + lvl * 3;
const cam = { x: 400, y: 225 };
let groundPat = null;
const say = (s, x, y, c) => words.push({ s, x, y, c, t: 0 });
const burst = (x, y, n, c, sp) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.3), v = rnd(0.3, 1) * (sp || 260); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: rnd(0.25, 0.5), c }); } };

function rate() {
  if (!val('director')) return 1.4;
  const d = dir;
  if (d.ph === 'build') return 0.6 + 2.4 * Math.min(1, d.t / 8);
  return d.ph === 'peak' ? 3.6 : 0.3;
}
function stepDirector(dt) {
  const d = dir; d.t += dt;
  if (d.ph === 'build' && d.t > 8) { d.ph = 'peak'; d.t = 0; }
  else if (d.ph === 'peak' && d.t > 4) { d.ph = 'relax'; d.t = 0; }
  else if (d.ph === 'relax' && d.t > 6) { d.ph = 'build'; d.t = 0; }
}
function spawn() {
  const a = rnd(0, 6.3), r = rnd(380, 520), x = Math.max(30, Math.min(WW - 30, pl.x + Math.cos(a) * r)), y = Math.max(30, Math.min(WH - 30, pl.y + Math.sin(a) * r));
  const kind = Math.random() < 0.22 ? 'shooter' : 'melee';
  if (val('spawnwarn')) warns.push({ x, y, t: 0, kind }); else add(x, y, kind);
}
// 도트 캐릭터: 적 모습 → game-assets 캐릭터 이름(4방향 걷기·전투 그림을 씀)
const WHO = { en_brute: 'orc', en_mage: 'imp', en_skel: 'skeleton', en_slime: 'slime' };
const face = (vx, vy, prev) => Math.hypot(vx, vy) < 8 ? prev : Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? 'left' : 'right') : (vy < 0 ? 'up' : 'down');
const add = (x, y, kind) => { en.push({ x, y, kind, dir: 'down', atk: 0, look: kind === 'shooter' ? 'en_mage' : ['en_brute', 'en_skel', 'en_slime'][Math.floor(Math.random() * 3)], hp: kind === 'shooter' ? 20 : 30, fl: 0, cd: rnd(1, 2.2), vx: 0, vy: 0, num: null }); burst(x, y, 6, kind === 'shooter' ? '#b48cff' : '#ff6b7d', 120); };

function spawnBoss() {
  const who = BOSSES[bossN++ % BOSSES.length], a = rnd(0, 6.3);
  const x = Math.max(80, Math.min(WW - 80, pl.x + Math.cos(a) * 260)), y = Math.max(90, Math.min(WH - 40, pl.y + Math.sin(a) * 190));
  boss = { who, x, y, vx: 0, vy: 0, hp: BOSS_HP, dir: 'down', atk: 0, cd: 2, warn: 0, aim: 0, fl: 0, hit: 0, dead: 0, slam: 0, t: 0, aimL: false };
  trauma = 1; say(BOSS_KO[who] + ' 등장!', x, y - 90, '#ff6b7d'); PFX.add('effects/summon_portal/summon_portal', 4, x, y - 30, 144, 8);
  snd('portal', 0.4); if (!snd('boss_roar', 0.8)) { tone(95, 38, 1.1, 0.7, 'sawtooth'); tone(140, 60, 0.8, 0.4, 'square'); }   // 포효
}
function stepBoss(dt) {
  if (!boss) { if ((bossT += dt) > BOSS_EVERY) { bossT = 0; spawnBoss(); } return; }
  const b = boss; b.t += dt; b.fl -= dt; b.hit -= dt; b.atk -= dt;
  if (b.dead) { if ((b.dead += dt) > 0.9) boss = null; return; }
  const dx = pl.x - b.x, dy = pl.y - b.y, d = Math.hypot(dx, dy) || 1, melee = b.who === 'slime_king', sp = melee ? 150 : 140;
  const go = b.atk > 0 ? 0 : melee ? 1 : d > 260 ? 1 : d < 200 ? -0.6 : 0;   // 쏘는 보스는 200~260 거리를 지킴
  b.vx += (dx / d * sp * go - b.vx) * Math.min(1, 4 * dt); b.vy += (dy / d * sp * go - b.vy) * Math.min(1, 4 * dt);
  b.x += b.vx * dt; b.y += b.vy * dt; b.dir = face(b.vx, b.vy, b.dir);
  // 공격 예고(telegraph): WARN초 동안 바닥 장판이 차오르고 머리 위 느낌표, 끝나는 순간 공격. 끄면 바로 공격
  if (b.warn > 0 && (b.warn -= dt) <= 0) bossAttack(b);
  if ((b.cd -= dt) <= 0 && d < 460 && !(b.warn > 0)) {
    b.cd = 2.4; b.aim = Math.atan2(dy, dx); b.aimL = dx < 0;
    if (val('telegraph')) { b.warn = WARN; b.atk = WARN + 0.5; snd('door_locked', 0.25, 1.6); } else bossAttack(b);
  }
  if (b.slam > 0 && (b.slam -= dt) <= 0) {
    trauma = Math.min(1, trauma + 0.5); snd('explosion', 0.7, 0.8) || tone(80, 30, 0.3, 0.8);
    PFX.add('effects/shockwave/shockwave', 4, b.x, b.y, 176, 12); PFX.add('effects/landing_dust/landing_dust', 4, b.x, b.y, 128, 12);
    if (Math.hypot(pl.x - b.x, pl.y - b.y) < SLAM_R) hurt(14, b.x, b.y);
  }
  if (d < 40) hurt(12, b.x, b.y);
}
function bossAttack(b) {
  b.atk = 0.5; b.warn = 0;
  if (b.who === 'slime_king') { b.slam = 0.3; return; }
  snd(b.who === 'dragon' ? 'fireball' : 'magic_cast', 0.45, b.who === 'dragon' ? 1 : 0.7);
  for (let i = -1; i <= 1; i++) { const a = b.aim + i * 0.22; eb.push({ x: b.x, y: b.y - 30, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, t: 0, gz: false, k: b.who === 'dragon' ? 'dragon_fireball' : 'curse_orb' }); }
}
// 치명타(crit 확률): 피해 2배, 숫자는 금색 글꼴 + CRIT 글자 그림
const roll = () => { const c = val('crit') && Math.random() < on.crit / 100, d = Math.round(rnd(9, 14)) * (c ? 2 : 1); if (c) snd('crit', 0.3); return [d, c]; };
function hitBoss(s) {
  const b = boss, [dmg, crit] = roll(); b.hp -= dmg; b.fl = val('flash') ? on.flash / 1000 : 0; b.hit = 0.16;
  if (val('dmgnum')) nums.push({ x: b.x, y: b.y - 86, n: dmg, t: 0, crit });
  PFX.add('effects/magic_missile_hit/magic_missile_hit', 4, s.x, s.y, 48, 16); snd('magic_hit', 0.3);
  if (b.hp > 0) return;
  b.dead = 0.0001; trauma = 1; say(BOSS_KO[b.who] + ' 격파!', b.x, b.y - 90, '#ffe14d'); snd('explosion', 0.7) || tone(660, 1320, 0.4, 0.15, 'triangle');
  PFX.add('effects/explosion_8f/explosion_8f', 8, b.x, b.y - 30, 192, 14);
  for (let i = 0; i < 12; i++) gems.push({ x: b.x, y: b.y, vx: rnd(-200, 200), vy: rnd(-200, 200), t: 0 });
}
// 보스 도트: 쓰러짐 → 공격 → 피격 → 4방향 걷기. 전투 그림은 오른쪽을 봄
function bossPx(b) {
  const w = b.who, C = `bosses/${w}_combat/${w}_`;
  if (b.dead) return [C + `death_${1 + Math.min(3, Math.floor(b.dead / 0.12))}`, b.aimL];
  if (b.atk > 0) return [C + `attack_${1 + Math.min(3, Math.floor((0.5 - b.atk) / 0.125))}`, b.aimL];
  if (b.hit > 0) return [C + `hurt_${b.hit > 0.08 ? 1 : 2}`, b.vx > 0];
  return [`bosses/${w}_walk4/${w}_${b.dir}_${1 + Math.floor(b.t * 6) % 4}`, false];
}

function hurt(dmg, fromX, fromY) {
  if (pl.inv > 0) { if (pl.dash && !pl.dash.miss) { pl.dash.miss = true; words.push({ img: 'ui/words/miss', s: 'MISS', x: pl.x, y: pl.y - 40, c: '#fff', t: 0 }); } return; }   // 구르기 무적 중에 맞으면 MISS 글자 그림
  pl.hp -= dmg; pl.inv = 0.6; pl.fl = 0.12; trauma = Math.min(1, trauma + 0.35);
  if (val('hitdir')) arcs.push({ a: Math.atan2(fromY - pl.y, fromX - pl.x), t: 0 });
  snd('hit_heavy', 0.4, 1.2) || tone(180, 70, 0.15, 0.4, 'square');
  if (pl.hp <= 0) { pl.hp = 100; burst(pl.x, pl.y, 30, '#ffffff', 500); en = en.filter(e => Math.hypot(e.x - pl.x, e.y - pl.y) > 260); say('다시 시작', pl.x, pl.y - 40, '#fff'); }
}
function kill(e) {
  e.dead = true; snd(`kenney/impactPunch_heavy_00${Math.floor(Math.random() * 5)}`, 0.2); poofs.push({ x: e.x, y: e.y, t: 0 }); PFX.add('effects/death_poof/death_poof', 4, e.x, e.y - 12, 56, 12); if (ART[e.look + '_dead'] || pxOn()) bodies.push({ x: e.x, y: e.y, look: e.look, flip: e.vx < 0, t: 0 }); burst(e.x, e.y, 12, e.kind === 'shooter' ? '#b48cff' : '#ff6b7d', 300);
  gems.push({ x: e.x, y: e.y, vx: rnd(-60, 60), vy: rnd(-60, 60), t: 0 }); trauma = Math.min(1, trauma + 0.06);
}

function step(dt) {
  time += dt; trauma = Math.max(0, trauma - 1.6 * dt); PFX.step(dt); stepBoss(dt);
  stepDirector(dt);
  dir.hist.push(rate()); if (dir.hist.length > 150) dir.hist.shift();
  music(dt, Math.min(1, en.length / 40)); bgm(boss && !boss.dead ? 'boss' : 'dungeon');
  // 플레이어: 정해진 길을 따라 움직이고, 회피 대시를 더함
  const tx = 800 + 560 * Math.sin(time * 0.21), ty = 450 + 300 * Math.sin(time * 0.33);
  pl.vx = (tx - pl.x) * 1.6; pl.vy = (ty - pl.y) * 1.6;
  if (pl.dash) { pl.dash.t += dt; pl.vx += pl.dash.vx; pl.vy += pl.dash.vy; if (pl.ghosts.length < 5 || pl.dash.t % 0.04 < dt) pl.ghosts.push({ x: pl.x, y: pl.y, t: 0 }); if (pl.dash.t > 0.22) { pl.dash = null; burst(pl.x, pl.y + 10, 8, '#c8d2ff', 120); PFX.add('effects/landing_dust/landing_dust', 4, pl.x, pl.y + 4, 56, 14); } }
  pl.x += pl.vx * dt; pl.y += pl.vy * dt; walkD += Math.hypot(pl.vx, pl.vy) * dt; pl.inv -= dt; pl.fl -= dt; pl.cd -= dt; pl.atk -= dt;
  pl.ghosts = pl.ghosts.filter(g => (g.t += dt) < 0.25);
  if (Math.floor(walkD / 44) !== dustN) { dustN = Math.floor(walkD / 44); if (Math.hypot(pl.vx, pl.vy) > 60) PFX.add('effects/footstep_dust/footstep_dust', 4, pl.x, pl.y + 6, 32, 12); }
  pl.hp = Math.min(100, pl.hp + 2.5 * dt);
  // 적 생성
  spawnAcc += rate() * dt; while (spawnAcc > 1) { spawnAcc--; if (en.length < 90) spawn(); }
  warns = warns.filter(w => { w.t += dt; if (w.t >= 0.75) { add(w.x, w.y, w.kind); return false; } return true; });
  // 적 이동·사격
  let near = null, nd = 1e9;
  en.forEach(e => {
    const dx = pl.x - e.x, dy = pl.y - e.y, d = Math.hypot(dx, dy) || 1;
    const want = e.kind === 'shooter' ? (d > 240 ? 1 : d < 180 ? -1 : 0) : 1, sp = e.kind === 'shooter' ? 60 : 78;
    e.vx += (dx / d * sp * want - e.vx) * Math.min(1, 6 * dt); e.vy += (dy / d * sp * want - e.vy) * Math.min(1, 6 * dt);
    e.fl -= dt; e.hit = (e.hit || 0) - dt; e.atk -= dt; e.dir = face(e.vx, e.vy, e.dir);
    if (e.kind === 'shooter' && (e.cd -= dt) <= 0) { e.cd = 2.4; e.atk = 0.4; e.aimL = dx < 0; eb.push({ x: e.x, y: e.y, vx: dx / d * 150, vy: dy / d * 150, t: 0, gz: false }); snd('arrow_shoot', 0.2); }
    if (e.kind !== 'shooter' && d < 52 && e.atk <= -0.5) { e.atk = 0.4; e.aimL = dx < 0; }   // 가까우면 휘두르기(0.4초) 후 0.5초 쉼
    if (d < 24) hurt(9, e.x, e.y);
    if (d < nd) { nd = d; near = e; }
  });
  if (boss && !boss.dead) { const d = Math.hypot(boss.x - pl.x, boss.y - 28 - pl.y); if (d < 420 && d < nd + 120) { nd = d; near = { x: boss.x, y: boss.y - 28, vx: boss.vx, vy: boss.vy }; } }   // 보스가 가까우면 보스부터
  // 서로 밀어내기: 공간 해시면 이웃 칸만, 아니면 모든 쌍
  checks = 0;
  const push = (a, b) => { checks++; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d > 0 && d < 24) { const k = (24 - d) / d * 0.5; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; } };
  if (val('spatialhash')) {
    const grid = new Map(), C = 48, key = (i, j) => i * 1000 + j;
    en.forEach(e => { const k = key(Math.floor(e.x / C), Math.floor(e.y / C)); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(e); });
    en.forEach(e => { const i = Math.floor(e.x / C), j = Math.floor(e.y / C); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) (grid.get(key(i + a, j + b)) || []).forEach(o => { if (o !== e && o.x + o.y * 1e-6 > e.x + e.y * 1e-6) push(e, o); }); });
  } else for (let i = 0; i < en.length; i++) for (let j = i + 1; j < en.length; j++) push(en[i], en[j]);
  en.forEach(e => { e.x += e.vx * dt; e.y += e.vy * dt; });
  // 회피
  if (val('dodge') && near && nd < 70 && pl.cd <= 0 && !pl.dash) { const a = Math.atan2(pl.y - near.y, pl.x - near.x); pl.dash = { t: 0, vx: Math.cos(a) * 720, vy: Math.sin(a) * 720 }; pl.inv = 0.3; pl.cd = 1.2; hiss(1200, 0.12, 0.15); }
  // 사격(조준 보정 차이)
  if ((pl.shotT -= dt) <= 0 && near && nd < 380) {
    pl.shotT = 0.28; let a = Math.atan2(near.y - pl.y, near.x - pl.x);
    if (pl.shotN++ % 2 === 0) { pl.atk = 0.24; pl.atkL = near.x < pl.x; }   // 두 발에 한 번 칼을 휘두르는 자세(도트)
    if (val('aimassist')) { const tt = nd / 640; a = Math.atan2(near.y + near.vy * tt - pl.y, near.x + near.vx * tt - pl.x); } else a += rnd(-0.38, 0.38);
    shots.push({ x: pl.x, y: pl.y, vx: Math.cos(a) * 640, vy: Math.sin(a) * 640, t: 0 }); snd('magic_cast', 0.08, 1.6) || tone(900, 500, 0.05, 0.05, 'square');
  }
  shots = shots.filter(s => {
    s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt;
    if (boss && !boss.dead && Math.hypot(boss.x - s.x, boss.y - 28 - s.y) < 38) { hitBoss(s); return false; }
    const e = en.find(e => !e.dead && Math.hypot(e.x - s.x, e.y - s.y) < 15);
    if (e) {
      const [dmg, crit] = roll(); e.hp -= dmg; e.fl = val('flash') ? on.flash / 1000 : 0; e.hit = 0.16; e.x += s.vx * 0.012; e.y += s.vy * 0.012;
      if (val('dmgnum')) { if (val('dmgmerge') && e.num && e.num.t < 0.45) { e.num.n += dmg; e.num.t = 0; e.num.crit = e.num.crit || crit; } else { e.num = { x: e.x, y: e.y - 16, n: dmg, t: 0, crit }; nums.push(e.num); } }
      burst(s.x, s.y, 3, '#fff6c2', 200); PFX.add('effects/magic_missile_hit/magic_missile_hit', 4, s.x, s.y, 40, 16); snd('magic_hit', 0.12, 1.3); if (e.hp <= 0) kill(e); return false;
    }
    return s.t < 0.8;
  });
  en = en.filter(e => !e.dead);
  eb = eb.filter(b => {
    b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; const d = Math.hypot(b.x - pl.x, b.y - pl.y);
    if (d < (b.k ? 16 : 10) && pl.inv <= 0) { hurt(b.k ? 10 : 6, b.x, b.y); if (b.k) PFX.add(`effects/${b.k}_hit/${b.k}_hit`, 4, b.x, b.y, 64, 12); else snd('arrow_hit', 0.4); return false; }
    if (d < 30 && !b.gz && val('graze')) { b.gz = true; grazeN++; burst(pl.x, pl.y, 6, '#9fe0ff', 220); say('스침', pl.x + 24, pl.y - 30, '#9fe0ff'); tone(2200, 2600, 0.06, 0.06, 'triangle'); }
    return b.t < 4;
  });
  // 경험치 보석
  const mr = val('magnet') ? on.magnet * 0.5 : 40;
  gems = gems.filter(g => {
    g.t += dt; const dx = pl.x - g.x, dy = pl.y - g.y, d = Math.hypot(dx, dy);
    if (d < mr && g.t > 0.3) { g.vx += dx / d * 1800 * dt; g.vy += dy / d * 1800 * dt; } else { g.vx *= 0.9; g.vy *= 0.9; }
    g.x += g.vx * dt; g.y += g.vy * dt;
    if (d < 16) { xp++; tone(1500 + (xp % 5) * 120, 1500 + (xp % 5) * 120, 0.05, 0.05, 'square'); return false; }
    return g.t < 12;
  });
  if (xp >= NEED()) {
    if (val('xpbar')) { if (xpShow >= 0.999) { xp -= NEED(); lvl++; xpShow = 0; lvlFlash = 0.6; say('레벨 ' + lvl, pl.x, pl.y - 50, '#ffe14d'); snd('level_up', 0.35) || tone(660, 1320, 0.3, 0.12, 'triangle'); } }
    else { xp -= NEED(); lvl++; }
  }
  const target = Math.min(1, xp / NEED());
  xpShow = val('xpbar') ? xpShow + (target - xpShow) * Math.min(1, 7 * dt) : target;
  if (val('xpbar') && xp >= NEED()) xpShow = Math.min(1, xpShow + 2 * dt);
  lvlFlash -= dt;
  // 저체력 심장 박동
  if (val('lowhp') && pl.hp >= 25 && (lowDemo -= dt) <= 0) { lowDemo = 10; pl.hp = 20; say('체력 위기 시연', pl.x, pl.y - 44, '#ff6b6b'); }   // 체력이 잘 안 깎여서, 켜 두면 10초마다 체력 20으로 떨어뜨려 경고를 보여 줌
  if (val('lowhp') && pl.hp < 25 && (beatT -= dt) <= 0) { beatT = 0.75; tone(62, 40, 0.12, 0.6); setTimeout(() => tone(58, 38, 0.1, 0.45), 160); }
  parts = parts.filter(p => (p.t += dt) < p.life); parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.9; p.vy *= 0.9; });
  nums = nums.filter(n => (n.t += dt) < 0.8); nums.forEach(n => n.y -= 30 * dt);
  arcs = arcs.filter(a => (a.t += dt) < 0.8);
  poofs = poofs.filter(p => (p.t += dt) < 0.4); bodies = bodies.filter(b => (b.t += dt) < 1.6).slice(-40);
  words = words.filter(w => (w.t += dt) < 0.9);
  cam.x = Math.max(0, Math.min(WW - VW, pl.x - VW / 2)); cam.y = Math.max(0, Math.min(WH - VH, pl.y - VH / 2));
}

// 도트: 걷기 4프레임(움직이는 거리에 맞춰 넘김), 대시 중에는 크게 내딛는 프레임, 거의 서 있으면 서 있는 그림
let walkD = 0;
function knightFrame() {
  const v = Math.hypot(pl.vx, pl.vy);
  if (pl.dash) return 'pk2';
  return v < 25 ? 'knight' : 'pk' + (Math.floor(walkD / 14) % 4);
}
// 도트: 4방향 걷기(움직인 거리로 프레임 넘김), 맞으면 피격 자세, 거의 서 있으면 대기 숨쉬기. [경로, 좌우 뒤집기]
let plDir = 'down';
function knightPx() {
  plDir = face(pl.vx, pl.vy, plDir); const side = plDir === 'left' || plDir === 'right', L = plDir === 'left';
  if (pl.fl > 0 && side) return [`characters/knight_combat/knight_hurt_${pl.fl > 0.06 ? 1 : 2}`, L];
  if (pl.atk > 0 && !pl.dash) return [`characters/knight_combat/knight_attack_${2 + Math.min(2, Math.floor((0.24 - pl.atk) / 0.08))}`, pl.atkL];
  if (Math.hypot(pl.vx, pl.vy) < 25 && !pl.dash) return side ? [`characters/knight_combat/knight_idle_${1 + Math.floor(time * 5) % 4}`, L] : [`characters/knight_walk4/knight_${plDir}_1`, false];
  return [`characters/knight_walk4/knight_${plDir}_${1 + (pl.dash ? 1 : Math.floor(walkD / 14) % 4)}`, false];
}
// 적: 공격 중이면 공격, 맞으면 피격, 아니면 4방향 걷기
function enemyPx(e) {
  const who = WHO[e.look];
  if (e.atk > 0) return [`characters/${who}_combat/${who}_attack_${1 + Math.min(3, Math.floor((0.4 - e.atk) / 0.1))}`, e.aimL];
  if (e.hit > 0) return [`characters/${who}_combat/${who}_hurt_${e.hit > 0.08 ? 1 : 2}`, e.vx > 0];   // 맞으면 밀려나는 쪽 반대(쏜 쪽)를 봄
  return [`characters/${who}_walk4/${who}_${e.dir}_${1 + Math.floor(time * 7 + e.x * 0.013) % 4}`, false];
}
// 도트 바닥: 풀밭에 흙 자리(풀·흙 오토타일 16px를 2배), 장식 사물, 모닥불. 다 불러오면 한 번 그려 둠
const GC = 32, GW = Math.ceil(WW / GC), GH = Math.ceil(WH / GC);
const DIRT = [[5, 4, 6, 3], [30, 5, 7, 4], [13, 17, 9, 4], [38, 18, 5, 6], [21, 8, 4, 3], [2, 22, 5, 4], [45, 3, 3, 3]];   // [x, y, 너비, 높이] 칸
const isDirt = (x, y) => DIRT.some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h);
function grassTile(x, y) {
  if (isDirt(x, y)) return 'dirt';
  const D = (i, j) => isDirt(x + i, y + j), n = D(0, -1), s = D(0, 1), w = D(-1, 0), e = D(1, 0);
  const k = n && w ? 'nw' : n && e ? 'ne' : s && w ? 'sw' : s && e ? 'se' : n ? 'n' : s ? 's' : w ? 'w' : e ? 'e'
    : D(1, -1) ? 'in_ne' : D(-1, -1) ? 'in_nw' : D(1, 1) ? 'in_se' : D(-1, 1) ? 'in_sw' : 'c';
  return 'grass_' + k;
}
const DECOR = [['oak_tree', 90, 140], ['pine_tree', 1500, 120], ['pine_tree', 1540, 780], ['oak_tree', 60, 840], ['bush', 420, 300], ['flower_bush', 1180, 420],
  ['rocks', 700, 720], ['boulder', 1010, 250], ['stump', 300, 610], ['bush', 1300, 690], ['flower_bush', 560, 120], ['rocks', 1450, 470], ['stump', 880, 520]];
const FIRES = [[640, 380], [1100, 800]];
let groundCv = null;
function pxGround() {
  if (!groundCv) {
    const rels = [...new Set([...Array(GW * GH).keys()].map(i => grassTile(i % GW, Math.floor(i / GW))))].map(t => 'tiles/grass/' + t).concat(DECOR.map(d => 'objects/decor/' + d[0]));
    if (rels.every(r => pxi(r))) {
      groundCv = document.createElement('canvas'); groundCv.width = WW; groundCv.height = WH; const g = groundCv.getContext('2d'); g.imageSmoothingEnabled = false;
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) g.drawImage(pxi('tiles/grass/' + grassTile(x, y)), x * GC, y * GC, GC, GC);
      DECOR.forEach(([n, x, y]) => g.drawImage(pxi('objects/decor/' + n), x - 32, y - 64, 64, 64));   // 사물은 2배, (x, y)가 밑동
      g.fillStyle = 'rgba(16,12,40,.46)'; g.fillRect(0, 0, WW, WH);   // 밤 느낌으로 살짝 어둡게: 적·탄이 잘 보이게
    } else { ctx.fillStyle = '#' + PX_PAL[16]; ctx.fillRect(0, 0, WW, WH); return; }
  }
  ctx.drawImage(groundCv, 0, 0);
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  FIRES.forEach(([x, y], i) => { const im = pxi(`objects/campfire/campfire_${1 + Math.floor(time * 8 + i) % 4}`); if (im) ctx.drawImage(im, x - 32, y - 64, 64, 64); });
  ctx.imageSmoothingEnabled = sm;
}
function draw() {
  base(); const ck = calmK(), amt = trauma * trauma * ck, low = val('lowhp') && pl.hp < 25;
  ctx.fillStyle = '#0e1340'; ctx.fillRect(0, 0, VW, VH);
  ctx.save(); ctx.translate(-cam.x + noise(time, 1) * 14 * amt, -cam.y + noise(time, 5) * 14 * amt);
  if (ART.ground) {   /* 바닥은 한 번만 캔버스에 구워 두고 매 프레임 그대로 붙임(무늬 채우기를 매번 하면 화면 효과가 캔버스를 복사할 때마다 다시 그려져 느림) */
    if (!groundPat) { groundPat = document.createElement('canvas'); groundPat.width = WW; groundPat.height = WH; const g = groundPat.getContext('2d'); g.scale(0.5, 0.5); g.fillStyle = g.createPattern(ART.ground, 'repeat'); g.fillRect(0, 0, WW * 2, WH * 2); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = 'rgba(8,12,40,.5)'; g.fillRect(0, 0, WW, WH); }
    ctx.drawImage(groundPat, 0, 0);
  }
  else if (pxOn()) pxGround();
  else { ctx.fillStyle = '#18205c'; ctx.fillRect(0, 0, WW, WH); ctx.fillStyle = '#1d2668'; for (let x = 0; x < WW; x += 64) for (let y = 0; y < WH; y += 64) if ((x + y) / 64 % 2 === 0) ctx.fillRect(x, y, 64, 64); }
  if (val('spatialhash')) { const C = 48, seen = new Set(); ctx.fillStyle = 'rgba(107,130,255,.16)'; en.forEach(e => { const k = Math.floor(e.x / C) + ',' + Math.floor(e.y / C); if (!seen.has(k)) { seen.add(k); ctx.fillRect(Math.floor(e.x / C) * C, Math.floor(e.y / C) * C, C - 1, C - 1); } }); }
  warns.forEach(w => { const u = w.t / 0.75; glow('fx_ring', w.x, w.y, 70 - 26 * u, 0.25 + 0.5 * u); ctx.strokeStyle = `rgba(255,59,92,${0.4 + 0.6 * u})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(w.x, w.y, 20, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(255,59,92,.25)'; circ(w.x, w.y, 20 * u); });
  gems.forEach(g => { if (spr('it_xp', g.x, g.y + Math.sin(time * 6 + g.x) * 2, pxOn() ? 16 : 15)) return; ctx.fillStyle = '#5dffa8'; ctx.beginPath(); ctx.moveTo(g.x, g.y - 6); ctx.lineTo(g.x + 5, g.y); ctx.lineTo(g.x, g.y + 6); ctx.lineTo(g.x - 5, g.y); ctx.fill(); });
  // 쓰러진 몸: 1초 머물다 0.6초 동안 사라짐
  bodies.forEach(b => { ctx.save(); ctx.globalAlpha = Math.min(1, (1.6 - b.t) / 0.6);
    if (pxOn()) { const who = WHO[b.look]; sprPx(`characters/${who}_combat/${who}_death_${1 + Math.min(3, Math.floor(b.t / 0.09))}`, b.x, b.y - 14, 48, b.flip); ctx.restore(); return; }   // 쓰러지는 4프레임 후 마지막에서 멈춤
    ctx.translate(b.x, b.y); if (b.flip) ctx.scale(-1, 1); spr(b.look + '_dead', 0, -2, b.look === 'en_slime' ? 40 : 50); ctx.restore(); });
  en.forEach(e => { const s = e.kind === 'shooter'; if (!(pxOn() && sprPx('objects/decals/shadow_medium', e.x, e.y - 5, 48))) { ctx.fillStyle = 'rgba(0,0,20,.35)'; ctx.beginPath(); ctx.ellipse(e.x, e.y + 10, 12, 4, 0, 0, 7); ctx.fill(); }
    if (pxOn()) { const [rel, fl] = enemyPx(e); if (sprPx(rel, e.x, e.y - 14, 48, fl, e.fl > 0)) return; }
    if (ART[e.look]) { ctx.save(); ctx.translate(e.x, e.y); if (e.vx < 0) ctx.scale(-1, 1); const b = 1 + 0.06 * Math.sin(time * 12 + e.x); ctx.scale(1 / b, b); if (pxOn()) spr(e.look, 0, -14, 48, 0, e.fl > 0); else spr(e.hit > 0 && ART[e.look + '_hit'] ? e.look + '_hit' : e.look, 0, -8, e.look === 'en_slime' ? 34 : 46, 0, e.fl > 0); ctx.restore(); return; }
    ctx.fillStyle = e.fl > 0 ? '#fff' : s ? '#9a6bff' : '#ff5a6e'; circ(e.x, e.y, s ? 10 : 12); ctx.fillStyle = '#11163a'; ctx.fillRect(e.x - 5, e.y - 3, 3, 4); ctx.fillRect(e.x + 2, e.y - 3, 3, 4); });
  if (boss && boss.warn > 0) drawWarn(boss);
  if (boss) { const b = boss; ctx.globalAlpha = b.dead ? Math.max(0, 1 - (b.dead - 0.5) / 0.4) : 1;
    const [rel, fl] = bossPx(b);
    if (pxOn() ? !(sprPx('objects/decals/shadow_large', b.x, b.y - 22, 96) && sprPx(rel, b.x, b.y - 40, 96, fl, b.fl > 0)) : !paintBoss(b)) { ctx.fillStyle = b.fl > 0 ? '#fff' : { dragon: '#d8434a', lich: '#8a5cd0', slime_king: '#5dd06a' }[b.who]; circ(b.x, b.y - 24, 34); }
    ctx.globalAlpha = 1; }
  eb.forEach(b => { if (b.k && pxOn() && pxLoop(`effects/proj_${b.k}/proj_${b.k}`, 4, b.x, b.y, 56, 12, false, Math.atan2(b.vy, b.vx))) return; if (glow('fx_orb', b.x - b.vx * 0.04, b.y - b.vy * 0.04, 34, 1, Math.atan2(b.vy, b.vx))) return; ctx.fillStyle = '#d9b8ff'; circ(b.x, b.y, 5); ctx.fillStyle = '#fff'; circ(b.x, b.y, 2); });
  ctx.strokeStyle = '#fff6c2'; ctx.lineWidth = 3; ctx.lineCap = 'round'; shots.forEach(s => { if (pxOn() && pxLoop('effects/proj_magic_missile/proj_magic_missile', 4, s.x, s.y, 40, 16, false, Math.atan2(s.vy, s.vx))) return; if (glow('fx_bolt', s.x - s.vx * 0.02, s.y - s.vy * 0.02, 38, 1, Math.atan2(s.vy, s.vx))) return; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.02, s.y - s.vy * 0.02); ctx.stroke(); });
  // 플레이어
  pl.ghosts.forEach(g => { const a = 0.4 * (1 - g.t / 0.25); if (pxOn()) { ctx.globalAlpha = a; const [rel, fl] = knightPx(); const ok = sprPx(rel, g.x, g.y - 13, 48, fl, true); ctx.globalAlpha = 1; if (ok) return; } ctx.fillStyle = `rgba(159,176,255,${a})`; circ(g.x, g.y, 13); });
  if (pl.dash && val('speedblur')) { const a = Math.atan2(pl.dash.vy, pl.dash.vx); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; for (let i = -2; i <= 2; i++) { const ox = -Math.sin(a) * i * 6, oy = Math.cos(a) * i * 6; ctx.beginPath(); ctx.moveTo(pl.x + ox - Math.cos(a) * 14, pl.y + oy - Math.sin(a) * 14); ctx.lineTo(pl.x + ox - Math.cos(a) * (40 + Math.abs(i) * -6 + 20), pl.y + oy - Math.sin(a) * 60); ctx.stroke(); } }
  ctx.save(); ctx.translate(pl.x, pl.y);
  if (pl.dash && val('speedblur')) { ctx.rotate(Math.atan2(pl.dash.vy, pl.dash.vx)); ctx.scale(1.5, 0.75); }
  if (!(pxOn() && sprPx('objects/decals/shadow_medium', 0, -4, 48))) { ctx.fillStyle = 'rgba(0,0,20,.35)'; ctx.beginPath(); ctx.ellipse(0, 11, 13, 4, 0, 0, 7); ctx.fill(); }
  ctx.globalAlpha = pl.inv > 0 && Math.floor(time * 20) % 2 ? 0.45 : 1;
  if (pxOn() && (() => { const [rel, fl] = knightPx(); return sprPx(rel, 0, -13, 48, fl, pl.fl > 0.06); })()) { }
  else if (pxOn() && ART.knight) { if (pl.vx < 0) ctx.scale(-1, 1); spr(knightFrame(), 0, -13, 48, 0, pl.fl > 0); }
  else if (ART.knight) { const k = 56 / 360; if (pl.vx < 0) ctx.scale(-1, 1); ctx.drawImage(pl.fl > 0 ? whiteOf(ART.knight) : ART.knight, -88.5 * k, -44, 177 * k, 56); }
  else { ctx.fillStyle = pl.fl > 0 ? '#ff3b5c' : '#e9edff'; circ(0, 0, 13); ctx.fillStyle = '#ff2e74'; ctx.fillRect(-11, 2, 22, 4); }
  ctx.restore();
  PFX.draw();
  if (!pxOn()) poofs.forEach(p => { const u = p.t / 0.4; glow('fx_spark', p.x, p.y, 50 * (1 - u) + 10, 1 - u, p.x); glow('fx_smoke', p.x, p.y - 6 * u, 40 + 30 * u, 0.6 * (1 - u)); });
  parts.forEach(p => { ctx.globalAlpha = 1 - p.t / p.life; if (pxOn()) { ctx.fillStyle = pxc(p.c); ctx.fillRect(Math.round(p.x) - 2, Math.round(p.y) - 2, 4, 4); } else { ctx.fillStyle = p.c; circ(p.x, p.y, 2.5); } }); ctx.globalAlpha = 1;
  nums.forEach(n => { ctx.globalAlpha = n.t > 0.5 ? 1 - (n.t - 0.5) / 0.3 : 1; const z = 15 * (val('dmgnum') ? on.dmgnum / 100 : 1) * (n.crit ? 1.4 : 1);
    if (n.crit && pxOn()) { const w = pxi('ui/words/crit'); if (w) { const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(w, Math.round(n.x - w.width / 2), Math.round(n.y - z * 1.2 - 34), w.width, w.height); ctx.imageSmoothingEnabled = sm; } }
    if (!(pxOn() && pxNum(n.n, n.x, n.y, z * 1.2, 'center', null, n.crit ? 'ui/font_crit/crit_' : null))) gtext(n.crit ? n.n + '!' : n.n, n.x, n.y, z, n.crit ? '#ffd23f' : '#fff'); });
  words.forEach(w => { ctx.globalAlpha = w.t > 0.6 ? 1 - (w.t - 0.6) / 0.3 : 1; const im = w.img && pxi(w.img); if (im) { const k = w.t < 0.1 ? 2.6 - w.t * 6 : 2, sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, w.x - im.width * k / 2, w.y - w.t * 24 - im.height * k / 2, im.width * k, im.height * k); ctx.imageSmoothingEnabled = sm; } else gtext(w.s, w.x, w.y - w.t * 24, 18, w.c); }); ctx.globalAlpha = 1;
  if (low && !calm) { ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = 0.7; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, WW, WH); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }   /* 체력 위기 흑백: 그림마다 filter를 걸면 수백 번 따로 그려져 느려짐 → 다 그린 뒤 한 번에 채도 70% 빼기 */
  ctx.restore();
  // 화면 밖 표시
  if (val('offscreen')) en.forEach(e => {
    const sx = e.x - cam.x, sy = e.y - cam.y; if (sx > -8 && sx < VW + 8 && sy > -8 && sy < VH + 8) return;
    const cx = Math.max(16, Math.min(VW - 16, sx)), cy = Math.max(16, Math.min(VH - 16, sy)), a = Math.atan2(sy - cy, sx - cx), d = Math.hypot(sx - cx, sy - cy), s = Math.max(4, 10 - d / 60);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); ctx.fillStyle = e.kind === 'shooter' ? '#b48cff' : '#ff5a6e'; ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(-s, -s * 0.8); ctx.lineTo(-s, s * 0.8); ctx.fill(); ctx.restore();
  });
  // 피격 방향
  arcs.forEach(r => { ctx.strokeStyle = `rgba(255,59,92,${0.9 * (1 - r.t / 0.8)})`; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(VW / 2, VH / 2, 200, r.a - 0.35, r.a + 0.35); ctx.stroke(); });
  if (low) { const p = 0.5 + 0.5 * Math.sin(time * 8.4); const gr = ctx.createRadialGradient(VW / 2, VH / 2, 160, VW / 2, VH / 2, 470); gr.addColorStop(0, 'rgba(255,0,40,0)'); gr.addColorStop(1, `rgba(255,0,40,${0.25 + 0.3 * p})`); ctx.fillStyle = gr; ctx.fillRect(0, 0, VW, VH); }
  hud();
}
// 공격 예고: 원(내려찍기 범위) 또는 부채꼴(쏘는 방향)이 8단계로 차오르고 머리 위에 느낌표
function drawWarn(b) {
  const u = 1 - b.warn / WARN, f = 1 + Math.min(7, Math.floor(u * 8)), px = pxOn();
  ctx.globalAlpha = px ? 1 : 0.85;
  if (b.who === 'slime_king') {
    if (!sprPx(`effects/telegraph_circle/telegraph_circle_${f}`, b.x, b.y, SLAM_R * 2 * 64 / 60)) { ctx.fillStyle = `rgba(255,40,60,${0.15 + 0.3 * u})`; ctx.beginPath(); ctx.ellipse(b.x, b.y, SLAM_R, SLAM_R, 0, 0, 7); ctx.fill(); }
  } else {
    const S = CONE_L * 64 / 58, off = S / 2 - S * 3 / 64, cx = b.x + Math.cos(b.aim) * off, cy = b.y - 30 + Math.sin(b.aim) * off;   // 그림의 꼭짓점(x=3)을 보스에 맞춤
    if (!sprPx(`effects/telegraph_cone/telegraph_cone_${f}`, cx, cy, S, false, false, b.aim)) { ctx.fillStyle = `rgba(255,40,60,${0.15 + 0.3 * u})`; ctx.beginPath(); ctx.moveTo(b.x, b.y - 30); ctx.arc(b.x, b.y - 30, CONE_L * u, b.aim - 0.42, b.aim + 0.42); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
  if (!pxLoop('effects/alert_mark/alert_mark', 4, b.x, b.y - (px ? 104 : 124), 56, 10)) gtext('!', b.x, b.y - 112, 34, '#ff3b5c');
}
// 일러스트 보스(art/bs_*): 그림이 왼쪽을 보므로 오른쪽으로 갈 때 뒤집음. 숨쉬듯 살짝 늘었다 줄어듦
function paintBoss(b) {
  if (!ART['bs_' + b.who]) return false;
  ctx.fillStyle = 'rgba(0,0,20,.35)'; ctx.beginPath(); ctx.ellipse(b.x, b.y - 4, 52, 14, 0, 0, 7); ctx.fill();
  const k = 1 + 0.03 * Math.sin(b.t * 5) + (b.hit > 0 ? 0.06 : 0);
  ctx.save(); ctx.translate(b.x, b.y - 4); if (b.who !== 'slime_king' && (b.atk > 0 ? !b.aimL : b.vx > 5)) ctx.scale(-1, 1); ctx.scale(1 / k, k);
  spr('bs_' + b.who, 0, -62, 132, 0, b.fl > 0); ctx.restore(); return true;
}
// 스킬 막대: 마법탄(자동 발사)·대시(탭) 두 칸, 다시 쓸 수 있을 때까지 쿨다운 덮개가 걷힘
function skillBar(px) {
  const S = 36, y = 10, x0 = VW / 2 - S - 6;   // 위 가운데(아래는 보스 체력바 자리)
  [['icons/magic/blue_spellbook', Math.max(0, pl.shotT) / 0.28, '1'], ['icons/status/haste', Math.max(0, pl.cd) / 1.2, '2']].forEach(([ic, f, key], i) => {
    const x = x0 + i * (S + 12) + S / 2, cy = y + S / 2;
    if (!(px && pxPanel(x - S / 2 - 4, y - 4, S + 8, S + 8, 'stone', 0.92))) { ctx.fillStyle = 'rgba(17,22,58,.8)'; ctx.fillRect(x - S / 2 - 3, y - 3, S + 6, S + 6); }
    if (!sprPx(ic, x, cy, S)) { ctx.fillStyle = i ? '#9fe0ff' : '#b48cff'; circ(x, cy, S / 3); }
    if (f > 0.02) { if (!(px && sprPx(`ui/cooldown/cooldown_${Math.min(8, 1 + Math.floor((1 - f) * 8))}`, x, cy, S))) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.moveTo(x, cy); ctx.arc(x, cy, S * 0.7, -Math.PI / 2, -Math.PI / 2 + f * 6.283); ctx.fill(); } }
    if (!(px && pxNum(key, x + S / 2 - 6, y + S + 2, 14))) gtext(key, x + S / 2 - 6, y + S, 12, '#fff');
  });
}
function hud() {
  // 체력
  const px = pxOn();
  if (!(px && pxBar(14, 14, 168, pl.hp / 100, pl.hp < 25 ? 'red' : 'green', 0, 1))) { ctx.fillStyle = '#11163a'; ctx.fillRect(14, 14, 164, 14); ctx.fillStyle = pl.hp < 25 ? '#ff3b5c' : '#5dffa8'; ctx.fillRect(16, 16, 160 * pl.hp / 100, 10); }
  gnum('적 ', en.length, 190, 27, 14, '#fff', 'left');
  if (val('graze')) gnum('스침 ', grazeN, 254, 27, 14, '#9fe0ff', 'left');
  gtext(`충돌 검사 ${checks.toLocaleString()}회`, VW - 14, 27, 14, val('spatialhash') ? '#9fb0ff' : '#ffb27d', 'right');
  // 경험치
  if (!(px && pxBar(0, VH - 12, VW, xpShow, lvlFlash > 0 ? 'gold' : 'blue', 0, 1))) { ctx.fillStyle = '#11163a'; ctx.fillRect(0, VH - 10, VW, 10); ctx.fillStyle = lvlFlash > 0 ? '#ffffff' : '#5dffa8'; ctx.fillRect(0, VH - 8, VW * xpShow, 6); }
  gnum('Lv ', lvl, 14, VH - 18, 16, '#fff', 'left');
  skillBar(px);
  // 보스 체력바(화면 아래 가운데)
  if (boss && !boss.dead) { const f = boss.hp / BOSS_HP, x = 210, w = 380, y = VH - 74;
    if (!(px && pxBossBar(x, y, w, f, 2))) { ctx.fillStyle = '#11163a'; ctx.fillRect(x, y + 14, w, 22); ctx.fillStyle = '#ff3b5c'; ctx.fillRect(x + 4, y + 18, (w - 8) * Math.max(0, f), 14); }
    gtext(BOSS_KO[boss.who], VW / 2, y + 8, 16, '#ffe14d'); }
  // 디렉터 그래프
  const gx = VW - 176, gy = VH - 70; if (!(px && pxPanel(gx - 10, gy - 28, 176, 68, 'stone', 0.92))) { ctx.fillStyle = 'rgba(17,22,58,.75)'; ctx.fillRect(gx - 6, gy - 22, 168, 58); }
  ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2; ctx.beginPath(); dir.hist.forEach((v, i) => { const x = gx + i * (156 / 150), y = gy + 30 - v / 3.6 * 28; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
  gtext(val('director') ? { build: '디렉터: 고조', peak: '디렉터: 정점', relax: '디렉터: 휴식' }[dir.ph] : '스폰 고정', gx, gy - 8, 13, '#fff', 'left');
  // 스틱 응답 곡선
  if (val('stickcurve') || true) {
    const bx = 14, by = VH - 120, S = 80; if (!(px && pxPanel(bx - 4, by - 26, S + 20, S + 34, 'stone', 0.92))) { ctx.fillStyle = 'rgba(17,22,58,.75)'; ctx.fillRect(bx, by - 18, S + 12, S + 24); }
    const ph = time % 4, push = ph > 2.6 && ph < 3.6, ra = push ? 0.9 : 0.07 + 0.04 * Math.sin(time * 13), aa = push ? 0.8 : time * 7;
    const dz = 0.18, out = val('stickcurve') ? (ra < dz ? 0 : ((ra - dz) / (1 - dz)) ** 1.8) : ra;
    const cx = bx + 6 + S / 2, cy = by + S / 2 - 4;
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, S / 2, 0, 7); ctx.stroke();
    if (val('stickcurve')) { ctx.fillStyle = 'rgba(255,59,92,.25)'; circ(cx, cy, S / 2 * dz); }
    ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(cx + Math.cos(aa) * ra * S / 2, cy + Math.sin(aa) * ra * S / 2, 4, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ffe14d'; circ(cx + Math.cos(aa) * out * S / 2, cy + Math.sin(aa) * out * S / 2, 4);
    gtext(val('stickcurve') ? '스틱: 곡선' : '스틱: 그대로', bx + 6, by - 4, 12, '#fff', 'left');
  }
}

STAGES.horde = { step, draw, tap: () => { if (!pl.dash && pl.cd <= 0) { pl.cd = 1.2; const a = rnd(0, 6.3); pl.dash = { t: 0, vx: Math.cos(a) * 720, vy: Math.sin(a) * 720 }; pl.inv = 0.3; } } };
})();
