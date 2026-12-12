/* 횡스크롤 달리기: 기사가 저절로 달리며 높낮이·구덩이·천장·벽이 있는 코스를 지남. 숲 ↔ 동굴 시차 배경(game-assets, 3겹)
   보이는 연출: 패럴랙스·코요테·선입력·가변 점프·착지 먼지 + 정점 체공·낙하 가속·빠른 낙하·최대 낙하 속도·코너 보정·턱 오르기·벽점프·가속·착지 기준 세로 고정·달리기 먼지
   AI는 물리를 앞질러 계산(sim)해 누를 때를 정함. 보정이 켜져 있으면 일부러 늦게·일찍·낮게 눌러 보정이 살려 주는 모습을 보이고,
   꺼져 있으면 제때 누름. 지형은 보정을 모두 꺼도 기본 점프로 넘을 수 있음(벽점프가 꺼지면 벽 앞에 계단). 도트 그림만 씀(그림체 설정과 상관없음) */
(() => {
// ── 물리 상수(px, 초) ──
const SPEED = 230, ACC = 1600, DEC = 900, G = 1900, JUMP = 760, KX = 220, OY = 330;   // 최고 속도, 가속(0.14초에 최고속), 감속(0.26초에 멈춤), 중력, 점프 속도, 기사 화면 x, 기준 땅의 화면 y
const COYOTE = 0.1, BUFFER = 0.13, TAP = 0.017;                                        // 보정 창(초). 끄면 누른 그 프레임에만 점프
const APEX_V = 110, FALLMUL = 1.8, FASTFALL = 2.6, MAXFALL = 540, FASTMAX = 900;       // 정점(|속도|<110이면 중력 ×0.5), 내려갈 때 ×1.8, 아래 입력 ×2.6, 낙하 상한
const CORNER = 8, LEDGE = 16, WALLD = 4, WALLT = 0.1, SLIDE = 110, WJ_VY = 720, WJ_VX = 200, WJ_LOCK = 0.12;   // 코너 밀기, 턱 올리기, 벽 여유(px·초), 벽 미끄럼 속도, 벽점프
const HW = 10, H = 44, DT = 1 / 60, LEDGE_HOLD = 0.17;                                                    // 기사 몸(가로 반폭, 키), 미리 계산 간격
// ── 코스(한 바퀴 L px, 되풀이). y는 아래로 +. 높은 대지 P → 낭떠러지 → 낮은 땅 0 → 턱 → 계단 높이 S → 코너 발판 → 이른 점프 → 늦은 점프 → 낮은 천장 → 벽 → 다시 P
const L = 3800, YX = 2900, P = -440, S = -130, C = S - 116, BOT = 600;   /* 턱 130px: 기본 점프 꼭대기 152px로 늘 넘음 */
const COURSE = [
  { x0: 300, x1: 640, y0: 0 },                          // 낮은 땅(낙하 착지)
  { x0: 700, x1: 960, y0: S },                          // 턱(아래 땅에서 130px. 턱 오르기가 켜지면 AI가 낮게 뛰고 보정이 올려 줌)
  { x0: 966, x1: 1126, y0: C, y1: C + 32 },             // 떠 있는 발판(왼쪽 아래 모서리에 머리가 걸림)
  { x0: 1170, x1: 1400, y0: S },
  { x0: 1496, x1: 1592, y0: S },                        // 짧은 조각(착지하자마자 다시 뛰어야 함)
  { x0: 1688, x1: 1950, y0: S },
  { x0: 2046, x1: 2500, y0: S },
  { x0: 2250, x1: 2282, y0: S - 32, crate: true },      // 상자(낮은 천장 아래에서 짧게 뛰어넘음)
  { x0: 2150, x1: 2400, y0: S - 400, y1: S - 170 },     // 낮은 천장
  { x0: 2560, x1: YX + 256, y0: P },                    // 벽 + 높은 대지
  { x0: YX + 256, x1: YX + 384, y0: P + 64 },           // 물리 장치 구간의 웅덩이 바닥(깊이 64px, runner-yard.js P0·P1·PB와 같음)
  { x0: YX + 384, x1: L + 300, y0: P },                 // 높은 대지(다음 바퀴 시작까지)
];
// 벽점프가 꺼져 있으면 벽 앞에 계단 두 칸(높이 120·70px)을 놓아 기본 점프로 오름
const STAIRS = [{ x0: 2420, x1: 2500, y0: S - 120 }, { x0: 2500, x1: 2560, y0: S - 240 }];
// 구간마다 AI가 하는 일. hold = 누르고 있는 시간(가변 점프)
const ZONES = [
  { a: 200, b: 640, k: 'drop' },  { a: 540, b: 700, k: 'ledge', hold: 0.5 }, { a: 880, b: 966, k: 'corner' },
  { a: 1400, b: 1620, k: 'early' }, { a: 1900, b: 2046, k: 'late' }, { a: 2150, b: 2250, k: 'hop', hold: 0.12 },
  { a: 2440, b: 2600, k: 'wall' }, { a: 2650, b: 2800, k: 'flag', at: 2800 },
];
const CPS = [[100, P], [400, 0], [800, S], [1250, S], [1750, S], [2100, S], [2700, P], [YX + 500, P]];   // 빠진 뒤 다시 나오는 곳
const set = () => ({ coyote: val('coyote'), buffer: val('buffer'), varjump: val('varjump'), apex: val('apex'), fallmul: val('fallmul'), fastfall: val('fastfall'),
  maxfall: val('play_maxfall'), corner: val('corner'), ledge: val('ledge'), walljump: val('walljump'), accel: val('accel') });
let t = 0, kn, near = [], nearKey = '', dust = [], words = [], falls = 0, saves = 0, area = 0, camY = P, scroll = 0, runT = 0, done = {};
function solids(x) {   // 기사 둘레 바퀴들의 조각(바퀴가 바뀔 때만 다시 만듦)
  const wj = val('walljump') ? 1 : 0, l0 = Math.floor((x - 400) / L), l1 = Math.floor((x + 900) / L), key = l0 + ':' + l1 + ':' + wj; if (key === nearKey) return near;
  near = []; for (let l = l0 - 1; l <= l1; l++) (wj ? COURSE : COURSE.concat(STAIRS)).forEach(c => near.push({ ...c, x0: c.x0 + l * L, x1: c.x1 + l * L, y1: c.y1 == null ? BOT : c.y1 }));
  nearKey = key; return near;
}
const over = (k, s, dx = 0) => k.x + HW + dx > s.x0 && k.x - HW + dx < s.x1 && k.y > s.y0 && k.y - H < s.y1;
function reset() {
  if (window.YARD) YARD.reset();   /* 장치 구간도 처음부터(같은 설정이면 같은 화면) */
  t = runT = 0; falls = saves = 0; done = {}; dust = []; words = []; camY = P; nearKey = '';
  kn = { x: 60, y: P, vx: 0, vy: 0, t: 0, ground: true, gy: P, air: 0, jumped: false, cut: false, press: -9, hold: 0.3, jt: 0, lock: 0, wallT: 9, slideT: 0, down: false, stop: false, stopT: 0, hang: false, dead: 0, trail: [] };
}
// ── 물리 한 걸음. ev(이름)는 실제 무대에서만(미리 계산 때는 null) ──
function land(k, s, ev) { k.y = s.y0; k.vy = 0; k.ground = true; k.jumped = false; k.gy = s.y0; k.air = 0; if (ev) ev('land'); }
function jumpUp(k, vy, ev, why) { k.vy = -vy; k.ground = false; k.jumped = true; k.cut = false; k.jt = k.t; k.press = -9; if (ev) ev('jump', why); }
function phys(k, dt, Z, ev) {
  const ss = solids(k.x);
  if (k.ground && !ss.some(s => k.x + HW > s.x0 && k.x - HW < s.x1 && Math.abs(s.y0 - k.y) < 0.5)) { k.ground = false; k.air = 0; k.jumped = false; }   // 가장자리에서 걸어 나감
  // 가로: 가속을 끄면 바로 최고 속도(멈출 때도 바로 0)
  const tgt = k.stop ? 0 : SPEED;
  if (k.lock > 0) k.lock -= dt;
  else if (!Z.accel) k.vx = tgt;
  else k.vx = tgt > k.vx ? Math.min(tgt, k.vx + ACC * dt) : Math.max(tgt, k.vx - DEC * dt);
  // 점프: 땅 / 코요테 / 벽점프
  if (k.t - k.press < (Z.buffer ? BUFFER : TAP)) {
    if (k.ground) jumpUp(k, JUMP, ev, k.t - k.press > 0.02 ? 'buffer' : '');
    else if (!k.jumped && k.air < (Z.coyote ? COYOTE : TAP)) jumpUp(k, JUMP, ev, 'coyote');
    else if (Z.walljump && k.wallT < WALLT) { jumpUp(k, WJ_VY, ev, 'wall'); k.vx = -WJ_VX; k.lock = WJ_LOCK; }
  }
  if (Z.varjump && !k.ground && !k.cut && k.vy < 0 && k.t - k.jt > k.hold) { k.vy *= 0.5; k.cut = true; }   // 뗐으면 올라가던 속도 반
  if (!k.ground) {
    let g = G; k.vy0 = k.vy; k.hang = Z.apex && k.jumped && Math.abs(k.vy) < APEX_V; if (k.hang) g *= 0.5;
    if (Z.fallmul && k.vy > 0) g *= FALLMUL;
    const ff = Z.fastfall && k.down && k.vy > 0; if (ff) { g *= FASTFALL; if (ev && !k.ffSaid) { k.ffSaid = 1; ev('say', '빠른 낙하!'); } }
    k.vy += g * dt;
    let cap = Z.maxfall ? (ff ? FASTMAX : MAXFALL) : 1e9;
    k.slide = Z.walljump && k.wallT === 0 && k.vy > 0; if (k.slide) cap = Math.min(cap, SLIDE);
    k.capped = k.vy > cap; if (k.capped) k.vy = cap;
  }
  // 세로 이동과 부딪힘(코너 보정: 머리가 모서리에 8px(도트 4칸) 이하로 걸리면 옆으로 밀어 통과)
  const py = k.y; if (!k.ground) k.y += (k.vy0 + k.vy) / 2 * dt; k.bonk = 0;   // 평균 속도로 옮김(프레임 길이와 상관없이 같은 높이)
  for (const s of ss) if (over(k, s)) {
    if (k.vy >= 0 && py <= s.y0 + 0.5) land(k, s, ev);
    else if (k.vy < 0) {
      const tau = Math.min(dt, (s.y1 - (k.y - H)) / -k.vy), cx = k.x + k.vx * (dt - tau);   // 머리가 닿은 그 순간의 x(프레임 길이와 상관없게)
      const oR = cx + HW - s.x0, oL = s.x1 - (cx - HW);
      if (Z.corner && oR > 0 && oR <= CORNER) { k.x = Math.min(k.x, s.x0 - HW); if (ev) ev('corner'); }
      else if (Z.corner && oL > 0 && oL <= CORNER) { k.x = Math.max(k.x, s.x1 + HW); if (ev) ev('corner'); }
      else { k.y = s.y1 + H; k.vy = 0; k.bonk = Math.min(oR, oL); if (ev) ev('bonk'); }
    }
  }
  // 가로 이동과 부딪힘(턱 오르기: 발이 턱 끝보다 16px 이하 아래면 올려 줌)
  k.x += k.vx * dt; k.block = false;
  for (const s of ss) if (over(k, s)) {
    if (k.vx > 0 && Z.ledge && !k.ground && k.y - s.y0 <= LEDGE && s.y1 === BOT) { land(k, s, ev); if (ev) ev('ledge'); continue; }
    if (k.vx >= 0) k.x = s.x0 - HW; else k.x = s.x1 + HW;
    k.vx = 0; k.block = true;
  }
  // 벽에 닿음(벽점프 여유: 4px 떨어져도 닿은 것으로, 떨어진 뒤 0.1초까지 벽점프 인정)
  const d = Z.walljump ? WALLD : 0.5;
  if (!k.ground && ss.some(s => over(k, s, d))) k.wallT = 0; else k.wallT += dt;
  if (!k.ground && k.y > k.gy + 120 && !ss.some(s => k.x + HW > s.x0 && k.x - HW < s.x1 && s.y0 >= k.y)) k.fell = true;   // 아래에 땅이 없고 120px 넘게 떨어짐
  if (!k.ground) k.air += dt; k.t += dt;
}
// 미리 계산: k를 복사해 n걸음 굴려 봄
function sim(k0, n, Z) {
  const k = { ...k0, trail: null }, r = { leave: false, block: false, bonk: 0, landed: false, fell: false };
  for (let i = 0; i < n && !k.fell; i++) {
    const g0 = k.ground; phys(k, DT, Z, null);
    if (g0 && !k.ground && !k.jumped) r.leave = true; if (k.block && k.ground) r.block = true; if (k.bonk && !r.bonk) r.bonk = k.bonk; if (!g0 && k.ground) { r.landed = true; break; }
  }
  r.fell = k.fell; r.k = k; return r;
}
const say = s => words.push({ s, x: kn.x, y: kn.y - 70, t: 0 });
function press(hold) { kn.press = kn.t; kn.hold = hold; }
// ── AI: 지금 구간에 맞춰 누를지 정함 ──
function ai(Z, dt) {
  const k = kn, cx = ((k.x % L) + L) % L, z = ZONES.find(q => cx >= q.a && cx < q.b), key = z && Math.floor(k.x / L) + ':' + z.k;
  k.down = !!z && z.k === 'drop' && !k.ground && k.vy > 0;   // 낭떠러지에서는 아래를 누름(빠른 낙하가 꺼져 있으면 아무 일 없음)
  if (!k.ground && k.vy <= 0) k.ffSaid = 0;
  if (z && z.k === 'drop') return;                                       // 일부러 걸어 내려감
  if (z && z.k === 'late' && Z.coyote) { if (!done[key] && !k.ground && !k.jumped && k.air >= 0.05) { done[key] = 1; press(0.3); } return; }   // 가장자리를 지나서 누름
  if (z && z.k === 'early' && Z.buffer) {                                            // 착지 0.1초 전에 미리 누르고, 땅에선 다시 안 누름
    if (!done[key] && !k.ground && k.vy > 0 && sim(k, 6, Z).landed) { done[key] = 1; press(0.3); }
    if (k.ground && cx > 1450) return;
  }
  if (z && z.k === 'wall' && Z.walljump) { if (!k.ground && k.wallT === 0 && k.vy > 0) { if ((k.slideT += dt) > 0.06) { k.slideT = 0; press(0.3); } } else k.slideT = 0; }
  if (z && z.k === 'flag' && !done[key] && k.ground) {                  // 깃발 앞에 서서 0.7초 쉼(감속 거리는 물리에서)
    const brake = Z.accel ? k.vx * k.vx / (2 * DEC) : 0;
    if (!k.stop && L * Math.floor(k.x / L) + z.at - k.x <= brake + k.vx * dt) k.stop = true;
    if (k.stop && k.vx === 0 && (k.stopT += dt) > 0.7) { k.stop = false; k.stopT = 0; done[key] = 1; }
    if (k.stop) return;
  }
  if (!k.ground) return;
  if (z && z.k === 'corner' && Z.corner) {   // 보정이 없을 때 머리가 모서리에 처음 걸리기 시작하는 순간(0~6px)에 뜀 = 사람이 '조금 일찍' 뛴 것
    const r = sim({ ...k, press: k.t, hold: 0.3 }, 30, { ...Z, corner: 0 });
    if (r.bonk > 0 && r.bonk <= CORNER) { press(0.3); return; }
  }
  // 기본: 0.35초 안에 땅이 끝나거나 막히면, 지금 뛰어 안전하게 내리는지 미리 계산(코너·턱·벽 보정은 있다고 믿음). 0.1초 뒤에 뛰어도 안전하면 기다림(될 수 있는 한 늦게)
  if (!(r => r.leave || r.block)(sim(k, 21, Z))) return;
  const hold = z && z.k === 'ledge' ? (Z.ledge ? LEDGE_HOLD : z.hold) : z && z.hold || 0.3, safe = k1 => { const r = sim({ ...k1, press: k1.t, hold }, 90, Z); return r.landed && !r.fell; };
  const soon = sim(k, 6, Z);
  if (soon.leave || soon.block) { press(hold); return; }   // 마지막 순간(안전한 길이 없어도 뜀)
  if (z && z.k === 'corner' && Z.corner) return;   // 코너 앞에서는 모서리에 걸리는 순간까지 기다림
  if (safe(k) && !(soon.k.ground && safe(soon.k))) press(hold);
}
function ev(e, why) {
  const k = kn;
  if (e === 'jump') {
    if (why === 'coyote') { saves++; say('코요테!'); } else if (why === 'buffer') { saves++; say('선입력!'); } else if (why === 'wall') { saves++; say('벽점프!'); }
    k.trail = []; snd('step', 0.3, 1.4);
    if (val('landdust')) dust.push({ k: 'footstep_dust', x: k.x, y: k.y, t: 0, s: 64 });
  } else if (e === 'land') {
    snd('step', 0.35, 0.8); if (val('landdust')) dust.push({ k: 'landing_dust', x: k.x, y: k.y, t: 0, s: 64 });
  } else if (e === 'corner') { saves++; say('코너 보정!'); }
  else if (e === 'ledge') { saves++; say('턱 오르기!'); }
  else if (e === 'bonk') { say('머리 쿵!'); snd('hit', 0.25, 0.7); }
  else if (e === 'say') say(why);
}
function step(dt) {
  t += dt; bgm('town'); area = Math.floor(t / 15) % 2;   // 15초마다 숲 ↔ 동굴
  dust = dust.filter(d => (d.t += dt) < 0.25); words = words.filter(w => (w.t += dt) < 0.9);
  const k = kn;
  if (k.dead > 0) {   // 빠진 뒤 다음 확인점 위로 다시 떨어뜨림
    if ((k.dead -= dt) <= 0) {
      const lap = Math.floor(k.x / L), cx = k.x - lap * L, cp = CPS.find(c => c[0] > cx + 40) || [CPS[0][0] + L, P];
      Object.assign(k, { x: lap * L + cp[0], y: cp[1] - 60, gy: cp[1], vx: 0, vy: 0, ground: false, jumped: true, fell: false, stop: false, stopT: 0, lock: 0, press: -9, trail: [] });
    }
    return;
  }
  if (window.YARD) YARD.step(dt);
  const Z = set(); ai(Z, dt); phys(k, dt, Z, ev);
  if (!k.ground) { if (k.trail.length < 120) k.trail.push([k.x, k.y, k.hang]); }
  if (k.ground && k.vx > 120 && val('rundust') && (runT += dt) > 0.16) { runT = 0; dust.push({ k: 'footstep_dust', x: k.x - 10, y: k.y, t: 0, s: 40 }); }
  if (k.capped && !k.capSaid && k.vy > 300) { k.capSaid = 1; say('최대 낙하 속도'); } if (k.ground) k.capSaid = 0;
  if (k.fell) { falls++; if (STAGES.runner && STAGES.runner.log) STAGES.runner.log.push(Math.round(k.x % L)); k.dead = 0.4; say('빠짐!'); snd('hit_heavy', 0.35, 0.8); }
  // 카메라: 가로는 기사를 따라감. 세로는 착지 기준 고정이면 땅에 섰을 때만 기준을 바꿈(떨어져 화면 밖으로 나갈 때는 따라감)
  scroll = k.x - KX;
  const ty = val('platsnap') ? Math.max(k.gy, k.y - 80) : k.y;
  camY += (ty - camY) * Math.min(1, dt * 8);
}
// 440×225 그림을 2배로 가로 이어 붙임. k = 스크롤 비율(패럴랙스를 끄면 모두 1)
function layer(rel, k) {
  const im = pxi(rel); if (!im) return; const w = im.width * 2, off = -((scroll * (val('parallax') ? k : 1)) % w);
  for (let x = off; x < VW; x += w) ctx.drawImage(im, Math.round(x), 0, w, im.height * 2);
}
const SY = y => Math.round(y - camY + OY);
// 조각 하나를 16px 오토타일 2배로: 윗줄 nw·n·ne, 아랫줄 sw·s·se, 가운데 w·c·e
function block(s, tk) {
  const x0 = Math.round(s.x0 - scroll), x1 = Math.round(s.x1 - scroll); if (x1 < 0 || x0 > VW) return;
  if (s.crate) { const im = pxi('objects/decor/crate'); if (im) ctx.drawImage(im, x0, SY(s.y0), 32, 32); return; }
  const y0 = SY(s.y0), y1 = Math.min(VH + 32, SY(s.y1)); if (y1 < 0 || y0 > VH) return;
  for (let y = y0; y < y1; y += 32) {
    if (y + 32 < 0) continue; const top = y === y0, bot = y + 32 >= y1 && s.y1 < BOT;
    for (let x = x0; x < x1; x += 32) {
      const l = x === x0, r = x + 32 >= x1, w = Math.min(32, x1 - x), h = Math.min(32, y1 - y), v = top ? 'n' : bot ? 's' : '', hz = l ? 'w' : r ? 'e' : '';
      const im = pxi(`tiles/${tk}/${tk}_${v + hz || 'c'}`);
      if (im) ctx.drawImage(im, 0, 0, w / 2, h / 2, x, y, w, h); else { ctx.fillStyle = '#3b2d3f'; ctx.fillRect(x, y, w, h); }
    }
  }
}
function draw() {
  base(); ctx.imageSmoothingEnabled = false; const bg = area ? 'cave' : 'forest', tk = area ? 'cave' : 'grass', k = kn;
  ctx.fillStyle = area ? '#1a1420' : '#5fb0f0'; ctx.fillRect(0, 0, VW, VH);
  const paint = artStyle === 'paint' && !area && ART_PAINT.run_bg;   // 일러스트 그림체: 숲 구간은 Higgsfield로 그린 저녁 숲 한 장(1280×716)을 느리게 이어 붙임
  if (paint) {   // 그림의 땅(아래 26%)은 잘라 냄(구덩이 사이로 흙길이 바닥처럼 보이지 않게). 이어 붙일 그림이 아니라서 한 장씩 좌우로 뒤집어 이음매를 없앰
    const im = ART_PAINT.run_bg, sh = im.height * 0.74, H = 370, w = H / sh * im.width, so = scroll * (val('parallax') ? 0.12 : 1), n0 = Math.floor(so / w);
    ctx.imageSmoothingEnabled = true;
    for (let i = n0, x = n0 * w - so; x < VW; i++, x += w) { ctx.save(); if (i & 1) { ctx.translate(x + w + 1, 0); ctx.scale(-1, 1); ctx.drawImage(im, 0, 0, im.width, sh, 0, 0, w + 2, H); } else ctx.drawImage(im, 0, 0, im.width, sh, x - 1, 0, w + 2, H);   /* 경계 1px 겹침 */ ctx.restore(); }
    const g = ctx.createLinearGradient(0, H - 30, 0, VH); g.addColorStop(0, 'rgba(10,14,30,0)'); g.addColorStop(0.35, '#0a0e1e'); g.addColorStop(1, '#05070f'); ctx.fillStyle = g; ctx.fillRect(0, H - 30, VW, VH - H + 30);
    ctx.imageSmoothingEnabled = false;
  }
  else { layer(`backgrounds/${bg}/${bg}_far`, 0.12); layer(`backgrounds/${bg}/${bg}_mid`, 0.4); layer(`backgrounds/${bg}/${bg}_near`, 0.75); }
  solids(k.x).forEach(s => block(s, tk));
  if (window.YARD) for (let l = Math.floor(k.x / L) - 1; l <= Math.floor(k.x / L) + 1; l++) YARD.draw(l * L + YX - scroll, SY(P) - YARD.LY);   // 물리 장치 구간
  ZONES.filter(z => z.k === 'flag').forEach(z => { for (let l = Math.floor(k.x / L) - 1; l <= Math.floor(k.x / L) + 1; l++) { const im = pxi('objects/decor/signpost'), x = l * L + z.at - scroll; if (im && x > -40 && x < VW + 40) ctx.drawImage(im, Math.round(x + 4), SY(P) - 64, 64, 64); } });
  // 점프 궤적(점선): 체공 중인 점은 노란색
  k.trail.forEach(([x, y, hg], i) => { if (i % 2) return; const px = Math.round(x - scroll) - 3, py = SY(y - 22) - 3; ctx.fillStyle = '#11163a'; ctx.fillRect(px - 1, py - 1, 8, 8); ctx.fillStyle = hg ? '#ffe14d' : '#fff'; ctx.fillRect(px, py, 6, 6); });
  // 기사: 땅에선 달리기 4프레임(멈추면 서 있음), 공중에선 한 자세, 벽 미끄럼·벽차기는 왼쪽 보기. 빠진 동안 깜박임
  if (!(k.dead > 0 && Math.floor(t * 20) % 2)) {
    const left = k.slide || k.lock > 0, f = k.ground ? (k.vx > 1 ? 1 + Math.floor(k.x / 24) % 4 : 1) : 3, sq = k.ground ? 1 : k.vy < 0 ? 1.1 : 0.95;
    const im = k.ground && k.vx <= 1 ? pxi('characters/knight_combat/knight_idle_1') : pxi(`characters/knight_walk4/knight_${left ? 'left' : 'right'}_${f}`);
    if (im) ctx.drawImage(im, Math.round(KX - 32 / sq), Math.round(SY(k.y) - 62 * sq), Math.round(64 / sq), Math.round(64 * sq));
  }
  dust.forEach(d => { const im = pxi(`effects/${d.k}/${d.k}_${1 + Math.min(3, Math.floor(d.t / 0.25 * 4))}`); if (im) ctx.drawImage(im, Math.round(d.x - scroll - d.s / 2), SY(d.y) - Math.round(d.s * 0.55), d.s, d.s); });
  ctx.imageSmoothingEnabled = true;
  words.forEach(w => { ctx.globalAlpha = 1 - w.t / 0.9; gtext(w.s, w.x - scroll, SY(w.y) - w.t * 30, 16, w.s === '빠짐!' || w.s === '머리 쿵!' ? '#ff6b7d' : '#ffe14d'); }); ctx.globalAlpha = 1;
  gnum('보정으로 산 점프 ', saves, 14, 24, 15, '#fff', 'left'); gnum('빠짐 ', falls, 14, 46, 15, '#ff9aa8', 'left');
  // 속도계: 가로 속도 막대, 떨어지는 중이면 낙하 속도
  gtext(area ? '동굴' : '숲', VW - 14, 24, 15, '#fff', 'right');
  gtext('속도', VW - 150, 48, 13, '#fff', 'right');
  const fr = Math.max(0, k.vx) / SPEED; if (!pxBar(VW - 144, 37, 130, fr, 'green', 0, 1)) { ctx.fillStyle = '#222'; ctx.fillRect(VW - 144, 38, 130, 10); ctx.fillStyle = '#5fd35f'; ctx.fillRect(VW - 144, 38, 130 * fr, 10); }
  if (!k.ground && k.vy > 0) gnum('낙하 ', Math.round(k.vy), VW - 14, 72, 13, k.capped ? '#ffe14d' : '#fff', 'right');
  gtext('늦게·일찍 누르는 곳, 모서리·턱·벽이 있는 코스 · 점선 = 점프 궤적 · 도트 그림만 씀', VW / 2, VH - 12, 13, 'rgba(255,255,255,.85)');
}
reset();
STAGES.runner = { step, draw, tap: () => press(0.3), stat: () => ({ falls, saves, x: kn.x }) };
})();
