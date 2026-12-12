/* 도트 그림체: game-assets(CC0, 32px, 32색 팔레트)의 그림을 작업대 그림 이름에 짝지음
   game-assets의 packs/를 통째로 px/에 복사해 씀(값은 px/ 아래 경로). 복사·갱신: node sync-px.js ../game-assets */
var PX_SRC = {
  // 무리 전투
  knight: 'characters/heroes/knight',
  pk0: 'characters/knight_walk4/knight_right_1', pk1: 'characters/knight_walk4/knight_right_2',
  pk2: 'characters/knight_walk4/knight_right_3', pk3: 'characters/knight_walk4/knight_right_4',
  en_brute: 'characters/monsters_2/orc', en_mage: 'characters/monsters_2/imp',
  en_skel: 'characters/monsters/skeleton', en_slime: 'characters/monsters/slime',
  it_xp: 'icons/magic/mana_crystal',
  // 퍼즐 보석: 빨강·노랑·초록·파랑·보라 (gem0~4 색 순서)
  gem0: 'icons/materials/ruby', gem1: 'icons/magic/star_fragment', gem2: 'icons/basics/emerald',
  gem3: 'icons/materials/sapphire', gem4: 'icons/materials/amethyst',
  // 방 생성 타일 16px (game-assets tools/draw.py로 찍음)
  tl_floor: 'tiles/dungeon/floor', tl_wall: 'tiles/dungeon/wall', tl_corr: 'tiles/dungeon/corridor',
  tl_water: 'tiles/dungeon/water', tl_spike: 'tiles/dungeon/spikes', tl_brazier: 'tiles/dungeon/brazier',
  // 훈련장: 배경, 허수아비(평소·약한 피격·강한 피격·쓰러짐), 상자. 동전은 core.js에서 도트로 직접 그림
  bg: 'backgrounds/castle/castle_night',
  // 기사 공격 4자세: 준비·예비·베기·마무리 = 전투 그림의 대기 1, 공격 1·2·3
  kn0: 'characters/knight_combat/knight_idle_1', kn1: 'characters/knight_combat/knight_attack_1',
  kn2: 'characters/knight_combat/knight_attack_2', kn3: 'characters/knight_combat/knight_attack_3',
  dummy: 'characters/props/training_dummy', dm0: 'characters/props/training_dummy_hit',
  dm1: 'characters/props/training_dummy_hit2', dm2: 'characters/props/training_dummy_down',
  it_chest: 'icons/basics/treasure_chest', it_chestopen: 'icons/extras/chest_open',
  it_potion: 'icons/basics/health_potion', it_pouch: 'icons/tools/coin_pouch'
};
// 도트로 볼 수 있는 장면 (이제 전부)
var PX_SCENES = ['arena', 'horde', 'puzzle', 'rooms', 'village', 'runner', 'skills', 'mapgen', 'stealth', 'physics', 'reward'];
var PX_ONLY = ['skills', 'mapgen', 'stealth', 'physics', 'reward'];   // 일러스트판이 없는 장면(그림체를 일러스트로 골라도 도트로 보임)
// 32색 팔레트(game-assets/palette.hex)
var PX_PAL = ['1a1420', '3b2d3f', '5a5866', '8a8a96', 'c2c3cc', 'f4f1e8', '4a2c22', '7a4a2e', 'a8703f', 'd4a066', '6e1a25', 'b52a32', 'e8524a', 'e8863a', 'f2c14e', 'fff0a0',
  '1f4d2c', '2f8a3a', '6cc04a', 'b8e070', '1e5a55', '3aa59a', '1d2b6e', '2f5fd0', '5fb0f0', 'a8e4f8', '3e2266', '7a3ec0', 'c890f0', 'f0b8a0', 'c26a5a', 'e07a9a'];
// 도트 그림 주소. 아티팩트판은 파일 수 제한(512) 때문에 px-data.js(data URI 묶음)를 함께 실어 그걸 먼저 씀
var pxUrl = function (rel) { return (typeof PX_DATA !== 'undefined' && PX_DATA[rel]) || 'px/' + rel + '.png'; };
if (typeof module !== 'undefined') module.exports = { PX_SRC: PX_SRC, PX_SCENES: PX_SCENES, PX_PAL: PX_PAL };
