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
// 효과음 이름(sounds/ 바로 아래 먼저, kenney/ 다음) + 배경음악(music/<이름>)
const sndNames = [...fs.readdirSync(path.join(src, 'sounds'), { recursive: true }).map(f => f.replace(/\\/g, '/')).filter(f => f.endsWith('.wav')).map(f => f.slice(0, -4)).sort((a, b) => a.includes('/') - b.includes('/') || a.localeCompare(b)),
  ...(fs.existsSync(path.join(src, 'music')) ? fs.readdirSync(path.join(src, 'music')).filter(f => f.endsWith('.wav')).sort().map(f => 'music/' + f.slice(0, -4)) : [])];
fs.writeFileSync(path.join(__dirname, 'px-packs.js'),
  `/* 자동 생성: node sync-px.js. game-assets(CC0)의 팩 목록. 파일은 px/<경로>.png */\nvar PX_PACKS = ${JSON.stringify(packs)};\nvar SND_LIST = ${JSON.stringify(sndNames)};\n`);
// 효과음: sounds/**/*.wav를 base64로 snd-data.js에 담음(file://·아티팩트에서도 읽히게). 소리를 켤 때 따로 불러옴
const sdir = path.join(src, 'sounds'), snd = {};
const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name);
  if (e.isDirectory()) walk(p); else if (e.name.endsWith('.wav')) snd[path.relative(sdir, p).replace(/\\/g, '/').replace(/\.wav$/, '')] = fs.readFileSync(p).toString('base64'); });
walk(sdir);
const mdir = path.join(src, 'music');   // 배경음악 루프도 같은 파일에(키 music/<이름>)
if (fs.existsSync(mdir)) fs.readdirSync(mdir).filter(f => f.endsWith('.wav')).forEach(f => { snd['music/' + f.slice(0, -4)] = fs.readFileSync(path.join(mdir, f)).toString('base64'); });
const klic = path.join(sdir, 'kenney', 'LICENSE.txt');
fs.writeFileSync(path.join(__dirname, 'snd-data.js'), `/* 자동 생성: node sync-px.js. game-assets 효과음(WAV, base64) */\nvar SND_DATA = ${JSON.stringify(snd)};\nvar SND_KENNEY_LICENSE = ${JSON.stringify(fs.existsSync(klic) ? fs.readFileSync(klic, 'utf8') : '')};\n`);
console.log(bad ? `문제 ${bad}개` : `${n}장 복사함 → ${out}, 효과음 ${Object.keys(snd).length}개 → snd-data.js`);
process.exit(bad ? 1 : 0);
