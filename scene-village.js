/* 마을: game-assets 마을 팩으로 꾸민 한 화면. 주민이 돌길을 따라 걷고, 동물은 울타리 안에서 돌아다님.
   저녁에서 시작. 누르면 다음 시간대, daynight가 켜지면 12초마다 낮 → 저녁 → 밤(빛깔은 2초마다 다음 시간대 쪽으로 물듦).
   밤에는 건물이 밤 그림으로, 가로등이 켜지고 많은 주민이 집에 들어감.
   연출: ambient·daynight·light2d·flicker·wind·lightning·typewriter·smoke·rain·snow·fog
   그림 그대로(1배): 타일 16px, 사람·사물 32px, 건물 64px. 도트 그림만 씀(그림체 설정과 상관없음) */
(() => {
const C = 16, GW = 50, GH = 29;
// ── 땅: 돌길 칸 ──
const ROAD = (x, y) => y === 6 || y === 7 || y === 15 || y === 16 || x === 12 || x === 13 || (x === 36 || x === 37) && y <= 16 || x >= 21 && x <= 28 && y >= 12 && y <= 19;
const isRoad = (x, y) => x < 0 || y < 0 || x >= GW || y >= GH || ROAD(x, y);   // 화면 밖은 길로 봐서 가장자리에 테두리가 안 생기게
const PEN = { x0: 0, y0: 18, x1: 11, y1: 28 };   // 울타리(칸)
const SOIL = (x, y) => x >= 1 && x <= 4 && y >= 20 && y <= 27;
function roadTile(x, y) {
  const D = (i, j) => !isRoad(x + i, y + j), n = D(0, -1), s = D(0, 1), w = D(-1, 0), e = D(1, 0);
  return 'road_' + (n && w ? 'nw' : n && e ? 'ne' : s && w ? 'sw' : s && e ? 'se' : n ? 'n' : s ? 's' : w ? 'w' : e ? 'e'
    : D(1, -1) ? 'in_ne' : D(-1, -1) ? 'in_nw' : D(1, 1) ? 'in_se' : D(-1, 1) ? 'in_sw' : 'c');
}
function groundRel(x, y) {
  if (ROAD(x, y)) return 'tiles/road/' + roadTile(x, y);
  if (SOIL(x, y)) return 'tiles/town/tilled_soil';
  return 'tiles/grass/grass_c';
}
const fenceRel = (x, y) => {
  const { x0, y0, x1, y1 } = PEN; if (x < x0 || x > x1 || y < y0 || y > y1) return null;
  if (x === x1 && (y === 21 || y === 22)) return null;   // 길 쪽 출입구
  if (y === y0) return x === x1 ? 'fence_post' : 'fence_h';
  return x === x1 ? 'fence_v' : null;
};
// ── 건물: [이름, 묶음, 왼쪽 x, 바닥 y] (64×64, 문이 아래) ──
const B = [
  ['church', 'landmarks', 16, 96], ['wizard_tower', 'landmarks', 112, 96], ['town_hall', 'town', 232, 96], ['library', 'town', 300, 96],
  ['adventurers_guild', 'landmarks', 368, 96], ['bank', 'landmarks', 436, 96], ['training_hall', 'town', 504, 96], ['cottage', 'town', 624, 96], ['wishing_well', 'landmarks', 712, 96],
  ['inn', 'town', 16, 240], ['tavern', 'town', 112, 240], ['general_store', 'town', 232, 240], ['clinic', 'town', 504, 240], ['blacksmith_forge', 'town', 624, 240], ['cottage', 'town', 712, 240],
  ['fountain', 'landmarks', 368, 296], ['town_gate', 'landmarks', 176, 452], ['stable', 'landmarks', 624, 448], ['windmill_farm', 'landmarks', 712, 448]];
// 사물: [경로, 가운데 x, 바닥 y]
const P = [['objects/town/market_stall', 300, 318], ['objects/town/market_stall', 504, 318], ['objects/town/quest_board', 566, 312], ['objects/town/bench', 330, 344],
  ['objects/town/bench', 470, 344], ['objects/town/mailbox', 690, 128], ['objects/town/flower_bed', 360, 400], ['objects/town/flower_bed', 440, 400],
  ['objects/town/hand_cart', 280, 430], ['objects/town/haystack', 590, 420], ['objects/town/firewood', 600, 236], ['objects/town/clothesline', 770, 130],
  ['objects/decor/barrel', 168, 236], ['objects/decor/crate', 180, 238], ['objects/town/sign_inn', 74, 214], ['objects/town/sign_tavern', 170, 214],
  ['objects/town/sign_weapon', 686, 214], ['objects/town/sign_clinic', 566, 214], ['objects/town/sign_shop', 296, 214], ['objects/decor/oak_tree', 520, 400],
  ['objects/decor/pine_tree', 790, 330], ['objects/decor/bush', 540, 440], ['objects/decor/flower_bush', 410, 440]];
const TREES = [[184, 160], [600, 170], [780, 170], [470, 440], [250, 380]];   // 사계절 나무(바닥 기준)
const SEASON = ['spring', 'summer', 'autumn', 'winter'];
const LAMPS = [[196, 238], [228, 238], [330, 196], [470, 196], [330, 322], [470, 322], [580, 238], [760, 238], [100, 96], [560, 96]];
// ── 사람·동물 ──
const WALKERS = ['merchant_woman', 'village_boy', 'village_girl', 'grandma', 'grandpa', 'guild_clerk', 'banker', 'healer', 'librarian', 'peddler', 'flower_girl',
  'fisherman', 'innkeeper', 'cat', 'dog', 'stable_keeper', 'village_chief', 'bartender'];
const NIGHT_OUT = ['peddler', 'bartender', 'cat', 'fortune_teller'];   // 밤에도 밖에 있는 주민
const STAND = [['town_guard', 208, 410, 'guard'], ['bard', 400, 332, 'down'], ['fortune_teller', 150, 122, 'down'], ['training_master', 536, 124, 'down'], ['merchant_woman', 300, 334, 'down']];
const PEN_ANIMALS = ['chicken', 'chicken', 'cow', 'sheep', 'pig', 'horse'];
const DIRV = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
const EMO = ['alert', 'question', 'heart', 'sweat', 'dots', 'music', 'angry', 'idea', 'star', 'coin', 'happy', 'ok', 'sad', 'gloomy'];
// 바람에 휘는 것(위쪽만), 바람 깃발 [가운데 x, 바닥 y], 굴뚝 꼭대기 [x, y]
const WINDY = /tree|bush|flower_bed|haystack/;
const BANNERS = [[352, 300], [448, 300], [166, 448], [250, 448]];
const CHIM = [[624 + 41, 96 - 64 + 15], [712 + 41, 240 - 64 + 15], [16 + 13, 240 - 64 + 12], [624 + 45, 240 - 64 + 13]];
let tod = 1, todT = 0, t = 0, ground = null, emoT = 0, people = [], beasts = [];
const roadCells = []; for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) if (ROAD(x, y) && !(x >= 22 && x <= 27 && y >= 14 && y <= 18)) roadCells.push([x, y]);   // 분수 둘레는 비움
const walkable = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH && ROAD(x, y) && !(x >= 22 && x <= 27 && y >= 14 && y <= 18);
function reset() {
  people = WALKERS.map(who => { const [cx, cy] = roadCells[Math.floor(Math.random() * roadCells.length)];
    return { who, cx, cy, x: cx * C + 8, y: cy * C + 12, dir: 'down', tx: cx, ty: cy, sp: who === 'grandma' || who === 'grandpa' ? 18 : who === 'cat' || who === 'dog' ? 40 : 26 + Math.random() * 8, wait: Math.random() * 2, emo: null }; });
  people.push(...STAND.map(([who, x, y, dir]) => ({ who, x, y, dir, stand: true, emo: null })));
  beasts = PEN_ANIMALS.map(who => ({ who, x: 120 + Math.random() * 50, y: 310 + Math.random() * 120, vx: 0, vy: 0, dir: 'down', wait: Math.random() * 2 }));
}
// 길 칸을 따라 한 칸씩: 갈 수 있는 이웃 중 무작위(되돌아가기는 막다른 곳에서만)
function nextCell(p) {
  const opts = Object.entries(DIRV).filter(([d, [dx, dy]]) => walkable(p.cx + dx, p.cy + dy));
  const back = { down: 'up', up: 'down', left: 'right', right: 'left' }[p.dir], fwd = opts.filter(([d]) => d !== back);
  const pool = fwd.length ? fwd : opts, keep = pool.find(([d]) => d === p.dir);
  const [d, [dx, dy]] = keep && Math.random() < 0.7 ? keep : pool[Math.floor(Math.random() * pool.length)];
  p.dir = d; p.tx = p.cx + dx; p.ty = p.cy + dy;
}
const night = () => tod === 2;
const out = p => !night() || p.stand || NIGHT_OUT.includes(p.who);
// ── 대화: 초상화 대화창과 주민 말풍선이 번갈아 나옴. 글자는 한 자씩(초당 20자) ──
const LINES = [['merchant', '상인', 'happy', '어서 오세요! 오늘은 물약이 싸요.'], ['blacksmith', '대장장이', 'neutral', '칼날이 무뎌졌군. 내일까지 갈아 두지.'],
  ['farmer', '농부', 'angry', '밤마다 슬라임이 밭을 망쳐 놓는다니까!'], ['knight', '기사', 'neutral', '북쪽 동굴에서 용을 봤다는 소문이 있다.'],
  ['cleric', '사제', 'happy', '다친 곳이 있으면 교회로 오세요.'], ['wizard', '마법사', 'angry', '탑 꼭대기 책은 손대지 말라고 했지!']];
const SHORT = ['안녕하세요!', '오늘 장날이래요', '배고프다…', '날씨 좋네', '모험가님이다!', '우물에 동전 던졌어'];
const CPS = 20;
let talk = null, talkT = 2, talkN = 0;
function startTalk() {
  if (talkN % 2 === 0) { const [who, name, face, s] = LINES[(talkN / 2) % LINES.length]; talk = { kind: 'box', who, name, face, s, t: 0, n: 0, dur: s.length / CPS + 2.2 }; }
  else { const vis = people.filter(out); if (vis.length) talk = { kind: 'bubble', p: vis[Math.floor(Math.random() * vis.length)], s: SHORT[talkN % SHORT.length], t: 0, n: 0, dur: 2.6 }; }
  talkN++;
}
// typewriter: 켜면 초당 20자씩, 끄면 한 번에 다 보임
const typed = k => val('typewriter') ? Math.min(k.s.length, Math.floor(k.t * CPS)) : k.s.length;
function stepTalk(dt) {
  if (!talk) { if ((talkT -= dt) <= 0) startTalk(); return; }
  const k = talk; k.t += dt;
  if (k.t > k.dur) { talk = null; talkT = 2.5; return; }
  const n = typed(k);
  if (k.kind === 'box' && n !== k.n && val('typewriter')) { k.n = n; if (n % 2 === 0 && k.s[n - 1] !== ' ') snd('dialog_blip', 0.12, 1 + (n % 4) * 0.05) || tone(620 + (n % 4) * 40, 620 + (n % 4) * 40, 0.03, 0.035, 'square'); }   // 글자 소리
}
function drawTalk() {
  const k = talk, shown = k.s.slice(0, typed(k));
  ctx.globalAlpha = Math.max(0, Math.min(1, k.t * 6, (k.dur - k.t) * 4)); ctx.textAlign = 'left';
  if (k.kind === 'bubble') {
    if (out(k.p)) {
      ctx.font = "13px 'Black Han Sans',sans-serif"; const w = Math.round(ctx.measureText(k.s).width) + 20, x = Math.round(Math.max(4, Math.min(VW - w - 4, k.p.x - w / 2))), y = Math.round(k.p.y - 84);
      if (pxPanel(x, y, w, 30, 'ui/dialog/bubble')) { sprPx('ui/dialog/bubble_tail', Math.round(k.p.x), y + 45, 32); ctx.fillStyle = '#1a1420'; ctx.fillText(shown, x + 10, y + 20); }
    }
  } else {
    // 초상화: 글자가 찍히는 동안 입을 여닫고(_talk), 다 찍힌 뒤엔 3초마다 눈을 깜박임(_blink, 0.12초)
    const typing = shown.length < k.s.length, mouth = typing && Math.floor(shown.length / 2) % 2 === 1, blink = !typing && k.t % 3 > 2.88;
    const bx = 168, by = VH - 100, bw = 616, bh = 88, por = pxi(`portraits/${k.who}/${k.who}_${mouth ? 'talk' : blink ? 'blink' : k.face}`) || pxi(`portraits/${k.who}/${k.who}_${k.face}`);
    ctx.fillStyle = '#1d2b6e'; ctx.fillRect(20, VH - 148, 128, 128); if (por) ctx.drawImage(por, 20, VH - 148, 128, 128);
    pxPanel(16, VH - 152, 136, 136, 'ui/dialog/portrait_frame');
    if (pxPanel(bx, by, bw, bh, 'ui/dialog/dialog_box')) {
      ctx.font = "15px 'Black Han Sans',sans-serif"; const nw = Math.round(ctx.measureText(k.name).width) + 28;
      pxPanel(bx + 14, by - 22, nw, 30, 'ui/dialog/name_plate'); ctx.fillStyle = '#fff0a0'; ctx.fillText(k.name, bx + 28, by - 2);
      ctx.font = "19px 'Black Han Sans',sans-serif"; ctx.fillStyle = '#f4f1e8'; ctx.fillText(shown, bx + 26, by + 52);
      if (shown.length === k.s.length) pxLoop('ui/dialog/next_arrow', 4, bx + bw - 26, by + bh - 18, 32, 6);
    }
  }
  ctx.globalAlpha = 1;
}
// 날씨: 봄 꽃잎·여름 비·가을 낙엽·겨울 눈, 밤엔 반딧불, 저녁엔 안개. 비·눈·안개는 연출 목록의 rain·snow·fog로 켜고 끔
let flakes = [], splash = [];
const seasonNow = () => SEASON[Math.floor(t / 6) % 4];
// 비·눈: 하나만 켜면 계절과 상관없이 늘, 둘 다 켜면 봄·여름은 비, 가을·겨울은 눈
const rainNow = s => val('rain') && (!val('snow') || s === 'spring' || s === 'summer');
const snowNow = s => val('snow') && (!val('rain') || s === 'autumn' || s === 'winter');
function stepWeather(dt) {
  const s = seasonNow(), fall = s === 'spring' ? 'petal' : s === 'autumn' ? 'leaf' : null;
  if (fall && flakes.filter(f => f.k !== 'firefly').length < 36 && Math.random() < dt * 10) flakes.push({ k: fall, x: rnd(-40, VW), y: -10, vx: rnd(14, 40), vy: rnd(28, 52), ph: rnd(0, 6) });
  if (night() && s !== 'winter' && flakes.filter(f => f.k === 'firefly').length < 14) flakes.push({ k: 'firefly', x: rnd(0, VW), y: rnd(60, VH - 20), vx: 0, vy: 0, ph: rnd(0, 6) });
  flakes = flakes.filter(f => {
    f.ph += dt;
    if (f.k === 'firefly') { f.x += Math.cos(f.ph * 0.9) * 14 * dt; f.y += Math.sin(f.ph * 1.3) * 10 * dt; return night(); }
    f.x += (f.vx + Math.sin(f.ph * 2) * 24) * dt; f.y += f.vy * dt; return f.y < VH + 10 && (f.k === fall || f.y > 0);
  });
  if (rainNow(s) && Math.random() < dt * 30) splash.push({ x: rnd(0, VW), y: rnd(40, VH), t: 0 });
  splash = splash.filter(p => (p.t += dt) < 0.25);
}
// 32px 이어 붙는 타일(비·눈)·64×32 안개를 화면 전체에 깔고 시간에 따라 흘림
function tileOver(rel, ox, oy, alpha) {
  const im = pxi(rel); if (!im) return; ctx.globalAlpha = alpha;
  const w = im.width, h = im.height, x0 = ((ox % w) + w) % w - w, y0 = ((oy % h) + h) % h - h;
  for (let y = y0; y < VH; y += h) for (let x = x0; x < VW; x += w) ctx.drawImage(im, Math.round(x), Math.round(y));
  ctx.globalAlpha = 1;
}
function drawWeather() {
  const s = seasonNow(), f4 = n => 1 + Math.floor(t * n) % 4;
  if (tod === 1 && val('fog')) tileOver(`effects/weather_fog/weather_fog_${f4(2)}`, t * 12, 0, 0.45);
  flakes.forEach(f => { const im = pxi(`effects/weather_${f.k}/weather_${f.k}_${1 + Math.floor(f.ph * (f.k === 'firefly' ? 5 : 6)) % 4}`); if (im) ctx.drawImage(im, Math.round(f.x - 8), Math.round(f.y - 8)); });
  if (rainNow(s)) { tileOver(`effects/weather_rain/weather_rain_${f4(12)}`, -t * 40, t * 260, 0.8); splash.forEach(p => { const im = pxi(`effects/weather_splash/weather_splash_${1 + Math.min(3, Math.floor(p.t / 0.25 * 4))}`); if (im) ctx.drawImage(im, Math.round(p.x - 8), Math.round(p.y - 8)); }); }
  if (snowNow(s)) { tileOver(`effects/weather_snow/weather_snow_${f4(4)}`, Math.sin(t) * 10, t * 40, 0.9); tileOver(`effects/weather_snow/weather_snow_${f4(4)}`, 13 + t * 8, 16 + t * 64, 0.6); }
}
// 번개: 처음 2초 뒤, 그다음 4.5~7.5초마다 나무나 탑에 떨어짐(번쩍 → 잠깐 꺼짐 → 다시 번쩍 → 0.5초 동안 어두워짐)
const BOLT_AT = [...TREES, [144, 96], [776, 448]];
let boltT = 2, bolt = null;
function stepLightning(dt) {
  if (bolt && (bolt.t += dt) > 1.1) bolt = null;
  if ((boltT -= dt) > 0) return;
  boltT = rnd(4.5, 7.5); const [x, by] = BOLT_AT[Math.floor(Math.random() * BOLT_AT.length)]; bolt = { x, by, t: 0 };
  hiss(180, 0.9, 0.22); tone(70, 38, 0.8, 0.25, 'sawtooth');
}
function step(dt) {
  t += dt; todT += dt; stepTalk(dt); stepWeather(dt); bgm('town');
  if (val('lightning')) stepLightning(dt); else bolt = null;
  if (auto && val('daynight') && todT > 12) { tod = (tod + 1) % 3; todT = 0; }
  for (const p of people) {
    if (p.emo && (p.emo.t += dt) > 1.8) p.emo = null;
    if (p.stand) continue;
    if (p.wait > 0) { p.wait -= dt; continue; }
    const gx = p.tx * C + 8, gy = p.ty * C + 12, dx = gx - p.x, dy = gy - p.y, d = Math.hypot(dx, dy), m = p.sp * dt;
    if (d <= m) { p.x = gx; p.y = gy; p.cx = p.tx; p.cy = p.ty; if (Math.random() < 0.04) p.wait = 0.8 + Math.random() * 1.5; else nextCell(p); }
    else { p.x += dx / d * m; p.y += dy / d * m; }
  }
  const { x0, y0, x1, y1 } = PEN;
  for (const a of beasts) {
    if ((a.wait -= dt) > 0) continue;
    if (!a.vx && !a.vy) { const k = Math.random() * 4 | 0, d = ['down', 'up', 'left', 'right'][k], s = a.who === 'chicken' ? 22 : 12; a.dir = d; a.vx = DIRV[d][0] * s; a.vy = DIRV[d][1] * s; a.go = 0.6 + Math.random() * 1.6; }
    a.x += a.vx * dt; a.y += a.vy * dt; a.go -= dt;
    const L = x0 * C + 14, R = x1 * C - 6, T = y0 * C + 26, Bt = y1 * C + 10;
    if (a.go <= 0 || a.x < L || a.x > R || a.y < T || a.y > Bt) { a.x = Math.max(L, Math.min(R, a.x)); a.y = Math.max(T, Math.min(Bt, a.y)); a.vx = a.vy = 0; a.wait = 0.5 + Math.random() * 2; }
  }
  if ((emoT -= dt) <= 0) {   // 1.2초마다 누군가 말풍선
    emoT = 1.2; const vis = people.filter(out), p = vis[Math.floor(Math.random() * vis.length)];
    if (p && !p.emo) p.emo = { k: p.who === 'bard' ? 'music' : night() ? (Math.random() < 0.5 ? 'sleep' : 'dots') : EMO[Math.floor(Math.random() * EMO.length)], t: 0 };
  }
}
// 저녁·밤 빛깔: 곱하기로 물들인 그림(core.js tintOf가 그림마다 기억)
// daynight가 켜지면 2초마다 한 단계씩(6단계) 다음 시간대 빛깔로 70%까지 물듦 → 빛깔 수가 적어 tintOf 기억이 넘치지 않음
const TINTC = ['#ffffff', '#ffc79a', '#6c72b8'];
const hex3 = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
const mixHex = (a, b, u) => { const A = hex3(a), Bc = hex3(b); return '#' + A.map((v, i) => Math.round(v + (Bc[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
let tint = null;
function tintNow() {
  const q = val('daynight') ? Math.min(6, Math.floor(todT / 2)) / 6 * 0.7 : 0, c = q ? mixHex(TINTC[tod], TINTC[(tod + 1) % 3], q) : TINTC[tod];
  return c === '#ffffff' ? null : c;
}
function img(rel, keepColor) { const im = pxi(rel); return im && tint && !keepColor ? tintOf(im, tint) : im; }
function buildGround() {
  const rels = new Set(); for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { rels.add(groundRel(x, y)); const f = fenceRel(x, y); if (f) rels.add('tiles/town/' + f); }
  if (![...rels].every(r => pxi(r))) return null;
  const c = document.createElement('canvas'); c.width = GW * C; c.height = GH * C; const g = c.getContext('2d');
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { g.drawImage(pxi(groundRel(x, y)), x * C, y * C); const f = fenceRel(x, y); if (f) g.drawImage(pxi('tiles/town/' + f), x * C, y * C); }
  return c;
}
const frameOf = (p, moving) => moving ? 1 + Math.floor(t * 8 + p.x * 0.01) % 4 : 1;
// wind: 그림을 2px 띠로 나눠 위로 갈수록 옆으로 밀어 그림(밑동은 그대로, 꼭대기만 최대 3px 휨)
function drawBend(im, x, y, seed) {
  if (!val('wind')) { ctx.drawImage(im, x, y); return; }
  const h = im.height, amp = Math.sin(t * 1.8 + seed * 0.07) * 2 + Math.sin(t * 4.3 + seed) * 0.8 + 1;
  for (let r = 0; r < h; r += 2) ctx.drawImage(im, 0, r, im.width, 2, x + Math.round(amp * ((h - r) / h) ** 2), y + r, im.width, 2);
}
// flicker: 가로등마다 따로 흔들리는 밝기 0.7~1(끄면 1로 고정)
const lampK = i => val('flicker') ? 0.85 + 0.15 * noise(t * 0.3, i * 2.3) : 1;
const lampFrame = i => tod === 1 && todT < 1.5 ? 1 + Math.floor(todT * 2) : val('flicker') && lampK(i) < 0.8 ? 3 : 4;   // 저녁엔 1→4로 켜지고, 켜진 뒤엔 어두워질 때 3번 그림
const lampR = i => (tod === 2 ? 46 : 30) * (0.9 + 0.1 * lampK(i));
// 굴뚝 연기: 굴뚝마다 0.45초 간격 6줄기, 2.7초 동안 30px 올라가며 옆으로 흐르고 흐려짐(시간으로 계산해 상태가 없음)
function drawSmoke() {
  CHIM.forEach(([cx, cy], c) => { for (let k = 0; k < 6; k++) {
    const u = ((t + c * 0.31 + k * 0.45) % 2.7) / 2.7, im = pxi(`effects/smoke/smoke_${1 + Math.min(3, Math.floor(u * 4))}`); if (!im) continue;
    const s = Math.round(20 + 18 * u); ctx.globalAlpha = Math.min(1, (1 - u) * 1.2);
    ctx.drawImage(tint ? tintOf(im, tint) : im, Math.round(cx - s / 2 + u * (val('wind') ? 26 : 10)), Math.round(cy - s / 2 - 4 - u * 30), s, s);
  } });
  ctx.globalAlpha = 1;
}
// ambient: 먼지·꽃가루 40알(2px)이 천천히 떠다니며 반짝임. 위치는 번호로 정해 난수를 쓰지 않음
const hashN = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
function drawMotes() {
  const col = pxc(tod === 0 ? '#fff0a0' : tod === 1 ? '#ffc79a' : '#c9d4ff');
  ctx.fillStyle = col;
  for (let i = 0; i < 40; i++) {
    const x = ((hashN(i) * VW + t * (6 + hashN(i + 50) * 10) + Math.sin(t * 0.7 + i) * 8) % VW + VW) % VW;
    const y = ((hashN(i + 99) * VH - t * (3 + hashN(i + 7) * 5) + Math.sin(t * 1.1 + i * 2) * 6) % VH + VH) % VH;
    ctx.globalAlpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.5 + i * 1.7)); ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
  }
  ctx.globalAlpha = 1;
}
// light2d: 저녁·밤엔 화면을 어둡게 덮고 가로등·창문 둘레만 도려냄
const dark = document.createElement('canvas'); dark.width = VW; dark.height = VH; const dg = dark.getContext('2d');
const LIT = B.filter(([n]) => !/fountain|well|gate|windmill/.test(n));
function drawDark() {
  dg.globalCompositeOperation = 'source-over'; dg.clearRect(0, 0, VW, VH);
  dg.fillStyle = tod === 2 ? 'rgba(6,8,30,0.62)' : 'rgba(30,14,40,0.4)'; dg.fillRect(0, 0, VW, VH);
  dg.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, a) => { const g = dg.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); dg.fillStyle = g; dg.fillRect(x - r, y - r, r * 2, r * 2); };
  LAMPS.forEach(([x, by], i) => hole(x, by - 22, lampR(i) * 1.5, lampK(i)));
  LIT.forEach(([, , x, by]) => hole(x + 32, by - 22, tod === 2 ? 30 : 20, 0.8));
  ctx.drawImage(dark, 0, 0);
}
// 캐릭터 그림자(light2d): 발밑 타원. 저녁·밤엔 가장 가까운 가로등 반대쪽으로 4px 밀림
function shadowAt(x, y) {
  const im = pxi('objects/decals/shadow_medium'); if (!im) return;
  let ox = 0, oy = 0;
  if (tod > 0) { let bd = 1e9; LAMPS.forEach(([lx, ly]) => { const d = Math.hypot(x - lx, y - ly); if (d < bd) { bd = d; ox = (x - lx) / (d || 1) * 4; oy = (y - ly) / (d || 1) * 4; } }); }
  ctx.globalAlpha = tod === 0 ? 0.9 : 0.7; ctx.drawImage(im, Math.round(x - 16 + ox), Math.round(y - 27 + oy)); ctx.globalAlpha = 1;
}
function sortedSprites(season) {
  const list = [], sh = val('light2d');
  B.forEach(([n, g, x, by]) => list.push([by, () => { const im = night() ? pxi(`buildings/${g}_night/${n}_night`) : img(`buildings/${g}/${n}`); if (im) ctx.drawImage(im, x, by - 64); }]));
  P.forEach(([rel, x, by]) => list.push([by, () => { const im = img(rel); if (!im) return; if (WINDY.test(rel)) drawBend(im, x - 16, by - 32, x); else ctx.drawImage(im, x - 16, by - 32); }]));
  TREES.forEach(([x, by]) => list.push([by, () => { const im = img('objects/tree_seasons/tree_' + season); if (im) drawBend(im, x - 16, by - 32, x); }]));
  // 깃발: 바람이 불면 펄럭이는 4프레임(8장/초), 없으면 첫 장 그대로
  BANNERS.forEach(([x, by], i) => list.push([by, () => { const im = img(`objects/banner/banner_${val('wind') ? 1 + Math.floor(t * 8 + i) % 4 : 1}`); if (im) ctx.drawImage(im, x - 16, by - 32); }]));
  // 가로등: 낮엔 꺼진 기둥, 저녁엔 켜지기 시작(1→4), 켜진 뒤엔 flicker로 깜빡
  LAMPS.forEach(([x, by], i) => list.push([by, () => { const im = img(tod === 0 ? 'objects/town/lamp_post' : `objects/lamp_light/lamp_light_${lampFrame(i)}`, tod === 2); if (im) ctx.drawImage(im, x - 16, by - 32); }]));
  for (const p of people) if (out(p)) list.push([p.y, () => {
    if (sh) shadowAt(p.x, p.y);
    const moving = !p.stand && p.wait <= 0;
    const rel = p.dir === 'guard' ? `characters/town_guard_combat/town_guard_idle_${1 + Math.floor(t * 4) % 4}` : `characters/${p.who}_walk4/${p.who}_${p.dir}_${frameOf(p, moving)}`;
    const im = img(rel); if (im) ctx.drawImage(im, Math.round(p.x - 16), Math.round(p.y - 30));
  }]);
  for (const a of beasts) list.push([a.y, () => { if (sh) shadowAt(a.x, a.y); const im = img(`characters/${a.who}_walk4/${a.who}_${a.dir}_${frameOf(a, a.vx || a.vy)}`); if (im) ctx.drawImage(im, Math.round(a.x - 16), Math.round(a.y - 30)); }]);
  return list.sort((a, b) => a[0] - b[0]);
}
// 번개 그림(8프레임, 64px)과 화면 번쩍임
function drawBolt() {
  const b = bolt, u = b.t;
  const a = (u < 0.06 ? 0.75 : u < 0.12 ? 0.1 : u < 0.2 ? 0.55 : u < 0.5 ? 0.55 * (1 - (u - 0.2) / 0.3) : 0) * (calm ? 0.25 : 1);   // 흔들림 줄이기면 번쩍임을 약하게
  if (a > 0) { ctx.fillStyle = `rgba(235,240,255,${a})`; ctx.fillRect(0, 0, VW, VH); }
  else { ctx.fillStyle = `rgba(4,6,20,${0.3 * (1 - (u - 0.5) / 0.6)})`; ctx.fillRect(0, 0, VW, VH); }   // 번쩍 뒤 어두워짐
  if (u < 0.4) sprPx(`effects/lightning_strike_8f/lightning_strike_8f_${1 + Math.min(7, Math.floor(u * 20))}`, b.x, b.by - 32, 64);
}
const FXNAME = { ambient: '떠다니는 입자', daynight: '낮밤', light2d: '조명·그림자', flicker: '깜빡임', wind: '바람', lightning: '번개', typewriter: '타이핑', smoke: '굴뚝 연기', rain: '비', snow: '눈', fog: '안개' };
function draw() {
  base(); ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#2f6e3a'; ctx.fillRect(0, 0, VW, VH);
  tint = tintNow();
  if (!ground) ground = buildGround();
  if (ground) {
    ctx.drawImage(ground, 0, 0);
    if (tint) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = tint; ctx.fillRect(0, 0, VW, VH); ctx.globalCompositeOperation = 'source-over'; }
  }
  const season = seasonNow();
  sortedSprites(season).forEach(([, f]) => f());   // 깊이 순서: 바닥 y가 작은 것부터
  if (val('smoke')) drawSmoke();
  if (tod > 0 && val('light2d')) drawDark();
  // 밤 불빛: 가로등 둘레를 더해 밝힘
  if (tod > 0) {
    ctx.globalCompositeOperation = 'lighter';
    LAMPS.forEach(([x, by], i) => { const r = lampR(i), gr = ctx.createRadialGradient(x, by - 26, 2, x, by - 26, r); gr.addColorStop(0, `rgba(255,190,90,${(tod === 2 ? 0.45 : 0.25) * lampK(i)})`); gr.addColorStop(1, 'rgba(255,190,90,0)'); ctx.fillStyle = gr; ctx.fillRect(x - r, by - 26 - r, r * 2, r * 2); });
    ctx.globalCompositeOperation = 'source-over';
  }
  // 말풍선(그림 위에, 빛깔 없이): 처음 0.15초는 커지며 나옴
  for (const p of people) if (p.emo && out(p)) {
    const im = pxi('ui/emotes/emote_' + p.emo.k); if (!im) continue;
    const k = p.emo.t < 0.15 ? 0.5 + p.emo.t / 0.3 : 1, s = Math.round(32 * k), bob = Math.round(Math.sin(p.emo.t * 6) * 1.5);
    ctx.drawImage(im, Math.round(p.x - s / 2), Math.round(p.y - 44 - s / 2 + bob), s, s);
  }
  drawWeather();
  if (val('ambient')) drawMotes();
  if (bolt) drawBolt();
  if (talk) drawTalk();
  ctx.imageSmoothingEnabled = true;
  gtext(`${['낮', '저녁', '밤'][tod]} · ${['봄', '여름', '가을', '겨울'][SEASON.indexOf(season)]}`, 790, 22, 15, '#fff', 'right');
  if (val('daynight')) { ctx.fillStyle = 'rgba(17,22,58,.8)'; ctx.fillRect(700, 30, 90, 5); ctx.fillStyle = ['#ffe14d', '#ff9a5a', '#8fa0ff'][tod]; ctx.fillRect(700, 30, Math.round(90 * Math.min(1, todT / 12)), 5); }   // 다음 시간대까지
  const fx = Object.keys(FXNAME).filter(id => val(id)).map(id => FXNAME[id]);
  if (fx.length) gtext(fx.join(' · '), 10, 20, 12, '#cfe3ff', 'left');
}
reset();
STAGES.village = { step, draw, tap: () => { tod = (tod + 1) % 3; todT = 0; } };
})();
