/* 화면: 오른쪽 메뉴(묶음·목록), 왼쪽 무대 아래 인스펙터·지시문, 장면 탭, 타임라인, 반복 루프 */
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (id, v) => { const L = LIVE[id]; if (!L || L[3] === 'on') return ''; return id === 'shake' ? '+' + (v / 100).toFixed(2) : v + L[3]; };
const defOf = id => isRange(id) ? LIVE[id][2] : 1;
const sceneName = k => k === 'all' ? '모든 장면' : SCENES.find(s => s[0] === k)[1];
const sceneOf = id => LIVE[id] ? (SCENE_OF[id] || 'arena') : null;

const PRESETS = [
  ['처음 받은 조합', BASE],
  ['핵 앤 슬래시', { ...BASE, hitstop: 120, hitjit: 8, shake: 55, kick: 20, knock: 60, recoil: 14, spark: 20, wave: 170, dmgnum: 110, crit: 25, killcam: 1, groggy: 1, radial: 1, zoom: 106, scrflash: 1, slowmo: 35, anti: 120, follow: 120, trail: 6, hpbar: 700, duck: 1, combopitch: 1, parry: 1, cancel: 1, wallsplat: 1, juggle: 1, hitmark: 1, distort: 1, chest: 1, focus: 1 }],
  ['서바이버', { hitstop: 30, flash: 60, spark: 8, knock: 20, shake: 15, dmgnum: 80, dmgmerge: 1, coinburst: 12, magnet: 500, flyhud: 400, sfxhit: 50, combopitch: 1, spatialhash: 1, spawnwarn: 1, director: 1, offscreen: 1, hitdir: 1, xpbar: 1, lowhp: 1, dodge: 1, graze: 1, aimassist: 1, speedblur: 1 }],
  ['공포 숨바꼭질', { director: 1, lowhp: 1, reverb: 1, stepsync: 1, dynmusic: 1, hitdir: 1, offscreen: 1, spawnwarn: 1, duck: 1, turnflip: 1 }],
  ['모두 끄기', {}],
];
const ENG = {
  unity: ['Unity(C#)', '히트스톱은 Time.timeScale 전체 대신 관련 Animator.speed와 Rigidbody만 잠깐 멈추고, 흔들림은 Cinemachine Impulse나 카메라 오프셋, 숫자와 UI는 TextMeshPro로.'],
  godot: ['Godot 4(GDScript)', '히트스톱은 Engine.time_scale 또는 관련 노드만 process 정지, 흔들림은 Camera2D.offset, 움직임은 create_tween()으로.'],
  unreal: ['Unreal Engine 5(블루프린트 우선, 필요하면 C++)', '히트스톱은 Custom Time Dilation, 흔들림은 Camera Shake 클래스, 파티클은 Niagara, 숫자는 Widget Component로.'],
  web: ['웹(HTML Canvas + 순수 JS)', 'requestAnimationFrame 루프에서 실제 시간과 게임 시간을 나눠 히트스톱을 처리하고, 소리는 Web Audio로 합성.'],
  phaser: ['Phaser 3', '히트스톱은 time.timeScale과 physics pause, 흔들림은 cameras.main.shake, 움직임은 this.tweens로.'],
};
if (!ENG[engine]) engine = 'unity';
let view = 'here', filt = 'all', sel = 'hitstop';
function setOn(id, v) { on = { ...on }; if (v == null) delete on[id]; else on[id] = v; save(); renderAll(); }

// ── 장면 탭 ──
const TAP = { arena: '한 번 베기', horde: '회피 대시', puzzle: '바로 두기', village: '낮·저녁·밤 바꾸기', runner: '점프', kairen: '공격', skills: '스킬 쓰기', mapgen: '다시 만들기', stealth: '소리 내기' };
function setScene(k) {
  if (!STAGES[k]) return;
  scene = k; save();
  for (const b of $('#scenes').children) b.setAttribute('aria-selected', b.dataset.sc === k);
  $('#hitLab').textContent = TAP[k];
  $('#fig').setAttribute('aria-label', `${sceneName(k)} 무대. 누르면 ${TAP[k]}`);
  $('#tl').hidden = k !== 'arena';
  if (sceneOf(sel) !== k) { const f = FX.find(f => sceneOf(f.id) === k); if (f) sel = f.id; }   /* 아래 설명 칸도 이 장면 연출로 */
  renderArt(); renderPrompt(); if (typeof renderNav === 'function') { renderNav(); renderList(); renderInsp(); }   // 지시문의 그림 안내가 장면(카이렌은 일러스트 띠)에 따라 바뀜
}
// ── 그림체: 일러스트 / 도트 ──
function renderArt() {
  for (const b of $('#artsty').children) b.setAttribute('aria-pressed', b.dataset.art === artStyle);
  $('#arthint').textContent = artStyle === 'pixel' && !PX_SCENES.includes(scene) ? `「${sceneName(scene)}」 장면은 도트 그림 준비 중이라 일러스트로 보입니다`
    : artStyle === 'paint' && PX_ONLY.includes(scene) ? `「${sceneName(scene)}」 장면은 일러스트 그림 준비 중이라 도트로 보입니다` : '';
}
$('#artsty').onclick = e => { const b = e.target.closest('[data-art]'); if (!b) return; artStyle = b.dataset.art; save(); renderArt(); renderPrompt(); };
$('#scenes').innerHTML = SCENES.map(([k, n]) => `<button role="tab" data-sc="${k}" aria-selected="false">${n}</button>`).join('');
$('#scenes').onclick = e => { const b = e.target.closest('[data-sc]'); if (b) setScene(b.dataset.sc); };

// ── 오른쪽: 묶음과 목록 ──
function renderNav() {
  const items = [['here', '이 장면', FX.filter(f => sceneOf(f.id) === scene).length], ['screen', '화면 전체', FX.filter(f => sceneOf(f.id) === 'all').length], ['on', '켜진 연출', Object.keys(on).length], ['all', '전체', FX.length], ...GROUPS.map(g => [g[0], g[1], FX.filter(f => f.g === g[0]).length])];
  $('#nav').innerHTML = items.map(([k, n, c]) => `<button class="ni" data-v="${k}" aria-current="${view === k}">${n}<i>${c}</i></button>`).join('');
  $('#meta').textContent = `${Object.keys(on).length} / ${FX.length}`;
}
$('#nav').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { view = b.dataset.v; renderNav(); renderList(); $('#list').scrollTop = 0; } };
$('#seg').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; filt = b.dataset.f; for (const x of $('#seg').children) x.setAttribute('aria-pressed', x === b); renderList(); };
$('#q').oninput = renderList;

// 목록 위에 마우스를 올리면 그 연출이 무엇인지 마우스 옆에 짧게 띄움
const tip = $('#tip'); let tipId = null;
$('#list').addEventListener('mousemove', e => {
  const it = e.target.closest('.it'); if (!it) { tip.classList.remove('on'); tipId = null; return; }
  if (it.dataset.id !== tipId) {
    tipId = it.dataset.id; const f = byId[tipId], sc = sceneOf(tipId);
    tip.innerHTML = `<b>${esc(f.ko)}</b>${esc(f.d)}<br><i>${sc ? `「${sceneName(sc)}」에서 보임` : '설명용, 무대에는 없음'}</i>`;
  }
  const r = tip.getBoundingClientRect(), x = e.clientX + 14 + r.width > innerWidth - 8 ? e.clientX - r.width - 14 : e.clientX + 14;
  tip.style.left = Math.max(8, x) + 'px'; tip.style.top = Math.min(innerHeight - r.height - 8, e.clientY + 18) + 'px'; tip.classList.add('on');
});
const tipOff = () => { tip.classList.remove('on'); tipId = null; };
$('#list').addEventListener('mouseleave', tipOff); $('#list').addEventListener('scroll', tipOff);

function row(f) {
  const o = on[f.id] != null, sc = sceneOf(f.id);
  return `<div class="it${o ? '' : ' off'}${sel === f.id ? ' sel' : ''}" role="listitem" tabindex="0" data-id="${f.id}">
    <span class="swc"><button class="sw" role="switch" aria-checked="${o}" data-sw="${f.id}" aria-label="${esc(f.ko)} 켜기"></button></span>
    <span class="nm">${esc(f.ko)}</span>
    <span class="mk">${sc ? `<span class="dot"></span>` : ''}${f.src === 'n' ? '추천' : ''}</span>
    <span class="v" id="lv-${f.id}">${o ? (fmt(f.id, on[f.id]) || '켜짐') : '—'}</span></div>`;
}
function renderList() {
  const q = $('#q').value.trim().toLowerCase();
  const keep = f => (view === 'all' || (view === 'here' ? sceneOf(f.id) === scene : view === 'screen' ? sceneOf(f.id) === 'all' : view === 'on' ? on[f.id] != null : f.g === view)) && (!q || (f.ko + f.en + f.d + f.id + (f.t || '')).toLowerCase().includes(q))
    && (filt === 'all' || (filt === 'live' && LIVE[f.id]) || (filt === 'n' && f.src === 'n'));
  const list = FX.filter(keep);
  const g = GROUPS.find(x => x[0] === view);
  $('#lt').textContent = view === 'here' ? `「${sceneName(scene)}」 연출` : view === 'screen' ? '화면 전체 효과(모든 장면에 겹침)' : view === 'on' ? '켜진 연출' : view === 'all' ? '전체' : g[1];
  $('#lc').textContent = `${list.length}개`;
  const grouped = view === 'here' || view === 'screen' || view === 'on' || view === 'all';
  $('#list').innerHTML = !list.length ? '<p class="none">맞는 연출이 없습니다. 검색어를 지우거나 보기를 「전체」로 바꿔 보세요</p>'
    : grouped ? GROUPS.map(([k, n]) => { const l = list.filter(f => f.g === k); return l.length ? `<div class="gh">${n}</div>` + l.map(row).join('') : ''; }).join('')
    : list.map(row).join('');
}
// 고른 연출이 다른 장면에서만 보이면 그 장면으로 옮김
const pick = id => { sel = id; const sc = sceneOf(id); if (sc && sc !== 'all' && sc !== scene) setScene(sc); };
$('#list').onclick = e => {
  const s = e.target.closest('[data-sw]');
  if (s) { const id = s.dataset.sw; pick(id); setOn(id, on[id] != null ? null : defOf(id)); return; }
  const r = e.target.closest('[data-id]'); if (r) { pick(r.dataset.id); renderList(); renderInsp(); }
};
$('#list').onkeydown = e => { const r = e.target.closest('[data-id]'); if (r && e.key === 'Enter' && !e.target.closest('[data-sw]')) { pick(r.dataset.id); renderList(); renderInsp(); } };

// ── 무대 아래: 인스펙터 ──
function renderInsp() {
  const f = byId[sel], o = on[f.id] != null, L = LIVE[f.id], g = GROUPS.find(x => x[0] === f.g)[1], sc = sceneOf(f.id);
  const where = sc === 'all' ? '모든 장면에서 보임(화면 전체 효과)' : sc ? `「${sceneName(sc)}」 장면에서 보임` : '설명용. 무대에는 없음';
  const ctl = isRange(f.id)
    ? `<div class="rng"><div class="rv"><span>세기</span><b id="iv">${fmt(f.id, o ? on[f.id] : L[2])}</b></div><input type="range" id="ir" min="${L[0]}" max="${L[1]}" step="${L[4]}" value="${o ? on[f.id] : L[2]}" aria-label="${esc(f.ko)} 세기"></div>`
    : '';
  $('#insp').innerHTML = `<div class="ihd"><div><div class="pg">${g}${f.src === 'n' ? ' · 추가 추천' : ''}</div><h3>${esc(f.ko)}</h3><div class="pen">${esc(f.en)}</div></div>
    <button class="tog" id="itog" role="switch" aria-checked="${o}"><span>${o ? '켜짐' : '꺼짐'}</span><span class="sw" aria-checked="${o}" aria-hidden="true"></span></button></div>
    <p class="pd">${esc(f.d)}</p><dl class="kv">${f.t ? `<dt>조율</dt><dd>${esc(f.t)}</dd>` : ''}<dt>무대</dt><dd>${where}</dd></dl>${ctl}`;
}
$('#insp').addEventListener('input', e => {
  if (e.target.id !== 'ir') return;
  const v = +e.target.value; on = { ...on, [sel]: v }; save();
  $('#iv').textContent = fmt(sel, v);
  if (!$('#lv-' + sel) || $('#itog').getAttribute('aria-checked') !== 'true') { renderAll(); return; }
  $('#lv-' + sel).textContent = fmt(sel, v); renderPrompt(); renderTl();
});
$('#insp').addEventListener('click', e => { if (e.target.closest('#itog')) setOn(sel, on[sel] != null ? null : defOf(sel)); });

// ── 지시문 ──
function renderPrompt() {
  const ids = Object.keys(on);
  if (!ids.length) { $('#prompt').textContent = '켜 둔 연출이 없습니다'; return; }
  const [name, hint] = ENG[engine];
  let s = `아래 게임 연출을 ${name}로 구현해 줘. 연출마다 켜고 끌 수 있게 하고, 수치는 한곳의 설정값으로 빼 줘.\n${hint}\n`;
  if (scene === 'kairen') s += pxOn() ? '그림은 캐릭터 키 70px 안팎의 도트 가로 띠(32색 팔레트, 1px 외곽선, 피벗은 발 아래)야. 도트 1px을 화면 2px로, 이미지 보간 없이 그려 줘.\n'
    : '그림은 프레임마다 512px 안팎의 가로 띠 일러스트(유니티 스프라이트, 피벗은 발 아래)야. 캐릭터마다 같은 월드 배율로 맞춰 줘.\n';
  else if (artStyle === 'pixel') s += '그림은 32×32 도트(투명 PNG, 32색 팔레트)야. 필터는 Point(최근접)로 두고 정수 배율로 키워 줘. 파티클 색도 같은 팔레트에서 골라 줘.\n';
  for (const [g, gk] of GROUPS) {
    const list = ids.filter(id => byId[id].g === g);
    if (!list.length) continue;
    s += `\n[${gk}]\n` + list.map(id => { const f = byId[id]; const v = isRange(id) ? ` → ${fmt(id, on[id])}` : (f.t ? ` (참고: ${f.t})` : ''); return `- ${f.ko} (${f.en}): ${f.d}${v}`; }).join('\n') + '\n';
  }
  $('#prompt').textContent = s.trim();
}
$('#eng').value = engine;
$('#eng').onchange = e => { engine = e.target.value; save(); renderPrompt(); };
$('#copyBtn').onclick = async () => { const b = $('#copyBtn'); try { await navigator.clipboard.writeText($('#prompt').textContent); b.textContent = '복사됨'; } catch (e) { b.textContent = '복사 안 됨. 글을 직접 선택하세요'; } setTimeout(() => b.textContent = '지시문 복사', 1600); };

// ── 프레임 타임라인(훈련장만) ──
const SEG = [['wind', '예비'], ['swing', '스윙'], ['stop', '히트스톱'], ['follow', '팔로우'], ['rec', '복귀']];
function renderTl() {
  const A = val('anti') ? on.anti / 100 : 0;
  const ms = { wind: Math.round((0.06 + 0.16 * A) * 1000), swing: 70, stop: val('hitstop') ? on.hitstop : 0, follow: 280, rec: 250 };
  const segs = SEG.filter(([k]) => ms[k] > 0);
  $('#tlb').innerHTML = segs.map(([k, n]) => `<div class="sg${k === 'stop' ? ' stop' : ''}" data-k="${k}" style="flex:${ms[k]} 1 0">${n} ${ms[k]}</div>`).join('');
  $('#tlSum').textContent = segs.reduce((a, [k]) => a + ms[k], 0) + 'ms';
}
let tlNow = '';
function tlTick(k) { if (k === tlNow) return; tlNow = k; for (const el of $('#tlb').children) el.classList.toggle('now', el.dataset.k === k); }

// ── 조합 ──
$('#preset').innerHTML = '<option value="">조합 불러오기</option>' + PRESETS.map((p, i) => `<option value="${i}">${p[0]}</option>`).join('');
$('#preset').onchange = e => { if (e.target.value === '') return; on = { ...BASE2, ...PRESETS[+e.target.value][1] }; /* 조합에도 늘 보이던 동작(BASE2)은 켜 둠 */ e.target.value = ''; save(); renderAll(); };

function renderAll() { renderNav(); renderList(); renderInsp(); renderPrompt(); renderTl(); }

// ── 반복 루프: 보이는 장면만 움직임 ──
let last = performance.now();
function loop(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)) || 0, st = STAGES[scene]; last = now;   // 처음(last 없음)·되감긴 시계에도 음수·NaN이 안 들어가게
  requestAnimationFrame(loop);   /* 먼저 예약: 장면 그리기에서 오류가 나도 무대가 멈추지 않게 */
  if (mode === 'as') return;   /* 에셋 화면에서는 무대를 쉰다 */
  try { st.step(dt); st.draw(); postFx(dt); tlTick(st.phase ? st.phase() : ''); }
  catch (e) { if (ctx.reset) ctx.reset(); if (loop.err !== e.message) console.error((loop.err = e.message), e); }   /* 그리다 끊겨 쌓인 save()·변환을 비움, 같은 오류는 한 번만 알림 */
}

// ── 버튼 ──
const tap = () => { if (ac && !muted && ac.state === 'suspended') ac.resume(); STAGES[scene].tap(); };
fig.addEventListener('pointerdown', tap);
fig.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); tap(); } });
addEventListener('keydown', e => { if (e.code === 'Space' && mode !== 'as' && !e.target.closest('input,select,textarea,button,[data-id]')) { e.preventDefault(); tap(); } });
$('#hitBtn').onclick = tap;
$('#autoBtn').onclick = e => { auto = !auto; e.currentTarget.setAttribute('aria-pressed', auto); };
$('#sndBtn').onclick = e => { const b = e.currentTarget; try { if (!ac) audioOn(); if (!muted) { ac.suspend(); muted = true; } else { ac.resume(); muted = false; } b.setAttribute('aria-pressed', !muted); } catch (err) { b.lastChild.textContent = '소리 사용 불가'; } };
const calmBtn = $('#calmBtn'); calmBtn.setAttribute('aria-pressed', calm);
calmBtn.onclick = () => { calm = !calm; calmBtn.setAttribute('aria-pressed', calm); save(); };

setScene(STAGES[scene] ? scene : 'arena'); renderAll(); fit(); requestAnimationFrame(loop);
