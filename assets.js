// ── 에셋 화면: 왼쪽 큰 미리보기(확대·재생·방향·팔레트·받기) | 오른쪽 라이브러리(찾기·팩·목록) ──
//    + 연출 화면의 '받기': 설정 JSON, 지시문, 켠 연출의 코드(fxlib), 이펙트 그림을 한 ZIP으로
let mode = 'fx';

// ── 이름표 ──
const PACKLAB = { characters: '캐릭터', bosses: '보스', portraits: '초상화', effects: '이펙트', icons: '아이콘', objects: '사물', ui: 'UI', buildings: '건물', tiles: '타일', backgrounds: '배경', paint: '일러스트' };
const PACK_ORDER = ['characters', 'bosses', 'portraits', 'effects', 'icons', 'objects', 'ui', 'buildings', 'tiles', 'backgrounds', 'paint'];
const CHAR_KO = { merchant_woman: '여자 상인', fortune_teller: '점술가', training_master: '훈련장 마스터', village_boy: '꼬마(남)', village_girl: '꼬마(여)', innkeeper: '여관 주인', bartender: '주점 주인', healer: '치유사', librarian: '사서',
  village_chief: '촌장', town_guard: '경비병', guild_clerk: '길드 접수원', banker: '은행원', stable_keeper: '마구간지기', grandma: '할머니', grandpa: '할아버지', bard: '음유시인', fisherman: '어부', flower_girl: '꽃 파는 소녀', peddler: '떠돌이 상인',
  cat: '고양이', dog: '개', chicken: '닭', cow: '소', horse: '말', sheep: '양', pig: '돼지',
  archer: '궁수', knight: '기사', blacksmith: '대장장이', cleric: '사제', farmer: '농부', merchant: '상인', rogue: '도적', wizard: '마법사', barbarian: '야만전사', goblin: '고블린', skeleton: '해골', zombie: '좀비', orc: '오크', dark_knight: '흑기사', bat: '박쥐', ghost: '유령', rat: '쥐', slime: '슬라임', spider: '거미', wolf: '늑대', baby_dragon: '아기 용', fire_spirit: '불 정령', golem: '골렘', imp: '임프', mimic: '미믹', mushroom_monster: '버섯 몬스터', treant: '나무 정령', dragon: '드래곤', lich: '리치', slime_king: '킹 슬라임' };
const GLAB = { villagers: '주민', animals: '동물', town: '마을', landmarks: '명소', town_night: '마을 (밤)', landmarks_night: '명소 (밤)', crop_wheat: '밀 자라기', crop_carrot: '당근 자라기', tree_seasons: '사계절 나무', emotes: '표정 말풍선', road: '돌길 오토타일', village: '마을',
  windows: '창 (9분할)', buttons: '버튼 (9분할)', bars: '막대 (체력·마나)', font: '숫자 글꼴', grass: '풀·흙 오토타일', shore: '물가 오토타일', heroes: '영웅', monsters: '몬스터', monsters_2: '몬스터 2', props: '소품', armor: '방어구', basics: '기본', food: '음식', magic: '마법', materials: '재료', tools: '도구', extras: '추가', dungeon: '던전', castle: '성', decor: '장식·지형', hud: 'HUD·커서',
  slash: '베기', hit_spark: '타격 불꽃', explosion: '폭발', smoke: '연기', fireball: '화염구', ice_shard: '얼음 조각', lightning_ball: '번개 구슬', magic_orb: '마법 구슬', heal: '회복', level_up: '레벨 업', shockwave: '충격파', lightning_strike: '낙뢰',
  meteor: '운석 낙하', tornado: '회오리', earth_spikes: '바위 가시', water_splash: '물보라', holy_pillar: '빛기둥', dark_vortex: '어둠 소용돌이', magic_circle: '마법진', summon_portal: '소환문',
  critical_hit: '치명타', cross_slash: '십자 베기', sword_wave: '검기', thunder_slam: '번개 강타', shield_bubble: '보호막', poison_cloud: '독구름', frost_nova: '서리 폭발', flame_pillar: '불기둥',
  firework: '폭죽', gold_burst: '금화 터짐', teleport: '순간이동', rainbow_star: '무지개 별', holy_arrow: '빛 화살', wind_blade: '바람 칼날', acid_ball: '산성 구슬', shadow_bolt: '그림자 화살',
  status_burn: '화상 (반복)', status_poison: '중독 (반복)', status_freeze: '빙결 (반복)', status_stun: '기절 (반복)', status_buff: '강화 오라 (반복)', status_curse: '저주 (반복)', status_sleep: '수면 (반복)', status_charm: '매혹 (반복)',
  slash_8f: '베기 8프레임', explosion_8f: '폭발 8프레임', hit_spark_8f: '타격 불꽃 8프레임', critical_hit_8f: '치명타 8프레임', fireball_8f: '화염구 8프레임', lightning_strike_8f: '낙뢰 8프레임',
  footstep_dust: '발먼지', landing_dust: '착지 먼지', death_poof: '사망 연기', dash_trail: '대시 잔상',
  cave: '동굴', forest: '숲 (시차 3겹)', decals: '그림자·바닥 흔적', status: '상태이상', boss_bar: '보스 체력바', cooldown: '쿨다운 덮개',
  proj_arrow: '화살 (날아감)', proj_magic_missile: '마법탄 (날아감)', proj_dragon_fireball: '드래곤 화염구 (날아감)', proj_curse_orb: '저주 구슬 (날아감)',
  arrow_hit: '화살 명중', magic_missile_hit: '마법탄 명중', dragon_fireball_hit: '드래곤 화염구 명중', curse_orb_hit: '저주 구슬 명중', keys: '열쇠', dialog: '대화창·말풍선',
  telegraph_circle: '보스 예고 장판 (원)', telegraph_cone: '보스 예고 장판 (부채꼴)', telegraph_line: '보스 예고 장판 (직선)', alert_mark: '느낌표 경고',
  font_crit: '치명타 숫자', font_heal: '회복 숫자', words: '글자 그림',
  weather_rain: '비 (이어 붙는 타일)', weather_snow: '눈 (이어 붙는 타일)', weather_splash: '빗방울 튐', weather_leaf: '낙엽', weather_petal: '꽃잎', weather_firefly: '반딧불', weather_fog: '안개',
  knight: '기사', archer: '궁수', wizard: '마법사', rogue: '도적', cleric: '사제', barbarian: '야만전사', blacksmith: '대장장이', farmer: '농부', merchant: '상인' };
const PROJ_FX = ['proj_arrow', 'proj_magic_missile', 'proj_dragon_fireball', 'proj_curse_orb', 'fireball', 'fireball_8f', 'ice_shard', 'lightning_ball', 'magic_orb', 'sword_wave', 'holy_arrow', 'wind_blade', 'acid_ball', 'shadow_bolt'];   // 오른쪽으로 날아가는 투사체
const LOOP_FX = ['alert_mark', 'weather_rain', 'weather_snow', 'weather_leaf', 'weather_petal', 'weather_firefly', 'weather_fog', 'proj_arrow', 'proj_magic_missile', 'proj_dragon_fireball', 'proj_curse_orb', 'fireball', 'fireball_8f', 'status_burn', 'status_poison', 'status_freeze', 'status_stun', 'status_buff', 'status_curse', 'status_sleep', 'status_charm', 'ice_shard', 'lightning_ball', 'magic_orb', 'tornado', 'dark_vortex', 'sword_wave', 'poison_cloud', 'rainbow_star', 'holy_arrow', 'wind_blade', 'acid_ball', 'shadow_bolt'];   // 날아가는 동안 반복, 나머지 이펙트는 한 번
// 줄을 골라 보는 애니메이션: 4방향 걷기(방향 줄), 전투(동작 줄)
const OPTS = { walk4: [['down', '아래'], ['left', '왼쪽'], ['right', '오른쪽'], ['up', '위']], combat: [['idle', '대기'], ['attack', '공격'], ['hurt', '피격'], ['death', '쓰러짐']] };
const vsel = { walk4: 'down', combat: 'idle' };
// 움직이는 묶음의 짧은 이름(고정 그림 옆에 놓일 때)
const ANIM_LAB = { walk4: '4방향 걷기', combat: '전투', coin_spin: '동전 회전', gem_sparkle: '보석 반짝임', chest_opening: '상자 열기',
  potion_bubble: '물약 보글보글', lamp_light: '가로등 켜짐', torch_flame: '횃불', campfire: '모닥불', door_opening: '문 열기', banner: '깃발', water_anim: '출렁이는 물',
  lava_anim: '흐르는 용암', poison_anim: '독 늪', cooldown: '쿨다운 덮개', break_crate: '상자 부서짐', break_pot: '항아리 부서짐', break_barrel: '통 부서짐', break_crystal: '수정 부서짐',
  door_wood: '던전 문 열기', door_locked: '잠긴 문 열기', exit_portal: '출구 포탈', lever: '레버', chest_wood: '나무 보물상자', chest_silver: '은 보물상자', chest_gold: '금 보물상자' };
// 움직이는 묶음 → 그 고정 그림(라이브러리에서 고정 그림 바로 뒤에 놓음). _walk4·_combat은 캐릭터 이름으로 찾음
const ANIM_BASE = { coin_spin: 'icons/basics/gold_coins', gem_sparkle: 'icons/materials/sapphire',
  chest_opening: 'icons/basics/treasure_chest', potion_bubble: 'icons/basics/health_potion', torch_flame: 'objects/decor/torch', lamp_light: 'objects/town/lamp_post', door_opening: 'objects/decor/door', water_anim: 'tiles/dungeon/water' };
const AGROUPS = [['bg', '배경', /^(bg|ground)$/], ['ch', '캐릭터', /^(knight|kn\d|dummy|sword)$/], ['en', '적', /^en_/], ['fx', '이펙트', /^fx_/],
  ['it', '아이템', /^it_/], ['gm', '퍼즐 보석', /^gem/], ['tl', '방 타일', /^tl_/]];
const PX_USED = {}; Object.entries(PX_SRC).forEach(([n, rel]) => { PX_USED[rel] = n; });
const fname = rel => rel.split('/').pop();

// ── 라이브러리: 묶음(group) 단위. 애니메이션 묶음은 카드 하나, 나머지는 그림마다 카드 ──
const LIB = [];
for (const p of PX_PACKS) {
  const gs = p.groups.map(g => {
    const kind = (g.name.match(/_(walk4|combat)$/) || [])[1] || null, who = g.name.replace(/_(walk4|combat)$/, '');
    const short = ANIM_LAB[kind || g.name] || GLAB[g.name] || g.name;
    return { key: `${p.name}/${g.name}`, pack: p.name, name: g.name, px: true, anim: g.animation, kind, opts: OPTS[kind] || null, who, short, size: p.size,
      lab: kind ? `${CHAR_KO[who] || who} ${short}` : g.animation && ANIM_LAB[g.name] ? ANIM_LAB[g.name] : (GLAB[g.name] || g.name), fx: p.name === 'effects',
      frames: g.files.map(rel => ({ rel, src: pxUrl(rel), nm: fname(rel) })) };
  });
  // 영웅·주민 묶음은 둘로 나눠 영웅(기사·궁수·마법사·도적·사제·야만전사)을 위에, 주민(대장장이·농부·상인)을 아래에. 순서는 pack.py HERO_ORDER
  const hi = gs.findIndex(g => g.name === 'heroes');
  if (hi >= 0) { const h = gs[hi], V = ['blacksmith', 'farmer', 'merchant'];
    const town = h.frames.filter(f => V.includes(f.nm)), vi = gs.findIndex(g => g.name === 'villagers');   // 마을 주민 묶음이 있으면 그 앞에 붙임
    if (vi >= 0) gs[vi] = { ...gs[vi], frames: [...town, ...gs[vi].frames] };
    gs.splice(hi, 1, { ...h, lab: '영웅', frames: h.frames.filter(f => !V.includes(f.nm)) }, ...(vi >= 0 ? [] : [{ ...h, key: 'characters/villagers', name: 'villagers', lab: '주민', frames: town }])); }
  gs.sort((a, b) => a.anim - b.anim);   // 낱장 묶음 먼저(움직이는 묶음은 대개 고정 그림 옆으로 감)
  LIB.push(...gs);
}
for (const [, gname, re] of AGROUPS) {
  const ns = ART_NAMES.filter(n => re.test(n));
  if (ns.length) LIB.push({ key: `paint/${gname}`, pack: 'paint', name: gname, lab: gname, px: false, anim: false, dirs: false,
    frames: ns.map(n => ({ rel: n, src: `art/${n}.webp`, nm: n, paint: n })) });
}
LIB.sort((a, b) => PACK_ORDER.indexOf(a.pack) - PACK_ORDER.indexOf(b.pack));   // 안정 정렬: 팩 안 순서는 그대로
// 고정 그림 ↔ 움직이는 묶음 짝짓기: frame.kids = [묶음 번호], group.base = 고정 그림
{ const byRel = {}, byChar = {};
  LIB.forEach(g => { if (!g.anim && g.px) g.frames.forEach(f => { byRel[f.rel] = f; if (g.pack === 'characters') byChar[f.nm] = byChar[f.nm] || f; }); });
  LIB.forEach((g, gi) => { if (!g.anim) return; const f = g.kind ? byChar[g.who] : byRel[ANIM_BASE[g.name]]; if (f) { g.base = f; (f.kids = f.kids || []).push(gi); } });
  // 캐릭터 묶음 안에서 짝: 4방향 걷기 → 전투 순
  const rank = g => g.kind === 'walk4' ? 0 : g.kind === 'combat' ? 1 : 2;
  Object.values(byRel).forEach(f => f.kids && f.kids.sort((a, b) => rank(LIB[a]) - rank(LIB[b]))); }
const nameKo = f => CHAR_KO[f.nm] || f.nm;
const pxCount = LIB.filter(g => g.px).reduce((a, g) => a + g.frames.length, 0);
const paintCount = LIB.filter(g => !g.px).reduce((a, g) => a + g.frames.length, 0);

let apack = 'all', cur = { g: 0, i: 0 }, vplay = true, vfps = 8, vzoom = 'fit', vbg = 'check', pxScale = 1;
{ const i = LIB.findIndex(g => g.key === 'characters/knight_walk4'); if (i >= 0) cur.g = i; }

// ── 그림 캐시 ──
const IMG = {};
const imgOf = src => { let im = IMG[src]; if (!im) { im = IMG[src] = new Image(); im.onload = () => { if (mode === 'as') renderPal(); }; im.src = src; } return im; };
const loaded = im => im.complete && im.naturalWidth > 0;
const imgReady = src => new Promise((ok, no) => { const im = imgOf(src); if (loaded(im)) return ok(im); im.addEventListener('load', () => ok(im), { once: true }); im.addEventListener('error', () => no(new Error('그림을 읽지 못함')), { once: true }); });

// 지금 보여 줄 프레임들: 4방향이면 고른 방향만
const seq = (g = LIB[cur.g]) => g.opts ? g.frames.filter(f => f.nm.includes(`_${vsel[g.kind]}_`)) : g.frames;

// ── 화면 전환 ──
function setMode(m) {
  mode = m; if (m === 'as') bgm(null);   // 에셋 탭에선 무대가 멈추므로 배경음악도 끔(돌아오면 장면이 다시 틂)
  for (const b of $('#mode').children) b.setAttribute('aria-selected', b.dataset.mode === m);
  $('.stage').hidden = $('#fxmenu').hidden = m === 'as';
  $('#lib').hidden = $('#libmenu').hidden = m !== 'as';
  $('#tophint').textContent = m === 'as' ? `도트 ${pxCount}장 · 일러스트 ${paintCount}장 · 효과음 ${SND_LIST.length}개 · CC0` : '파란 점 = 무대에서 보임';
  try { history.replaceState(null, '', m === 'as' ? '#assets' : location.pathname + location.search); } catch (e) { /* 액자 안·파일 주소에선 주소를 못 바꿀 수 있음 */ }
  if (m === 'as') { renderLib(); renderView(); requestAnimationFrame(vloop); }
}
$('#mode').onclick = e => { const b = e.target.closest('[data-mode]'); if (b && b.dataset.mode !== mode) setMode(b.dataset.mode); };

// ── 오른쪽: 라이브러리 ──
function matches(g, f, q) {
  if (!q) return true;
  const hay = (g.lab + ' ' + g.name + ' ' + (PACKLAB[g.pack] || '') + (g.anim ? ' 애니메이션 움직임' : '') + (f ? ' ' + f.nm + ' ' + nameKo(f) : g.frames.map(x => x.nm).join(' '))).toLowerCase();
  return hay.includes(q);
}
// 보이는 것: 고정 그림은 자기나 딸린 움직임이 찾는 말에 맞으면, 움직이는 묶음은 자기나 고정 그림이 맞으면
function visibleGroups() {
  const q = $('#aq').value.trim().toLowerCase();
  const famHit = (g, f) => matches(g, f, q) || (f.kids || []).some(k => matches(LIB[k], null, q));
  const out = LIB.map((g, gi) => ({ g, gi, fs: g.anim ? (matches(g, null, q) ? [0] : []) : g.frames.map((f, i) => i).filter(i => famHit(g, g.frames[i])) }))
    .filter(x => apack === 'all' || x.g.pack === apack);
  const shownBase = new Set(); out.forEach(x => !x.g.anim && x.fs.forEach(i => shownBase.add(x.g.frames[i])));
  out.forEach(x => { if (x.g.anim && x.g.base && shownBase.has(x.g.base)) x.fs = [0]; });
  return out.filter(x => x.fs.length);
}
function renderLib() {
  const nav = [['all', '전체', pxCount + paintCount], ...PACK_ORDER.filter(p => LIB.some(g => g.pack === p)).map(p => [p, PACKLAB[p], LIB.filter(g => g.pack === p).reduce((a, g) => a + g.frames.length, 0)]), ['sounds', '효과음·음악', SND_LIST.length], ...(SOTD_LIST.length ? [['sotd', 'SwordOfTheDead', SOTD_LIST.reduce((a, x) => a + x.n, 0)]] : [])];
  $('#anav').innerHTML = nav.map(([k, n, c]) => `<button class="ni" data-p="${k}" aria-current="${apack === k}">${n} <i>${c}</i></button>`).join('');
  $('#aK').innerHTML = [1, 2, 4].map(k => `<button data-k="${k}" aria-pressed="${pxScale === k}">${k}×</button>`).join('');
  $('#aK').hidden = apack === 'sounds' || apack === 'sotd';
  if (apack === 'sounds') return renderSndLib();
  if (apack === 'sotd') return renderSotdLib();
  const vis = visibleGroups(), shown = new Set(vis.map(x => x.gi));
  $('#alt').textContent = apack === 'all' ? '전체' : PACKLAB[apack];
  $('#alc').textContent = vis.reduce((a, x) => a + (x.g.anim ? x.g.frames.length : x.fs.length), 0) + '장';
  const animCard = (g, gi, lab) => `<button class="ac mv" data-g="${gi}" data-i="0" aria-current="${cur.g === gi}" title="${esc(g.lab)} · ${g.frames.length}프레임"><img src="${g.frames[g.fx ? Math.min(2, g.frames.length - 1) : 0].src}" alt="" loading="lazy"><i class="cnt">${g.kind === 'walk4' ? '4방향' : g.kind === 'combat' ? '4동작' : g.frames.length + 'f'}</i><span>${esc(lab)}</span></button>`;
  const stillCard = (g, gi, i) => { const f = g.frames[i], u = PX_USED[f.rel];
    return `<button class="ac${g.px ? '' : f.nm.startsWith('fx_') ? ' dk' : ''}" data-g="${gi}" data-i="${i}" aria-current="${cur.g === gi && cur.i === i}" title="${f.nm}.png${u ? ' · 도트 무대에서 씀' : ''}"><img src="${f.src}" alt="" loading="lazy">${u ? '<i class="use">무대</i>' : ''}<span>${esc(nameKo(f))}</span></button>`; };
  let out = '', open = '', lastPack = '';
  const grid = cls => { if (open !== cls) { if (open) out += '</div>'; out += `<div class="agrid${cls}">`; open = cls; } };
  const close = () => { if (open) out += '</div>'; open = ''; };
  for (const { g, gi, fs } of vis) {
    if (g.anim && g.base && vis.some(x => !x.g.anim && x.fs.some(i => x.g.frames[i] === g.base))) continue;   // 고정 그림 옆에서 그림
    if (apack === 'all' && g.pack !== lastPack) { close(); out += `<h3 class="ag">${PACKLAB[g.pack]}</h3>`; }
    lastPack = g.pack;
    if (g.anim) { grid(' px'); out += animCard(g, gi, g.lab); continue; }
    close(); out += `<h4 class="ag2">${esc(g.lab)} <i>${fs.length}</i></h4>`;
    for (const i of fs) {
      const f = g.frames[i], kids = (f.kids || []).filter(k => shown.has(k));
      if (!kids.length) { grid(g.px ? ' px' : ''); out += stillCard(g, gi, i); continue; }
      close(); out += `<div class="agrid px fam">` + stillCard(g, gi, i) + kids.map(k => animCard(LIB[k], k, LIB[k].short)).join('') + '</div>';
    }
    close();
  }
  close();
  $('#alist').innerHTML = out || '<p class="none" style="padding:24px 16px">찾는 에셋이 없습니다</p>';
}
$('#aq').oninput = renderLib;
$('#anav').onclick = e => { const b = e.target.closest('[data-p]'); if (b) { const was = apack; apack = b.dataset.p; renderLib(); $('#alist').scrollTop = 0; const sp = p => p === 'sounds' || p === 'sotd' ? p : ''; if (sp(was) !== sp(apack)) renderView(); } };
$('#aK').onclick = e => { const b = e.target.closest('[data-k]'); if (b) { pxScale = +b.dataset.k; renderLib(); renderDl(); } };
$('#alist').onclick = e => {
  const ob = e.target.closest('[data-o]');
  if (ob) { csotd = +ob.dataset.o; sotdF = 0; vplay = true; for (const x of $('#alist').querySelectorAll('[aria-current=true]')) x.setAttribute('aria-current', 'false'); ob.setAttribute('aria-current', 'true'); renderView(); return; }
  const sb = e.target.closest('[data-s]'); if (sb) { csnd = sb.dataset.s; sndPlay(csnd); renderSndLib(); renderView(); return; }
  const b = e.target.closest('[data-g]'); if (!b) return;
  cur = { g: +b.dataset.g, i: +b.dataset.i }; if (LIB[cur.g].anim) vplay = true;
  for (const x of $('#alist').querySelectorAll('[aria-current=true]')) x.setAttribute('aria-current', 'false');
  b.setAttribute('aria-current', 'true'); renderView();
};

// ── 왼쪽: 큰 미리보기 ──
const vcv = $('#vcv'), vx = vcv.getContext('2d');
let vt0 = performance.now(), vlast = 0;
function renderView() {
  const isS = apack === 'sounds'; $('#vZoom').hidden = $('#vBg').hidden = isS; $('#vPal').parentNode.querySelector('.ph b').textContent = isS ? '소리' : apack === 'sotd' ? '설명' : '팔레트';
  if (isS) return renderSndView();
  if (apack === 'sotd') return renderSotdView();
  const g = LIB[cur.g], f = g.frames[cur.i] || g.frames[0];
  $('#vName').textContent = g.anim ? g.lab : f.nm;
  const im = imgOf(f.src);
  $('#vMeta').textContent = `${PACKLAB[g.pack]} · ${g.lab}` + (g.px ? ` · ${g.size}px` : '') + (g.anim ? ` · ${g.frames.length}프레임` : '');
  $('#vZoom').innerHTML = (g.px ? [['fit', '맞춤'], [1, '1×'], [2, '2×'], [4, '4×'], [8, '8×']] : [['fit', '맞춤'], [1, '원본']]).map(([k, n]) => `<button data-z="${k}" aria-pressed="${String(vzoom) === String(k)}">${n}</button>`).join('');
  $('#vBg').innerHTML = [['check', '체크'], ['dark', '어둡게'], ['light', '밝게'], ...(g.px && !g.fx ? [['floor', '던전 바닥']] : []), ...(g.fx || !g.px ? [['night', '밤 하늘']] : [])].map(([k, n]) => `<button data-bg="${k}" aria-pressed="${vbg === k}">${n}</button>`).join('');
  if (!$('#vBg').querySelector(`[data-bg="${vbg}"]`)) { vbg = 'check'; $('#vBg').firstChild.setAttribute('aria-pressed', 'true'); }
  $('#vDir').hidden = !g.opts;
  $('#vDir').setAttribute('aria-label', g.kind === 'combat' ? '동작' : '방향');
  $('#vDir').innerHTML = (g.opts || []).map(([k, n]) => `<button data-d="${k}" aria-pressed="${vsel[g.kind] === k}">${n}</button>`).join('');
  $('#vPlay').hidden = $('#vFps').parentNode.hidden = !g.anim;
  $('#vPlay').setAttribute('aria-pressed', vplay);
  const s = seq(g);
  $('#vFrames').innerHTML = (g.anim ? s : g.frames).map((x, i) => `<button data-f="${g.frames.indexOf(x)}" aria-current="false" title="${x.nm}"><img src="${x.src}" alt="${x.nm}"></button>`).join('');
  $('#vFrames').hidden = g.frames.length < 2;
  renderDl(); renderPal(); renderHow();
  vt0 = performance.now();
}
$('#vZoom').onclick = e => { const b = e.target.closest('[data-z]'); if (!b) return; vzoom = b.dataset.z === 'fit' ? 'fit' : +b.dataset.z; for (const x of $('#vZoom').children) x.setAttribute('aria-pressed', x === b); };
$('#vBg').onclick = e => { const b = e.target.closest('[data-bg]'); if (!b) return; vbg = b.dataset.bg; for (const x of $('#vBg').children) x.setAttribute('aria-pressed', x === b); };
$('#vDir').onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; vsel[LIB[cur.g].kind] = b.dataset.d; renderView(); };
const togglePlay = () => { vplay = !vplay; $('#vPlay').setAttribute('aria-pressed', vplay); vt0 = performance.now(); };
$('#vPlay').onclick = togglePlay;
$('#vFps').oninput = e => { vfps = +e.target.value; $('#vFpsV').textContent = vfps + 'fps'; };
$('#vFrames').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; if (apack === 'sotd') { sotdF = +b.dataset.f; vplay = false; $('#vPlay').setAttribute('aria-pressed', 'false'); return; } cur.i = +b.dataset.f; if (LIB[cur.g].anim) { vplay = false; $('#vPlay').setAttribute('aria-pressed', 'false'); } else renderView(); renderPal(); };
addEventListener('keydown', e => {
  if (mode !== 'as' || e.target.closest('input,select,textarea,button')) return;
  if (apack === 'sounds') { if (e.code === 'Space') { e.preventDefault(); sndPlay(csnd); } return; }
  if (apack === 'sotd') { if (e.code === 'Space') { e.preventDefault(); togglePlay(); } return; }
  const g = LIB[cur.g];
  if (e.code === 'Space' && g.anim) { e.preventDefault(); togglePlay(); }
  if (g.kind === 'walk4') { const d = { ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up' }[e.key]; if (d) { e.preventDefault(); vsel.walk4 = d; renderView(); } }
  if (g.kind === 'combat' && /^[1-4]$/.test(e.key)) { vsel.combat = OPTS.combat[+e.key - 1][0]; renderView(); }
});

// 재생 중이면 지금 프레임, 아니면 고른 프레임
function shownFrame(now) {
  const g = LIB[cur.g], s = seq(g);
  if (g.anim && vplay) {
    let k = Math.floor((now - vt0) / 1000 * vfps);
    if (g.fx && !LOOP_FX.includes(g.name)) k = k % (s.length + 3);   // 한 번 재생 → 잠깐 비움 → 다시
    else k = k % s.length;
    return k < s.length ? s[k] : null;
  }
  const f = g.frames[cur.i] || g.frames[0];
  return g.opts && !s.includes(f) ? s[0] : f;
}
const CHECK = (() => { const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'); x.fillStyle = '#21242e'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#2a2d38'; x.fillRect(0, 0, 8, 8); x.fillRect(8, 8, 8, 8); return c; })();
function vloop(now) {
  if (mode !== 'as') return;
  requestAnimationFrame(vloop);
  if (apack === 'sounds') return drawWave(now);
  if (apack === 'sotd') return drawSotd(now);
  const g = LIB[cur.g], dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(vcv.clientWidth * dpr), H = Math.round(vcv.clientHeight * dpr);
  if (!W || !H) return;
  if (vcv.width !== W || vcv.height !== H) { vcv.width = W; vcv.height = H; }
  const f = shownFrame(now), ref = imgOf(g.frames[0].src);
  const iw = ref.naturalWidth || 32, ih = ref.naturalHeight || 32;
  let k;
  if (vzoom === 'fit') { k = Math.min(W * 0.7 / iw, H * 0.74 / ih); if (g.px) k = Math.max(1, Math.floor(k)); }
  else k = vzoom * (g.px ? dpr * 2 : dpr);   // 도트 1×도 화면에서 보이게 기본 2배
  const x0 = Math.round((W - iw * k) / 2), y0 = Math.round((H - ih * k) / 2);
  // 배경
  vx.imageSmoothingEnabled = false;
  if (vbg === 'dark') { vx.fillStyle = '#0f0f10'; vx.fillRect(0, 0, W, H); }
  else if (vbg === 'light') { vx.fillStyle = '#c9c9ce'; vx.fillRect(0, 0, W, H); }
  else if (vbg === 'night') { const gr = vx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0d1640'); gr.addColorStop(1, '#1a1420'); vx.fillStyle = gr; vx.fillRect(0, 0, W, H); }
  else if (vbg === 'floor') {
    const t = imgOf(pxUrl('tiles/dungeon/floor')), T = 16 * k;
    vx.fillStyle = '#1a1420'; vx.fillRect(0, 0, W, H);
    if (loaded(t)) {
      // 걷는 중이면 바닥이 반대로 흐른다: 제자리에서 걸어가는 것처럼 보이게
      const mv = g.kind === 'walk4' && vplay ? (now / 1000) * vfps * 2 * k : 0, d = { down: [0, -1], up: [0, 1], left: [1, 0], right: [-1, 0] }[vsel.walk4];
      const ox = ((x0 + d[0] * mv) % T + T) % T - T, oy = ((y0 + ih * k + d[1] * mv) % T + T) % T - T;
      for (let y = oy; y < H; y += T) for (let x = ox; x < W; x += T) vx.drawImage(t, x, y, T, T);
    }
  } else { vx.fillStyle = vx.createPattern(CHECK, 'repeat'); vx.save(); vx.scale(dpr, dpr); vx.fillRect(0, 0, W, H); vx.restore(); }
  // 그림
  if (f) { const im = imgOf(f.src); if (loaded(im)) { vx.imageSmoothingEnabled = !g.px; vx.drawImage(im, x0, y0, iw * k, ih * k); } }
  $('#vBadge').textContent = `${iw}×${ih}` + (g.px ? ` · ${Math.round(k / dpr * 100) / 100}×` : '') + (f && g.anim ? ` · ${f.nm}` : '');
  // 프레임 띠: 지금 프레임 표시
  if (now - vlast > 60) { vlast = now; for (const b of $('#vFrames').children) { const on = f && +b.dataset.f === LIB[cur.g].frames.indexOf(f); if ((b.getAttribute('aria-current') === 'true') !== on) b.setAttribute('aria-current', on); } }
}

// ── 팔레트: 이 그림(애니메이션이면 지금 방향의 모든 프레임)이 쓰는 색 ──
function renderPal() {
  if (apack === 'sotd' || apack === 'sounds') return;   // 이 칸들은 자기 설명을 씀(그림이 늦게 읽혀도 덮어쓰지 않게)
  const g = LIB[cur.g];
  if (!g.px) { $('#vPal').innerHTML = ''; $('#vPalN').textContent = ''; $('#vTip').textContent = g.frames[cur.i]?.nm.startsWith('fx_') ? '일러스트 이펙트는 검은 배경 그림입니다. 엔진에서 더하기(Additive) 합성으로 겹치면 검은색이 사라집니다.' : '일러스트는 색 제한이 없는 투명 PNG입니다. 무대의 일러스트 그림체에 쓰는 그림입니다.'; return; }
  const used = new Set();
  try {
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    for (const f of (g.anim ? seq(g) : [g.frames[cur.i]])) {
      const im = imgOf(f.src); if (!loaded(im)) continue;
      c.width = im.naturalWidth; c.height = im.naturalHeight; x.clearRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3]) used.add('#' + ((1 << 24) | (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]).toString(16).slice(1));
    }
  } catch (e) { /* 파일로 열면 픽셀을 못 읽을 수 있음: 팔레트 표시만 생략 */ }
  $('#vPal').innerHTML = PX_PAL.map(h => '#' + h.replace('#', '').toLowerCase()).map(h => `<i class="${used.has(h) ? 'u' : ''}" style="background:${h}" title="${h}"></i>`).join('');
  $('#vPalN').textContent = used.size ? `32색 중 ${used.size}색` : '32색';
  $('#vTip').textContent = g.kind === 'walk4' ? '방향키로 방향을, Space로 재생을 바꿉니다. 시트는 위에서부터 아래·왼쪽·오른쪽·위 줄, 줄마다 4프레임입니다.'
    : g.kind === 'combat' ? '숫자 1~4로 동작(대기·공격·피격·쓰러짐)을 고릅니다. 오른쪽을 보는 그림이라 왼쪽은 좌우로 뒤집어 쓰세요. 대기만 반복, 나머지는 한 번 재생합니다.'
    : g.fx ? (PROJ_FX.includes(g.name) ? '날아가는 동안 반복 재생하는 투사체입니다. 오른쪽을 보고 있으니 다른 방향은 회전하거나 뒤집어 쓰세요.' : LOOP_FX.includes(g.name) ? '제자리에서 계속 반복하는 이펙트입니다(회오리·소용돌이·독구름처럼 머무는 것). 끝낼 때 흐리게 지우면 자연스럽습니다.' : '한 번 재생하고 사라지는 이펙트입니다. 투명 PNG라 그냥 위에 겹치면 됩니다.')
    : g.anim ? '프레임을 누르면 그 프레임에서 멈춥니다.' : '모든 도트 에셋은 같은 32색 팔레트를 씁니다. 섞어 써도 색이 어긋나지 않습니다.';
}

// ── 엔진에 넣는 법 ──
const HOW = {
  unity: s => `Texture Type: Sprite (2D and UI)\nPixels Per Unit: ${s}\nFilter Mode: Point (no filter)\nCompression: None\n시트: Sprite Mode = Multiple → Sprite Editor → Slice → Grid By Cell Size ${s}×${s}\n애니메이션: 프레임을 골라 씬에 끌어 놓으면 클립이 생김 (Sample Rate = fps)`,
  godot: s => `프로젝트 설정 → Rendering → Textures → Default Texture Filter = Nearest\n낱장: Sprite2D에 끌어 놓기\n시트: AnimatedSprite2D → SpriteFrames → '스프라이트 시트에서 프레임 추가' → 칸 크기 ${s}×${s}\n속도(FPS)는 아래 값 그대로`,
  unreal: s => `텍스처: Texture Group = 2D Pixels (unfiltered), Compression = UserInterface2D\nPaper2D: 시트 우클릭 → Sprite Actions → Extract Sprites (Grid ${s}×${s})\n프레임을 모두 골라 Create Flipbook → Frames Per Second 설정`,
  web: s => `ctx.imageSmoothingEnabled = false;\nctx.drawImage(sheet, col*${s}, row*${s}, ${s}, ${s}, x, y, ${s}*k, ${s}*k);\nCSS로 키울 때: image-rendering: pixelated;`,
  phaser: s => `new Phaser.Game({ pixelArt: true, ... })\nthis.load.spritesheet('k', 'sheet.png', { frameWidth: ${s}, frameHeight: ${s} });\nthis.anims.create({ key: 'walk', frames: this.anims.generateFrameNumbers('k', { start: 0, end: 3 }), frameRate: 8, repeat: -1 });`,
};
function renderHow() {
  if (apack === 'sotd') return renderSotdView();
  const g = LIB[cur.g];
  let s = g.px ? HOW[engine](g.size * pxScale) : (g.frames[cur.i]?.nm.startsWith('fx_') ? '검은 배경 이펙트: 머티리얼/블렌드를 Additive(더하기)로.\n나머지: 투명 PNG 그대로, 필터는 Bilinear.' : '투명 PNG 그대로 쓰면 됩니다. 필터는 Bilinear.');
  if (g.anim) s += `\n\n권장 속도: ${vfps}fps` + (g.kind === 'walk4' ? `\n방향 줄 순서: 아래(0~3) 왼쪽(4~7) 오른쪽(8~11) 위(12~15)` : g.kind === 'combat' ? `\n동작 줄 순서: 대기(0~3, 반복) 공격(4~7) 피격(8~11) 쓰러짐(12~15, 마지막 프레임에서 멈춤)` : '') + (g.fx && !LOOP_FX.includes(g.name) ? '\n반복 끔(한 번 재생 후 제거)' : '');
  $('#vHow').textContent = `[${ENG[engine][0]}]\n` + s;
}

// ── 받기 ──
const toPng = c => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('PNG 변환 실패')), 'image/png'));
async function framePng(f, k) {
  const im = await imgReady(f.src), c = document.createElement('canvas'), kk = f.paint ? 1 : k;
  c.width = im.naturalWidth * kk; c.height = im.naturalHeight * kk;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, c.width, c.height);
  return toPng(c);
}
async function sheetPng(g, k) {
  const ims = await Promise.all(g.frames.map(f => imgReady(f.src))), w = ims[0].naturalWidth * k, h = ims[0].naturalHeight * k;
  const cols = g.opts || g.frames.length > 8 ? 4 : g.frames.length, rows = Math.ceil(g.frames.length / cols);
  const c = document.createElement('canvas'); c.width = cols * w; c.height = rows * h;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  ims.forEach((im, i) => x.drawImage(im, (i % cols) * w, Math.floor(i / cols) * h, w, h));
  return { blob: await toPng(c), cols, rows };
}
const u8 = async b => new Uint8Array(await b.arrayBuffer());
const enc = new TextEncoder();
async function licenseFiles(prefix) {
  const out = [];
  for (const f of ['LICENSE.txt', 'palette.hex']) { try { const r = await fetch('px/' + f); if (r.ok) out.push({ name: prefix + f, data: new Uint8Array(await r.arrayBuffer()) }); } catch (e) { /* README에 라이선스를 적음 */ } }
  return out;
}
const README = (k, extra) => `# 게임 에셋 (game-assets)\n\n출처: https://github.com/psy88620/game-assets\n라이선스: CC0 1.0 (퍼블릭 도메인). 상업용을 포함해 어디에 써도 되고 출처 표기도 필요 없습니다.\n\n- 크기: 원본 32px을 ${k}배 최근접 확대 (${32 * k}px)\n- 투명 배경, 반투명 픽셀 없음, palette.hex의 32색만 씀\n- 엔진 설정: 필터 Point(최근접), 압축 끔, 정수 배율로 키우기\n- 4방향 걷기 시트: 줄 순서 아래·왼쪽·오른쪽·위, 줄마다 4프레임 (8fps 권장)\n- 이펙트: 투사체(fireball, ice_shard, lightning_ball, magic_orb)는 반복, 나머지는 한 번 재생\n${extra || ''}`;

function renderDl() {
  const g = LIB[cur.g], many = g.frames.length > 1;
  $('#vDl').innerHTML = (g.anim ? '' : `<button class="b pri" data-dl="one">PNG 받기</button>`)
    + (g.px && many ? `<button class="b${g.anim ? ' pri' : ''}" data-dl="sheet">시트 PNG</button><button class="b" data-dl="group">묶음 ZIP</button>` : '')
    + (g.px ? `<div class="tabs" role="group" aria-label="받을 크기">${[1, 2, 4].map(k => `<button data-k="${k}" aria-pressed="${pxScale === k}">${k}×</button>`).join('')}</div>` : '')
    + `<span class="pnote" id="anote"></span>`;
}
const anote = t => { const el = $('#anote'); if (el) el.textContent = t; };
$('#vDl').onclick = async e => {
  const sd = e.target.closest('[data-sd]'); if (sd) { if (sd.dataset.sd === 'play') sndPlay(csnd); else { await dlReady; try { await saveFile(`${csnd.split('/').pop()}.wav`, new Blob([sndBytes(csnd)], { type: 'audio/wav' })); anote(`${csnd.split('/').pop()}.wav 저장함`); } catch (err) { anote(MSG[err && err.code] || '저장하지 못했습니다'); } } return; }
  const kb = e.target.closest('[data-k]'); if (kb) { pxScale = +kb.dataset.k; renderDl(); renderLib(); renderHow(); return; }
  const b = e.target.closest('[data-dl]'); if (!b) return;
  const g = LIB[cur.g], k = g.px ? pxScale : 1, sfx = k > 1 ? `@${k}x` : '';
  await dlReady;
  try {
    if (b.dataset.dl === 'one') { const f = g.frames[cur.i]; await saveFile(`${f.nm}${sfx}.png`, await framePng(f, k)); anote(`${f.nm}${sfx}.png 저장함`); }
    else if (b.dataset.dl === 'sheet') { const s = await sheetPng(g, k); await saveFile(`${g.name}_sheet${sfx}.png`, s.blob); anote(`시트 저장함 (${s.cols}×${s.rows}칸)`); }
    else {
      anote('ZIP 만드는 중…');
      const files = [];
      for (const f of g.frames) files.push({ name: `${g.name}/${f.nm}.png`, data: await u8(await framePng(f, k)) });
      if (g.anim) { const s = await sheetPng(g, k); files.push({ name: `${g.name}/${g.name}_sheet.png`, data: await u8(s.blob) }); }
      files.push(...await licenseFiles(`${g.name}/`), { name: `${g.name}/README.md`, data: enc.encode(README(k, `\n이 묶음: ${g.lab} (${g.frames.length}장)\n`)) });
      await saveFile(`${g.name}${sfx}.zip`, zip(files)); anote(`ZIP 저장함 (${g.frames.length}장)`);
    }
  } catch (err) { anote(MSG[err && err.code] || '저장하지 못했습니다'); }
};
$('#aZip').onclick = async () => {
  await dlReady;
  if (apack === 'sounds') return sndZip();
  if (apack === 'sotd') return sotdZip();
  const vis = visibleGroups(), k = pxScale, files = [], pre = 'game-assets/';
  const b = $('#aZip'), old = b.textContent; b.textContent = 'ZIP 만드는 중…';
  try {
    let n = 0;
    for (const { g, fs } of vis) {
      const list = g.anim ? g.frames : fs.map(i => g.frames[i]);
      for (const f of list) { files.push({ name: pre + (g.px ? f.rel : `illust/${f.nm}`) + '.png', data: await u8(await framePng(f, g.px ? k : 1)) }); n++; }
      if (g.anim && g.px) { const s = await sheetPng(g, k); files.push({ name: `${pre}sheets/${g.name}_sheet.png`, data: await u8(s.blob) }); }
    }
    files.push(...await licenseFiles(pre), { name: pre + 'README.md', data: enc.encode(README(k, `\n들어 있는 것: ${n}장${$('#aq').value ? ` ('${$('#aq').value}' 검색 결과)` : ''}\nsheets/: 애니메이션마다 한 장으로 붙인 시트\nillust/: 작업대 일러스트(색 제한 없음, fx_는 더하기 합성)\n`)) });
    await saveFile(`game-assets-${apack}-${k}x.zip`, zip(files)); b.textContent = `저장함 (${n}장)`;
  } catch (err) { b.textContent = MSG[err && err.code] || '저장하지 못했습니다'; }
  setTimeout(() => b.textContent = old, 2200);
};

// ── 압축 없는(store) ZIP. PNG는 이미 압축돼 있어 손해가 거의 없음 ──
const CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
const crc32 = u => { let c = ~0; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
const put = (dv, fields) => fields.forEach(([o, v, s]) => s === 4 ? dv.setUint32(o, v, true) : dv.setUint16(o, v, true));
function zip(files) {
  const parts = [], cen = []; let off = 0;
  for (const f of files) {
    const name = enc.encode(f.name), d = f.data, crc = crc32(d);
    const h = new DataView(new ArrayBuffer(30)); put(h, [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [14, crc, 4], [18, d.length, 4], [22, d.length, 4], [26, name.length, 2]]);
    const c = new DataView(new ArrayBuffer(46)); put(c, [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [16, crc, 4], [20, d.length, 4], [24, d.length, 4], [28, name.length, 2], [42, off, 4]]);
    parts.push(h, name, d); cen.push(c, name); off += 30 + name.length + d.length;
  }
  const size = cen.reduce((a, x) => a + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
  put(e, [[0, 0x06054b50, 4], [8, files.length, 2], [10, files.length, 2], [12, size, 4], [16, off, 4]]);
  return new Blob([...parts, ...cen, e], { type: 'application/zip' });
}
let dlApi = null; const dlReady = (async () => { try { if (window.claude) dlApi = await window.claude.use('downloads'); } catch (e) { dlApi = null; } })();
async function saveFile(filename, blob) {
  if (dlApi) { await dlApi.save({ filename, data: blob }); return; }
  if (window.claude) throw { code: 'unavailable' };
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const MSG = { declined: '저장을 취소했습니다', rate_limited: '잠시 뒤 다시 눌러 주세요', unavailable: '이 화면에서는 저장할 수 없습니다', host_unavailable: '이 앱에서는 저장할 수 없습니다. 브라우저에서 열어 주세요' };

// ── 연출 받기: 설정 JSON · 불러오기 · ZIP(설정 + 지시문 + 코드 + 이펙트 그림) ──
const fxnote = t => { $('#fxnote').textContent = t; };
const settings = () => ({ app: 'gamefx-workbench', version: SET_VER, engine, art: artStyle, scene, on });
$('#fxJson').onclick = async () => {
  await dlReady;
  try { await saveFile('gamefx-settings.json', new Blob([JSON.stringify(settings(), null, 2)], { type: 'application/json' })); fxnote('gamefx-settings.json 저장함. 불러오기로 그대로 되살릴 수 있습니다'); }
  catch (err) { fxnote(MSG[err && err.code] || '저장하지 못했습니다'); }
};
$('#fxLoad').onchange = async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return;
  try {
    const j = JSON.parse(await file.text());
    if (!j || typeof j.on !== 'object') throw new Error();
    const next = {}; let skip = 0;
    for (const [id, v] of Object.entries(j.on)) { if (byId[id] && typeof v === 'number') next[id] = v; else skip++; }
    on = (j.version || 1) < SET_VER ? { ...BASE2, ...next } : next;   // 판 1 파일엔 늘 보이던 동작(BASE2) 스위치가 없으니 켜서 합침
    if (ENG[j.engine]) engine = j.engine; if (j.art === 'pixel' || j.art === 'paint') artStyle = j.art;
    $('#eng').value = engine; save(); renderAll(); if (typeof renderArt === 'function') renderArt();
    fxnote(`연출 ${Object.keys(next).length}개를 불러왔습니다` + (skip ? ` (모르는 항목 ${skip}개는 건너뜀)` : ''));
  } catch (err) { fxnote('이 작업대의 설정 JSON이 아닙니다'); }
};
let FXLIB = null;
const fxlibIds = async () => {
  if (FXLIB) return FXLIB;
  try { const j = await (await fetch('fxlib/index.json')).json(); const arr = Array.isArray(j) ? j : (j.effects || Object.values(j)); FXLIB = new Set(arr.map(x => typeof x === 'string' ? x : x.id)); }
  catch (e) { FXLIB = new Set(Object.keys(LIVE)); }
  return FXLIB;
};
$('#fxZip').onclick = async () => {
  await dlReady; fxnote('ZIP 만드는 중…');
  try {
    const files = [], have = await fxlibIds(), ids = Object.keys(on), coded = [];
    files.push({ name: 'settings.json', data: enc.encode(JSON.stringify(settings(), null, 2)) });
    files.push({ name: '지시문.md', data: enc.encode($('#prompt').textContent + '\n') });
    for (const id of ids) {
      if (!have.has(id)) continue;
      try { const r = await fetch(`fxlib/${id}.js`); if (r.ok) { files.push({ name: `code/${id}.js`, data: new Uint8Array(await r.arrayBuffer()) }); coded.push(id); } } catch (e) { /* 코드가 없는 연출은 지시문으로 */ }
    }
    try { const r = await fetch('fxlib/README.md'); if (r.ok) files.push({ name: 'code/README.md', data: new Uint8Array(await r.arrayBuffer()) }); } catch (e) { }
    // 이펙트 그림: 일러스트(fx_, 검은 배경) + 도트 이펙트(투명, 32px)
    for (const n of ART_NAMES.filter(n => n.startsWith('fx_'))) { try { files.push({ name: `sprites/illust/${n}.png`, data: await u8(await framePng({ src: `art/${n}.webp`, paint: n }, 1)) }); } catch (e) { } }
    for (const g of LIB.filter(g => g.fx)) {
      for (const f of g.frames) files.push({ name: `sprites/pixel/${g.name}/${f.nm}.png`, data: await u8(await framePng(f, 1)) });
      files.push({ name: `sprites/pixel/${g.name}_sheet.png`, data: await u8((await sheetPng(g, 1)).blob) });
    }
    const no = ids.filter(id => !coded.includes(id)).map(id => byId[id].ko);
    files.push({ name: 'README.md', data: enc.encode(`# 게임 연출 묶음\n\n- settings.json: 켠 연출과 수치. 작업대의 '불러오기'로 되살림\n- 지시문.md: ${ENG[engine][0]}용 구현 지시문. AI 코딩 도구에 그대로 붙여 넣기\n- code/: 연출별 실제 코드(순수 JS, 무대에서 돌던 것과 같은 수식). 다른 엔진으로 옮길 때 기준으로 쓰기\n- sprites/illust/: 일러스트 이펙트(검은 배경 → 더하기 합성)\n- sprites/pixel/: 32px 도트 이펙트(투명, CC0). 투사체는 반복, 나머지는 한 번 재생\n\n코드가 들어 있는 연출 ${coded.length}개: ${coded.join(', ') || '없음'}\n` + (no.length ? `코드 없이 지시문으로만 전하는 연출 ${no.length}개: ${no.join(', ')}\n` : '')) });
    await saveFile(`gamefx-${engine}.zip`, zip(files)); fxnote(`ZIP 저장함 (코드 ${coded.length}개, 그림 ${files.filter(f => f.name.startsWith('sprites/')).length}장)`);
  } catch (err) { fxnote(MSG[err && err.code] || '저장하지 못했습니다'); }
};

$('#veng')?.remove();
if (location.hash === '#assets') setMode('as');

// ── 효과음: game-assets sounds/ (snd-data.js에 base64 WAV, 처음 열 때 불러옴) ──
const SND_KO = { hit: '타격', hit_heavy: '묵직한 타격', crit: '치명타', slash: '베기', arrow_shoot: '화살 쏘기', arrow_hit: '화살 명중', magic_cast: '마법 시전', magic_hit: '마법 명중',
  fireball: '화염구', explosion: '폭발', boss_roar: '보스 포효', break_wood: '나무 부서짐', break_pot: '항아리 깨짐', break_crystal: '수정 깨짐', door_open: '문 열기', door_locked: '잠긴 문',
  unlock: '잠금 풀기', chest_open: '상자 열기', coin: '동전', key_pickup: '열쇠 줍기', portal: '포탈', lever: '레버', step: '발소리', dialog_blip: '대화 글자', level_up: '레벨 업', poison: '독', freeze: '얼음',
  'music/town_loop': '배경음악 · 마을 (8초 반복)', 'music/dungeon_loop': '배경음악 · 던전 (8초 반복)', 'music/boss_loop': '배경음악 · 보스 (8초 반복)' };
const sndKo = n => SND_KO[n] || '녹음 · ' + n.split('/').pop().replace(/_/g, ' ');
let csnd = SND_LIST[0], pac = null, pplay = null;
const PBUF = {};
// WAV 머리에서 길이·형식 읽기
function sndInfo(n) {
  if (!window.SND_DATA) return null;
  const b = sndBytes(n), v = new DataView(b.buffer), ch = v.getUint16(22, true), rate = v.getUint32(24, true), bits = v.getUint16(34, true);
  return { ch, rate, bits, dur: (b.length - 44) / (rate * ch * bits / 8), kb: Math.round(b.length / 1024) };
}
async function sndBuf(n) {
  await sndLoad(); pac = pac || new (window.AudioContext || window.webkitAudioContext)();
  return PBUF[n] || (PBUF[n] = await pac.decodeAudioData(sndBytes(n).buffer));
}
async function sndPlay(n) {
  try { const b = await sndBuf(n); if (pac.state === 'suspended') await pac.resume(); const s = pac.createBufferSource(); s.buffer = b; s.connect(pac.destination); s.start(); pplay = { n, t0: pac.currentTime, dur: b.duration }; }
  catch (e) { anote('이 화면에서는 소리를 낼 수 없습니다'); }
}
function renderSndLib() {
  const q = $('#aq').value.trim().toLowerCase(), list = SND_LIST.filter(n => !q || (n + ' ' + sndKo(n) + ' 효과음 소리').toLowerCase().includes(q));
  $('#alt').textContent = '효과음·배경음악'; $('#alc').textContent = list.length + '개';
  const row = n => { const i = sndInfo(n); return `<button class="sr" data-s="${n}" aria-current="${csnd === n}"><b>▶</b><span>${esc(sndKo(n))}</span><i>${n.split('/').pop()}.wav${i ? ` · ${i.dur.toFixed(2)}초` : ''}</i></button>`; };
  const synth = list.filter(n => !n.includes('/')), rec = list.filter(n => n.includes('/'));
  $('#alist').innerHTML = (synth.length ? `<h4 class="ag2">합성 효과음 (레트로풍) <i>${synth.length}</i></h4><div class="slist">${synth.map(row).join('')}</div>` : '')
    + (rec.length ? `<h4 class="ag2">실제 녹음 (Kenney CC0) <i>${rec.length}</i></h4><div class="slist">${rec.map(row).join('')}</div>` : '') || '<p class="none" style="padding:24px 16px">찾는 효과음이 없습니다</p>';
  if (!window.SND_DATA) sndLoad().then(() => apack === 'sounds' && (renderSndLib(), renderView()), () => { $('#alc').textContent = '효과음을 읽지 못함'; });
}
const HOW_SND = {
  unity: 'WAV를 Assets 폴더에 넣기\nLoad Type: Decompress On Load (짧은 효과음)\n재생: audioSource.PlayOneShot(clip, 볼륨);\n자주 나는 소리는 pitch를 0.9~1.1로 흔들면 덜 질림',
  godot: 'WAV를 res://에 넣기 → 가져오기 설정에서 Loop 끔\nAudioStreamPlayer2D.stream = 소리; play()\n자주 나는 소리는 pitch_scale을 0.9~1.1로 흔들기',
  unreal: 'WAV를 콘텐츠 브라우저에 끌어 놓으면 Sound Wave가 생김\n블루프린트: Play Sound 2D / Play Sound at Location\n여러 개를 번갈아 쓰려면 Sound Cue의 Random 노드',
  web: "const ac = new AudioContext();\nconst buf = await ac.decodeAudioData(await (await fetch('hit.wav')).arrayBuffer());\nconst s = ac.createBufferSource(); s.buffer = buf; s.connect(ac.destination); s.start();",
  phaser: "this.load.audio('hit', 'hit.wav');\nthis.sound.play('hit', { volume: 0.5, detune: Phaser.Math.Between(-100, 100) });",
};
function renderSndView() {
  const n = csnd, i = sndInfo(n);
  $('#vName').textContent = sndKo(n);
  $('#vMeta').textContent = `효과음 · ${n.split('/').pop()}.wav` + (i ? ` · ${i.dur.toFixed(2)}초 · ${i.rate / 1000}kHz ${i.ch === 1 ? '모노' : '스테레오'} ${i.bits}비트 · ${i.kb}KB` : '');
  $('#vDir').hidden = $('#vPlay').hidden = $('#vFps').parentNode.hidden = $('#vFrames').hidden = true;
  $('#vDl').innerHTML = `<button class="b pri" data-sd="play">▶ 듣기 <kbd>Space</kbd></button><button class="b" data-sd="wav">WAV 받기</button><span class="pnote" id="anote"></span>`;
  $('#vPal').innerHTML = ''; $('#vPalN').textContent = '';
  $('#vTip').textContent = n.includes('/') ? 'Kenney가 녹음한 실제 소리입니다(CC0). 묶음 ZIP에 라이선스 파일이 같이 들어갑니다.'
    : '코드로 합성한 레트로(8비트풍) 효과음입니다. game-assets의 tools/sfx.py로 다시 만들 수 있습니다. 모두 CC0.';
  $('#vHow').textContent = `[${ENG[engine][0]}]\n` + HOW_SND[engine];
  $('#vBadge').textContent = '';
}
// 파형: 칸마다 최소·최대, 재생 중이면 지나간 부분을 밝게
function drawWave(now) {
  const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(vcv.clientWidth * dpr), H = Math.round(vcv.clientHeight * dpr);
  if (!W || !H) return; if (vcv.width !== W || vcv.height !== H) { vcv.width = W; vcv.height = H; }
  vx.fillStyle = '#0f0f12'; vx.fillRect(0, 0, W, H);
  const b = PBUF[csnd]; if (!b) { if (window.SND_DATA && !sndBuf.busy) { sndBuf.busy = true; sndBuf(csnd).catch(() => {}).finally(() => { sndBuf.busy = false; }); } return; }
  const d = b.getChannelData(0), x0 = 24 * dpr, w = W - 48 * dpr, mid = H / 2, amp = H * 0.4, per = d.length / w;
  const at = pplay && pplay.n === csnd ? (pac.currentTime - pplay.t0) / pplay.dur : -1;
  vx.fillStyle = '#2a2d38'; vx.fillRect(x0, mid, w, 1);
  for (let i = 0; i < w; i++) {
    let lo = 0, hi = 0; for (let j = Math.floor(i * per), e = Math.floor((i + 1) * per); j < e; j++) { const s = d[j]; if (s < lo) lo = s; if (s > hi) hi = s; }
    vx.fillStyle = at >= 0 && at <= 1 && i / w <= at ? '#ffe14d' : '#7aa2ff'; vx.fillRect(x0 + i, mid - hi * amp, 1, Math.max(1, (hi - lo) * amp));
  }
  vx.fillStyle = '#8b8f9c'; vx.font = `${11 * dpr}px ui-monospace,monospace`; vx.fillText(`${b.duration.toFixed(2)}s`, W - x0 - 40 * dpr, H - 10 * dpr);
}
async function sndZip() {
  const b = $('#aZip'), old = b.textContent; b.textContent = 'ZIP 만드는 중…';
  try {
    await sndLoad();
    const q = $('#aq').value.trim().toLowerCase(), list = SND_LIST.filter(n => !q || (n + ' ' + sndKo(n)).toLowerCase().includes(q)), pre = 'game-assets-sounds/';
    const files = list.map(n => ({ name: `${pre}sounds/${n}.wav`, data: sndBytes(n) }));
    if (list.some(n => n.startsWith('kenney/')) && SND_KENNEY_LICENSE) files.push({ name: `${pre}sounds/kenney/LICENSE.txt`, data: enc.encode(SND_KENNEY_LICENSE) });
    files.push({ name: pre + 'README.md', data: enc.encode(`# 게임 효과음 (game-assets)\n\n출처: https://github.com/psy88620/game-assets\n라이선스: CC0 1.0. 상업용을 포함해 어디에 써도 되고 출처 표기도 필요 없습니다.\n\n- sounds/*.wav: 코드로 합성한 레트로풍 효과음 (44.1kHz 모노 16비트)\n- sounds/kenney/: Kenney(kenney.nl)의 실제 녹음, CC0\n\n들어 있는 것: ${list.length}개\n${list.map(n => `- ${n}.wav: ${sndKo(n)}`).join('\n')}\n`) });
    await saveFile('game-assets-sounds.zip', zip(files)); b.textContent = `저장함 (${list.length}개)`;
  } catch (err) { b.textContent = MSG[err && err.code] || '저장하지 못했습니다'; }
  setTimeout(() => b.textContent = old, 2200);
}
