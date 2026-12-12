/* 스킬·상태 시연장: 옆에서 본 성벽 위. 왼쪽 마법사가 1.2초마다 스킬을 쏘고, 오른쪽에 적 6이 일렬로 서서 상태이상에 걸려 있음
   스킬(sk_*): 켜진 특수 스킬(유도탄·겹친 폭발·레이저·탄막·연쇄 번개·관통·분열)만 번갈아 씀. 하나도 없으면 밋밋한 기본 마법탄
     기 모으기·총구 섬광·꼬리·탄피·그을음은 모든 발사에 붙는 꾸밈
   상태(st_*): 허수아비 기절, 오크 화상, 해골 빙결, 슬라임 독, 임프 감전, 박쥐 둔화. 독·화상의 지속 피해는 늘 들어가고 스위치는 겉모습
     마법사 쪽은 회복·보호막·버프 오라. 임프가 2.2초마다 저주탄을 쏨
   도트 그림만 씀(그림체 설정과 상관없음). 누르면 다음 스킬을 바로 씀 */
(() => {
const GY = 404, WX = 104, WY = GY - 44, WALL = 768, CYCLE = 1.2, FIRE = 0.45;   // 바닥, 마법사 위치, 오른쪽 벽, 시전 주기·발사 시점(초)
const TURN = 4.7, CHAIN_GAP = 0.09, SH_MAX = 3, HEAL_EVERY = 0.6, DOT_EVERY = 0.5, ESHOT_EVERY = 2.2;   // 유도 회전(rad/s ≈ 270°), 연쇄 간격, 보호막 버팀 횟수, 회복·지속 피해·적 탄 주기
const SK = [['sk_homing', '유도탄'], ['sk_boom', '겹친 폭발'], ['sk_laser', '예고선 레이저'], ['sk_pattern', '탄막 패턴'], ['sk_chain', '연쇄 번개'], ['sk_pierce', '관통·튕김'], ['sk_split', '분열탄']];
// 상태: [이름, 아이콘, 색, 지속(초)]
const ST = { stun: ['기절', 'stun', '#ffe14d', 3.5], burn: ['화상', 'burn', '#ff7a2e', 4], freeze: ['빙결', 'freeze', '#9fe8ff', 2.4],
  poison: ['중독', 'poison', '#7be05a', 4], shock: ['감전', null, '#bfe6ff', 3.5], slow: ['둔화', 'slow', '#6f9fff', 4] };
const DOT = { burn: 1, poison: 1 };
const FOES = [['dummy', 296, 'stun'], ['orc', 380, 'burn'], ['skeleton', 464, 'freeze'], ['slime', 548, 'poison'], ['imp', 632, 'shock'], ['bat', 716, 'slow']];
let t, ct, cast, ri, shots, es, fx, parts, scars, cases, nums, words, beams, bolts, pend, eT, wiz, foes, shake, lastName;

function reset() {
  t = 0; ct = CYCLE - 0.03; cast = null; ri = 0; eT = 1.0; shake = 0; lastName = '';
  shots = []; es = []; fx = []; parts = []; scars = []; cases = []; nums = []; words = []; beams = []; bolts = []; pend = [];
  wiz = { hp: 100, lag: 100, hurt: 0, sh: SH_MAX, shT: 0, shHit: 0, grow: 0, healT: 0.3 };
  foes = FOES.map(([k, x, st], i) => ({ k, x, st, hp: 100, lag: 100, hurt: 0, ph: i * 0.7, left: ST[st][3] * (0.5 + i * 0.08), gap: 0, tick: 0.2 + i * 0.07, flash: 0, zap: [] }));
}

// ── 도우미 ──
const val2 = id => val(id) > 0;
const has = f => f.left > 0 && (DOT[f.st] || val2('st_' + f.st));   // 실제로 걸려 있음(독·화상은 늘, 나머지는 스위치)
const vis = f => f.left > 0 && val2('st_' + f.st);                  // 겉모습을 보임
const fy = f => f.k === 'bat' ? GY - 62 + Math.sin(f.ph * 2.2) * 9 : GY - 44;
const tip = () => [WX + 30, WY - 4];
const later = (d, fn) => pend.push({ at: t + d, fn });
const say = (s, x, y, col) => words.push({ s, x, y, col: col || '#ffe14d', t: 0 });
const addFx = (dir, n, x, y, s, fps = 16, o = {}) => fx.push({ dir, n, x, y, s, fps, t: -(o.delay || 0), add: o.add, flip: o.flip, rot: o.rot || 0 });
const near = (s, f) => Math.abs(s.x - f.x) < 22 && Math.abs(s.y - fy(f)) < 36;
function img(rel, x, y, w, h, alpha = 1, add = false) {
  const im = pxi(rel); if (!im) return false;
  const a = ctx.globalAlpha, op = ctx.globalCompositeOperation; ctx.globalAlpha = a * alpha; if (add) ctx.globalCompositeOperation = 'lighter';
  ctx.drawImage(im, Math.round(x - w / 2), Math.round(y - h / 2), w, h); ctx.globalAlpha = a; ctx.globalCompositeOperation = op; return true;
}
// 지그재그 번개 점(시작·끝 사이를 n칸으로 나눠 옆으로 흔듦)
function jag(x1, y1, x2, y2, n, amp) {
  const P = [[x1, y1]], dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
  for (let i = 1; i < n; i++) { const k = i / n, o = (Math.random() - 0.5) * 2 * amp; P.push([x1 + dx * k - dy / L * o, y1 + dy * k + dx / L * o]); }
  P.push([x2, y2]); return P;
}
function strokePts(P, w, col, a = 1) {
  ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineJoin = 'miter'; ctx.beginPath(); P.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); ctx.globalAlpha = 1;
}

// ── 피해 ──
function hurtFoe(f, dmg, dot) {
  f.hp -= dmg;
  if (dot) { if (val2('st_dotnum')) nums.push({ s: String(dmg), x: f.x + 16, y: fy(f) - 20, t: 0, col: ST[f.st][2], k: 'dot' }); }
  else { f.hurt = 0.2; nums.push({ s: String(dmg), x: f.x + (Math.random() - 0.5) * 16, y: fy(f) - 22, t: 0, k: 'hit' }); }
  if (f.hp <= 0) { f.hp = 100; f.lag = 100; addFx('effects/death_poof/death_poof', 4, f.x, fy(f), 96, 12); }
}
// 맞은 자리: 불꽃 + (켜면) 바닥 그을음
function impact(x, y, big) {
  addFx(big ? 'effects/magic_missile_hit/magic_missile_hit' : 'effects/hit_spark/hit_spark', 4, x, y, big ? 96 : 64, 18, { add: true });
  snd('magic_hit', 0.18, 1 + Math.random() * 0.2);
  if (val2('sk_scorch')) { scars.push({ x, w: big ? 112 : 64, t: 0 }); if (scars.length > 14) scars.shift(); }
}
function hitShot(s, f) { hurtFoe(f, 6 + Math.floor(Math.random() * 6)); impact(s.x, s.y, false); }

// ── 발사 ──
const mk = (x, y, ang, sp, k, o = {}) => ({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, sp, k, tg: o.tg || null, g: o.g || 0, hit: new Set(o.hit || []), tr: [], age: 0, bounce: o.bounce || 0, col: o.col || '#6fd0ff', sz: o.sz || 48 });
function rotation() { const L = SK.filter(s => val2(s[0])); return L.length ? L : [['basic', '기본 마법탄']]; }
function startCast() {
  const L = rotation(), s = L[ri++ % L.length]; ct = 0;
  cast = { id: s[0], ko: s[1], t: 0, fired: false, seed: Array.from({ length: 12 }, (_, i) => i * 0.52 + Math.random() * 0.4) };
  lastName = s[1];
}
function eject(n) {   // 탄피: 마법사 등 뒤로 튀어 바닥에 남음
  for (let i = 0; i < n; i++) cases.push({ x: WX - 4, y: WY - 6, vx: -(70 + Math.random() * 110), vy: -(220 + Math.random() * 120), r: 0, vr: (Math.random() - 0.5) * 30, t: 0, rest: false });
  while (cases.length > 16) cases.shift();
}
function fire(id) {
  const [tx, ty] = tip();
  if (val2('sk_muzzle')) fx.push({ k: 'muzzle', x: tx + 6, y: ty, t: 0 });
  if (val2('sk_casing')) eject(id === 'sk_pattern' ? 3 : 1);
  snd('magic_cast', 0.22);
  if (id === 'basic') shots.push(mk(tx, ty, 0, 520, 'bolt'));
  else if (id === 'sk_homing') [[-2.0, 1], [-1.2, 3], [1.1, 5]].forEach(([a, i]) => shots.push(mk(tx, ty, a, 360, 'homing', { tg: foes[i], col: '#c58bff' })));
  else if (id === 'sk_boom') {   // 포물선으로 슬라임에게 던짐
    const f = foes[3], T = 0.55, vy = -380, g = 2 * (fy(f) - ty - vy * T) / (T * T), s = mk(tx, ty, 0, 0, 'lob', { tg: f, g, col: '#ff9a3a', sz: 64 });
    s.vx = (f.x - tx) / T; s.vy = vy; shots.push(s);
  } else if (id === 'sk_laser') beams.push({ t: 0, tick: 0 });
  else if (id === 'sk_pattern') {
    for (let i = -3; i <= 3; i++) shots.push(mk(tx, ty, i * 0.17, 360, 'pat', { col: '#ffd84a', sz: 32 }));   // 부채꼴 7발(±30°)
    for (let i = 0; i < 12; i++) later(0.12 + i * 0.04, () => { const [x, y] = tip(); shots.push(mk(x + 24, y, i * 0.62, 300, 'pat', { col: '#ff7ad9', sz: 32 })); });   // 나선 12발
  } else if (id === 'sk_chain') {
    const n = 3 + Math.floor(Math.random() * 3); let px = tx, py = ty;   // 3~5회
    for (let i = 0; i < n; i++) {
      const f = foes[i], x1 = px, y1 = py; px = f.x; py = fy(f);
      later(i * CHAIN_GAP, () => { bolts.push({ x1, y1, x2: f.x, y2: fy(f), t: 0, P: null }); hurtFoe(f, 9); addFx('effects/lightning_strike/lightning_strike', 4, f.x, fy(f) - 10, 96, 16, { add: true }); if (val2('sk_scorch')) scars.push({ x: f.x, w: 64, t: 0 }); snd('magic_hit', 0.2, 1.5); if (i === n - 1) say('연쇄 ' + n + '회!', f.x, fy(f) - 70, '#bfe6ff'); });
    }
  } else if (id === 'sk_pierce') shots.push(mk(tx, ty, 0, 560, 'pierce', { bounce: 1, col: '#8affc8', sz: 64 }));
  else if (id === 'sk_split') shots.push(mk(tx, ty, 0, 480, 'split', { col: '#ffb14a', sz: 64 }));
}
// 겹친 폭발: 큰 폭발 → 작은 폭발 4개(시차) → 충격 링 → 파편 → 연기
function explode(x, y) {
  addFx('effects/explosion_8f/explosion_8f', 8, x, y - 10, 160, 18, { add: true });
  addFx('effects/shockwave/shockwave', 4, x, y, 192, 12, { add: true, delay: 0.05 });
  [[-42, -26], [38, -34], [-20, 22], [46, 18]].forEach(([dx, dy], i) => addFx('effects/explosion/explosion', 4, x + dx, y + dy, 64, 14, { add: true, delay: 0.07 * (i + 1) }));
  [[-30, -40], [24, -52], [0, -30]].forEach(([dx, dy], i) => addFx('effects/smoke/smoke', 4, x + dx, y + dy, 96, 6, { delay: 0.3 + i * 0.08 }));
  for (let i = 0; i < 14; i++) { const a = -Math.PI * Math.random(), sp = 160 + Math.random() * 260; parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 900, t: 0, life: 0.9, col: ['#ffd84a', '#ff7a2e', '#5a4a4a'][i % 3], sz: 4 + (i % 3) * 2 }); }
  foes.forEach(f => { if (Math.abs(f.x - x) < 110) hurtFoe(f, Math.abs(f.x - x) < 20 ? 24 : 12); });
  if (val2('sk_scorch')) scars.push({ x, w: 128, t: 0 });
  shake = 0.3; snd('explosion', 0.35); say('쾅!', x, y - 90, '#ffb14a');
}

// ── 한 프레임 ──
function stepShots(dt) {
  shots = shots.filter(s => {
    s.age += dt;
    if (s.k === 'homing' && s.age > 0.12) {   // 회전 속도 한계 안에서 표적 쪽으로 꺾음
      const want = Math.atan2(fy(s.tg) - s.y, s.tg.x - s.x), cur = Math.atan2(s.vy, s.vx);
      let d = want - cur; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      const a = cur + Math.max(-TURN * dt, Math.min(TURN * dt, d)), sp = Math.min(560, s.sp + s.age * 300); s.vx = Math.cos(a) * sp; s.vy = Math.sin(a) * sp;
    }
    s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt;
    s.tr.push([s.x, s.y]); if (s.tr.length > 12) s.tr.shift();
    if (s.k === 'pierce' && s.bounce && s.vx > 0 && s.x >= WALL - 10) {   // 벽에서 튕김: 맞은 목록을 비워 돌아오며 다시 맞힘
      s.bounce--; s.vx = -s.vx * 0.9; s.vy = -150; s.hit.clear(); impact(WALL - 10, s.y, false); say('튕김!', WALL - 30, s.y - 40, '#8affc8');
    }
    for (const f of foes) {
      if (s.hit.has(f) || (s.tg && s.tg !== f) || !near(s, f)) continue;
      if (s.k === 'lob') { if (s.vy < 0) continue; explode(f.x, fy(f)); return false; }
      if (s.k === 'pierce') { s.hit.add(f); hitShot(s, f); if (s.hit.size === 2) say('관통!', f.x, fy(f) - 70, '#8affc8'); continue; }
      if (s.k === 'split') {
        hitShot(s, f); say('분열!', f.x, fy(f) - 70, '#ffb14a');
        [-0.9, -0.45, 0, 0.45, 0.9].forEach(a => shots.push(mk(s.x, s.y, a, 380, 'mini', { hit: [f], col: '#ffd84a', sz: 32 })));
        return false;
      }
      hitShot(s, f); return false;
    }
    return s.age < 3 && s.x > -40 && s.x < 840 && s.y > -40 && s.y < GY + 20;
  });
}
function stepFoes(dt) {
  foes.forEach(f => {
    f.hurt = Math.max(0, f.hurt - dt); f.flash = Math.max(0, f.flash - dt); f.lag += (f.hp - f.lag) * Math.min(1, dt * 4);
    const frozen = has(f) && (f.st === 'freeze' || f.st === 'stun');
    f.ph += dt * (frozen ? 0 : has(f) && f.st === 'slow' ? 0.3 : 1);   // 빙결·기절은 멈춤, 둔화는 0.3배
    if (f.left > 0) {
      f.left -= dt;
      if (f.left <= 0) {   // 풀림. 빙결은 깨지며 얼음 조각
        f.gap = 0.7;
        if (f.st === 'freeze' && val2('st_freeze')) {
          for (let i = 0; i < 12; i++) { const a = -Math.PI * Math.random(), sp = 120 + Math.random() * 180; parts.push({ x: f.x, y: fy(f), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 800, t: 0, life: 0.8, col: i % 2 ? '#d8f6ff' : '#7fc8ff', sz: 5 }); }
          addFx('effects/frost_nova/frost_nova', 4, f.x, fy(f), 96, 14, { add: true }); say('깨짐!', f.x, fy(f) - 70, '#bfefff'); snd('freeze', 0.3);
        }
      }
    } else if ((f.gap -= dt) <= 0) { f.left = ST[f.st][3]; f.flash = 0.35; }   // 다시 걸림
    if (has(f) && DOT[f.st] && (f.tick -= dt) <= 0) { f.tick += DOT_EVERY; hurtFoe(f, 2 + Math.floor(Math.random() * 3), true); }
    if (vis(f) && f.st === 'shock' && Math.floor(t / 0.06) !== f.zt) {   // 감전: 몸 둘레 작은 번개를 0.06초마다 새로
      f.zt = Math.floor(t / 0.06); const y = fy(f);
      f.zap = [0, 1].map(i => jag(f.x - 26 + Math.random() * 14, y - 30 + Math.random() * 50, f.x + 12 + Math.random() * 14, y - 30 + Math.random() * 50, 5, 7));
    }
  });
}
function stepWiz(dt) {
  wiz.hurt = Math.max(0, wiz.hurt - dt); wiz.shHit = Math.max(0, wiz.shHit - dt); wiz.grow = Math.max(0, wiz.grow - dt); wiz.lag += (wiz.hp - wiz.lag) * Math.min(1, dt * 4);
  const shOn = val2('st_shield');
  if (shOn && wiz.sh === 0 && (wiz.shT -= dt) <= 0) { wiz.sh = SH_MAX; wiz.grow = 0.3; }
  if (val2('st_heal') && (wiz.healT -= dt) <= 0) { wiz.healT += HEAL_EVERY; wiz.hp = Math.min(100, wiz.hp + 4); nums.push({ s: '+4', x: WX + 18, y: WY - 30, t: 0, k: 'heal' }); if ((wiz.healN = (wiz.healN || 0) + 1) % 3 === 1) words.push({ s: 'heal', x: WX - 30, y: WY - 96, t: 0, img: 'ui/words/heal' }); }   // 세 번에 한 번 HEAL 글자 그림
  // 임프의 저주탄
  if ((eT -= dt) <= 0) { eT += ESHOT_EVERY; const f = foes[4]; es.push({ x: f.x - 24, y: GY - 56, vx: -420 }); addFx('effects/hit_spark/hit_spark', 4, f.x - 24, GY - 56, 32, 16, { add: true }); }
  es = es.filter(s => {
    s.x += s.vx * dt;
    if (shOn && wiz.sh > 0 && s.x <= WX + 56) {   // 보호막이 막음: 금이 가다 세 번째에 깨짐
      wiz.sh--; wiz.shHit = 0.25; addFx('effects/hit_spark/hit_spark', 4, s.x, s.y, 64, 18, { add: true }); words.push({ s: 'block', x: WX, y: WY - 80, t: 0, img: 'ui/words/block' });
      if (wiz.sh === 0) { wiz.shT = 1.6; say('깨짐!', WX, WY - 104, '#9fdcff'); for (let i = 0; i < 14; i++) { const a = Math.PI * 2 * i / 14; parts.push({ x: WX + Math.cos(a) * 54, y: WY + Math.sin(a) * 54, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160 - 60, g: 700, t: 0, life: 0.7, col: '#bfe9ff', sz: 5 }); } snd('break_crystal', 0.3); }
      else snd('hit', 0.2, 1.6);
      return false;
    }
    if (s.x <= WX + 14) { wiz.hp -= 12; wiz.hurt = 0.3; nums.push({ s: '-12', x: WX, y: WY - 40, t: 0, k: 'wiz' }); addFx('effects/curse_orb_hit/curse_orb_hit', 4, s.x, s.y, 64, 14); snd('hit', 0.25); if (wiz.hp <= 0) wiz.hp = 100; return false; }
    return true;
  });
}
function step(dt) {
  t += dt; bgm('dungeon'); shake = Math.max(0, shake - dt);
  ct += dt; if (ct >= CYCLE) startCast();
  if (cast) { cast.t += dt; if (!cast.fired && cast.t >= FIRE) { cast.fired = true; fire(cast.id); } if (cast.t > 1.1) cast = null; }
  const due = pend.filter(p => t >= p.at); pend = pend.filter(p => t < p.at); due.forEach(p => p.fn());
  stepShots(dt); stepFoes(dt); stepWiz(dt);
  beams = beams.filter(b => {   // 굵은 빔 0.3초(0.1초마다 모두에게 피해) + 잔광 0.3초
    b.t += dt; if (b.t < 0.3 && (b.tick -= dt) <= 0) { b.tick += 0.1; foes.forEach(f => { hurtFoe(f, 4); addFx('effects/hit_spark/hit_spark', 4, f.x - 10, WY - 4, 48, 20, { add: true }); }); }
    return b.t < 0.6;
  });
  bolts = bolts.filter(b => { b.t += dt; if (!b.P || Math.floor(b.t / 0.04) !== b.f) { b.f = Math.floor(b.t / 0.04); b.P = jag(b.x1, b.y1, b.x2, b.y2, 9, 14); } return b.t < 0.28; });
  fx = fx.filter(e => { if (e.k === 'muzzle') return (e.t += dt) < 0.12; return (e.t += dt) * e.fps < e.n; });
  parts = parts.filter(p => { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > GY + 8) { p.y = GY + 8; p.vy *= -0.3; p.vx *= 0.7; } return p.t < p.life; });
  cases.forEach(c => {
    c.t += dt; if (c.rest) return;
    c.vy += 1300 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.r += c.vr * dt;
    if (c.y >= GY + 6) { c.y = GY + 6; c.vy = -c.vy * 0.4; c.vx *= 0.6; c.vr *= 0.5; if (Math.abs(c.vy) < 60) { c.rest = true; c.r = Math.round(c.r / Math.PI) * Math.PI + Math.PI / 2; } else snd('coin', 0.05, 1.8); }
  });
  cases = cases.filter(c => c.t < 10); scars = scars.filter(s => (s.t += dt) < 7);
  nums = nums.filter(n => (n.t += dt) < 0.9); words = words.filter(w => (w.t += dt) < 0.8);
}

// ── 그리기 ──
function drawBg() {
  ctx.fillStyle = '#1a1430'; ctx.fillRect(0, 0, VW, VH);
  const bg = pxi('backgrounds/castle/castle_night'); if (bg) ctx.drawImage(bg, -40, 0, 880, 450);
  else { ctx.fillStyle = '#3b3550'; ctx.fillRect(0, GY - 40, VW, VH); }
  const wl = pxi('tiles/dungeon/wall');   // 오른쪽 벽(관통탄이 튕기는 곳)
  for (let y = GY - 160; y < GY + 16; y += 32) if (wl) ctx.drawImage(wl, WALL, y, 32, 32); else { ctx.fillStyle = '#4a4458'; ctx.fillRect(WALL, y, 32, 32); }
  if (wl) for (let y = GY - 160; y < GY + 16; y += 32) ctx.drawImage(wl, WALL + 32, y, 32, 32);
}
function drawScars() {
  const im = pxi('objects/decals/scorch');
  scars.forEach(s => {
    const hot = Math.max(0, 1 - s.t / 1.2), fade = s.t < 4 ? 1 : 1 - (s.t - 4) / 3;
    if (im) { ctx.globalAlpha = fade; ctx.drawImage(im, Math.round(s.x - s.w / 2), Math.round(GY + 4 - s.w / 4), s.w, Math.round(s.w / 2)); }
    if (hot > 0) { ctx.globalAlpha = hot * 0.8; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ff7a2e'; ctx.beginPath(); ctx.ellipse(s.x, GY + 6, s.w * 0.32, s.w * 0.1, 0, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
    ctx.globalAlpha = 1;
  });
}
function drawCases() {
  cases.forEach(c => {
    ctx.save(); ctx.translate(Math.round(c.x), Math.round(c.y)); ctx.rotate(c.r); ctx.globalAlpha = c.t > 8 ? 1 - (c.t - 8) / 2 : 1;
    ctx.fillStyle = '#a8703f'; ctx.fillRect(-4, -8, 8, 16); ctx.fillStyle = '#f2c14e'; ctx.fillRect(-4, -8, 6, 14); ctx.fillStyle = '#fff0a0'; ctx.fillRect(-2, -6, 2, 8); ctx.fillStyle = '#8be0ff'; ctx.fillRect(-4, -8, 8, 3);
    ctx.restore();
  });
  ctx.globalAlpha = 1;
}
function shadow(x, w) { img('objects/decals/shadow_medium', x, GY + 6, w, Math.round(w / 2), 0.7); }
// 캐릭터 몸: 발 아래(GY)를 축으로 기울이고, 덧칠(색, 투명도) 목록을 위에 겹침
// 덧칠을 미리 섞어 둔 그림(투명도 섞기를 매 프레임 하지 않아 화면이 늘 똑같이 나옴)
const MIX = {};
function mixOf(rel, im, ov) {
  const key = rel + ov.map(([c, a]) => c + a.toFixed(2)).join(); let c = MIX[key]; if (c) return c;
  c = MIX[key] = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
  ov.forEach(([col, a]) => { x.globalAlpha = a; x.drawImage(col === '#fff' ? whiteOf(im) : tintOf(im, col), 0, 0); }); return c;
}
function body(rel, x, y, flip, rot, ov) {
  const im = pxi(rel); if (!im) return; ov = ov.filter(([, a]) => a > 0);
  ctx.save(); ctx.translate(Math.round(x), GY); if (rot) ctx.rotate(rot); if (flip) ctx.scale(-1, 1);
  ctx.drawImage(ov.length ? mixOf(rel, im, ov) : im, -48, Math.round(y - GY - 48), 96, 96); ctx.restore();
}
function drawWiz() {
  const aura = val2('st_aura');
  if (aura) {   // 발밑 고리 + 솟는 화살표
    ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 3; ctx.globalAlpha = 0.85; ctx.setLineDash([10, 6]); ctx.lineDashOffset = -t * 40;
    ctx.beginPath(); ctx.ellipse(WX, GY + 4, 46, 12, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    img(`effects/status_buff/status_buff_${1 + Math.floor(t * 8) % 4}`, WX, GY - 8, 96, 96, 1, true);
  }
  shadow(WX, 64);
  let rel = `characters/wizard_combat/wizard_idle_${1 + Math.floor(t * 5) % 4}`;
  if (wiz.hurt > 0) rel = `characters/wizard_combat/wizard_hurt_${1 + Math.min(3, Math.floor((0.3 - wiz.hurt) / 0.075))}`;
  else if (cast && cast.t < FIRE + 0.25) rel = `characters/wizard_combat/wizard_attack_${cast.t < FIRE ? 1 + Math.min(2, Math.floor(cast.t / 0.15)) : 4}`;
  body(rel, WX, WY, false, 0, [['#fff', wiz.hurt > 0.2 ? 0.8 : 0]]);
  if (aura) for (let i = 0; i < 4; i++) {   // 위로 솟는 화살표
    const p = (t * 0.9 + i / 4) % 1, x = WX - 30 + i * 20, y = GY - 10 - p * 80; ctx.globalAlpha = 1 - p; ctx.fillStyle = '#ffe14d';
    ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x + 7, y); ctx.lineTo(x + 3, y); ctx.lineTo(x + 3, y + 7); ctx.lineTo(x - 3, y + 7); ctx.lineTo(x - 3, y); ctx.lineTo(x - 7, y); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  }
  if (val2('st_heal')) {   // 몸에 초록 빛 + 십자 반짝이가 위로
    img(`effects/heal/heal_${1 + Math.floor(t * 8) % 4}`, WX, WY + 20, 96, 96, 0.5, true);
    for (let i = 0; i < 6; i++) {
      const p = (t * 0.8 + i / 6) % 1, x = WX + Math.sin(i * 2.3) * 26, y = WY + 26 - p * 80, s = 3; ctx.globalAlpha = 1 - p; ctx.fillStyle = '#9dff7a';
      ctx.fillRect(Math.round(x - s), Math.round(y - s * 3), s * 2, s * 6); ctx.fillRect(Math.round(x - s * 3), Math.round(y - s), s * 6, s * 2);
    }
    ctx.globalAlpha = 1;
  }
  if (val2('st_shield') && wiz.sh > 0) {   // 보호막: 금(맞은 횟수만큼)과 맞을 때 번쩍
    const k = wiz.grow > 0 ? Math.max(0, 1 - wiz.grow / 0.3) : 1;
    const R = 58 * k;   // 둥근 막: 옅은 안쪽 + 밝은 테두리 + 위쪽 반사광
    ctx.fillStyle = 'rgba(110,190,255,.16)'; circ(WX, WY, R); ctx.strokeStyle = '#8fd8ff'; ctx.lineWidth = 3; ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 5);
    ctx.beginPath(); ctx.arc(WX, WY, R, 0, 7); ctx.stroke(); ctx.globalAlpha = 0.8; ctx.strokeStyle = '#e8fbff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(WX, WY, Math.max(0, R - 7), -2.5, -1.7); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    const CR = [[[-30, -40], [-18, -22], [-24, -6]], [[34, -30], [20, -16], [30, 4], [22, 18]], [[-8, 46], [4, 30], [-6, 18]]];
    CR.slice(0, SH_MAX - wiz.sh).forEach(P => strokePts(P.map(([x, y]) => [WX + x, WY + y]), 2, '#eaffff', 0.9));
    if (wiz.shHit > 0) { ctx.globalAlpha = wiz.shHit / 0.25; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(WX, WY, 56, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  }
}
function drawCharge() {
  if (!val2('sk_charge') || !cast || cast.fired) return;
  const k = Math.min(1, cast.t / FIRE), [tx, ty] = tip(), col = k < 0.34 ? '#6fd0ff' : k < 0.67 ? '#c58bff' : '#ffffff';   // 단계별 색: 파랑 → 보라 → 흰빛
  ctx.globalCompositeOperation = 'lighter';
  cast.seed.forEach((a, i) => {   // 빛 입자가 지팡이 끝으로 빨려 듦
    const r = 70 * (1 - ((k * 1.6 + i / 12) % 1)), x = tx + Math.cos(a * 6) * r, y = ty + Math.sin(a * 6) * r;
    ctx.fillStyle = col; ctx.globalAlpha = 0.9; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
  });
  ctx.globalAlpha = 0.5; ctx.fillStyle = col; circ(tx, ty, 6 + 16 * k); ctx.globalAlpha = 1;
  img(`effects/magic_orb/magic_orb_${1 + Math.floor(t * 12) % 4}`, tx, ty, k < 0.5 ? 32 : 64, k < 0.5 ? 32 : 64, 1, true);
  ctx.globalCompositeOperation = 'source-over';
}
function drawTelegraph() {
  if (!cast || cast.id !== 'sk_laser' || cast.fired) return;
  const k = cast.t / FIRE, [tx, ty] = tip(), w = 1 + k * 3;   // 가는 예고선이 깜박이며 점점 굵어짐
  ctx.globalAlpha = 0.5 + 0.5 * (Math.floor(t * 20) % 2); ctx.fillStyle = '#ff4a5a'; ctx.fillRect(tx, Math.round(ty - w / 2), WALL - tx, Math.ceil(w));
  ctx.globalAlpha = 1; img(`effects/telegraph_line/telegraph_line_${1 + Math.floor(k * 7.99)}`, WALL - 20, ty, 32, 32);
}
function drawBeams() {
  const [tx, ty] = tip();
  beams.forEach(b => {
    ctx.globalCompositeOperation = 'lighter';
    if (b.t < 0.3) {
      const h = 26 - b.t * 20 + Math.sin(t * 60) * 3;
      ctx.fillStyle = '#3a8cff'; ctx.globalAlpha = 0.7; ctx.fillRect(tx, ty - h, WALL - tx, h * 2);
      ctx.fillStyle = '#8fe0ff'; ctx.globalAlpha = 1; ctx.fillRect(tx, ty - h * 0.55, WALL - tx, h * 1.1);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(tx, ty - h * 0.2, WALL - tx, h * 0.4);
      ctx.fillStyle = '#bfefff'; circ(tx, ty, h * 1.1);
    } else { ctx.globalAlpha = 1 - (b.t - 0.3) / 0.3; ctx.fillStyle = '#8fe0ff'; ctx.fillRect(tx, ty - 3, WALL - tx, 6); }   // 잔광
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  });
}
function drawShots() {
  const trail = val2('sk_trail');
  shots.forEach(s => {
    if (trail && s.tr.length > 1) {   // 점점 가늘어지는 리본
      ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (let i = 1; i < s.tr.length; i++) { const k = i / s.tr.length; ctx.strokeStyle = s.col; ctx.globalAlpha = k * 0.9; ctx.lineWidth = Math.max(1, (s.sz / 64) * 14 * k); ctx.beginPath(); ctx.moveTo(s.tr[i - 1][0], s.tr[i - 1][1]); ctx.lineTo(s.tr[i][0], s.tr[i][1]); ctx.stroke(); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'butt';
    }
    const a = Math.atan2(s.vy, s.vx), f = 1 + Math.floor(t * 12 + s.x * 0.01) % 4;
    const rel = s.k === 'lob' ? `effects/fireball_8f/fireball_8f_${1 + Math.floor(t * 16) % 8}` : s.k === 'homing' ? `effects/proj_curse_orb/proj_curse_orb_${f}`
      : s.k === 'pat' || s.k === 'mini' ? `effects/magic_orb/magic_orb_${f}` : s.k === 'pierce' ? `effects/holy_arrow/holy_arrow_${f}` : s.k === 'split' ? `effects/fireball/fireball_${f}` : `effects/proj_magic_missile/proj_magic_missile_${f}`;
    sprPx(rel, Math.round(s.x), Math.round(s.y), s.sz, false, false, a);
  });
  es.forEach(s => sprPx(`effects/proj_curse_orb/proj_curse_orb_${1 + Math.floor(t * 12) % 4}`, Math.round(s.x), Math.round(s.y), 48, true));
}
function drawFx() {
  fx.forEach(e => {
    if (e.k === 'muzzle') {   // 총구 섬광: 첫 2프레임 크게, 다음 2프레임 작게
      const big = e.t < 0.05; ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = '#fff6c0'; ctx.globalAlpha = 1 - e.t / 0.12; circ(e.x, e.y, big ? 26 : 14);
      ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? (big ? 12 : 6) : (big ? 46 : 24), a = i * Math.PI / 5; ctx.lineTo(e.x + Math.cos(a) * r * (a === 0 ? 1.4 : 1), e.y + Math.sin(a) * r * 0.7); } ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1; img(`effects/hit_spark/hit_spark_${big ? 1 : 2}`, e.x + 10, e.y, 64, 64, 1, true); ctx.globalCompositeOperation = 'source-over'; return;
    }
    if (e.t < 0) return;
    const fr = 1 + Math.min(e.n - 1, Math.floor(e.t * e.fps));
    if (e.add) ctx.globalCompositeOperation = 'lighter';
    sprPx(`${e.dir}_${fr}`, Math.round(e.x), Math.round(e.y), e.s, e.flip, false, e.rot);
    ctx.globalCompositeOperation = 'source-over';
  });
  bolts.forEach(b => { if (!b.P) return; const a = 1 - b.t / 0.28; ctx.globalCompositeOperation = 'lighter'; strokePts(b.P, 7, '#4a8cff', a * 0.7); strokePts(b.P, 3, '#ffffff', a); ctx.globalCompositeOperation = 'source-over'; });
  parts.forEach(p => { ctx.globalAlpha = Math.min(1, (p.life - p.t) / 0.3); ctx.fillStyle = p.col; ctx.fillRect(Math.round(p.x - p.sz / 2), Math.round(p.y - p.sz / 2), p.sz, p.sz); });
  ctx.globalAlpha = 1;
}
function drawFoe(f) {
  const v = vis(f), st = f.st, y = fy(f), x = f.x + (v && st === 'shock' ? Math.round(noise(t * 3, f.x) * 3) : 0);
  shadow(f.x, f.k === 'bat' ? 40 : 64);
  if (v && st === 'freeze') img('objects/decals/frost', f.x, GY + 6, 96, 48, 0.9);
  if (v && st === 'slow') img('objects/decals/goo', f.x, GY + 6, 80, 40, 0.9);
  const hurt = f.hurt > 0 && !(v && st === 'freeze'), fr = 1 + Math.floor(f.ph * 6) % 4;
  const rel = f.k === 'dummy' ? (hurt ? 'characters/props/training_dummy_hit' : 'characters/props/training_dummy') : `characters/${f.k}_combat/${f.k}_${hurt ? 'hurt' : 'idle'}_${hurt ? 1 + Math.min(3, Math.floor((0.2 - f.hurt) * 20)) : fr}`;
  const ov = [];
  if (v && st === 'poison') ov.push(['#5bd94a', 0.55]);
  if (v && st === 'burn') ov.push(['#ff4a2a', Math.floor(t * 8) % 2 ? 0.6 : 0.15]);   // 붉게 깜빡임
  if (v && st === 'freeze') ov.push(['#a8e8ff', 0.7]);
  if (v && st === 'slow') ov.push(['#5f7fff', 0.4]);
  if (v && st === 'shock' && Math.floor(t * 14) % 3 === 0) ov.push(['#fff', 0.6]);
  if (f.hurt > 0.14) ov.push(['#fff', 0.8]);
  body(rel, x, y, f.k !== 'dummy', v && st === 'stun' ? Math.sin(t * 5) * 0.14 : 0, ov);
  if (!v) return;
  ctx.globalCompositeOperation = 'lighter';
  if (st === 'burn') { pxLoop('effects/status_burn/status_burn', 4, x, y + 6, 64, 10); pxLoop('effects/status_burn/status_burn', 4, x + 10, y - 14, 32, 12); }
  if (st === 'poison') pxLoop('effects/status_poison/status_poison', 4, x, y - 18, 64, 7);
  if (st === 'freeze') img(`effects/status_freeze/status_freeze_${1 + Math.floor(t * 4) % 4}`, x, y + 10, 96, 96, 0.75);
  if (st === 'stun') pxLoop('effects/status_stun/status_stun', 4, x, y - 44, 64, 10);
  if (st === 'shock') { f.zap.forEach(P => { strokePts(P, 4, '#4a8cff', 0.7); strokePts(P, 2, '#ffffff', 1); }); pxLoop('effects/lightning_ball/lightning_ball', 4, x + 14, y - 22, 32, 14); }
  ctx.globalCompositeOperation = 'source-over';
  if (st === 'slow') for (let i = 0; i < 3; i++) {   // 끈적한 방울이 몸에서 흘러내림
    const p = (t * 0.5 + i / 3) % 1, dx = -14 + i * 14, dy = y - 10 + p * (GY - y + 6);
    ctx.fillStyle = '#6f9fff'; ctx.globalAlpha = 0.9; ctx.fillRect(Math.round(x + dx - 3), Math.round(dy - 4), 6, 8); ctx.fillRect(Math.round(x + dx - 2), Math.round(dy - 7), 4, 3); ctx.globalAlpha = 1;
  }
  if (f.flash > 0) { ctx.strokeStyle = ST[st][2]; ctx.lineWidth = 3; ctx.globalAlpha = f.flash / 0.35; ctx.beginPath(); ctx.arc(f.x, y, 30 + (0.35 - f.flash) * 120, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  gtext(ST[st][0], f.x, GY + 32, 14, ST[st][2]);
}
// 상태 아이콘 + 남은 시간 고리
function icon(name, x, y, frac, secs, col) {
  if (name && !img('icons/status/' + name, x, y, 32, 32)) return;
  if (!name) {   // 감전 아이콘(팩에 없음): 파란 판 + 번개 그림
    ctx.fillStyle = '#1d2a5a'; rr(x - 14, y - 14, 28, 28, 5); ctx.strokeStyle = '#9fdcff'; ctx.lineWidth = 2; ctx.strokeRect(x - 13, y - 13, 26, 26);
    img(`effects/lightning_ball/lightning_ball_${1 + Math.floor(t * 12) % 4}`, x, y, 32, 32);
  }
  if (frac == null) return;
  ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 19, 0, 7); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 19, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); ctx.stroke();
  gtext(secs.toFixed(1), x + 18, y + 20, 11, '#fff', 'left');
}
function drawHud() {
  const icons = val2('st_icons');
  foes.forEach(f => {
    const by = GY - 128; pxBar(f.x - 26, by, 52, f.hp / 100, 'red', f.lag / 100, 1);
    if (icons && has(f)) icon(ST[f.st][1], f.x, by - 22, f.left / ST[f.st][3], f.left, ST[f.st][2]);
  });
  pxBar(WX - 30, GY - 128, 60, wiz.hp / 100, 'green', wiz.lag / 100, 1);
  if (icons) { const L = [['attack_up', 'st_aura'], ['shield', 'st_shield'], ['regen', 'st_heal']].filter(([, id]) => val2(id)); L.forEach(([n], i) => icon(n, WX + (i - (L.length - 1) / 2) * 36, GY - 150)); }
  nums.forEach(n => {
    const p = n.t / 0.9, y = Math.round(n.y - p * (n.k === 'dot' ? 24 : 30)); ctx.globalAlpha = Math.min(1, (1 - p) * 3);
    if (n.k === 'heal') { if (!pxNum(n.s, n.x, y, 25, 'center', null, 'ui/font_heal/heal_')) gtext(n.s, n.x, y, 16, '#7be05a'); }
    else if (n.k === 'dot') { if (!pxNum(n.s, n.x, y, 25, 'center', n.col)) gtext(n.s, n.x, y, 13, n.col); }
    else if (n.k === 'wiz') { if (!pxNum(n.s, n.x, y, 38, 'center', '#ff5a5a')) gtext(n.s, n.x, y, 22, '#ff5a5a'); }
    else if (!pxNum(n.s, n.x, y, 38, 'center')) gtext(n.s, n.x, y, 22, '#fff');
    ctx.globalAlpha = 1;
  });
  words.forEach(w => { ctx.globalAlpha = 1 - w.t / 0.8; const wi = w.img && pxi(w.img); if (wi) img(w.img, w.x, w.y - w.t * 30, wi.width * 1.5, wi.height * 1.5); /* 글자 그림은 원래 비율 그대로 1.5배 */ else gtext(w.s, w.x, w.y - w.t * 30, 17, w.col); ctx.globalAlpha = 1; });
  // 범례
  pxPanel(10, 10, 232, 58, 'stone', 0.9);
  gtext('스킬: ' + (lastName || '-'), 24, 36, 17, '#ffe14d', 'left');
  const L = rotation(); gtext(L.length > 1 ? '돌아가며 ' + L.length + '종 · 1.2초마다' : '1.2초마다 발사', 24, 56, 12, '#dfe6ff', 'left');
  gtext('누르면 다음 스킬', VW - 14, 24, 13, 'rgba(255,255,255,.85)', 'right');
}
function draw() {
  base(); ctx.imageSmoothingEnabled = false;
  if (shake > 0) ctx.translate(Math.round(noise(t, 1) * shake * 20), Math.round(noise(t, 7) * shake * 14));
  drawBg(); drawScars(); drawCases();
  drawWiz(); foes.forEach(drawFoe);
  drawTelegraph(); drawBeams(); drawShots(); drawFx(); drawCharge();
  base(); drawHud(); ctx.imageSmoothingEnabled = true;
}
reset();
// 쓰는 그림을 미리 불러 둠(처음 쓰는 순간 비어 보이지 않게)
[['characters/wizard_combat/wizard_idle', 4], ['characters/wizard_combat/wizard_attack', 4], ['characters/wizard_combat/wizard_hurt', 4],
  ...['orc', 'skeleton', 'slime', 'imp', 'bat'].flatMap(k => [[`characters/${k}_combat/${k}_idle`, 4], [`characters/${k}_combat/${k}_hurt`, 4]]),
  ...['status_burn', 'status_poison', 'status_freeze', 'status_stun', 'status_buff', 'shield_bubble', 'heal', 'lightning_ball', 'lightning_strike', 'magic_orb', 'hit_spark', 'magic_missile_hit',
    'explosion', 'shockwave', 'smoke', 'death_poof', 'frost_nova', 'curse_orb_hit', 'proj_curse_orb', 'proj_magic_missile', 'holy_arrow', 'fireball'].map(n => [`effects/${n}/${n}`, 4]),
  ['effects/explosion_8f/explosion_8f', 8], ['effects/fireball_8f/fireball_8f', 8], ['effects/telegraph_line/telegraph_line', 8], ['ui/font_heal/heal', 10], ['ui/font/digit', 10]]
  .forEach(([d, n]) => { for (let i = 0; i < n; i++) pxi(d === 'ui/font_heal/heal' || d === 'ui/font/digit' ? `${d}_${i}` : `${d}_${i + 1}`); });
['characters/props/training_dummy', 'characters/props/training_dummy_hit', 'backgrounds/castle/castle_night', 'tiles/dungeon/wall', 'objects/decals/scorch', 'objects/decals/frost', 'objects/decals/goo', 'objects/decals/shadow_medium',
  'ui/words/block', 'ui/font_heal/heal_plus', 'ui/font/digit_plus', 'ui/font/digit_minus', 'ui/bars/bar_frame', 'ui/bars/bar_empty', 'ui/bars/bar_red', 'ui/bars/bar_green', 'ui/windows/panel_stone',
  ...['stun', 'burn', 'freeze', 'poison', 'slow', 'attack_up', 'shield', 'regen'].map(n => 'icons/status/' + n)].forEach(pxi);
STAGES.skills = { step, draw, tap: startCast };
})();
