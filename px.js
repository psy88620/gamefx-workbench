/* 도트 그림체: game-assets(CC0, 32px, 32색 팔레트)의 그림을 작업대 그림 이름에 짝지음
   game-assets의 packs/를 통째로 px/에 복사해 씀(값은 px/ 아래 경로). 복사·갱신: node sync-px.js ../game-assets */
var PX_SRC = {
  // 무리 전투
  knight: 'characters/heroes/knight',
  pk0: 'characters/knight_walk/knight_walk_1', pk1: 'characters/knight_walk/knight_walk_2',
  pk2: 'characters/knight_walk/knight_walk_3', pk3: 'characters/knight_walk/knight_walk_4',
  en_brute: 'characters/monsters_2/orc', en_mage: 'characters/monsters_2/imp',
  en_skel: 'characters/monsters/skeleton', en_slime: 'characters/monsters/slime',
  it_xp: 'icons/magic/mana_crystal',
  // 퍼즐 보석: 빨강·노랑·초록·파랑·보라 (gem0~4 색 순서)
  gem0: 'icons/materials/ruby', gem1: 'icons/magic/star_fragment', gem2: 'icons/basics/emerald',
  gem3: 'icons/materials/sapphire', gem4: 'icons/materials/amethyst',
  // 아이템 (훈련장 전환 때 씀)
  it_coin: 'icons/basics/gold_coins', it_potion: 'icons/basics/health_potion',
  it_pouch: 'icons/tools/coin_pouch', it_chest: 'icons/basics/treasure_chest'
};
// 도트로 볼 수 있는 장면. 나머지 장면은 도트 그림(공격 자세·허수아비·타일)이 생기면 추가
var PX_SCENES = ['horde', 'puzzle'];
// 32색 팔레트(game-assets/palette.hex)
var PX_PAL = ['1a1420', '3b2d3f', '5a5866', '8a8a96', 'c2c3cc', 'f4f1e8', '4a2c22', '7a4a2e', 'a8703f', 'd4a066', '6e1a25', 'b52a32', 'e8524a', 'e8863a', 'f2c14e', 'fff0a0',
  '1f4d2c', '2f8a3a', '6cc04a', 'b8e070', '1e5a55', '3aa59a', '1d2b6e', '2f5fd0', '5fb0f0', 'a8e4f8', '3e2266', '7a3ec0', 'c890f0', 'f0b8a0', 'c26a5a', 'e07a9a'];
if (typeof module !== 'undefined') module.exports = { PX_SRC: PX_SRC, PX_SCENES: PX_SCENES, PX_PAL: PX_PAL };
