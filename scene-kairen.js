/* 카이렌 액션: 옆에서 본 묘지 전투장(바닥 한 줄, 무대 2400px). SwordOfTheDead 그림(sotd/*.webp 가로 띠, 사용자 소유·CC0 아님)
   카이렌이 저절로 달리고 뛰고 베며(Attack1~3·HeavyAttack·Dash·패링) 해골 검사·무덤 구울·망령 궁수와 싸움. 가끔 저주받은 기사(중간 보스)
   그림 정렬: sotd.js 항목의 원본 크기(sw,sh)·자른 시작점(ox,oy)·줄인 배율(k)·유니티 pivot·ppu로 발을 바닥에 맞추고,
   모두 같은 월드 배율 U(px/유닛) × 유니티 프리팹 VisualRoot 배율(VS)로 그림
   보이는 연출: wobble speedline hurtvig iframe shatter second hold exag breath landlag skid outline roll bossintro
               camfollow deadzone lookahead camzoom attract decal perm */
(() => {
const GY = 396, WW = 2400, U = 100;                         // 바닥 높이(월드 y), 무대 폭, 유닛당 px
const VS = { Kairen: 1, SkeletonSwordsman: 0.44, GraveGhoul: 0.44, WraithArcher: 0.44, CursedKnight: 1 };   // 프리팹 VisualRoot localScale(_Game/Prefabs)
const RUN = 250, DASH = 640, G = 2300, JUMP = 780;
const HOLD = 0.1, IFRAME = 1.0, BLINK = 0.08, SKID = 0.24, WOB = 0.5, DECAL = 5, PERM_MAX = 8, DEBRIS_MAX = 90;
// ── 그림: 띠 그림·외곽선 캔버스는 전역에 기억(점검 도구가 이 파일을 다시 읽어도 그림을 다시 받지 않게) ──
const IM = window.__sotdIm || (window.__sotdIm = {});
const img = f => { let im = IM[f]; if (!im) { im = IM[f] = new Image(); im.src = f; } return im.complete && im.naturalWidth ? im : null; };
// sotd.js는 장면 파일보다 늦게 실리므로 목록은 처음 쓸 때 만듦
const IT = {};
function itBuild() {
  if (Object.keys(IT).length || typeof SOTD === 'undefined') return;
  SOTD.forEach(x => { if (x.kind !== 'concept') IT[`${x.who}/${x.kind === 'vfx' ? 'vfx/' : ''}${x.name}`] = x; });
  Object.values(IT).forEach(x => { if (/^(Kairen|SkeletonSwordsman|GraveGhoul|WraithArcher|CursedKnight)$/.test(x.who)) img(x.file); });
  if (typeof SOTD_PX !== 'undefined') Object.values(SOTD_PX).forEach(x => img(x.file));
}
/* 도트 그림체면 sotd-px.js의 도트 띠(같은 피벗, k만 다름)를 씀 */
const it = (who, name) => { itBuild(); const k = `${who}/${name}`; return (pxOn() && typeof SOTD_PX !== 'undefined' && SOTD_PX[k]) || IT[k]; };
const isPx = x => x.file.startsWith('sotd/px/');
itBuild();
// 띠 좌표 → 월드: 한 띠 px = S/k 월드 px. 피벗(원본 px) = (pivot.x·sw, (1-pivot.y)·sh)
const scaleOf = x => U * (VS[x.who] || 1) / (x.ppu || 128);
const piv = x => [(x.pivot ? x.pivot[0] : 0.5) * (x.sw || x.w) - (x.ox || 0), (1 - (x.pivot ? x.pivot[1] : 0.1)) * (x.sh || x.h) - (x.oy || 0)];
// 외곽선: 프레임마다 r px 여백을 둔 띠에 8방향으로 찍고 한 색으로 칠함(한 번 만들어 둠)
function outlineOf(x, im, col) {
  const key = x.file + '|' + col; if (IM[key]) return IM[key];
  const S = scaleOf(x) / (x.k || 1), r = Math.max(1, Math.round(1.5 / S)), cw = x.w + 2 * r, c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = cw * x.n; c.height = x.h + 2 * r;
  for (let f = 0; f < x.n; f++) for (let a = 0; a < 8; a++) g.drawImage(im, f * x.w, 0, x.w, x.h, f * cw + r + Math.round(Math.cos(a * Math.PI / 4) * r), r + Math.round(Math.sin(a * Math.PI / 4) * r), x.w, x.h);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); c._r = r; c._cw = cw;
  return (IM[key] = c);
}
// 한 프레임: (wx, wy) = 발(피벗) 월드 좌표, face 1 오른쪽 / -1 왼쪽. o: sx·sy(발 기준 배율), a(투명도), white, line(외곽선 색)
function frame(x, f, wx, wy, face, o = {}) {
  if (!x) return; const im = img(x.file); if (!im) return;
  const S = scaleOf(x), k = x.k || 1, [px, py] = piv(x), d = S / k;
  ctx.save(); ctx.translate(wx, wy); ctx.scale(face * (o.sx || 1), o.sy || 1); if (o.a != null) ctx.globalAlpha *= o.a; if (isPx(x)) ctx.imageSmoothingEnabled = false;
  if (o.line) { const c = outlineOf(x, im, o.line), r = c._r; ctx.drawImage(c, f * c._cw, 0, c._cw, c.height, -px * S - r * d, -py * S - r * d, c._cw * d, c.height * d); }
  ctx.drawImage(o.white ? whiteOf(im) : im, f * x.w, 0, x.w, x.h, -px * S, -py * S, x.w * d, x.h * d);
  ctx.restore();
}
const fr = (x, t, fps, loop) => !x ? 0 : loop ? Math.floor(t * fps) % x.n : Math.min(x.n - 1, Math.floor(t * fps));
const KA = n => it('Kairen', n);
// ── 적 종류 ──
const EN = {
  skel: { who: 'SkeletonSwordsman', ko: '해골 검사', walk: 'Walk', atk: ['Attack'], hp: 3, sp: 70, r: 26, reach: 74, cd: 1.6 },
  ghoul: { who: 'GraveGhoul', ko: '무덤 구울', walk: 'Run', atk: ['ClawAttack', 'LeapAttack'], hp: 2, sp: 150, r: 28, reach: 66, cd: 1.3 },
  archer: { who: 'WraithArcher', ko: '망령 궁수', walk: 'Walk', atk: ['Attack'], hp: 2, sp: 60, r: 22, reach: 999, cd: 2.4, range: 380 },
  knight: { who: 'CursedKnight', ko: '저주받은 기사', walk: 'Walk', atk: ['Attack', 'HeavyAttack'], hp: 9, sp: 55, r: 40, reach: 96, cd: 1.5, boss: true },
};
// ── 상태(파일을 다시 읽으면 처음으로) ──
let t = 0, K, foes = [], arrows = [], corpses = [], debris = [], decals = [], dust = [], words = [], cape = [];
let cam = { x: 600, z: 1, goal: 600, la: 0 }, rollT = 9, rollA = 0, speedT = 9, vigT = 9, intro = null, bossT = 2.0, spawnT = 0, kills = 0, side = 1;
function reset() {
  t = 0; foes = []; arrows = []; corpses = []; debris = []; decals = []; dust = []; words = []; rollT = speedT = vigT = 9; intro = null; bossT = 2.0; spawnT = 0; kills = 0; side = 1;
  K = { x: 600, y: 0, vx: 0, vy: 0, face: 1, st: 'idle', at: 0, an: 'Idle', hp: 100, inv: 0, hold: 0, lag: 0, combo: 0, comboT: 0, buf: 0, hit: false, dashCD: 0, jumpCD: 0.25, skidT: 0, fall: 0, coast: 0 };
  spawn('skel', 900); spawn('archer', 1180); spawn('ghoul', 330);
  cam = { x: 600, z: 1, goal: 600, la: 0 };
  cape = Array.from({ length: 6 }, (_, i) => ({ x: 600 - i * 9, y: GY - 70 + i * 6 }));
}
function spawn(type, x) {
  const T = EN[type]; foes.push({ type, T, x, vx: 0, face: x > K.x ? -1 : 1, hp: T.hp, st: 'walk', at: 0, an: T.walk, cd: 0.6 + Math.random() * 0.6, wob: 9, hurt: 0, hitDone: false, shot: false });
}
const say = (s, x, y, col = '#ffe14d', z = 18) => words.push({ s, x, y, t: 0, col, z });
const puff = (x, n, dir = 0, col = '#9a8f99') => { for (let i = 0; i < n; i++) dust.push({ x: x + rnd(-14, 14), y: GY - rnd(0, 8), vx: dir * rnd(40, 140) + rnd(-40, 40), vy: -rnd(20, 90), r: rnd(4, 9), t: 0, life: rnd(0.35, 0.6), col }); };
const spark = (x, y, n, col = '#ffd0a0') => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), s = rnd(120, 360); dust.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, r: rnd(1.5, 3), t: 0, life: rnd(0.2, 0.4), col, glow: 1 }); } };
const nearest = () => { let b = null, bd = 1e9; foes.forEach(e => { if (e.st === 'die') return; const d = Math.abs(e.x - K.x); if (d < bd) { bd = d; b = e; } }); return b; };
const setK = (st, an) => { K.st = st; K.an = an; K.at = 0; K.hit = false; };
// ── 카이렌 ──
const COMBO = ['Attack1', 'Attack2', 'Attack3', 'HeavyAttack'];
function attack(an) {
  const e = nearest(); if (e) K.face = Math.sign(e.x - K.x) || K.face;
  const fin = !an && e && !e.T.boss && e.hp <= 1;   // 마무리 일격은 강공격
  setK('atk', an || (fin ? 'HeavyAttack' : COMBO[K.combo % 4])); if (!an) K.combo = fin ? 0 : K.combo + 1; K.comboT = 0;
  if (K.an === 'HeavyAttack' && val('speedline')) speedT = 0;
}
const hitF = x => x ? Math.round(x.n * 0.55) : 3;
function strike(heavy, dash) {
  const reach = dash ? 70 : heavy ? 92 : 70; let any = false, killed = false;
  foes.forEach(e => {
    if (e.st === 'die' || Math.abs(e.x - (K.x + K.face * 42)) > reach + e.T.r) return;
    any = true; e.hp -= heavy ? 2 : 1; e.wob = 0; e.vx = K.face * (heavy ? 300 : 160); spark(e.x, GY - 60, heavy ? 14 : 8);
    if (val('decal')) decals.push({ x: e.x + rnd(-10, 10), w: rnd(26, 44), t: 0, kind: 'blood' }), heavy && decals.push({ x: e.x - K.face * 20, w: 70, t: 0, kind: 'slash', face: K.face });
    if (e.hp <= 0) { kill(e); killed = true; } else if (!e.T.boss || heavy) { e.st = 'hurt'; e.at = 0; e.an = 'Hurt'; }
  });
  if (any && heavy) { if (val('roll')) { rollT = 0; rollA = K.face; } say('강타!', K.x + K.face * 60, GY - 150, '#ffb347', 22); }
  if (any) snd(heavy ? 'hit_heavy' : 'hit', 0.35, 1);
  if (any && heavy && killed) snd('execute', 0.4);   // 강공격으로 쓰러뜨리면 처형 마무리 소리
}
function kill(e) {
  e.st = 'die'; e.at = 0; e.an = 'Death'; kills++; spawnT = 1.1; K.coast = 0.6;   // 쓰러뜨린 뒤 0.6초는 뛰어오르며 하던 방향으로 계속 달림
  if (e.T.boss) { bossT = 26; say('격파!', e.x, GY - 200, '#ff6b7d', 28); }
  if (val('shatter')) { shatter(e); e.gone = true; }
}
// 쓰러질 때 지금 프레임을 4×5 조각으로 잘라 흩뿌림
function shatter(e) {
  const x = it(e.T.who, e.an === 'Death' ? 'Hurt' : e.an) || it(e.T.who, 'Hurt'); if (!x) return;
  const f = 0, S = scaleOf(x), [px, py] = piv(x), d = S / (x.k || 1), C = 4, R = 5, cw = x.w / C, ch = x.h / R;
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
    const lx = (i * cw + cw / 2) * d - px * S, ly = (j * ch + ch / 2) * d - py * S;
    debris.push({ x, f, sx: i * cw, sy: j * ch, sw: cw, sh: ch, d, wx: e.x + lx * e.face, wy: GY + ly, vx: e.face * lx * 3 + rnd(-90, 90) + K.face * 120, vy: rnd(-520, -180), rot: 0, vr: rnd(-9, 9), face: e.face, t: 0, rest: false });
  }
  spark(e.x, GY - 60, 20, '#bfe8ff');
}
function hurtK(dir) {
  if (val('iframe') && K.inv > 0) return false;
  K.hp = Math.max(18, K.hp - 12); setK('hurt', 'Hurt'); K.vx = dir * 220; K.combo = 0; vigT = 0;
  if (val('iframe')) K.inv = IFRAME;
  say('-12', K.x, GY - 130, '#ff6b7d', 20); snd('hit', 0.3, 0.7); return true;
}
function parry(e) { snd('parry', 0.45); setK('parry', 'ParryStart'); K.face = Math.sign(e.x - K.x) || K.face; e.st = 'hurt'; e.at = 0; e.an = 'Hurt'; e.vx = K.face * 260; spark(K.x + K.face * 40, GY - 75, 16, '#fff2b0'); say('패링!', K.x, GY - 140, '#9fe8ff', 22); }
function stepK(dt) {
  K.inv = Math.max(0, K.inv - dt); K.dashCD -= dt; K.jumpCD -= dt; K.comboT += dt;
  if (K.comboT > 0.7 && K.st !== 'atk') K.combo = 0;
  const air = K.y < 0 || K.vy < 0;
  if (K.hold > 0) { K.hold -= dt; return; }                    // 자세 홀드: 정점 프레임에서 시간이 멈춤
  K.at += dt; const x = KA(K.an), e = nearest();
  if (K.st === 'idle' && t > 0.6 && e) K.st = 'run';
  if (K.st === 'run' && K.coast > 0) { K.coast -= dt; K.an = air ? 'Jump' : 'Run'; K.vx = K.face * RUN; if (!air && K.jumpCD <= 0) { K.vy = -JUMP * 0.62; K.jumpCD = 2.6; K.fall = 0; K.at = 0; puff(K.x, 4); } }
  else if (K.st === 'run') {
    if (!e) { setK('idle', 'Idle'); K.vx = 0; }
    else {
      const d = e.x - K.x, want = Math.sign(d) || K.face;
      if (want !== K.face && Math.abs(K.vx) > 120 && !air && val('skid')) { setK('skid', 'Run'); K.skidT = SKID; puff(K.x, 6, -want); }
      else {
        K.face = want; K.an = air ? 'Jump' : 'Run';
        if (!air && Math.abs(d) < 60 + e.T.r) { K.vx = 0; attack(); }
        else if (!air && Math.abs(d) < 270 && Math.abs(d) > 150 && K.dashCD <= 0) { setK('dash', 'Dash'); K.dashCD = 2.2; if (val('speedline')) speedT = 0; puff(K.x, 5, -K.face); }
        else { K.vx = K.face * RUN; if (!air && K.jumpCD <= 0 && Math.abs(d) > 200) { K.vy = -JUMP; K.jumpCD = 2.6; K.fall = 0; K.at = 0; puff(K.x, 4); } }
      }
    }
  } else if (K.st === 'skid') {   // 브레이크: 미끄러지며 멈춘 뒤 돌아섬
    K.skidT -= dt; K.vx *= Math.pow(0.0008, dt); if (Math.floor(K.skidT * 30) % 2) puff(K.x - K.face * 8, 1, -K.face * 0.3, '#8a7e70');
    if (K.skidT <= 0) { K.face = -K.face; setK('run', 'Run'); }
  } else if (K.st === 'dash') {
    K.vx = K.face * DASH * Math.max(0.2, 1 - K.at / 0.34);
    if (!K.hit && K.at > 0.12) { K.hit = true; strike(false, true); }
    if (K.at > 0.36) { K.vx = 0; attack(); }
  } else if (K.st === 'atk') {
    const hf = hitF(x), f = Math.floor(K.at * 16), heavy = K.an === 'HeavyAttack';
    K.vx = f < hf ? K.face * (heavy ? 90 : 60) * (val('exag') ? 1.6 : 1) : K.vx * Math.pow(0.001, dt);   // 과장: 내딛는 폭 1.6배
    if (!K.hit && f >= hf) { K.hit = true; strike(heavy); if (val('hold')) K.hold = HOLD * (heavy ? 1.5 : 1); }
    if (f >= (x ? x.n : 6)) {
      const n = nearest();
      if (K.buf > 0 || (n && Math.abs(n.x - K.x) < 66 + n.T.r && K.combo % 4)) { K.buf = 0; attack(); } else { setK('run', 'Run'); }
    }
  } else if (K.st === 'hurt') { K.vx *= Math.pow(0.02, dt); if (K.at > 0.36) setK('run', 'Run'); }
  else if (K.st === 'parry') { if (K.at > 0.22 && K.an === 'ParryStart') { K.an = 'ParrySuccess'; K.at = 0; } if (K.an === 'ParrySuccess' && K.at > 0.3) attack('Attack3'); }
  else if (K.st === 'land') { K.vx = 0; if ((K.lag -= dt) <= 0) setK('run', 'Run'); }
  // 몸 움직임·중력·착지
  K.x = Math.max(60, Math.min(WW - 60, K.x + K.vx * dt));
  if (K.st !== 'dash' && K.y > -30) foes.forEach(e => { const m = e.T.r + 16, d = K.x - e.x; if (e.st !== 'die' && Math.abs(d) < m) K.x = e.x + (d >= 0 ? m : -m); });   // 몸끼리 겹치지 않게
  if (air) {
    K.vy += G * dt; K.y += K.vy * dt; K.fall = Math.max(K.fall, -K.y);
    if (K.y >= 0) {
      K.y = 0; K.vy = 0; puff(K.x, 5);
      if (val('landlag') && (K.st === 'run' || K.st === 'idle')) { setK('land', 'Jump'); K.lag = 0.06 + Math.min(0.14, K.fall / 900); puff(K.x, 8); }   // 낙하 높이에 비례 0.06~0.2초
    }
  }
}
// ── 적 ──
function stepFoe(e, dt) {
  e.at += dt; e.wob += dt; e.x = Math.max(40, Math.min(WW - 40, e.x + e.vx * dt)); e.vx *= Math.pow(0.004, dt);
  const T = e.T, d = K.x - e.x, ad = Math.abs(d);
  if (e.st === 'die') return;
  if (e.st === 'hurt') { if (e.at > 0.3) { e.st = 'walk'; e.an = T.walk; } return; }
  e.cd -= dt;
  if (e.st === 'atk') {
    const x = it(T.who, e.an), n = x ? x.n : 6, f = Math.floor(e.at * 12), hf = Math.round(n * 0.55);
    if (!e.hitDone && f >= hf) {
      e.hitDone = true;
      if (e.type === 'archer') arrows.push({ x: e.x + e.face * 40, y: GY - 62, vx: e.face * 430, t: 0, dead: 0 });
      else if (ad < T.reach + 20 && K.y > -40 && K.st !== 'dash') {
        if ((K.st === 'run' || K.st === 'idle') && Math.random() < 0.35 && t > 4) parry(e); else hurtK(Math.sign(d) || 1);
      }
    }
    if (f >= n) { e.st = 'walk'; e.an = T.walk; e.at = 0; e.cd = T.cd; }
    return;
  }
  e.face = Math.sign(d) || e.face;
  const keep = T.range ? (ad < T.range - 60 ? -1 : ad > T.range + 40 ? 1 : 0) : (ad > T.reach - 10 ? 1 : 0);
  if (e.cd <= 0 && (T.range ? ad < T.range + 120 : ad < T.reach)) { e.st = 'atk'; e.an = T.atk[Math.floor(Math.random() * T.atk.length)]; e.at = 0; e.hitDone = false; e.vx = 0; return; }
  e.an = keep ? T.walk : 'Idle'; e.x += e.face * keep * T.sp * dt;
}
function stepArrows(dt) {
  arrows.forEach(a => {
    a.t += dt; if (a.dead) { a.dead += dt; return; }
    a.x += a.vx * dt;
    if (Math.abs(a.x - K.x) < 22 && K.y > -50 && K.st !== 'dash') { if (hurtK(Math.sign(a.vx))) a.dead = 0.01; }
  });
  arrows = arrows.filter(a => a.t < 2.6 && (!a.dead || a.dead < 0.25));
}
// 동작별 목 높이(유닛)
const NECK = { Idle: 1.12, Run: 1.0, Jump: 1.05, land: 0.86, Attack1: 0.85, Attack2: 0.95, Attack3: 0.95, HeavyAttack: 0.95, Dash: 0.6, Hurt: 0.95, ParryStart: 1.0, ParrySuccess: 1.0 };
// ── 천(2차 동작): 어깨에 붙은 6마디. 켜면 뒤마디가 늦게 따라오며 출렁, 끄면 몸에 딱 붙은 뻣뻣한 천 ──
function stepCape(dt) {
  const ax = K.x - K.face * 14, ay = GY + K.y - U * (NECK[K.st === 'land' ? 'land' : K.an] || 0.95);   // 목 뒤(자세마다 높이가 다름)
  cape[0].x = ax; cape[0].y = ay;
  for (let i = 1; i < cape.length; i++) {
    const p = cape[i], q = cape[i - 1], rest = { x: q.x - K.face * 4, y: q.y + 10 };   // 끄면 등 뒤로 곧게 늘어짐
    if (!val('second')) { p.x = rest.x; p.y = rest.y; continue; }
    p.vx = ((p.vx || 0) + (rest.x - p.x) * 90 * dt - K.vx * 0.06) * Math.pow(0.02, dt);
    p.vy = ((p.vy || 0) + (rest.y - p.y) * 90 * dt + 260 * dt + Math.sin(t * 7 + i) * 30 * dt) * Math.pow(0.02, dt);
    p.x += p.vx * dt; p.y += p.vy * dt;
    const dx = p.x - q.x, dy = p.y - q.y, l = Math.hypot(dx, dy) || 1; if (l > 12) { p.x = q.x + dx / l * 12; p.y = q.y + dy / l * 12; }
  }
}
// ── 카메라: 끄면 카이렌에 딱 붙음 ──
function stepCam(dt) {
  cam.la += ((val('lookahead') ? K.face * VW * 0.15 : 0) - cam.la) * (1 - Math.pow(0.02, dt));
  let goal = K.x + cam.la;
  if (val('attract')) {   // 보스 → 가까운 적 무리의 가운데 쪽으로 35% 끌림
    const b = foes.find(e => e.T.boss && e.st !== 'die' && Math.abs(e.x - K.x) < 700), near = foes.filter(e => e.st !== 'die' && Math.abs(e.x - K.x) < 450);
    const poi = b ? b.x : near.length ? near.reduce((s, e) => s + e.x, 0) / near.length : null;
    if (poi != null) goal += (poi - goal) * 0.35;
  }
  if (val('deadzone')) { const DZ = 70; if (goal > cam.goal + DZ) cam.goal = goal - DZ; else if (goal < cam.goal - DZ) cam.goal = goal + DZ; } else cam.goal = goal;
  cam.x = val('camfollow') ? cam.x + (cam.goal - cam.x) * (1 - Math.pow(0.88, dt * 60)) : cam.goal;   // 프레임당 12%
  const zt = val('camzoom') ? 1 - 0.12 * Math.min(1, Math.abs(K.vx) / DASH * 1.6) : 1;
  cam.z += (zt - cam.z) * (1 - Math.pow(0.05, dt));
  const half = VW / 2 / cam.z; cam.x = Math.max(half, Math.min(WW - half, cam.x));
}
function step(dt) {
  t += dt; bgm(foes.some(e => e.T.boss) ? 'boss' : 'dungeon');
  speedT += dt; vigT += dt; rollT += dt;
  if (intro) {   // 보스 등장: 1.3초 동안 모두 멈추고 카메라만 보스 쪽으로 감
    intro.t += dt; const b = foes.find(e => e.T.boss); if (b) cam.x += (b.x - 60 - cam.x) * (1 - Math.pow(0.02, dt));
    if (intro.t > 1.3) intro = null; else return;
  }
  if (K.st !== 'land') K.hp = Math.min(100, K.hp + dt * 4);
  if ((bossT -= dt) <= 0 && !foes.some(e => e.T.boss)) {
    bossT = 1e9; const bx = K.x + (K.x < WW / 2 ? 340 : -340); spawn('knight', bx);   // 무대 가운데 쪽에서 나타남
    if (val('bossintro')) intro = { t: 0 };
  }
  if ((spawnT -= dt) <= 0 && foes.filter(e => !e.T.boss && e.st !== 'die').length < 3) {
    side = -side; const x = Math.max(80, Math.min(WW - 80, K.x + side * rnd(420, 560)));
    const kinds = foes.some(e => e.type === 'archer' && e.st !== 'die') ? ['skel', 'ghoul'] : ['skel', 'ghoul', 'archer'];   // 궁수는 한 번에 하나
    spawn(kinds[Math.floor(Math.random() * kinds.length)], x); spawnT = 0.8;
  }
  stepK(dt); foes.forEach(e => stepFoe(e, dt)); stepArrows(dt); stepCape(dt); stepCam(dt);
  // 쓰러진 적: 조각났으면 바로 빠짐, 아니면 쓰러짐 프레임 뒤 시체로
  foes.forEach(e => { if (e.st === 'die' && !e.gone) { const x = it(e.T.who, 'Death'); if (e.at * 12 >= (x ? x.n : 8)) { e.gone = true; corpses.push({ x: e.x, face: e.face, it: x, t: 0 }); } } });
  foes = foes.filter(e => !e.gone);
  corpses.forEach(c => c.t += dt); corpses = val('perm') ? corpses.slice(-PERM_MAX) : corpses.filter(c => c.t < 0.9);
  debris.forEach(p => {
    p.t += dt; if (p.rest) return;
    p.vy += G * 0.8 * dt; p.wx += p.vx * dt; p.wy += p.vy * dt; p.rot += p.vr * dt;
    if (p.wy > GY - 4) { p.wy = GY - 4; if (Math.abs(p.vy) < 140) { p.rest = true; p.rot = Math.round(p.rot / Math.PI) * Math.PI; } else { p.vy *= -0.35; p.vx *= 0.5; p.vr *= 0.5; } }
  });
  debris = val('perm') ? debris.slice(-DEBRIS_MAX) : debris.filter(p => p.t < 1.4);
  decals.forEach(d => d.t += dt); decals = decals.filter(d => d.t < DECAL);
  dust.forEach(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; }); dust = dust.filter(p => p.t < p.life);
  words.forEach(w => w.t += dt); words = words.filter(w => w.t < 0.9);
}
// ── 그리기 ──
const hills = (k, n, h, col, y0, seed) => {   // 먼 묘지 언덕·비석 실루엣(시차)
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, VH);
  const off = cam.x * k; for (let x = 0; x <= VW + 20; x += 20) { const wx = x + off; ctx.lineTo(x, y0 - h * (0.5 + 0.3 * Math.sin(wx * 0.004 + seed) + 0.2 * Math.sin(wx * 0.011 + seed * 2))); }
  ctx.lineTo(VW, VH); ctx.fill();
  for (let i = 0; i < n; i++) { const wx = i * 260 + seed * 40, x = ((wx - off) % (n * 260) + n * 260) % (n * 260) - 60, y = y0 - h * 0.45; ctx.fillRect(x, y - 26, 10, 30); ctx.fillRect(x - 8, y - 18, 26, 6); }
};
function background() {
  const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#120c1c'); g.addColorStop(0.6, '#2a1830'); g.addColorStop(1, '#3a1e26'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = 'rgba(255,230,210,.9)'; circ(620 - cam.x * 0.02, 90, 34); ctx.fillStyle = 'rgba(255,200,190,.08)'; circ(620 - cam.x * 0.02, 90, 70);
  hills(0.15, 6, 90, '#1d1424', 330, 1); hills(0.4, 8, 60, '#171019', 360, 3);
}
function ground() {
  ctx.fillStyle = '#1a1214'; ctx.fillRect(-20, GY, WW + 40, 200);
  ctx.fillStyle = '#2c1d1f'; ctx.fillRect(-20, GY, WW + 40, 6);
  ctx.fillStyle = '#3d2a26'; for (let x = 0; x < WW; x += 37) ctx.fillRect(x, GY + 10 + (x * 7) % 23, 14, 3);
  ctx.fillStyle = '#0d0a0c'; ctx.fillRect(-20, GY - 1, 40, 200); ctx.fillRect(WW - 20, GY - 1, 40, 200);
  decals.forEach(d => {   // 바닥 자국: 4초 그대로, 마지막 1초에 바램
    ctx.globalAlpha = Math.min(1, (DECAL - d.t) / 1);
    if (d.kind === 'blood') { ctx.fillStyle = '#5c0c16'; ctx.beginPath(); ctx.ellipse(d.x, GY + 3, d.w, 4, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#7a1420'; ctx.beginPath(); ctx.ellipse(d.x + 8, GY + 2, d.w * 0.4, 2, 0, 0, 7); ctx.fill(); }
    else { ctx.strokeStyle = '#d8c8b8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(d.x - d.w, GY + 4); ctx.lineTo(d.x + d.w, GY + 1); ctx.stroke(); ctx.strokeStyle = '#2a1a1a'; ctx.beginPath(); ctx.moveTo(d.x - d.w, GY + 6); ctx.lineTo(d.x + d.w, GY + 3); ctx.stroke(); }
  });
  ctx.globalAlpha = 1;
}
function drawCape() {   // 목도리: 마디마다 진행 방향의 수직으로 폭(10→2px)을 줘 띠로 그림
  const L = [], R = [];
  cape.forEach((p, i) => { const q = cape[Math.min(cape.length - 1, i + 1)], o = cape[Math.max(0, i - 1)], dx = q.x - o.x, dy = q.y - o.y, l = Math.hypot(dx, dy) || 1, w = 6 - i * 0.8;
    L.push([p.x - dy / l * w, p.y + dx / l * w]); R.push([p.x + dy / l * w, p.y - dx / l * w]); });
  ctx.fillStyle = '#7a1020'; ctx.strokeStyle = '#2a0508'; ctx.lineWidth = 1.2; ctx.beginPath();
  [...L, ...R.reverse()].forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); ctx.stroke();
}
function drawK() {
  const x = KA(K.an); let f = 0, sx = 1, sy = 1;
  if (K.st === 'idle') { f = val('breath') ? fr(x, t, 7, true) : 0; if (val('breath')) sy = 1 + 0.03 * Math.sin(t * Math.PI * 2 / 2.4); }   // 2.4초 주기 3%
  else if (K.an === 'Run') f = K.st === 'skid' ? 0 : fr(x, t, 14, true);
  else if (K.an === 'Jump') f = K.st === 'land' ? x.n - 1 : K.vy < 0 ? Math.min(2, fr(x, K.at, 12)) : Math.min(x.n - 2, 3 + fr(x, K.at, 10));
  else if (K.st === 'atk') {
    f = Math.min(x.n - 1, Math.floor(K.at * 16)); const hf = hitF(x);
    if (val('exag')) { if (f < hf) { sx = 0.86; sy = 1.1; } else if (f <= hf + 1) { sx = 1.22; sy = 0.9; } }   // 준비는 움츠림, 정점은 늘림
  } else f = fr(x, K.at, K.st === 'dash' ? 22 : 14);
  if (K.st === 'land') { sy *= 0.86; sx *= 1.1; }
  let a = 1; if (K.inv > 0) a = Math.floor(K.inv / BLINK) % 2 ? 0.25 : 0.85;   // 무적: 0.08초 간격 깜빡임
  frame(x, f, K.x, GY + K.y, K.face, { sx, sy, a, line: val('outline') ? '#ffd35a' : null, white: K.st === 'hurt' && K.at < 0.08 });
}
function drawFoe(e) {
  const x = it(e.T.who, e.an) || it(e.T.who, 'Idle'); let f, sx = 1, sy = 1;
  if (e.st === 'walk') f = fr(x, t + e.x * 0.01, e.an === 'Run' ? 14 : 9, true);
  else if (e.st === 'die') f = Math.min(x.n - 1, Math.floor(e.at * 12));
  else f = Math.min(x.n - 1, Math.floor(e.at * 12));
  if (val('wobble') && e.wob < WOB) { const k = Math.exp(-e.wob * 6) * Math.sin(e.wob * 34) * 0.32; sx = 1 + k; sy = 1 - k; }   // 젤리 출렁: ±32%, 0.5초 감쇠
  frame(x, f, e.x, GY, e.face, { sx, sy, line: val('outline') ? (e.T.boss ? '#c84bff' : '#e0405a') : null, white: e.st === 'hurt' && e.at < 0.07 });
}
function drawArrow(a) {
  const x = it('WraithArcher', 'vfx/Arrow/Flight') || it('WraithArcher', 'vfx/Arrow (Flight)'), al = a.dead ? 1 - a.dead / 0.25 : 1;
  ctx.globalAlpha = al; ctx.strokeStyle = '#9fe8ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a.x - Math.sign(a.vx) * 30, a.y); ctx.lineTo(a.x, a.y); ctx.stroke(); ctx.globalAlpha = 1;
  if (x) { const im = img(x.file); if (im) { const f = fr(x, a.t, 16, true), w = 64, h = w * x.h / x.w; ctx.save(); ctx.translate(a.x, a.y); ctx.scale(Math.sign(a.vx), 1); ctx.globalAlpha = al; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(im, f * x.w, 0, x.w, x.h, -w / 2, -h / 2, w, h); ctx.restore(); } }
}
function screenFx() {
  if (val('speedline') && speedT < 0.45) {   // 집중선: 가장자리에서 카이렌 쪽으로 28줄, 0.45초
    const a = 1 - speedT / 0.45, cx = VW / 2 + (K.x - cam.x) * cam.z, cy = GY - 60; ctx.fillStyle = `rgba(255,255,255,${0.55 * a})`;
    for (let i = 0; i < 28; i++) { const ang = i / 28 * 6.283 + Math.sin(i * 7.3) * 0.08, r0 = 170 + 50 * Math.abs(Math.sin(i * 3.1)) + (1 - a) * 40, r1 = 560, w = 0.012 + 0.01 * Math.abs(Math.sin(i * 5));
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0); ctx.lineTo(cx + Math.cos(ang - w) * r1, cy + Math.sin(ang - w) * r1); ctx.lineTo(cx + Math.cos(ang + w) * r1, cy + Math.sin(ang + w) * r1); ctx.fill(); }
  }
  if (val('hurtvig')) {   // 붉은 테두리: 맞은 순간 진하게(0.8초에 걸쳐 빠짐) + 체력이 적을수록 늘 남음
    const low = Math.max(0, (70 - K.hp) / 52), a = Math.min(0.85, Math.max(0, 1 - vigT / 0.8) * 0.75 + low * 0.45);
    if (a > 0.01) { const g = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VW * 0.62); g.addColorStop(0, 'rgba(160,0,20,0)'); g.addColorStop(1, `rgba(190,10,30,${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); }
  }
  if (intro) {   // 보스 등장: 레터박스 + 이름 띠가 미끄러져 들어옴
    const p = Math.min(1, intro.t / 0.25), q = intro.t > 1.05 ? 1 - (intro.t - 1.05) / 0.25 : 1, bh = 54 * p * q;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VW, bh); ctx.fillRect(0, VH - bh, VW, bh);
    const x = -420 + ease3(Math.min(1, intro.t / 0.4)) * 470;
    ctx.globalAlpha = q; ctx.fillStyle = 'rgba(40,6,28,.85)'; ctx.fillRect(x, 190, 420, 64); ctx.fillStyle = '#c84bff'; ctx.fillRect(x, 190, 420, 3); ctx.fillRect(x, 251, 420, 3);
    gtext('저주받은 기사', x + 30, 232, 30, '#f2e6ff', 'left'); gtext('묘지의 파수꾼', x + 250, 232, 15, '#c9a8e0', 'left'); ctx.globalAlpha = 1;
  }
}
function hud() {
  ctx.fillStyle = 'rgba(0,0,0,.5)'; rr(14, 14, 184, 14, 4); ctx.fillStyle = K.hp < 40 ? '#e04050' : '#c8324a'; rr(16, 16, 180 * K.hp / 100, 10, 3);
  gtext('카이렌', 16, 46, 14, '#fff', 'left'); gnum('처치 ', kills, VW - 14, 26, 15, '#fff', 'right');
  const b = foes.find(e => e.T.boss); if (b && !intro) { ctx.fillStyle = 'rgba(0,0,0,.55)'; rr(VW / 2 - 160, VH - 30, 320, 12, 4); ctx.fillStyle = '#9b3bd6'; rr(VW / 2 - 158, VH - 28, 316 * Math.max(0, b.hp) / b.T.hp, 8, 3); gtext('저주받은 기사', VW / 2, VH - 36, 13, '#e8d0ff'); }
}
function draw() {
  base(); ctx.imageSmoothingEnabled = true; background();
  ctx.save();
  if (val('roll') && rollT < 0.6) { const ang = rollA * 0.045 * Math.exp(-rollT * 5) * Math.cos(rollT * 22); ctx.translate(VW / 2, VH / 2); ctx.rotate(ang); ctx.translate(-VW / 2, -VH / 2); }   // 강타: 약 2.6°에서 0.6초 감쇠
  ctx.translate(VW / 2, GY); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -GY);
  ground();
  corpses.forEach(c => frame(c.it, c.it ? c.it.n - 1 : 0, c.x, GY, c.face, { a: val('perm') ? 0.75 : Math.max(0, Math.min(1, (0.9 - c.t) / 0.5)) }));
  debris.forEach(p => { const im = img(p.x.file); if (!im) return; ctx.save(); if (isPx(p.x)) ctx.imageSmoothingEnabled = false; ctx.translate(p.wx, p.wy); ctx.rotate(p.rot); ctx.scale(p.face, 1); ctx.globalAlpha = val('perm') ? (p.rest ? 0.8 : 1) : Math.max(0, Math.min(1, (1.4 - p.t) / 0.4));
    ctx.drawImage(im, p.f * p.x.w + p.sx, p.sy, p.sw, p.sh, -p.sw * p.d / 2, -p.sh * p.d / 2, p.sw * p.d + 0.5, p.sh * p.d + 0.5); ctx.restore(); });
  ctx.fillStyle = 'rgba(0,0,0,.35)'; [K, ...foes].forEach(o => { ctx.beginPath(); ctx.ellipse(o.x, GY + 2, o === K ? 26 : o.T.r + 8, 5, 0, 0, 7); ctx.fill(); });
  foes.forEach(e => { if (e.st !== 'die' || e.at < 1) drawFoe(e); });
  if (K.inv <= 0 || Math.floor(K.inv / BLINK) % 2 === 0) drawCape();
  drawK(); arrows.forEach(drawArrow);
  dust.forEach(p => { const a = 1 - p.t / p.life; ctx.globalAlpha = a * (p.glow ? 1 : 0.55); ctx.fillStyle = p.col; if (p.glow) ctx.globalCompositeOperation = 'lighter'; circ(p.x, p.y, p.r * (p.glow ? 1 : 1 + p.t * 2)); ctx.globalCompositeOperation = 'source-over'; });
  ctx.globalAlpha = 1;
  if (val('deadzone')) { ctx.setLineDash([6, 5]); ctx.strokeStyle = 'rgba(140,220,255,.7)'; ctx.lineWidth = 1.5; ctx.strokeRect(cam.goal - 70, GY - 190, 140, 180); ctx.setLineDash([]); }
  words.forEach(w => { ctx.globalAlpha = 1 - w.t / 0.9; gtext(w.s, w.x, w.y - w.t * 30, w.z, w.col); }); ctx.globalAlpha = 1;
  ctx.restore();
  if (!intro) hud(); screenFx();
  if (!Object.keys(IT).length) gtext('sotd.js 그림 목록이 없습니다', VW / 2, VH / 2, 20, '#fff');
}
function tap() {
  if (intro) return;
  if (K.st === 'atk') { K.buf = 1; return; }
  if (K.st === 'hurt' || K.y < 0) return;
  K.vx = 0; attack();
}
reset();
STAGES.kairen = { step, draw, tap };
})();
