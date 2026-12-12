/* 횡스크롤 달리기: 기사가 저절로 달리며 구덩이를 뛰어넘음. 숲 ↔ 동굴 시차 배경(game-assets backgrounds/forest·cave, 3겹)
   보이는 연출: 패럴랙스(parallax)·코요테 타임(coyote)·점프 선입력(buffer)·가변 점프(varjump)·착지 먼지(landdust)
   일부러 늦게·일찍 누르는 점프를 섞어, 보정을 끄면 구덩이에 빠지는 것이 보임. 도트 그림만 씀(그림체 설정과 상관없음) */
(() => {
const GY = 390, SPEED = 230, G = 1900, JUMP = 760, KX = 220;   // 땅 높이, 달리는 속도(px/s), 중력, 점프 속도, 기사 화면 x
const COYOTE = 0.1, BUFFER = 0.13, TAP = 0.017;                 // 보정 창(초). 끄면 누른 그 프레임에만 점프
let t = 0, scroll = 0, segs = [], kn, dust = [], words = [], falls = 0, saves = 0, area = 0;
// 땅 조각 [시작, 끝]. 사이가 구덩이. 짧은 조각(곧바로 다시 뛰어야 함)과 긴 조각을 섞음
function more() {
  let x = segs.length ? segs[segs.length - 1][1] : -400;
  while (x < scroll + 2400) { const gap = 96, len = Math.random() < 0.35 ? 96 : 256 + 32 * Math.floor(Math.random() * 10); segs.push([x + gap, x + gap + len]); x += gap + len; }   // 32px(타일 2배) 단위
  segs = segs.filter(s => s[1] > scroll - 200);
}
function reset() { t = scroll = 0; segs = [[-416, 896]]; more(); kn = { y: GY, vy: 0, air: 0, ground: true, jumped: false, cut: false, press: -9, hold: 0, jt: 0, n: 0, plan: null, dead: 0 }; }
const groundAt = x => segs.some(([a, b]) => x > a - 6 && x < b + 6);
const say = s => words.push({ s, y: kn.y - 70, t: 0 });
// 사람처럼 누르기: 구덩이마다 '제때 / 늦게(가장자리를 지나서) / 제때 / 일찍(착지 직전)'
// 늦게는 코요테 타임이 있어야, 일찍은 선입력이 있어야 성공. 짧은 땅 다음은 짧게 눌러 낮게 뜀(가변 점프)
function plan() {
  const wx = scroll + KX, next = segs.find(([, b]) => b > wx - 6); if (!next) return;   // 지금 밟은 땅(끝에 착지해도 그 끝을 봄)
  if (!kn.plan && kn.ground && next[1] - wx < 260) kn.plan = { k: ['ok', 'late', 'ok', 'early'][kn.n++ % 4], edge: next[1] };
  const p = kn.plan; if (!p) return;
  const d = p.edge - wx, short = segs.some(([a, b]) => a > p.edge && a - p.edge < 140 && b - a < 100);
  if (p.k === 'early') { if (kn.ground && d < 18) { press(0.3); p.k = 'early2'; } return; }   // 첫 점프는 제때, 착지할 때 일찍 누름
  if (p.k === 'early2') { if (!kn.ground && kn.vy > 0 && GY - kn.y < 40 && groundAt(wx)) { const s = segs.find(([a, b]) => a <= wx + 6 && b >= wx - 6); if (s && s[1] - wx > 200) press(0.3); kn.plan = null; } return; }   // 착지해도 남은 땅이 넉넉할 때만
  if (p.k === 'late' ? d < -SPEED * 0.06 : d < 18) { press(short && p.k !== 'late' ? 0.15 : 0.3); kn.plan = null; }
}
function press(hold) { kn.press = t; kn.hold = hold; }
function jump() {
  if (!kn.ground) { saves++; say('코요테!'); } else if (t - kn.press > 0.02) { saves++; say('선입력!'); }
  kn.vy = -JUMP; kn.ground = false; kn.jumped = true; kn.cut = false; kn.jt = t; kn.press = -9; snd('step', 0.3, 1.4);
  if (val('landdust')) dust.push({ k: 'footstep_dust', y: GY - 6, t: 0 });
}
function step(dt) {
  t += dt; bgm('town'); dust = dust.filter(d => (d.t += dt) < 0.25); words = words.filter(w => (w.t += dt) < 0.9);
  if (kn.dead > 0) {   // 빠진 뒤 다음 넓은 땅 위로 다시 떨어뜨림
    if ((kn.dead -= dt) <= 0) { const s = segs.find(([a, b]) => b - a > 150 && a > scroll + KX); scroll = s[0] - KX + 30; kn.y = GY - 160; kn.vy = 0; kn.jumped = true; kn.plan = null; }
    return;
  }
  scroll += SPEED * dt; more(); plan(); area = Math.floor(t / 15) % 2;   // 15초마다 숲 ↔ 동굴
  const wx = scroll + KX;
  if (kn.ground && !groundAt(wx)) { kn.ground = false; kn.air = 0; kn.jumped = false; }   // 가장자리에서 걸어 나감
  if (!kn.ground) kn.air += dt;
  const want = t - kn.press < (val('buffer') ? BUFFER : TAP), coyote = !kn.ground && !kn.jumped && kn.air < (val('coyote') ? COYOTE : TAP);
  if (want && (kn.ground || coyote)) jump();
  // 가변 점프: 누른 시간이 지나면(뗌) 올라가던 속도를 반으로
  if (val('varjump') && !kn.ground && !kn.cut && kn.vy < 0 && t - kn.jt > kn.hold) { kn.vy *= 0.5; kn.cut = true; }
  if (!kn.ground) {
    const py = kn.y; kn.vy += G * dt; kn.y += kn.vy * dt;
    if (kn.vy > 0 && py <= GY + 2 && kn.y >= GY && groundAt(wx)) {
      kn.y = GY; kn.vy = 0; kn.ground = true; kn.jumped = false; snd('step', 0.35, 0.8);
      if (val('landdust')) dust.push({ k: 'landing_dust', y: GY - 10, t: 0 });
    }
  }
  if (kn.y > 520) { falls++; kn.dead = 0.6; say('빠짐!'); snd('hit_heavy', 0.35, 0.8); }
}
// 440×225 그림을 2배로 가로 이어 붙임. k = 스크롤 비율(패럴랙스를 끄면 모두 1)
function layer(rel, k) {
  const im = pxi(rel); if (!im) return; const w = im.width * 2, off = -((scroll * (val('parallax') ? k : 1)) % w);
  for (let x = off; x < VW; x += w) ctx.drawImage(im, Math.round(x), 0, w, im.height * 2);
}
function draw() {
  base(); ctx.imageSmoothingEnabled = false; const bg = area ? 'cave' : 'forest', tk = area ? 'cave' : 'grass';
  ctx.fillStyle = area ? '#1a1420' : '#5fb0f0'; ctx.fillRect(0, 0, VW, VH);
  layer(`backgrounds/${bg}/${bg}_far`, 0.12); layer(`backgrounds/${bg}/${bg}_mid`, 0.4); layer(`backgrounds/${bg}/${bg}_near`, 0.75);
  // 땅: 16px 오토타일을 2배로. 윗줄은 테두리(nw·n·ne), 아래는 옆면(w·e)과 가운데
  segs.forEach(([a, b]) => {
    const x0 = Math.round(a - scroll), x1 = Math.round(b - scroll); if (x1 < 0 || x0 > VW) return;
    for (let x = x0; x < x1; x += 32) for (let y = GY; y < VH; y += 32) {
      const top = y === GY, l = x === x0, r = x + 32 >= x1, w = Math.min(32, x1 - x);
      const im = pxi(`tiles/${tk}/${tk}_${top ? (l ? 'nw' : r ? 'ne' : 'n') : l ? 'w' : r ? 'e' : 'c'}`);
      if (im) ctx.drawImage(im, 0, 0, w / 2, 16, x, y, w, 32); else { ctx.fillStyle = '#3b2d3f'; ctx.fillRect(x, y, w, 32); }
    }
  });
  // 기사: 땅에선 달리기 4프레임, 공중에선 한 자세(오를 땐 길쭉, 내릴 땐 살짝 납작). 빠진 동안 깜박임
  if (!(kn.dead > 0 && Math.floor(t * 20) % 2)) {
    const f = kn.ground ? 1 + Math.floor(t * 10) % 4 : 3, sq = kn.ground ? 1 : kn.vy < 0 ? 1.1 : 0.95, im = pxi(`characters/knight_walk4/knight_right_${f}`);
    if (im) ctx.drawImage(im, Math.round(KX - 32 / sq), Math.round(kn.y - 62 * sq), Math.round(64 / sq), Math.round(64 * sq));
  }
  dust.forEach(d => { const im = pxi(`effects/${d.k}/${d.k}_${1 + Math.min(3, Math.floor(d.t / 0.25 * 4))}`); if (im) ctx.drawImage(im, KX - 32, d.y - 32, 64, 64); });
  ctx.imageSmoothingEnabled = true;
  words.forEach(w => { ctx.globalAlpha = 1 - w.t / 0.9; gtext(w.s, KX, w.y - w.t * 30, 16, w.s === '빠짐!' ? '#ff6b7d' : '#ffe14d'); }); ctx.globalAlpha = 1;
  gnum('보정으로 산 점프 ', saves, 14, 24, 15, '#fff', 'left'); gnum('빠짐 ', falls, 14, 46, 15, '#ff9aa8', 'left');
  gtext(area ? '동굴' : '숲', VW - 14, 24, 15, '#fff', 'right');
  gtext('4번에 1번은 늦게, 1번은 일찍 누름 · 도트 그림만 씀', VW / 2, VH - 12, 13, 'rgba(255,255,255,.85)');
}
reset();
STAGES.runner = { step, draw, tap: () => press(0.3) };
})();
