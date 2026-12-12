/* 마을: game-assets 마을 팩으로 꾸민 한 화면. 주민이 돌길을 따라 걷고, 동물은 울타리 안에서 돌아다님.
   누르면(또는 12초마다) 낮 → 저녁 → 밤. 밤에는 건물이 밤 그림으로, 가로등이 켜지고 많은 주민이 집에 들어감.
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
let tod = 0, todT = 0, t = 0, ground = null, emoT = 0, people = [], beasts = [];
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
function stepTalk(dt) {
  if (!talk) { if ((talkT -= dt) <= 0) startTalk(); return; }
  const k = talk; k.t += dt;
  if (k.t > k.dur) { talk = null; talkT = 2.5; return; }
  const n = Math.min(k.s.length, Math.floor(k.t * CPS));
  if (k.kind === 'box' && n !== k.n) { k.n = n; if (n % 2 === 0 && k.s[n - 1] !== ' ') snd('dialog_blip', 0.12, 1 + (n % 4) * 0.05) || tone(620 + (n % 4) * 40, 620 + (n % 4) * 40, 0.03, 0.035, 'square'); }   // 글자 소리
}
function drawTalk() {
  const k = talk, shown = k.s.slice(0, Math.floor(k.t * CPS));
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
function stepWeather(dt) {
  const s = seasonNow(), fall = s === 'spring' ? 'petal' : s === 'autumn' ? 'leaf' : null;
  if (fall && flakes.filter(f => f.k !== 'firefly').length < 36 && Math.random() < dt * 10) flakes.push({ k: fall, x: rnd(-40, VW), y: -10, vx: rnd(14, 40), vy: rnd(28, 52), ph: rnd(0, 6) });
  if (night() && s !== 'winter' && flakes.filter(f => f.k === 'firefly').length < 14) flakes.push({ k: 'firefly', x: rnd(0, VW), y: rnd(60, VH - 20), vx: 0, vy: 0, ph: rnd(0, 6) });
  flakes = flakes.filter(f => {
    f.ph += dt;
    if (f.k === 'firefly') { f.x += Math.cos(f.ph * 0.9) * 14 * dt; f.y += Math.sin(f.ph * 1.3) * 10 * dt; return night(); }
    f.x += (f.vx + Math.sin(f.ph * 2) * 24) * dt; f.y += f.vy * dt; return f.y < VH + 10 && (f.k === fall || f.y > 0);
  });
  if (s === 'summer' && val('rain') && Math.random() < dt * 30) splash.push({ x: rnd(0, VW), y: rnd(40, VH), t: 0 });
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
  if (s === 'summer' && val('rain')) { tileOver(`effects/weather_rain/weather_rain_${f4(12)}`, -t * 40, t * 260, 0.8); splash.forEach(p => { const im = pxi(`effects/weather_splash/weather_splash_${1 + Math.min(3, Math.floor(p.t / 0.25 * 4))}`); if (im) ctx.drawImage(im, Math.round(p.x - 8), Math.round(p.y - 8)); }); }
  if (s === 'winter' && val('snow')) { tileOver(`effects/weather_snow/weather_snow_${f4(4)}`, Math.sin(t) * 10, t * 40, 0.9); tileOver(`effects/weather_snow/weather_snow_${f4(4)}`, 13 + t * 8, 16 + t * 64, 0.6); }
}
function step(dt) {
  t += dt; todT += dt; stepTalk(dt); stepWeather(dt); bgm('town');
  if (auto && todT > 12) { tod = (tod + 1) % 3; todT = 0; }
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
const TINT = [null, '#ffc79a', '#6c72b8'];
function img(rel, keepColor) { const im = pxi(rel); return im && TINT[tod] && !keepColor ? tintOf(im, TINT[tod]) : im; }
function buildGround() {
  const rels = new Set(); for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { rels.add(groundRel(x, y)); const f = fenceRel(x, y); if (f) rels.add('tiles/town/' + f); }
  if (![...rels].every(r => pxi(r))) return null;
  const c = document.createElement('canvas'); c.width = GW * C; c.height = GH * C; const g = c.getContext('2d');
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { g.drawImage(pxi(groundRel(x, y)), x * C, y * C); const f = fenceRel(x, y); if (f) g.drawImage(pxi('tiles/town/' + f), x * C, y * C); }
  return c;
}
const frameOf = (p, moving) => moving ? 1 + Math.floor(t * 8 + p.x * 0.01) % 4 : 1;
function draw() {
  base(); ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#2f6e3a'; ctx.fillRect(0, 0, VW, VH);
  if (!ground) ground = buildGround();
  if (ground) {
    ctx.drawImage(ground, 0, 0);
    if (TINT[tod]) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = TINT[tod]; ctx.fillRect(0, 0, VW, VH); ctx.globalCompositeOperation = 'source-over'; }
  }
  // 깊이 순서: 바닥 y가 작은 것부터
  const list = [];
  B.forEach(([n, g, x, by]) => list.push([by, () => { const im = night() ? pxi(`buildings/${g}_night/${n}_night`) : img(`buildings/${g}/${n}`); if (im) ctx.drawImage(im, x, by - 64); }]));
  P.forEach(([rel, x, by]) => list.push([by, () => { const im = img(rel); if (im) ctx.drawImage(im, x - 16, by - 32); }]));
  const season = seasonNow();
  TREES.forEach(([x, by]) => list.push([by, () => { const im = img('objects/tree_seasons/tree_' + season); if (im) ctx.drawImage(im, x - 16, by - 32); }]));
  // 가로등: 저녁에 켜지기 시작(1→4), 밤에는 켜진 채 깜박
  const lampRel = tod === 0 ? 'objects/town/lamp_post' : `objects/lamp_light/lamp_light_${tod === 1 ? 1 + Math.min(3, Math.floor(todT * 2)) : 3 + Math.floor(t * 3) % 2}`;
  LAMPS.forEach(([x, by]) => list.push([by, () => { const im = img(lampRel, tod === 2); if (im) ctx.drawImage(im, x - 16, by - 32); }]));
  for (const p of people) if (out(p)) list.push([p.y, () => {
    const moving = !p.stand && p.wait <= 0;
    const rel = p.dir === 'guard' ? `characters/town_guard_combat/town_guard_idle_${1 + Math.floor(t * 4) % 4}` : `characters/${p.who}_walk4/${p.who}_${p.dir}_${frameOf(p, moving)}`;
    const im = img(rel); if (im) ctx.drawImage(im, Math.round(p.x - 16), Math.round(p.y - 30));
  }]);
  for (const a of beasts) list.push([a.y, () => { const im = img(`characters/${a.who}_walk4/${a.who}_${a.dir}_${frameOf(a, a.vx || a.vy)}`); if (im) ctx.drawImage(im, Math.round(a.x - 16), Math.round(a.y - 30)); }]);
  list.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
  // 밤 불빛: 가로등 둘레를 더해 밝힘
  if (tod > 0) {
    ctx.globalCompositeOperation = 'lighter';
    LAMPS.forEach(([x, by]) => { const r = tod === 2 ? 46 : 30, gr = ctx.createRadialGradient(x, by - 26, 2, x, by - 26, r); gr.addColorStop(0, `rgba(255,190,90,${tod === 2 ? 0.45 : 0.25})`); gr.addColorStop(1, 'rgba(255,190,90,0)'); ctx.fillStyle = gr; ctx.fillRect(x - r, by - 26 - r, r * 2, r * 2); });
    ctx.globalCompositeOperation = 'source-over';
  }
  // 말풍선(그림 위에, 빛깔 없이): 처음 0.15초는 커지며 나옴
  for (const p of people) if (p.emo && out(p)) {
    const im = pxi('ui/emotes/emote_' + p.emo.k); if (!im) continue;
    const k = p.emo.t < 0.15 ? 0.5 + p.emo.t / 0.3 : 1, s = Math.round(32 * k), bob = Math.round(Math.sin(p.emo.t * 6) * 1.5);
    ctx.drawImage(im, Math.round(p.x - s / 2), Math.round(p.y - 44 - s / 2 + bob), s, s);
  }
  drawWeather();
  if (talk) drawTalk();
  ctx.imageSmoothingEnabled = true;
  const name = ['낮', '저녁', '밤'][tod];
  gtext(`${name} · ${['봄', '여름', '가을', '겨울'][SEASON.indexOf(season)]}`, 790, 22, 15, '#fff', 'right');
}
reset();
STAGES.village = { step, draw, tap: () => { tod = (tod + 1) % 3; todT = 0; } };
})();
