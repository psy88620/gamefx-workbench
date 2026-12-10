// node sync-px.js [game-assets 폴더]
// game-assets의 packs/*.png 전부를 px/로 복사하고(미리보기 제외), 목록을 px-packs.js로 만듦.
// 아티팩트는 다른 주소를 읽을 수 없고 file://에서는 fetch가 막혀서 목록도 JS로 둠
const fs = require('fs'), path = require('path');
const { PX_SRC, PX_PAL } = require('./px.js');
const src = path.resolve(process.argv[2] || path.join(__dirname, '..', 'game-assets'));
const out = path.join(__dirname, 'px');
const man = JSON.parse(fs.readFileSync(path.join(src, 'assets.json'), 'utf8'));
let bad = 0, n = 0;
fs.rmSync(out, { recursive: true, force: true });
const packs = man.packs.map(p => ({
  name: p.name, size: p.size,
  groups: p.groups.map(g => ({
    name: g.name, animation: !!g.animation,
    files: g.files.map(f => {
      const rel = f.replace(/^packs\//, '').replace(/\.png$/, ''), to = path.join(out, rel + '.png');
      fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(src, f), to); n++;
      return rel;
    })
  }))
}));
const all = new Set(packs.flatMap(p => p.groups.flatMap(g => g.files)));
for (const [name, rel] of Object.entries(PX_SRC)) if (!all.has(rel)) { console.error(`px.js의 ${name}: ${rel} 이(가) game-assets에 없음`); bad++; }
const pal = man.palette.map(s => s.toLowerCase());
if (pal.join() !== PX_PAL.join()) { console.error('팔레트가 달라졌습니다. px.js의 PX_PAL을 palette.hex에 맞추세요'); bad++; }
fs.copyFileSync(path.join(src, 'LICENSE'), path.join(out, 'LICENSE.txt'));
fs.copyFileSync(path.join(src, 'palette.hex'), path.join(out, 'palette.hex'));
fs.writeFileSync(path.join(__dirname, 'px-packs.js'),
  `/* 자동 생성: node sync-px.js. game-assets(CC0)의 팩 목록. 파일은 px/<경로>.png */\nvar PX_PACKS = ${JSON.stringify(packs)};\n`);
console.log(bad ? `문제 ${bad}개` : `${n}장 복사함 → ${out}`);
process.exit(bad ? 1 : 0);
