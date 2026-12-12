// node check.js — 연출 목록 데이터 점검
const assert = require('assert');
const { GROUPS, FX, LIVE, SCENES, SCENE_OF } = require('./data.js');

const groupIds = new Set(GROUPS.map(g => g[0]));
const ids = FX.map(f => f.id);
const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
assert.deepStrictEqual(dup, [], '중복 id: ' + dup);
FX.forEach(f => {
  assert(groupIds.has(f.g), f.id + ' 묶음 없음: ' + f.g);
  assert(f.ko && f.en && f.d, f.id + ' 이름·설명 빠짐');
  assert(f.src === 'r' || f.src === 'n', f.id + ' 출처 표시 이상');
});
const ref = FX.filter(f => f.src === 'r').length;
assert.strictEqual(ref, 178, '레퍼런스 기법 수가 178이 아님: ' + ref);
Object.entries(LIVE).forEach(([id, [min, max, def, unit]]) => {
  assert(ids.includes(id), '무대 연출이 목록에 없음: ' + id);
  if (unit !== 'on') assert(min <= def && def <= max, id + ' 기본값이 범위 밖');
});
FX.filter(f => f.src === 'n').forEach(f => assert(LIVE[f.id], '추천인데 무대에 없음: ' + f.id));
const sceneIds = [...SCENES.map(s => s[0]), 'all'];   // 'all' = 화면 전체 효과(post.js)
Object.entries(SCENE_OF).forEach(([id, sc]) => { assert(LIVE[id], '장면 지정인데 LIVE에 없음: ' + id); assert(sceneIds.includes(sc), id + ' 장면 없음: ' + sc); });
GROUPS.forEach(([g]) => assert(FX.some(f => f.g === g && f.src === 'n'), g + ' 묶음에 추천 항목 없음'));
console.log('ok: 전체 ' + FX.length + '개 (레퍼런스 ' + ref + ', 추천 ' + (FX.length - ref) + '), 무대 ' + Object.keys(LIVE).length + '개');
