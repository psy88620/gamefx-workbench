/* 보상 UI: 등급 상자가 열리고 아이템 카드 5장이 나옴 → 받기 버튼 → 아이템이 가방으로 날아감 → 골드가 오름 → 레벨 업.
   한 주기 4.4초를 되풀이, 무대를 누르면 바로 다시 엶. 그림은 game-assets 도트(상자·아이콘·창·버튼·막대·숫자 글꼴·쿨다운·LEVEL UP 글자)
   보이는 연출: beam·levelup·rarity·shine·btnpress·cooldown·countup·popup·stagger·toast·ease·arc */
(() => {
const CYCLE = 4.4;                                // 한 주기(초)
const CHEST = [400, 112], BAG = [740, 395];       // 상자·가방 자리
const WIN_T = 0.3, WIN_D = 0.35;                  // 창이 나오는 때·걸리는 시간
const CARD_T = 0.55, CARD_GAP = 0.1, CARD_D = 0.4; // 첫 카드가 나오는 때, 순차 등장 간격, 나오는 시간
const PRESS_T = 1.85, PRESS_D = 0.15, FLY_T = 2.15, FLY_GAP = 0.07, FLY_D = 0.5;
const COUNT_D = 0.8, TOAST_LIFE = 1.5, LEVEL_D = 1.1;
const CW = 100, CH = 150, CY = 250;               // 카드 크기·가운데 높이
// 등급: 이름, 색(일반 회색/희귀 파랑/영웅 보라/전설 주황), 골드
const RAR = [['일반', '#9aa3b5', 20], ['희귀', '#4aa3ff', 45], ['영웅', '#b06cff', 90], ['전설', '#ff9a2e', 200]];
const GREY = '#8b93a6';
const POOL = [
  [['basics/iron_sword', '철검'], ['basics/health_potion', '체력 물약'], ['basics/wooden_shield', '나무 방패'], ['basics/leather_boots', '가죽 장화'], ['basics/bread', '빵']],
  [['armor/sapphire_amulet', '사파이어 목걸이'], ['basics/mana_potion', '마나 물약'], ['armor/silver_ring', '은반지'], ['magic/blue_spellbook', '푸른 마법서']],
  [['magic/purple_potion', '보라 비약'], ['magic/crystal_ball', '수정 구슬'], ['armor/wizard_hat', '마법사 모자'], ['materials/amethyst', '자수정']],
  [['armor/gold_crown', '황금 왕관'], ['materials/diamond', '다이아몬드'], ['magic/star_fragment', '별 조각'], ['armor/ruby_ring', '루비 반지']],
];
// 화면 아래 스킬 3개: 아이콘, 쿨타임(초)
const SKILLS = [['magic/red_spellbook', 1.2], ['status/haste', 1.9], ['status/shield', 2.6]];

let T = 0, t = 0, items = [], toasts = [], gold = 1250, shown = 1250, cFrom = 1250, cT0 = -9, cEnd = -9;
let lv = 7, xp = 0, xpShown = 0, levelAt = -9, levelDone = true, lvT0 = -9, bagT = -9;

const clamp = x => Math.max(0, Math.min(1, x));
const inOut = p => p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
const backOut = p => { const s = 2.2; return 1 + (s + 1) * (p - 1) ** 3 + s * (p - 1) ** 2; };   // 1.15배쯤 넘쳤다 제자리
const mv = p => val('ease') ? ease3(p) : p;       // 이징 끄면 일정 속도
const mvIO = p => val('ease') ? inOut(p) : p;
const rcol = r => val('rarity') ? pxc(RAR[r][1]) : GREY;
const cardX = i => VW / 2 + (i - 2) * 124;
const cardStart = i => CARD_T + (val('stagger') ? i * CARD_GAP : 0);
const flyStart = i => FLY_T + i * FLY_GAP;

function start() {
  t = 0; levelAt = -9; levelDone = true; xp = xpShown = 0;
  const rs = [0, 0, 1, 2, 3];
  for (let i = rs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rs[i], rs[j]] = [rs[j], rs[i]]; }
  items = rs.map((r, i) => { const p = POOL[r][Math.floor(Math.random() * POOL[r].length)]; return { r, icon: 'icons/' + p[0], name: p[1], got: false, i }; });
}
function arrive(it) {
  it.got = true; bagT = t;
  cFrom = val('countup') ? shown : gold; gold += RAR[it.r][2]; cT0 = t; cEnd = t + COUNT_D;
  xp = Math.min(1, xp + 0.2);
  if (val('toast')) toasts.push({ name: it.name, r: it.r, icon: it.icon, t0: T });
  if (!snd('coin', 0.18, 1 + it.i * 0.06)) tone(1320, 1320, 0.08, 0.05, 'square');
  if (items.every(x => x.got)) { levelAt = t + 0.15; levelDone = false; }
}
function step(dt) {
  T += dt; t += dt;
  if (t >= CYCLE) start();
  if (t >= 0.05 && t - dt < 0.05) tone(180, 420, 0.25, 0.08, 'triangle');   // 상자 열림
  if (t >= PRESS_T && t - dt < PRESS_T) tone(600, 300, 0.06, 0.06, 'square'); // 버튼
  items.forEach(it => { if (!it.got && t >= flyStart(it.i) + FLY_D) arrive(it); });
  if (!levelDone && t >= levelAt) { levelDone = true; lv++; xp = xpShown = 0; lvT0 = t; if (val('levelup') && !snd('fanfare', 0.35)) tone(523, 1046, 0.35, 0.08, 'square'); }
  xpShown = Math.min(xp, xpShown + dt * 1.5);
  shown = val('countup') ? Math.round(cFrom + (gold - cFrom) * clamp((t - cT0) / COUNT_D)) : gold;
  toasts = toasts.filter(o => T - o.t0 < TOAST_LIFE).slice(-4);
}

// ── 그리기 도우미 ──
function scaled(x, y, k, fn) { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-x, -y); fn(); ctx.restore(); }
function backdrop() {
  ctx.fillStyle = '#120f1c'; ctx.fillRect(0, 0, VW, VH);
  const bg = pxi('backgrounds/castle/castle_night'); if (bg) ctx.drawImage(bg, -40, 0, 880, 450);
  ctx.fillStyle = 'rgba(10,8,22,.55)'; ctx.fillRect(0, 0, VW, VH);
}
function chest() {
  const f = t < 0.05 ? 1 : 1 + Math.min(3, Math.floor((t - 0.05) / 0.1));
  if (f >= 3) {   // 열린 상자 안쪽 빛
    const g = ctx.createRadialGradient(CHEST[0], CHEST[1], 4, CHEST[0], CHEST[1], 90); g.addColorStop(0, 'rgba(255,220,120,.55)'); g.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = g; ctx.fillRect(CHEST[0] - 90, CHEST[1] - 90, 180, 180);
  }
  sprPx(`objects/chest_gold/chest_gold_${f}`, CHEST[0], CHEST[1], 96);
}
function windowPanel() {
  const p = clamp((t - WIN_T) / WIN_D); if (p <= 0) return;
  const k = val('popup') ? backOut(p) : 1, dy = val('popup') ? 0 : (1 - mv(p)) * 40;
  ctx.globalAlpha = Math.min(1, p * 2);
  scaled(VW / 2, CY, k, () => pxPanel(80, 160 + dy, 640, 182, 'stone'));
  ctx.globalAlpha = 1;
}
function beam(it) {
  if (!val('beam') || it.r < 1) return;
  const p = clamp((t - cardStart(it.i) - CARD_D * 0.6) / 0.25), out = clamp((t - FLY_T) / 0.25), a = p * (1 - out); if (a <= 0) return;
  const x = cardX(it.i), w = 22 + it.r * 8, top = CY + CH / 2, col = pxc(RAR[it.r][1]), pulse = 0.75 + 0.25 * Math.sin(t * 7 + it.i);
  const g = ctx.createLinearGradient(0, top, 0, 0); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  const op = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = a * 0.55 * pulse; ctx.fillStyle = g; ctx.fillRect(Math.round(x - w / 2), 0, w, top);
  ctx.globalAlpha = a * 0.9 * pulse; ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(x - 3), 0, 6, top);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = op;
}
function shine(x, y, it) {
  if (!val('shine')) return;
  const ph = (t - cardStart(it.i) - CARD_D) % 0.8; if (ph < 0 || ph > 0.4) return;
  const bx = x - CW / 2 - 40 + (ph / 0.4) * (CW + 80);
  ctx.save(); ctx.beginPath(); ctx.rect(x - CW / 2 + 3, y - CH / 2 + 3, CW - 6, CH - 6); ctx.clip();
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,255,255,.45)';
  ctx.beginPath(); ctx.moveTo(bx, y + CH / 2); ctx.lineTo(bx + 18, y + CH / 2); ctx.lineTo(bx + 18 + 60, y - CH / 2); ctx.lineTo(bx + 60, y - CH / 2); ctx.fill();
  ctx.restore();
}
function card(it) {
  const p = clamp((t - cardStart(it.i)) / CARD_D); if (p <= 0) return;
  const e = mv(p), x = CHEST[0] + (cardX(it.i) - CHEST[0]) * e, y = CHEST[1] + 20 + (CY - CHEST[1] - 20) * e;
  const k = val('popup') ? backOut(p) : 0.4 + 0.6 * e, fade = 1 - clamp((t - flyStart(it.i)) / 0.35);
  if (fade <= 0) return;
  ctx.globalAlpha = Math.min(1, p * 3) * (0.35 + 0.65 * fade);
  scaled(x, y, k, () => {
    pxPanel(x - CW / 2, y - CH / 2, CW, CH, 'stone');
    const col = rcol(it.r);
    ctx.globalAlpha *= 0.3; ctx.fillStyle = col; ctx.fillRect(x - CW / 2 + 6, y - CH / 2 + 6, CW - 12, CH - 12); ctx.globalAlpha /= 0.3;
    ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.strokeRect(x - CW / 2 + 2, y - CH / 2 + 2, CW - 4, CH - 4);
    if (t < flyStart(it.i)) sprPx(it.icon, Math.round(x), Math.round(y - 22), 64);
    gtext(it.name, x, y + 40, it.name.length > 5 ? 12 : 14, val('rarity') ? col : '#fff');
    gtext(RAR[it.r][0], x, y + 60, 11, val('rarity') ? col : '#c8ccd6');
    shine(x, y, it);
  });
  ctx.globalAlpha = 1;
}
function flying(it) {
  const p = clamp((t - flyStart(it.i)) / FLY_D); if (p <= 0 || it.got) return;
  const e = mvIO(p), x0 = cardX(it.i), y0 = CY - 22, [x1, y1] = BAG;
  let x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e;
  if (val('arc')) { const cx = (x0 + x1) / 2, cy = Math.min(y0, y1) - 200, u = 1 - e; x = u * u * x0 + 2 * u * e * cx + e * e * x1; y = u * u * y0 + 2 * u * e * cy + e * e * y1; }
  sprPx(it.icon, Math.round(x), Math.round(y), 64 - 32 * Math.floor(e * 2) / 2);
}
function button() {
  const x = VW / 2, y = 392, w = 150, h = 44, done = t > FLY_T + 0.05;
  const pr = t >= PRESS_T && t < PRESS_T + PRESS_D, rel = t - PRESS_T - PRESS_D;
  let kind = done ? 'disabled' : 'normal', dy = 0, k = 1;
  if (val('btnpress')) {
    if (pr) { kind = 'pressed'; dy = 4; k = 0.94; }
    else if (rel >= 0 && rel < 0.25) { k = 1 + 0.06 * Math.sin(rel / 0.25 * Math.PI) * (1 - rel / 0.25); }   // 튕기듯 복귀
  }
  scaled(x, y, k, () => {
    if (!pxPanel(x - w / 2, y - h / 2 + dy, w, h, `ui/buttons/button_${kind}`)) { ctx.fillStyle = '#2a5bd7'; ctx.fillRect(x - w / 2, y - h / 2 + dy, w, h); }
    gtext('받기', x, y + 7 + dy - (kind === 'normal' ? 2 : 0), 20, done ? '#9aa3b5' : '#fff');
  });
  if (t > PRESS_T - 0.4 && t < PRESS_T + 0.35) sprPx('ui/hud/cursor_hand', x + 30, y + 22 + (pr ? 4 : 0), 32);
}
function bag() {
  const a = t - bagT, k = a >= 0 && a < 0.15 ? 1 + 0.15 * (1 - a / 0.15) : 1;
  scaled(BAG[0], BAG[1], k, () => sprPx('icons/tools/backpack', BAG[0], BAG[1], 64));
}
function skills() {
  SKILLS.forEach(([ic, cd], i) => {
    const x = 50 + i * 72, y = 395, per = cd + 0.7, ph = (T + i * 0.5) % per, cooling = ph < cd, ready = ph - cd;
    pxPanel(x - 36, y - 36, 72, 72, 'stone');
    if (!val('cooldown')) {   // 끔: 쿨타임 중엔 흐리게만, 끝나도 표시 없음
      ctx.globalAlpha = cooling ? 0.3 : 1; sprPx('icons/' + ic, x, y, 64); ctx.globalAlpha = 1; return;
    }
    const k = !cooling && ready < 0.25 ? 1 + 0.18 * (1 - ready / 0.25) : 1;
    scaled(x, y, k, () => {
      sprPx('icons/' + ic, x, y, 64);
      if (cooling) sprPx(`ui/cooldown/cooldown_${1 + Math.min(7, Math.floor(ph / cd * 8))}`, x, y, 64);
      else if (ready < 0.25) { ctx.globalAlpha = 1 - ready / 0.25; sprPx('icons/' + ic, x, y, 64, false, true); ctx.globalAlpha = 1; }   // 끝날 때 반짝
    });
    if (cooling) pxNum(String(Math.ceil(cd - ph)), x + 30, y + 34, 16, 'right');
  });
}
function hud() {
  coin(28, 28, 1);
  const pop = val('countup') && t >= cEnd && t < cEnd + 0.2 ? 1 + 0.35 * (1 - (t - cEnd) / 0.2) : 1;   // 다 오르면 크게 튐
  scaled(48, 28, pop, () => { if (!pxNum(String(shown), 48, 40, 25, 'left', '#ffe14d')) gtext(String(shown), 48, 38, 22, '#ffe14d', 'left'); });
  gtext('Lv', 222, 38, 18, '#fff', 'right'); if (!pxNum(String(lv), 226, 40, 25, 'left')) gtext(String(lv), 226, 38, 22, '#fff', 'left');
  if (!pxBar(270, 18, 230, xpShown, 'blue', 0, 2)) { ctx.fillStyle = '#334'; ctx.fillRect(270, 18, 230, 24); ctx.fillStyle = '#4aa3ff'; ctx.fillRect(270, 18, 230 * xpShown, 24); }
}
function toastList() {
  toasts.forEach((o, i) => {
    const a = T - o.t0, inn = mv(clamp(a / 0.25)), out = clamp((a - (TOAST_LIFE - 0.3)) / 0.3);
    const x = VW - 222 + (1 - inn) * 240 + out * 60, y = 76 + i * 36;
    ctx.globalAlpha = 1 - out;
    pxPanel(x, y, 212, 32, 'stone');
    sprPx(o.icon, x + 18, y + 16, 32);
    gtext('획득: ' + o.name, x + 38, y + 22, 13, val('rarity') ? pxc(RAR[o.r][1]) : '#fff', 'left');
    ctx.globalAlpha = 1;
  });
}
function levelUp() {
  const a = t - lvT0; if (!val('levelup') || a < 0 || a > LEVEL_D) return;
  const cx = VW / 2, cy = 205, fade = 1 - clamp((a - (LEVEL_D - 0.3)) / 0.3);
  const op = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'lighter';
  // 빛 퍼짐: 도는 광선 12줄 + 커지는 고리
  ctx.globalAlpha = 0.22 * fade; ctx.fillStyle = '#ffe9a0';
  for (let i = 0; i < 12; i++) { const r = a * 0.8 + i * Math.PI / 6; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, 420, r, r + 0.12); ctx.fill(); }
  ctx.globalAlpha = clamp(1 - a / 0.6); ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(cx, cy, 40 + a * 420, 0, 7); ctx.stroke();
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = op;
  ctx.globalAlpha = fade; sprPx(`effects/level_up/level_up_${1 + Math.min(3, Math.floor(a * 6))}`, cx, cy + 20, 192);
  const w = pxi('ui/words/level_up'), k = backOut(clamp(a / 0.25)) * 3;
  if (w) { ctx.imageSmoothingEnabled = false; ctx.drawImage(w, Math.round(cx - 56 * k), Math.round(cy - 16 * k - a * 20), Math.round(112 * k), Math.round(32 * k)); ctx.imageSmoothingEnabled = true; }
  else gtext('LEVEL UP', cx, cy, 48, '#ffe14d');
  ctx.globalAlpha = 1;
}
function draw() {
  base(); backdrop(); chest(); windowPanel();
  items.forEach(beam); items.forEach(card);
  button(); bag(); skills(); items.forEach(flying);
  hud(); toastList(); levelUp();
  gtext('상자 열기 → 받기 → 가방으로 → 골드 → 레벨 업 · 무대를 누르면 다시 열기', VW / 2, VH - 6, 12, 'rgba(255,255,255,.8)');
}
POOL.flat().forEach(p => pxi('icons/' + p[0])); SKILLS.forEach(s => pxi('icons/' + s[0]));   // 그림 미리 불러 두기
['ui/words/level_up', 'ui/hud/cursor_hand', 'icons/tools/backpack', 'backgrounds/castle/castle_night'].forEach(pxi);
start();
STAGES.reward = { step, draw, tap: start };
})();
