/* 화면 전체 효과(SCENE_OF = 'all'): 장면이 다 그린 캔버스 위에 덧칠. ui.js loop가 st.draw() 다음에 postFx(dt)를 부름
 * 순서: 컬러 그레이딩 → 블룸 → 색수차 → 픽셀화 → 디더링 → CRT → 그레인 → 비네트 → 레터박스 → 장면 전환(페이드·아이리스·와이프·디졸브)
 * 모두 장치 픽셀 좌표(변환 없음)에서 그림. 큰 캔버스 getImageData는 쓰지 않음(디더링만 200×113 작은 캔버스에서)
 * 장면 전환: 실제로 장면을 바꿀 때 + 켜 두면 4초마다 한 번 시연(같은 장면을 다시 보여 줌)
 */
const POST = { t: 0, demo: 1, tr: null, last: null, kick: 0, lb: 0 };
const offs = {}, offOf = (k, w, h) => { let c = offs[k]; if (!c) c = offs[k] = document.createElement('canvas'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return c; };
const TRANS = ['fade', 'iris', 'wipe', 'dissolve'], TR_DUR = 0.9;   // 전환 길이(초): 앞 절반 가림, 뒤 절반 드러냄
// 다른 장면이 크게 맞을 때 부르면 색수차가 잠깐 세짐(없어도 동작)
function postKick(k = 1) { POST.kick = Math.min(1, POST.kick + k); }
function postReset() { POST.t = 0; POST.demo = 1; POST.tr = null; POST.last = scene; POST.kick = 0; POST.lb = 0; }
// 미리 만든 잡음(그레인)
const NOISE = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), d = x.createImageData(128, 128); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return c; })();
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const DPAL = ['#1a1420', '#3b2d4f', '#5d6872', '#a8b5b2', '#f4f1e8', '#8a2d3b', '#e8863a', '#f2c14e', '#3f7a3d', '#7ab35a', '#2b4f8a', '#4fa4d6'].map(h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)));

function postFx(dt) {
  if (POST.last === null) POST.last = scene;
  POST.t += dt; POST.kick = Math.max(0, POST.kick - dt * 2.5);
  const W = cv.width, H = cv.height, d = dpr * sc;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const copy = () => { const c = offOf('copy', W, H), x = c.getContext('2d'); x.clearRect(0, 0, W, H); x.drawImage(cv, 0, 0); return c; };

  // 컬러 그레이딩: 그림자는 청록, 밝은 곳은 주황(시네마틱 '틸 앤 오렌지') + 채도·대비 살짝
  if (val('grade')) {
    const c = copy(); ctx.filter = 'saturate(1.25) contrast(1.08)'; ctx.drawImage(c, 0, 0); ctx.filter = 'none';
    ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.45;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ff9a3c'); g.addColorStop(1, '#1d6f86'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  // 블룸: 1/4로 줄여 밝은 곳만 남기고(대비) 흐려서 더하기
  if (val('bloom')) {
    const w = Math.max(1, W >> 2), h = Math.max(1, H >> 2), b = offOf('bloom', w, h), x = b.getContext('2d');
    x.clearRect(0, 0, w, h); x.filter = 'brightness(0.9) contrast(2.2) blur(3px)'; x.drawImage(cv, 0, 0, w, h); x.filter = 'none';
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55; ctx.imageSmoothingEnabled = true; ctx.drawImage(b, 0, 0, W, H);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  // 색수차: 빨강·파랑 채널을 좌우로 벌림(기본 2px, postKick이면 최대 8px)
  if (val('chroma')) {
    const off = (2 + POST.kick * 6 + Math.sin(POST.t * 3) * 0.6) * d, c = copy(), r = offOf('chR', W, H), rx = r.getContext('2d');
    const chan = (col, dx) => { rx.globalCompositeOperation = 'source-over'; rx.clearRect(0, 0, W, H); rx.drawImage(c, 0, 0); rx.globalCompositeOperation = 'multiply'; rx.fillStyle = col; rx.fillRect(0, 0, W, H); rx.globalCompositeOperation = 'destination-in'; rx.drawImage(c, 0, 0); ctx.drawImage(r, dx, 0); };
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter';
    chan('#ff0000', -off); chan('#00ff00', 0); chan('#0000ff', off);
    ctx.globalCompositeOperation = 'source-over';
  }
  // 픽셀화: 1/6로 줄였다가 계단 그대로 키움
  if (val('pixel')) {
    const w = Math.max(1, Math.round(W / 6)), h = Math.max(1, Math.round(H / 6)), p = offOf('pix', w, h), x = p.getContext('2d');
    x.imageSmoothingEnabled = true; x.clearRect(0, 0, w, h); x.drawImage(cv, 0, 0, w, h);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(p, 0, 0, W, H); ctx.imageSmoothingEnabled = true;
  }
  // 디더링: 200×113으로 줄여 4×4 베이어 행렬로 12색 팔레트에 맞춤(작은 캔버스라 getImageData 비용이 작음)
  if (val('dither')) {
    const w = 200, h = 113, p = offOf('dith', w, h), x = p.getContext('2d', { willReadFrequently: true });
    x.drawImage(cv, 0, 0, w, h); const im = x.getImageData(0, 0, w, h), a = im.data;
    for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) {
      const o = (y * w + i) * 4, t = (BAYER[(y & 3) * 4 + (i & 3)] / 16 - 0.5) * 48;
      let best = 0, bd = 1e9; for (let k = 0; k < DPAL.length; k++) { const P = DPAL[k], dr = a[o] + t - P[0], dg = a[o + 1] + t - P[1], db = a[o + 2] + t - P[2], e = dr * dr * 2 + dg * dg * 4 + db * db * 3; if (e < bd) { bd = e; best = k; } }
      a[o] = DPAL[best][0]; a[o + 1] = DPAL[best][1]; a[o + 2] = DPAL[best][2];
    }
    x.putImageData(im, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(p, 0, 0, W, H); ctx.imageSmoothingEnabled = true;
  }
  // CRT: 가로 주사선 + 세로 RGB 줄 + 가장자리 어두움 + 아주 약한 깜빡임
  if (val('crt')) {
    const s = Math.max(2, Math.round(3 * d / 2));
    ctx.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < H; y += s) ctx.fillRect(0, y, W, Math.max(1, s >> 1));
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.18;
    for (let x = 0; x < W; x += 3) { ctx.fillStyle = ['#ff6060', '#60ff60', '#6060ff'][(x / 3) % 3 | 0]; ctx.fillRect(x, 0, 1, H); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.72); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (!calm) { ctx.fillStyle = `rgba(255,255,255,${0.025 + 0.015 * Math.sin(POST.t * 60)})`; ctx.fillRect(0, 0, W, H); }   // 깜빡임은 흔들림 줄이기면 뺌
  }
  // 필름 그레인: 잡음 무늬를 프레임마다 다른 자리에서 오버레이
  if (val('grain')) {
    const pat = ctx.createPattern(NOISE, 'repeat'), ox = Math.floor(POST.t * 997) % 128, oy = Math.floor(POST.t * 613) % 128;
    ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.22; ctx.translate(-ox, -oy); ctx.fillStyle = pat; ctx.fillRect(ox, oy, W, H); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  // 비네트: 가운데는 그대로, 가장자리로 갈수록 어둡게(가장자리 62%)
  if (val('vignette')) {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) / 2); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.62)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  // 레터박스: 위아래 검은 띠가 0.5초에 걸쳐 들어와 화면을 2.35:1로
  POST.lb = val('letterbox') ? Math.min(1, POST.lb + dt * 2) : Math.max(0, POST.lb - dt * 2);
  if (POST.lb > 0) { const bar = (H - W / 2.35) / 2 * ease3(POST.lb); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar); }

  // 장면 전환
  const ons = TRANS.filter(k => val(k));
  if (scene !== POST.last) { POST.last = scene; if (ons.length) POST.tr = { k: ons[0], t: 0 }; }
  // 켜 두면 4초마다 시연. 흔들림 줄이기면 시연은 안 하고 장면을 바꿀 때만
  else if (ons.length && !calm && !POST.tr && (POST.demo -= dt) <= 0) { POST.demo = 4; POST.tr = { k: ons[Math.floor(POST.t / 4) % ons.length], t: 0 }; }
  if (!ons.length) POST.demo = 1;
  if (POST.tr) {
    const tr = POST.tr; tr.t += dt; const u = Math.min(1, tr.t / TR_DUR), cover = u < 0.5 ? ease3(u * 2) : ease3((1 - u) * 2);   // 0 → 1(다 가림) → 0
    ctx.fillStyle = '#05060a';
    if (tr.k === 'fade') { ctx.globalAlpha = cover; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    else if (tr.k === 'iris') { const R = Math.hypot(W, H) / 2 * (1 - cover); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(W / 2, H / 2, Math.max(0, R), 0, 7, true); ctx.fill('evenodd'); }
    else if (tr.k === 'wipe') { const x = u < 0.5 ? 0 : W * ease3((u - 0.5) * 2), w = u < 0.5 ? W * ease3(u * 2) : W - x; ctx.fillRect(x, 0, w, H); }
    else if (tr.k === 'dissolve') {   // 칸마다 고정된 잡음 값이 가림 정도보다 작으면 검게(16px 칸)
      const cell = Math.max(8, Math.round(16 * d / 2)), cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const n = ((i * 73856093 ^ j * 19349663) >>> 0) % 1000 / 1000; if (n < cover) ctx.fillRect(i * cell, j * cell, cell, cell); }
    }
    if (u >= 1) POST.tr = null;
  }
  ctx.restore();
}
