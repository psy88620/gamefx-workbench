/* 게임 연출 작업대 · 공통: 상태, 캔버스, 소리, 그리기 도우미, 장면 등록
   파일 순서: data.js → px.js → px-packs.js → core.js → scene-*.js → ui.js (최상위 let/const를 서로 공유) */
const isRange = id => LIVE[id] && LIVE[id][3] !== 'on';
const byId = Object.fromEntries(FX.map(f => [f.id, f]));
// 설정 판 2(2026-12-12): 원래 늘 보이던 동작을 연출 스위치로 바꾼 것들. 저장된 설정이 판 1이면 이것들을 켜서 합침(안 그러면 기존 사용자에게선 꺼져 보임)
const SET_VER = 2, BASE2 = { typewriter: 1, daynight: 1, flicker: 1, pz_swap: 1, pz_pop: 1, pz_fall: 1 };
const BASE = { hitstop: 90, hitjit: 6, shake: 45, kick: 16, knock: 46, flash: 80, spark: 16, wave: 150, dmgnum: 100, anti: 100, squash: 100, follow: 100, smear: 1, hpbar: 600, combo: 1, sfxhit: 70, sfxbass: 60, coinburst: 8, magnet: 320, flyhud: 550, bgm: 60, ...BASE2 };

// ── 상태(브라우저에 기억) ──
let on = { ...BASE }, engine = 'unity', calm = matchMedia('(prefers-reduced-motion: reduce)').matches, scene = 'arena', auto = true, artStyle = 'paint';
try {
  const s = JSON.parse(localStorage.getItem('gamefx.v1') || 'null');
  if (s) {
    on = Object.fromEntries(Object.entries(s.on || {}).filter(([k]) => byId[k]).map(([k, v]) => [k, isRange(k) ? Math.min(LIVE[k][1], Math.max(LIVE[k][0], Number.isFinite(+v) ? +v : LIVE[k][2])) : 1]));
    if ((s.v || 1) < SET_VER) on = { ...on, ...BASE2 };
    engine = s.engine || engine; calm = !!s.calm; scene = SCENES.some(x => x[0] === s.scene) ? s.scene : scene; artStyle = s.art === 'pixel' ? 'pixel' : 'paint';
  }
} catch (e) { }
const save = () => { try { localStorage.setItem('gamefx.v1', JSON.stringify({ v: SET_VER, on, engine, calm, scene, art: artStyle })); } catch (e) { } };
const val = id => on[id] == null ? 0 : (isRange(id) ? on[id] : 1);
const calmK = () => calm ? 0.3 : 1;

// ── 캔버스: 논리 좌표 800×450 ──
const cv = document.getElementById('cv'), ctx = cv.getContext('2d'), fig = document.getElementById('fig'), VW = 800, VH = 450;
let sc = 1, dpr = 1;
const fit = () => { dpr = Math.min(2, devicePixelRatio || 1); sc = fig.clientWidth / VW; cv.width = Math.round(fig.clientWidth * dpr); cv.height = Math.round(fig.clientHeight * dpr); };
const fitObserver = new ResizeObserver(fit); fitObserver.observe(fig);
const base = () => ctx.setTransform(dpr * sc, 0, 0, dpr * sc, 0, 0);
const noise = (t, s) => Math.sin(t * 31 + s) * 0.6 + Math.sin(t * 57 + s * 3) * 0.4;
const rnd = (a, b) => a + Math.random() * (b - a);
const ease3 = x => 1 - (1 - x) ** 3;
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
function circ(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
// 도트 동전 7×7 (팔레트 색, 한 칸 2px × s)
const PXCOIN = ['..aaa..', '.aggga.', 'agcggga', 'agcgggb', 'agggggb', '.aggbb.', '..bbb..'], PXCC = { a: '#e8863a', g: '#f2c14e', c: '#fff0a0', b: '#a8703f' };
function coin(x, y, s) {
  if (pxOn() && typeof sprPx === 'function' && sprPx(`icons/coin_spin/coin_spin_${1 + Math.floor(performance.now() / 90 + Math.abs(x) * 0.05) % 4}`, Math.round(x), Math.round(y), Math.round(24 * s), false)) return;   // 도트: 도는 동전
  if (pxOn()) { const u = Math.max(1, Math.round(2 * s)); PXCOIN.forEach((r, j) => [...r].forEach((ch, i) => { if (PXCC[ch]) { ctx.fillStyle = PXCC[ch]; ctx.fillRect(Math.round(x) + (i - 3.5) * u, Math.round(y) + (j - 3.5) * u, u, u); } })); return; }
  if (spr('it_coin', x, y, 17 * s)) return; ctx.fillStyle = '#c99a00'; circ(x, y + 1.5, 7 * s); ctx.fillStyle = '#ffe14d'; circ(x, y, 7 * s); ctx.fillStyle = '#fff7c4'; ctx.fillRect(x - 2 * s, y - 4 * s, 2 * s, 5 * s); }
// 게임 글자: 진한 테두리 + 채움
function gtext(str, x, y, size, fill, align) {
  ctx.textAlign = align || 'center'; ctx.lineJoin = 'round'; ctx.font = `${Math.round(size)}px 'Black Han Sans',sans-serif`;
  ctx.lineWidth = Math.max(3, size / 5); ctx.strokeStyle = '#11163a'; ctx.strokeText(str, x, y); ctx.fillStyle = fill; ctx.fillText(str, x, y);
}
// ── 도트 HUD(game-assets ui 팩): 막대·숫자 글꼴·창. 그림이 아직 없으면 false → 부른 쪽이 원래 방식으로 그림 ──
// 막대: 테두리 32×12(양끝 4px 고정, 가운데 늘림) + 안쪽 28×8 채움. k = 배율
function pxBar(x, y, w, frac, color, lag, k = 1) {
  const fr = pxi('ui/bars/bar_frame'), em = pxi('ui/bars/bar_empty'), fi = pxi('ui/bars/bar_' + color); if (!fr || !em || !fi) return false;
  x = Math.round(x); y = Math.round(y); w = Math.round(w);
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(fr, 0, 10, 4, 12, x, y, 4 * k, 12 * k); ctx.drawImage(fr, 4, 10, 24, 12, x + 4 * k, y, w - 8 * k, 12 * k); ctx.drawImage(fr, 28, 10, 4, 12, x + w - 4 * k, y, 4 * k, 12 * k);
  const ix = x + 2 * k, iy = y + 2 * k, iw = w - 4 * k;
  ctx.drawImage(em, 2, 12, 28, 8, ix, iy, iw, 8 * k);
  if (lag > frac) { ctx.fillStyle = '#f4f1e8'; ctx.fillRect(ix, iy, Math.round(iw * Math.min(1, lag)), 8 * k); }
  const fw = Math.round(iw * Math.max(0, Math.min(1, frac))); if (fw > 0) ctx.drawImage(fi, 2, 12, 28, 8, ix, iy, fw, 8 * k);
  ctx.imageSmoothingEnabled = sm; return true;
}
// 보스 체력바: 왼쪽(해골 방패)·가운데(늘림)·오른쪽 끝 32px 조각 + 채움. k = 정수 배율, 보이는 높이는 20k(조각의 6~26행)
function pxBossBar(x, y, w, frac, k = 2) {
  const P = ['left', 'mid', 'right', 'fill'].map(p => pxi('ui/boss_bar/boss_bar_' + p)); if (P.some(im => !im)) return false;
  const s = 32 * k, sm = ctx.imageSmoothingEnabled; x = Math.round(x); y = Math.round(y); w = Math.round(w); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(P[1], x + s, y, w - 2 * s, s); ctx.drawImage(P[0], x, y, s, s); ctx.drawImage(P[2], x + w - s, y, s, s);
  const fx = x + 10 * k, fw = Math.round((x + w - 4 * k - fx) * Math.max(0, Math.min(1, frac)));
  if (fw > 0) ctx.drawImage(P[3], fx, y, fw, s);
  ctx.imageSmoothingEnabled = sm; return true;
}
// 숫자 글꼴: 0~9 + - % / x : 만. 글자 칸(19×25, 테두리 포함)을 높이 h로. 다른 글자가 섞이면 false
const GLYPH = { '+': 'plus', '-': 'minus', '%': 'percent', '/': 'slash', x: 'x', ':': 'colon' }, TINT = {};
function tintOf(im, col) {
  const key = im.src + col; if (TINT[key]) return TINT[key];
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d');
  x.drawImage(im, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0); return (TINT[key] = c);   // 흰 글자만 물들고 검은 테두리는 그대로
}
function pxNumW(str, h) { const k = Math.max(1, Math.round(h / 25 * 2) / 2); return String(str).length * 17 * k + 2 * k; }
// set: 다른 숫자 글꼴(예: 'ui/font_crit/crit_' 치명타 금색, 'ui/font_heal/heal_' 회복 초록, 0~9와 +만)
function pxNum(str, x, y, h, align, col, set) {
  str = String(str); const ims = [...str].map(ch => pxi(set ? set + (ch === '+' ? 'plus' : ch) : 'ui/font/digit_' + (GLYPH[ch] || ch))); if (!(set ? /^[0-9+]+$/ : /^[0-9+\-%/x:]+$/).test(str) || ims.some(im => !im)) return false;
  const k = Math.max(1, Math.round(h / 25 * 2) / 2), W = pxNumW(str, h), x0 = Math.round(align === 'left' ? x : align === 'right' ? x - W : x - W / 2), y0 = Math.round(y - 22 * k);   // y = 글자 밑줄(gtext와 같게)
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  ims.forEach((im, i) => ctx.drawImage(col ? tintOf(im, col) : im, 6, 3, 19, 25, x0 + i * 17 * k, y0, 19 * k, 25 * k));
  ctx.imageSmoothingEnabled = sm; return true;
}
// 글자 + 숫자(예: '점수 ' + 120): 글자는 gtext, 숫자는 도트 글꼴. 도트가 아니면 gtext 한 번
function gnum(label, n, x, y, size, fill, align) {
  if (!pxOn()) return gtext(label + n, x, y, size, fill, align);
  ctx.font = `${Math.round(size)}px 'Black Han Sans',sans-serif`; const lw = label ? ctx.measureText(label).width : 0, nw = pxNumW(n, size * 1.15);
  const left = align === 'right' ? x - lw - nw : align === 'left' || !align && false ? x : x - (lw + nw) / 2;
  if (label) gtext(label, left, y, size, fill, 'left');
  if (!pxNum(n, left + lw, y + 1, size * 1.15, 'left', fill && fill !== '#fff' && fill !== '#ffffff' ? fill : null)) gtext(n, left + lw, y, size, fill, 'left');
}
// 창 9분할: 테두리 8px. kind = wood | stone | parchment, 또는 32px 9분할 그림 경로(예: 'ui/dialog/dialog_box')
function pxPanel(x, y, w, h, kind = 'stone', alpha = 1) {
  const im = pxi(kind.includes('/') ? kind : 'ui/windows/panel_' + kind); if (!im) return false;
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  const sm = ctx.imageSmoothingEnabled, a = ctx.globalAlpha; ctx.imageSmoothingEnabled = false; ctx.globalAlpha = a * alpha;
  const B = 8, S = [[0, B], [B, 32 - 2 * B], [32 - B, B]], D = [[x, B], [x + B, w - 2 * B], [x + w - B, B]], E = [[y, B], [y + B, h - 2 * B], [y + h - B, B]];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (i !== 1 || j !== 1) ctx.drawImage(im, S[i][0], S[j][0], S[i][1], S[j][1], D[i][0], E[j][0], D[i][1], E[j][1]);
  // 가운데는 늘리면 무늬가 줄처럼 번지므로 16px 무늬를 되풀이해 깖
  if (!im._mid) { const c = document.createElement('canvas'); c.width = c.height = 16; c.getContext('2d').drawImage(im, 8, 8, 16, 16, 0, 0, 16, 16); im._mid = ctx.createPattern(c, 'repeat'); }
  ctx.save(); ctx.translate(x + B, y + B); ctx.fillStyle = im._mid; ctx.fillRect(0, 0, w - 2 * B, h - 2 * B); ctx.restore();
  ctx.imageSmoothingEnabled = sm; ctx.globalAlpha = a; return true;
}
// 링 모양 굴절(충격 굴절): 고리 영역만 살짝 확대해 다시 그림. x, y, r은 논리 좌표
function refract(x, y, r, k) {
  const d = dpr * sc, cx = x * d, cy = y * d, cw = cv.width, ch = cv.height;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.beginPath(); ctx.arc(cx, cy, (r + 14) * d, 0, 7); ctx.arc(cx, cy, Math.max(0, r - 14) * d, 0, 7, true); ctx.clip();
  ctx.drawImage(cv, cx - cx * k, cy - cy * k, cw * k, ch * k);
  ctx.restore();
}

// ── 그림(Higgsfield로 만든 배경·캐릭터). 불러오기 전에는 도형으로 그림 ──
// 그림체가 '도트'이고 지원 장면이면 ART[이름]은 art/px의 도트 그림을 돌려줌.
// 짝이 없는 그림(배경·타일·피격 자세 등)은 없는 것으로 보여 도형으로 대신 그림. 빛 이펙트 fx_는 그대로 씀
const ART_PAINT = {}, ART_PX = {};
const pxOn = () => artStyle === 'pixel' && PX_SCENES.includes(scene);
const ART = new Proxy(ART_PAINT, { get: (t, n) => typeof n === 'string' && pxOn() && !n.startsWith('fx_') ? ART_PX[n] : t[n] });
Object.keys(PX_SRC).forEach(n => { const im = new Image(); im.onload = () => { im._px = true; ART_PX[n] = im; }; im.src = pxUrl(PX_SRC[n]); });
// 도트 색: 가장 가까운 팔레트 색(결과를 기억해 둠)
const PAL_RGB = PX_PAL.map(h => [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16))), pxcMemo = {};
function pxc(hex) {
  if (pxcMemo[hex]) return pxcMemo[hex];
  const h = hex.replace('#', ''), c = [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16));
  let best = 0, bd = 1e9; PAL_RGB.forEach((p, i) => { const d = (p[0] - c[0]) ** 2 * 2 + (p[1] - c[1]) ** 2 * 4 + (p[2] - c[2]) ** 2 * 3; if (d < bd) { bd = d; best = i; } });
  return (pxcMemo[hex] = '#' + PX_PAL[best]);
}
const ART_NAMES = ['bg', 'run_bg', 'knight', 'dummy', 'sword', 'ground', 'en_brute', 'en_mage', 'en_skel', 'en_slime', 'it_coin', 'it_xp', 'it_potion', 'it_chest', 'it_chestopen', 'it_pouch',
  'gem0', 'gem1', 'gem2', 'gem3', 'gem4', 'fx_spark', 'fx_slash', 'fx_smoke', 'fx_fire', 'fx_ice', 'fx_orb', 'fx_bolt', 'fx_ring', 'fx_steam',
  'tl_floor', 'tl_wall', 'tl_water', 'tl_spike', 'tl_corr', 'tl_brazier', 'kn0', 'kn1', 'kn2', 'kn3', 'dm0', 'dm1', 'dm2',
  ...['brute', 'mage', 'skel', 'slime'].flatMap(k => [`en_${k}_hit`, `en_${k}_dead`]),
  'bs_dragon', 'bs_lich', 'bs_slime_king', 'ob_portal', 'it_chest_silver', 'it_chest_silver_open', 'it_chest_gold', 'it_chest_gold_open',
  'ob_lever', 'ob_crate', 'ob_door_locked', 'ob_pot', 'it_key', 'tl_lava', 'tl_poison', 'tl_stairs', 'tl_trap'];
ART_NAMES.forEach(n => { const im = new Image(); im.onload = () => { ART_PAINT[n] = im; }; im.src = `art/${n}.webp`; });
// 그림 한 장을 (x,y) 가운데에 긴 변 size로 그림. 없으면 false → 부른 쪽이 도형으로 대신 그림
function spr(n, x, y, size, rot, white) {
  const im = ART[n]; if (!im) return false;
  const k = size / Math.max(im.width, im.height), w = im.width * k, h = im.height * k;
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = !im._px; // 도트는 픽셀을 흐리지 않고 그대로 키움
  if (rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(white ? whiteOf(im) : im, -w / 2, -h / 2, w, h); ctx.restore(); }
  else ctx.drawImage(white ? whiteOf(im) : im, x - w / 2, y - h / 2, w, h);
  ctx.imageSmoothingEnabled = sm;
  return true;
}
// 도트 낱장을 경로로 바로(game-assets 경로, 예: 'characters/orc_walk4/orc_down_1'). 처음 부를 때 불러 두고 다 오면 그림을 돌려줌
const PXI = {};
function pxi(rel) { let im = PXI[rel]; if (!im) { im = PXI[rel] = new Image(); im._px = true; im.src = pxUrl(rel); } return im.complete && im.naturalWidth ? im : null; }
// 도트 캐릭터 한 장: (x, y)가 그림 가운데, size = 32px 칸이 차지할 크기, flip이면 좌우 뒤집기(전투 그림은 오른쪽을 봄)
function sprPx(rel, x, y, size, flip, white, rot) {
  const im = pxi(rel); if (!im) return false;
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (flip) ctx.scale(-1, 1);
  ctx.drawImage(white ? whiteOf(im) : im, -size / 2, -size / 2, size, size); ctx.restore(); ctx.imageSmoothingEnabled = sm; return true;
}
// 도트 반복 애니메이션: dir = 'effects/status_burn/status_burn'처럼 프레임 번호 앞까지, n프레임을 fps로 되풀이
function pxLoop(dir, n, x, y, size, fps, flip, rot) { return sprPx(`${dir}_${1 + Math.floor(performance.now() / 1000 * fps + Math.abs(x) * 0.01) % n}`, Math.round(x), Math.round(y), size, flip, false, rot); }
// 한 번 재생하고 사라지는 도트 이펙트 목록(장면마다 하나). 도트 그림체가 아니면 아무것도 넣지 않음
function pxFxList() {
  let L = [];
  return {
    add: (dir, n, x, y, size, fps = 16, flip = false) => { if (pxOn()) L.push({ dir, n, x, y, size, fps, flip, t: 0 }); },
    step: dt => { L = L.filter(e => (e.t += dt) * e.fps < e.n); },
    draw: () => L.forEach(e => sprPx(`${e.dir}_${1 + Math.floor(e.t * e.fps)}`, Math.round(e.x), Math.round(e.y), e.size, e.flip)),
  };
}
// 도트 그림체에서 빛 이펙트 대신 쓰는 도트 이펙트(game-assets effects, 4프레임)
// [이름, 진행 방식, 크기 비율]  진행: 'fade' = 흐려지는 정도(1 - alpha)로 프레임을 고름(한 번 재생), 'loop' = 시간으로 반복
const PXFX = { fx_spark: ['hit_spark', 'fade', 0.9], fx_ring: ['shockwave', 'fade', 0.8], fx_smoke: ['smoke', 'fade', 0.85], fx_steam: ['smoke', 'fade', 0.85],
  fx_slash: ['slash', 'loop', 0.9], fx_fire: ['fireball', 'loop', 0.8], fx_ice: ['ice_shard', 'loop', 0.75], fx_orb: ['magic_orb', 'loop', 1.1], fx_bolt: ['lightning_ball', 'loop', 1.1] };
function pxGlow(n, x, y, size, alpha, rot) {
  const [nm, how, k] = PXFX[n], fr = how === 'fade' ? Math.min(3, Math.floor((1 - Math.max(0, Math.min(1, alpha))) * 4)) : Math.floor(performance.now() / 83 + Math.abs(x + y) * 0.05) % 4;
  const im = pxi(`effects/${nm}/${nm}_${fr + 1}`); if (!im) return false;
  // 빛 그림은 둘레가 검은 여백이라 크게 잡혀 있음: 도트는 k배로 줄이고 32px의 정수배 근처로
  const s = Math.max(16, Math.round(size * k / 16) * 16), a = ctx.globalAlpha, sm = ctx.imageSmoothingEnabled;
  ctx.globalAlpha = a * Math.min(1, alpha * 1.6); ctx.imageSmoothingEnabled = false;
  // 불·얼음은 방향이 없으면 위로 솟게(그림은 오른쪽으로 날아가는 모양), 퍼지는 이펙트는 돌리지 않음
  const r = how === 'fade' ? 0 : rot !== undefined ? rot : (n === 'fx_fire' || n === 'fx_ice') ? -Math.PI / 2 : 0;
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (r) ctx.rotate(r); ctx.drawImage(im, -s / 2, -s / 2, s, s); ctx.restore();
  ctx.globalAlpha = a; ctx.imageSmoothingEnabled = sm; return true;
}
// 빛 이펙트(검은 바탕 그림)는 더하기 합성으로. 도트 그림체면 도트 이펙트로 바꿔 그림
function glow(n, x, y, size, alpha, rot) {
  if (pxOn() && PXFX[n] && pxGlow(n, x, y, size, alpha, rot)) return true;
  if (!ART[n]) return false;
  const op = ctx.globalCompositeOperation, a = ctx.globalAlpha;
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * Math.max(0, Math.min(1, alpha));
  spr(n, x, y, size, rot); ctx.globalCompositeOperation = op; ctx.globalAlpha = a; return true;
}
// 피격 번쩍임용 흰 실루엣(한 번 만들어 둠)
function whiteOf(im) {
  if (im._white) return im._white;
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = im.width; c.height = im.height;
  x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  return (im._white = c);
}

// ── 소리(Web Audio 합성) ──
let ac = null, drone = null, noiseBuf = null, verb = null, muted = true;
function audioOn() {
  if (ac) return;
  ac = new (window.AudioContext || window.webkitAudioContext)();
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.12, ac.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  drone = ac.createGain(); drone.gain.value = 0.05; drone.connect(ac.destination);
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; lp.connect(drone);
  [110, 110.7, 165].forEach(fq => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fq; o.connect(lp); o.start(); });
  // 공간 잔향: 감쇠하는 잡음으로 만든 임펄스
  const len = ac.sampleRate * 1.6, ir = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const b = ir.getChannelData(c); for (let i = 0; i < len; i++) b[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3; }
  verb = ac.createConvolver(); verb.buffer = ir; const vg = ac.createGain(); vg.gain.value = 0.55; verb.connect(vg); vg.connect(ac.destination);
  sndLoad().then(() => Object.keys(SND_DATA).forEach(n => ac.decodeAudioData(sndBytes(n).buffer).then(b => { SNDBUF[n] = b; }, () => {}))).catch(() => {});   // 못 읽으면 합성음으로
}
// 효과음 파일(game-assets sounds/, snd-data.js에 base64로): 처음 필요할 때 한 번 불러옴
let sndP = null;
const sndLoad = () => sndP || (sndP = new Promise((ok, no) => {
  if (window.SND_DATA) return ok();
  const s = document.createElement('script'); s.src = 'snd-data.js'; s.onload = ok; s.onerror = () => { sndP = null; no(new Error('효과음을 읽지 못함')); }; document.head.appendChild(s);
}));
const sndBytes = n => Uint8Array.from(atob(SND_DATA[n]), c => c.charCodeAt(0));
const SNDBUF = {}, sndLast = {};
// 파일 소리 재생. 아직 못 읽었으면 false를 돌려줘서 부른 쪽이 합성음으로 대신함
function snd(n, vol = 0.5, rate = 1) {
  const b = SNDBUF[n]; if (!live() || !b) return false;
  const t = ac.currentTime; if (t - (sndLast[n] || -1) < 0.04) return true; sndLast[n] = t;   // 같은 소리가 한 프레임에 겹치면 하나만
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol;
  s.connect(g); g.connect(ac.destination); if (val('reverb')) g.connect(verb); s.start(); return true;
}
const live = () => ac && ac.state === 'running';
function env(node, peak, dur) {
  const g = ac.createGain(), t = ac.currentTime; g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  node.connect(g); g.connect(ac.destination); if (val('reverb')) g.connect(verb); return g;
}
function tone(f0, f1, dur, vol, type) {
  if (!live()) return; const o = ac.createOscillator(), t = ac.currentTime;
  o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(o, vol, dur); o.start(); o.stop(t + dur + 0.02);
}
function hiss(freq, dur, vol, detune) {
  if (!live()) return; const n = ac.createBufferSource(), bp = ac.createBiquadFilter();
  n.buffer = noiseBuf; n.detune.value = detune || 0; bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 0.8; n.connect(bp); env(bp, vol, dur); n.start();
}
function sfxHit(combo, crit, rate = 1) {   // rate: 음높이 흔들기(sfxpitch)가 정한 배율
  if (!live()) return;
  const cents = (val('combopitch') ? Math.min(12, combo) * 100 : 0) + 1200 * Math.log2(rate);
  if (val('sfxhit')) { const v = on.sfxhit / 100 * 0.6; if (snd(crit ? 'crit' : 'hit', v * 1.3, 2 ** (cents / 1200))) { /* 파일 소리 */ } else { hiss(crit ? 3200 : 2200, 0.12, v, cents); const o = ac.createOscillator(), t = ac.currentTime; o.type = 'triangle'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(260, t + 0.07); o.detune.value = cents; env(o, v * 0.5, 0.08); o.start(); o.stop(t + 0.1); } }
  if (val('sfxbass')) tone(120, 42, 0.22, on.sfxbass / 100 * 0.9);
  if (val('duck')) { const t = ac.currentTime, g = bgmGain || drone.gain, v = bgmGain ? on.bgm / 100 * 0.35 : 0.05;   // 배경음악이 있으면 그걸, 없으면 낮은 웅웅 소리를 잠깐 낮춤
    if (bgmGain) { const p = g.gain; p.cancelScheduledValues(t); p.setValueAtTime(v * 0.3, t); p.linearRampToValueAtTime(v, t + 0.35); } else { g.cancelScheduledValues(t); g.setValueAtTime(0.012, t); g.linearRampToValueAtTime(v, t + 0.35); } }
}
const sfxCoin = i => { const k = val('combopitch') ? 1 + (i % 6) * 0.06 : 1; if (!snd('coin', 0.18, k)) tone(1320 * k, 1320 * k, 0.08, 0.06, 'square'); };

// 배경음악(game-assets music/, 8초 칩튠 루프): 장면마다 bgm('town'|'dungeon'|'boss'), 바뀌면 0.8초 겹쳐 넘김. null이면 끔
let bgmNow = null, bgmSrc = null, bgmGain = null;
function bgm(name) {
  if (!live() || !val('bgm')) name = null;
  if (name === bgmNow) return; const b = name && SNDBUF['music/' + name + '_loop'];
  if (name && !b) return;   // 아직 못 읽음 → 다음 프레임에 다시
  const t = ac ? ac.currentTime : 0;
  if (bgmSrc) { const s = bgmSrc, g = bgmGain; g.gain.setTargetAtTime(0, t, 0.25); setTimeout(() => s.stop(), 1200); }
  bgmNow = name; bgmSrc = bgmGain = null; if (!name) return;
  bgmSrc = ac.createBufferSource(); bgmGain = ac.createGain(); bgmSrc.buffer = b; bgmSrc.loop = true;
  bgmGain.gain.setValueAtTime(0, t); bgmGain.gain.linearRampToValueAtTime(on.bgm / 100 * 0.35, t + 0.8);
  bgmSrc.connect(bgmGain); bgmGain.connect(ac.destination); bgmSrc.start();
  drone.gain.setTargetAtTime(0, t, 0.3);   // 낮은 웅웅 소리와 겹치지 않게
}

// 전투 강도 음악: 강도 0~1에 따라 박자마다 킥·하이햇·베이스 층을 더함
let beatT = 0, beatN = 0;
function music(dt, level) {
  beatT -= dt; if (beatT > 0) return; beatT += 0.25; beatN++;
  if (!val('dynmusic') || !live()) return;
  if (level > 0.2 && beatN % 2 === 0) tone(150, 45, 0.16, 0.5);
  if (level > 0.5 && beatN % 2 === 1) hiss(7000, 0.04, 0.12);
  if (level > 0.8 && beatN % 4 === 0) tone(55, 55, 0.22, 0.25, 'sawtooth');
}

// ── 장면 등록: { step(dt), draw(), tap(), phase?() } ──
const STAGES = {};
