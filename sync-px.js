// node sync-px.js [game-assets 폴더]  →  px.js의 짝대로 art/px/<이름>.png 복사
const fs = require('fs'), path = require('path');
const { PX_SRC, PX_PAL } = require('./px.js');
const src = path.resolve(process.argv[2] || path.join(__dirname, '..', 'game-assets'));
const out = path.join(__dirname, 'art', 'px');
fs.mkdirSync(out, { recursive: true });
let bad = 0;
for (const [name, rel] of Object.entries(PX_SRC)) {
  const from = path.join(src, 'packs', rel + '.png');
  if (!fs.existsSync(from)) { console.error('없음:', from); bad++; continue; }
  fs.copyFileSync(from, path.join(out, name + '.png'));
}
const pal = fs.readFileSync(path.join(src, 'palette.hex'), 'utf8').split(/\s+/).filter(Boolean).map(s => s.toLowerCase());
if (pal.join() !== PX_PAL.join()) { console.error('팔레트가 달라졌습니다. px.js의 PX_PAL을 palette.hex에 맞추세요'); bad++; }
fs.writeFileSync(path.join(out, 'LICENSE.txt'), 'art/px/*.png: game-assets (https://github.com/psy88620/game-assets), CC0 1.0 퍼블릭 도메인.\n');
console.log(bad ? `문제 ${bad}개` : `${Object.keys(PX_SRC).length}장 복사함 → ${out}`);
process.exit(bad ? 1 : 0);
