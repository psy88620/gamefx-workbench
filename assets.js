// ── 에셋 받기: 무대에 쓴 그림을 PNG로, 전부는 ZIP으로 (일러스트 그림. 도트 그림 묶음은 다음 단계) ──
const AGROUPS = [['bg', '배경', /^(bg|ground)$/], ['ch', '캐릭터', /^(knight|kn\d|dummy|sword)$/], ['en', '적', /^en_/], ['fx', '이펙트', /^fx_/],
  ['it', '아이템', /^it_/], ['gm', '퍼즐 보석', /^gem/], ['tl', '방 타일', /^tl_/]];
const groupOf = n => (AGROUPS.find(g => g[2].test(n)) || ['etc', '기타'])[1];
const ADD = n => n.startsWith('fx_') ? ' · 검은 배경, 더하기 합성' : '';

function pngOf(n) {
  const im = ART_PAINT[n]; const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
  c.getContext('2d').drawImage(im, 0, 0);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('PNG 변환 실패')), 'image/png'));
}

// 압축 없는(store) ZIP. ponytail: 압축 안 함 — PNG는 이미 압축돼 있어 손해가 거의 없음
const CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
const crc32 = u => { let c = ~0; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
const put = (dv, fields) => fields.forEach(([o, v, s]) => s === 4 ? dv.setUint32(o, v, true) : dv.setUint16(o, v, true));
function zip(files) {
  const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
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
const note = t => { const el = $('#anote'); if (el) el.textContent = t; };

function renderAssets() {
  const names = ART_NAMES.filter(n => ART_PAINT[n]);
  $('#lt').textContent = '에셋'; $('#lc').textContent = names.length + '장';
  $('#list').innerHTML = `<div class="abar"><button class="b pri" id="zipAll">전부 받기 (ZIP)</button><p id="anote">그림을 누르면 PNG 한 장을 받습니다. ZIP에는 PNG 전부와 지금 켠 연출의 지시문이 들어 있습니다</p></div>` +
    AGROUPS.map(([, gname]) => { const ns = names.filter(n => groupOf(n) === gname); return ns.length ? `<h3 class="ag">${gname}</h3><div class="agrid">${ns.map(n => `<button class="ac${n.startsWith('fx_') ? ' dk' : ''}" data-a="${n}" title="${n}.png${ADD(n)}"><img src="art/${n}.webp" alt=""><span>${n}</span></button>`).join('')}</div>` : ''; }).join('');
}

$('#list').addEventListener('click', async e => {
  if (filt !== 'assets') return;
  const one = e.target.closest('[data-a]'), all = e.target.closest('#zipAll');
  if (!one && !all) return;
  await dlReady;
  try {
    if (one) { const n = one.dataset.a; await saveFile(n + '.png', await pngOf(n)); note(n + '.png 저장함'); return; }
    note('ZIP 만드는 중…');
    const enc = new TextEncoder(), names = ART_NAMES.filter(n => ART_PAINT[n]), files = [];
    for (const n of names) files.push({ name: `art/${n}.png`, data: new Uint8Array(await (await pngOf(n)).arrayBuffer()) });
    const list = names.map(n => `- art/${n}.png: ${groupOf(n)} (${ART_PAINT[n].naturalWidth}×${ART_PAINT[n].naturalHeight})${ADD(n)}`).join('\n');
    files.push({ name: '지시문.md', data: enc.encode($('#prompt').textContent + '\n') });
    files.push({ name: 'README.md', data: enc.encode(`# 게임 연출 작업대 에셋\n\n이펙트(fx_)는 검은 배경 그림이라 더하기(Additive) 합성으로 쓰세요. 나머지는 투명 배경 PNG입니다.\n기사 공격 자세 kn0~kn3: 준비·예비·스윙·팔로우. 모두 같은 배율이고 발 가운데가 기준점입니다.\n지시문.md는 받을 때 켜 둔 연출 조합을 엔진에 맞게 구현해 달라는 글입니다.\n\n${list}\n`) });
    await saveFile('gamefx-assets.zip', zip(files)); note(`ZIP 저장함 (${names.length}장)`);
  } catch (err) { note(MSG[err && err.code] || '저장하지 못했습니다'); }
});
