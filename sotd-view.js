/* 에셋 탭 'SwordOfTheDead' 칸: 사용자 게임(SwordOfTheDead, 유니티)의 그림. CC0가 아니라 사용자 소유
 * 목록은 sotd.js(tools/sotd.py가 만듦)의 SOTD. 그림 한 장 = 한 동작의 가로 띠(프레임 칸 w×h가 n개)
 * assets.js가 apack === 'sotd'일 때 여기 함수들을 부름: renderSotdLib · renderSotdView · drawSotd · sotdZip · sotdFrame
 */
const SOTD_LIST = typeof SOTD === 'undefined' ? [] : SOTD;
const SOTD_ROLES = ['주인공', '보스', '적', '설정'];
const SOTD_KIND = { sprite: '동작', vfx: '이펙트', concept: '설정 시트' };
const SOTD_NOTE = 'SwordOfTheDead(유니티 게임)의 그림입니다. CC0가 아니라 만든 사람 소유이므로 그 게임 밖에서 쓰거나 다시 배포하려면 허락이 필요합니다.';
let csotd = 0, sotdF = 0, sotdPx = false;
/* 도트판(sotd-px.js, tools/sotd_px.py): 동작 띠만 있음. 이펙트·설정 시트는 도트를 골라도 일러스트 */
const SX = x => (sotdPx && x && typeof SOTD_PX !== 'undefined' && SOTD_PX[`${x.who}/${x.name}`]) || x;
const isSotdPx = x => x.file.startsWith('sotd/px/');

const sotdVisible = () => {
  const q = $('#aq').value.trim().toLowerCase();
  return SOTD_LIST.map((x, i) => [x, i]).filter(([x]) => !q || `${x.whoKo} ${x.who} ${x.role} ${x.name} ${SOTD_KIND[x.kind]}`.toLowerCase().includes(q));
};
// 띠의 f번째 칸만 보이는 미리보기(정사각 칸 안에 비율 유지)
const sotdThumb = (x, f = 0) => {
  const wide = x.w >= x.h, w = wide ? 100 : x.w / x.h * 100, h = wide ? x.h / x.w * 100 : 100;
  return `<span class="sth${isSotdPx(x) ? ' px' : ''}"><i style="width:${w}%;height:${h}%;background-image:url('${x.file}');background-size:${x.n * 100}% 100%;background-position:${x.n > 1 ? f / (x.n - 1) * 100 : 0}% 0"></i></span>`;
};

function renderSotdLib() {
  const vis = sotdVisible();
  $('#alt').textContent = 'SwordOfTheDead'; $('#alc').textContent = vis.length + '묶음 · ' + vis.reduce((a, [x]) => a + x.n, 0) + '장';
  let out = `<p class="sotdn">${SOTD_NOTE}</p><div class="tabs sotdsty" role="group" aria-label="그림체">`
    + [[false, '일러스트'], [true, '도트']].map(([v, n]) => `<button data-sx="${v}" aria-pressed="${sotdPx === v}">${n}</button>`).join('') + '</div>';
  const whos = [...new Set(vis.map(([x]) => x.role + '|' + x.who))].sort((a, b) => SOTD_ROLES.indexOf(a.split('|')[0]) - SOTD_ROLES.indexOf(b.split('|')[0]));
  for (const key of whos) {
    const [role, who] = key.split('|'), mine = vis.filter(([x]) => x.role === role && x.who === who);
    out += `<h3 class="ag">${role} · ${esc(mine[0][0].whoKo)}</h3>`;
    for (const kind of ['sprite', 'vfx', 'concept']) {
      const ks = mine.filter(([x]) => x.kind === kind); if (!ks.length) continue;
      out += `<h4 class="ag2">${SOTD_KIND[kind]} <i>${ks.length}</i></h4><div class="agrid">`
        + ks.map(([x0, i]) => { const x = SX(x0); return `<button class="ac" data-o="${i}" aria-current="${csotd === i}" title="${esc(x.name)} · ${x.n}프레임 · ${x.w}×${x.h}">${sotdThumb(x, kind === 'vfx' ? Math.min(2, x.n - 1) : 0)}<span>${esc(x.name)}</span></button>`; }).join('') + '</div>';
    }
  }
  $('#alist').innerHTML = vis.length ? out : '<p class="none" style="padding:24px 16px">찾는 그림이 없습니다</p>';
}

const SOTD_HOW = {
  unity: '시트 PNG를 Assets에 넣기 → Texture Type: Sprite (2D and UI), Sprite Mode: Multiple\nSprite Editor → Slice → Grid By Cell Size: {w}×{h} → Apply\n잘린 스프라이트를 모두 골라 씬에 끌어 놓으면 애니메이션 클립이 생김',
  godot: 'AnimatedSprite2D → SpriteFrames → "스프라이트 시트에서 프레임 추가"\n가로 {n}칸, 세로 1칸으로 나누기',
  unreal: 'Paper2D: 시트 PNG 가져오기 → 우클릭 Sprite Actions → Extract Sprites (Grid, {w}×{h})\n뽑힌 스프라이트로 Flipbook 만들기',
  web: "const im = new Image(); im.src = 'sheet.png';\n// 프레임 k: ctx.drawImage(im, k * {w}, 0, {w}, {h}, x, y, {w}, {h});",
  phaser: "this.load.spritesheet('anim', 'sheet.png', { frameWidth: {w}, frameHeight: {h} });\nthis.anims.create({ key: 'play', frames: this.anims.generateFrameNumbers('anim'), frameRate: 10, repeat: -1 });",
};
function renderSotdView() {
  const x = SX(SOTD_LIST[csotd]); if (!x) return;
  sotdF = Math.min(sotdF, x.n - 1);
  $('#vName').textContent = `${x.whoKo} · ${x.name}`;
  $('#vMeta').textContent = `SwordOfTheDead · ${x.role} · ${SOTD_KIND[x.kind]}` + (x.n > 1 ? ` · ${x.n}프레임 · 칸 ${x.w}×${x.h}` : ` · ${x.w}×${x.h}`);
  $('#vZoom').hidden = $('#vBg').hidden = false;
  if (vzoom !== 'fit' && vzoom !== 1) vzoom = 'fit';
  $('#vZoom').innerHTML = [['fit', '맞춤'], [1, '원본']].map(([k, n]) => `<button data-z="${k}" aria-pressed="${String(vzoom) === String(k)}">${n}</button>`).join('');
  $('#vBg').innerHTML = [['check', '체크'], ['dark', '어둡게'], ['light', '밝게'], ['night', '밤 하늘']].map(([k, n]) => `<button data-bg="${k}" aria-pressed="${vbg === k}">${n}</button>`).join('');
  if (!$('#vBg').querySelector(`[data-bg="${vbg}"]`)) { vbg = 'check'; $('#vBg').firstChild.setAttribute('aria-pressed', 'true'); }
  $('#vDir').hidden = true;
  $('#vPlay').hidden = $('#vFps').parentNode.hidden = x.n < 2;
  $('#vPlay').setAttribute('aria-pressed', vplay);
  $('#vFrames').innerHTML = x.n > 1 ? Array.from({ length: x.n }, (_, i) => `<button data-f="${i}" aria-current="false" title="${i + 1}">${sotdThumb(x, i)}</button>`).join('') : '';
  $('#vFrames').hidden = x.n < 2;
  $('#vDl').innerHTML = (x.n > 1 ? `<button class="b pri" data-od="sheet">시트 PNG</button><button class="b" data-od="frames">프레임 ZIP</button><button class="b" data-od="one">지금 프레임 PNG</button>`
    : `<button class="b pri" data-od="sheet">PNG 받기</button>`) + `<span class="pnote" id="anote"></span>`;
  $('#vPal').innerHTML = ''; $('#vPalN').textContent = '';
  $('#vTip').textContent = SOTD_NOTE + (isSotdPx(x) ? ' 도트판: 32색 팔레트로 줄이고 1px 외곽선을 둘렀습니다(카이렌 장면의 도트 그림체와 같음). 저주받은 기사는 유니티 전투 시트에서 다시 잘랐습니다.'
    : ' 작업대용으로 프레임을 같은 칸으로 자르고 긴 변 256px 이하로 줄였습니다. 원본 크기는 유니티 프로젝트에 있습니다.');
  $('#vHow').textContent = `[${ENG[engine][0]}]\n` + (x.n > 1 ? (SOTD_HOW[engine] || SOTD_HOW.web).replace(/\{w\}/g, x.w).replace(/\{h\}/g, x.h).replace(/\{n\}/g, x.n) : '설정 시트(참고용 그림)입니다.');
  vt0 = performance.now();
}

// 지금 보일 프레임 번호(재생 중이면 시간으로)
const sotdFrame = now => { const x = SX(SOTD_LIST[csotd]); return x.n > 1 && vplay ? Math.floor((now - vt0) / 1000 * vfps) % x.n : sotdF; };
function drawSotd(now) {
  const x = SX(SOTD_LIST[csotd]); if (!x) return;
  const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(vcv.clientWidth * dpr), H = Math.round(vcv.clientHeight * dpr);
  if (!W || !H) return; if (vcv.width !== W || vcv.height !== H) { vcv.width = W; vcv.height = H; }
  if (vbg === 'dark') { vx.fillStyle = '#0f0f10'; vx.fillRect(0, 0, W, H); }
  else if (vbg === 'light') { vx.fillStyle = '#c9c9ce'; vx.fillRect(0, 0, W, H); }
  else if (vbg === 'night') { const gr = vx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0d1640'); gr.addColorStop(1, '#1a1420'); vx.fillStyle = gr; vx.fillRect(0, 0, W, H); }
  else { vx.fillStyle = vx.createPattern(CHECK, 'repeat'); vx.save(); vx.scale(dpr, dpr); vx.fillRect(0, 0, W, H); vx.restore(); }
  const px = isSotdPx(x), fit = Math.min(W * 0.8 / x.w, H * 0.84 / x.h), k = vzoom === 'fit' ? (px ? Math.max(1, Math.floor(fit)) : fit) : dpr, f = sotdFrame(now), im = imgOf(x.file);
  if (loaded(im)) { vx.imageSmoothingEnabled = !px; vx.drawImage(im, f * x.w, 0, x.w, x.h, Math.round((W - x.w * k) / 2), Math.round((H - x.h * k) / 2), x.w * k, x.h * k); }
  $('#vBadge').textContent = `${x.w}×${x.h}` + (x.n > 1 ? ` · ${f + 1}/${x.n}` : '');
  if (now - vlast > 60) { vlast = now; for (const b of $('#vFrames').children) { const on = +b.dataset.f === f; if ((b.getAttribute('aria-current') === 'true') !== on) b.setAttribute('aria-current', on); } }
}

// 띠 그림에서 PNG: 프레임 하나(f) 또는 전체(f = null)
async function sotdPng(x, f) {
  const im = await imgReady(x.file), c = document.createElement('canvas');
  c.width = f == null ? im.naturalWidth : x.w; c.height = x.h;
  c.getContext('2d').drawImage(im, f == null ? 0 : -f * x.w, 0);
  return toPng(c);
}
const sotdBase = x => `${x.who}_${x.name.replace(/[^\w가-힣]+/g, '_')}`.replace(/_+$/, '') + (isSotdPx(x) ? '_px' : '');
const sotdReadme = list => `# SwordOfTheDead 그림\n\n${SOTD_NOTE}\n\n- 시트 PNG는 가로 띠입니다. 칸 크기(프레임 하나)는 아래 목록에 있습니다.\n\n`
  + list.map(x => `- ${sotdBase(x)}.png: ${x.whoKo} ${x.name}, ${x.n}프레임, 칸 ${x.w}×${x.h}`).join('\n') + '\n';

// 그림체 단추(목록 위): 일러스트 ↔ 도트
$('#alist').addEventListener('click', e => {
  const b = e.target.closest('[data-sx]'); if (!b || apack !== 'sotd') return;
  e.stopImmediatePropagation(); sotdPx = b.dataset.sx === 'true'; renderSotdLib(); renderSotdView();
}, true);

// 받기 버튼: assets.js의 #vDl 처리보다 먼저 잡아서 SotD 칸일 때만 처리
$('#vDl').addEventListener('click', async e => {
  const b = e.target.closest('[data-od]'); if (!b || apack !== 'sotd') return;
  e.stopImmediatePropagation();
  const x = SX(SOTD_LIST[csotd]), base = sotdBase(x), f = sotdFrame(performance.now());
  try {
    if (b.dataset.od === 'sheet') await saveFile(base + '.png', await sotdPng(x, null));
    else if (b.dataset.od === 'one') await saveFile(`${base}_${String(f + 1).padStart(2, '0')}.png`, await sotdPng(x, f));
    else {
      const files = []; for (let i = 0; i < x.n; i++) files.push({ name: `${base}/${base}_${String(i + 1).padStart(2, '0')}.png`, data: await u8(await sotdPng(x, i)) });
      files.push({ name: `${base}/README.md`, data: enc.encode(sotdReadme([x])) });
      await saveFile(base + '.zip', zip(files));
    }
    anote('저장함');
  } catch (err) { anote(MSG[err && err.code] || '저장하지 못했습니다'); }
}, true);

async function sotdZip() {
  const b = $('#aZip'), old = b.textContent; b.textContent = 'ZIP 만드는 중…';
  try {
    const list = sotdVisible().map(([x]) => SX(x)), files = [];
    for (const x of list) files.push({ name: `SwordOfTheDead/${x.who}/${sotdBase(x)}.png`, data: await u8(await sotdPng(x, null)) });
    files.push({ name: 'SwordOfTheDead/README.md', data: enc.encode(sotdReadme(list)) });
    await saveFile('SwordOfTheDead.zip', zip(files)); b.textContent = `저장함 (${list.length}묶음)`;
  } catch (err) { b.textContent = MSG[err && err.code] || '저장하지 못했습니다'; }
  setTimeout(() => b.textContent = old, 2200);
}
