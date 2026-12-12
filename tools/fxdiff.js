/* 연출 스위치가 화면을 실제로 바꾸는지 재는 점검(브라우저에서 돌림)
 * 쓰는 법: gamefx 폴더를 http로 띄움(python -m http.server 포트) → index.html을 열고
 *   const s = document.createElement('script'); s.src = 'tools/fxdiff.js'; document.head.append(s);
 *   await fxdiff('stealth')            // 그 장면의 연출 전부
 *   await fxdiff('arena', { ids: ['chroma'], with: { hitstop: 90 } })
 * 하는 일: 난수와 시간(performance.now)을 고정하고, 장면 파일을 다시 읽어 처음 상태로 만든 뒤
 *   (끔) with만, (켬) 거기에 id 하나를 켬 → 같은 프레임 수만큼 돌리며 30프레임마다 화면을 작게 줄여 해시
 *   해시가 하나라도 다르면 'diff', 모두 같으면 'same'(= 켜도 눈에 안 보임 → 고칠 것)
 *   끔을 두 번 돌려 다르면 _nondet: true(장면이 난수·시간 말고 다른 것에 기대고 있음 → 결과를 못 믿음)
 * file://에서는 그림 때문에 캔버스를 읽을 수 없으니 반드시 http로 열 것
 */
(function () {
  const W = 160, H = 90, small = document.createElement('canvas'); small.width = W; small.height = H;
  const sx = small.getContext('2d', { willReadFrequently: true });
  const hash = () => { sx.clearRect(0, 0, W, H); sx.drawImage(cv, 0, 0, W, H); const d = sx.getImageData(0, 0, W, H).data; let h = 2166136261; for (let i = 0; i < d.length; i += 4) { h ^= (d[i] >> 3) | (d[i + 1] >> 3) << 5 | (d[i + 2] >> 3) << 10; h = Math.imul(h, 16777619); } return h >>> 0; };
  let nth = 0;
  const reload = file => new Promise((ok, no) => { const s = document.createElement('script'); s.src = file + '?r=' + (++nth) + '-' + Date.now(); /* 난수는 고정돼 있어 주소가 겹치면 옛 파일을 캐시에서 읽음 → 카운터와 시각으로 */ s.onload = () => { s.remove(); ok(); }; s.onerror = () => no(new Error('못 읽음: ' + file)); document.head.append(s); });
  async function run(scn, file, set, frames) {
    const rand = Math.random, now = performance.now;
    let seed = 1234567, t = 0;
    Math.random = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let z = Math.imul(seed ^ seed >>> 15, 1 | seed); z = z + Math.imul(z ^ z >>> 7, 61 | z) ^ z; return ((z ^ z >>> 14) >>> 0) / 4294967296; };
    performance.now = () => t;
    const keep = { on, scene };
    try {
      on = set; scene = scn;
      if (file) await reload(file);
      if (typeof postReset === 'function') postReset();
      const st = STAGES[scn], out = [];
      for (let i = 0; i < frames; i++) {
        t += 1000 / 60; st.step(1 / 60);
        if (i % 30 === 29) { st.draw(); postFx(30 / 60); out.push(hash()); }   // 화면 전체 효과 시계도 그린 사이의 시간만큼
      }
      return out.join(',');
    } finally { Math.random = rand; performance.now = now; on = keep.on; scene = keep.scene; }
  }
  window.fxdiff = async (scn, opt = {}) => {
    const frames = opt.frames || 180, file = opt.file === undefined ? `scene-${scn}.js` : opt.file, base = { ...(opt.with || {}) };
    const ids = opt.ids || Object.keys(LIVE).filter(id => (SCENE_OF[id] || 'arena') === scn);
    const wasMode = mode; mode = 'as';   // 화면 루프를 멈춤(에셋 탭이 아니어도 loop가 쉬게)
    const res = {};
    try {
      await run(scn, file, base, frames); await new Promise(r => setTimeout(r, 600));   // 먼저 한 번 돌려 그림을 다 읽어 둠(처음엔 그림이 늦게 와서 결과가 달라짐)
      const a = await run(scn, file, base, frames), b = await run(scn, file, base, frames);
      res._nondet = a !== b;
      for (const id of ids) {
        const v = isRange(id) ? LIVE[id][2] : 1, off = { ...base }; delete off[id];
        const x = await run(scn, file, off, frames), y = await run(scn, file, { ...off, [id]: v }, frames);
        res[id] = x === y ? 'same' : 'diff';
      }
    } finally { mode = wasMode; if (file) await reload(file); }
    return res;
  };
})();
