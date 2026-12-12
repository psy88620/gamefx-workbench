/* 게임 연출 작업대 · 연출 목록
   r = 레퍼런스(gamefx-mixer)에서 본 기법, n = 추가 추천.
   설명·수치는 직접 다시 씀. 항목: [id, 이름, 영문, 무엇, 조율 힌트] */
var GROUPS = [
  ['strike', '때릴 때', '닿는 순간의 무게감'],
  ['body', '몸놀림', '캐릭터가 살아 있어 보이게'],
  ['ctrl', '조작감', '손이 억울하지 않게'],
  ['skill', '스킬·상태', '발사체·폭발·버프·상태이상'],
  ['loot', '보상·UI', '얻고 쌓이는 쾌감'],
  ['cam', '카메라·화면', '시선과 화면 질감, 장면 전환'],
  ['world', '분위기·소리·물리', '세계가 반응하는 느낌'],
  ['brain', '적 AI·맵', '적의 판단과 맵 생성'],
  ['puzzle', '퍼즐', '보드 퍼즐 손맛'],
];
var FX = [];
function F(g, s, list) { list.forEach(function (a) { FX.push({ id: a[0], g: g, ko: a[1], en: a[2], d: a[3], t: a[4] || '', src: s }); }); }

F('strike', 'r', [
  ['hitstop', '히트스톱', 'hit stop', '닿는 순간 공격자·피격자를 몇 프레임 멈춰 충격을 읽히게 함', '20~300ms, 보통 60~120ms. 큰 피해일수록 길게'],
  ['hitjit', '정지 중 떨림', 'hitstop shake', '히트스톱 동안 맞은 쪽만 좌우로 덜덜 떨림', '맞은 쪽 2~14px, 때린 쪽은 1/3'],
  ['shake', '화면 흔들림', 'trauma screen shake', '충격량을 쌓았다가 제곱 곡선으로 흔들고 서서히 가라앉힘', '1타 +0.1~1.0, 초당 1.5 감소, 최대 30px·1.5°'],
  ['kick', '카메라 킥', 'directional camera kick', '공격 방향으로 화면을 한 번 툭 밀었다 0.1초 안에 복귀', '4~40px. 흔들림과 따로 더함'],
  ['knock', '넉백', 'knockback', '맞은 쪽이 공격 방향으로 확 밀렸다 마찰로 멈춤', '10~120px, 0.06초 안에 최고 속도'],
  ['recoil', '반동', 'recoil', '때린 쪽도 반대로 조금 밀려 힘이 오간 느낌', '4~40px, 0.15초'],
  ['flash', '피격 플래시', 'hit flash', '맞은 몸 전체를 잠깐 흰색으로 덮음', '30~200ms, 보통 80ms'],
  ['spark', '히트 스파크', 'hit sparks', '닿은 점에서 빛 조각이 공격 방향으로 튐', '4~40개, 0.2~0.3초 수명'],
  ['wobble', '피격 출렁임', 'hit wobble', '맞은 몸이 젤리처럼 늘었다 줄며 기우뚱', '±10~60%, 0.5초 감쇠'],
  ['dmgnum', '데미지 숫자', 'damage numbers', '피해량이 튀어나왔다 떠오르며 사라짐, 치명타는 크게', '0.9초, 등장 0.18초 ease-out-back'],
  ['trail', '잔상', 'afterimage trail', '빠르게 움직인 자리에 반투명 그림자가 남음', '2~12장'],
  ['wave', '충격파 링', 'shockwave ring', '닿은 점에서 원이 퍼지며 옅어짐', '반지름 60~300px'],
  ['slowmo', '슬로모션', 'slow motion', '결정적인 한 방에서 잠깐 느려졌다 복귀', '배속 0.2~0.5, 0.2~0.6초'],
  ['zoom', '줌 펀치', 'zoom punch', '강타 순간 화면을 살짝 확대했다 되돌림', '102~115%'],
  ['scrflash', '화면 번쩍임', 'impact frame', '화면 전체를 한 프레임 하얗게 또는 색 반전', '1~3프레임, 결정타에만'],
  ['chroma', '색수차', 'chromatic aberration pulse', '충격 순간 빨강·파랑 채널이 어긋나 번짐', '2~8px, 0.15초'],
  ['speedline', '집중선', 'impact speed lines', '맞은 점을 향해 굵은 선이 모임', '0.1~0.2초'],
  ['hurtvig', '피격 붉은 테두리', 'damage vignette', '내가 맞으면 화면 가장자리가 붉어짐', '남은 체력이 적을수록 진하게'],
  ['iframe', '무적 깜빡임', 'i-frame blink', '맞은 뒤 잠깐 깜빡이며 다시 안 맞는 시간', '0.5~1.5초, 0.08초 간격'],
  ['shatter', '격파 파편', 'shatter on death', '쓰러진 대상이 조각나 튀었다 떨어짐', '6~20조각'],
]);
F('strike', 'n', [
  ['crit', '치명타 전용 연출', 'critical hit punctuation', '치명타만 숫자 노란색·1.5배, 히트스톱 2배, 짧은 색 반전으로 일반타와 확실히 구분', '확률 10~30%. 일반타 연출의 1.5~2배'],
  ['dmgmerge', '연타 숫자 합산', 'damage number stacking', '짧은 간격의 연타 피해를 숫자 하나로 합쳐 키움. 적이 많은 게임에서 화면이 숫자로 덮이지 않음', '합산 창 0.3~0.6초'],
  ['radial', '방사 블러', 'radial blur burst', '강타 지점을 중심으로 화면이 바깥으로 번지는 한 박자', '0.1~0.15초, 2~3겹'],
  ['killcam', '마무리 일격', 'finishing blow cam', '마지막 한 방에서 슬로·확대·정적으로 처치를 기념', '배속 0.2, 0.5초, 확대 110~125%'],
  ['groggy', '그로기 게이지', 'stagger / poise meter', '체력과 별개로 버티는 힘 게이지. 다 깎이면 크게 휘청이고 추가 피해', '연타로 쌓이고 1~2초 쉬면 회복'],
  ['parry', '패리 성공', 'parry flash + freeze', '막는 타이밍이 맞으면 섬광·긴 정지·금속음으로 보상', '정지 150~250ms, 판정 창 0.1~0.2초'],
  ['wallsplat', '벽꽝 바운스', 'wall splat', '넉백된 적이 벽에 부딪혀 납작해졌다 튕겨 나옴', '추가 정지 60ms + 먼지'],
  ['juggle', '띄우기', 'launch & juggle', '올려 치면 공중에 떠서 추가타 동안 낙하가 느려짐', '공중 중력 0.4~0.6배'],
  ['hitdir', '피격 방향 표시', 'damage direction indicator', '화면 밖에서 맞으면 그 방향 가장자리에 붉은 호', '0.6~1초'],
  ['hitmark', '히트마커', 'hit marker', '원거리 명중 때 조준점에 짧은 X와 틱 소리, 처치는 다른 색', '0.15초, 처치는 빨강'],
]);

F('body', 'r', [
  ['anti', '예비 동작', 'anticipation', '휘두르거나 뛰기 전에 반대로 젖혀 힘을 모음', '본동작의 20~40% 시간'],
  ['squash', '스쿼시·스트레치', 'squash & stretch', '뛸 땐 길쭉, 내릴 땐 납작했다 복귀, 부피는 유지', '점프 0.6×1.4, 착지 최대 1.6×0.4'],
  ['follow', '팔로우 스루', 'follow-through', '동작이 끝난 뒤에도 한 박자 더 넘어갔다 돌아옴', '오버슈트 10~25%'],
  ['second', '2차 동작', 'secondary action', '망토·목도리가 몸을 늦게 따라 출렁임', '스프링 강성·감쇠로 조절'],
  ['smear', '스미어 프레임', 'smear frame', '빠른 베기를 늘어진 덩어리 모양으로 한두 프레임 그림', '1~2프레임'],
  ['ease', '이징', 'easing', '시작은 천천히, 끝은 부드럽게 멈춤', 'ease-in-out, 공격은 ease-out'],
  ['arc', '곡선 운동', 'arcs', '점프·칼끝 궤적을 직선 대신 호로', ''],
  ['hold', '자세 홀드', 'pose hold', '베기 끝 자세를 잠깐 멈춰 동작이 읽히게', '60~150ms'],
  ['exag', '과장', 'exaggeration', '동작 폭을 현실보다 크게', '120~150%'],
  ['breath', '숨쉬기 대기', 'idle breathing', '가만히 있어도 몸이 살짝 부풀었다 줄어듦', '2~3초 주기, 2~4%'],
  ['lean', '기울기', 'lean into motion', '달릴 땐 앞으로, 멈추면 뒤로 젖혀짐', '최대 8~15°'],
  ['skid', '브레이크 스키드', 'skid', '급정지 때 발을 끌며 미끄러지고 먼지', ''],
  ['landlag', '착지 경직', 'landing lag', '높은 곳에서 내리면 잠깐 무릎을 굽혀 버팀', '낙하 높이에 비례 0.05~0.2초'],
  ['eyes', '눈·표정', 'personality eyes', '대상을 쳐다보고 맞으면 찡그림', ''],
  ['ikleg', 'IK 다리', 'procedural IK legs', '발이 지형을 짚으며 걷는 절차적 걸음', '발 이동 임계 거리로 보폭 조절'],
  ['tail', '꼬리 체인', 'follow chain', '머리를 따라 몸통·꼬리 마디가 거리 제약으로 따라옴', ''],
  ['lookat', '시선 추적', 'look-at', '머리와 눈동자가 관심 대상으로 돌아감', '회전 속도 제한'],
  ['creature_breath', '생물 숨쉬기', 'creature breathing', '몸통 크기를 느리게 반복 변화', ''],
  ['creature_bob', '걸음 반동', 'step bob', '발 디딜 때마다 몸이 살짝 내려앉음', ''],
  ['creature_blink', '눈 깜빡임', 'random blink', '불규칙한 간격으로 눈을 감았다 뜸', '2~6초 무작위'],
]);
F('body', 'n', [
  ['turnflip', '방향 전환 스쿼시', 'turn squash', '좌우 전환 때 바로 뒤집지 말고 가로로 납작해졌다 펴지며 돌기', '0.06~0.1초'],
  ['dodge', '구르기 잔상', 'dodge roll + i-frames', '회피 중 무적과 잔상 3~4장, 끝에 먼지', '무적 0.2~0.4초'],
  ['stepsync', '발소리 동기', 'footstep sync', '발이 땅에 닿는 프레임에 발소리·먼지를 정확히 맞춤', '바닥 재질별 소리'],
]);

F('ctrl', 'r', [
  ['coyote', '코요테 타임', 'coyote time', '발판 끝을 지나도 잠깐은 점프가 됨', '0.08~0.15초'],
  ['buffer', '점프 선입력', 'jump buffer', '착지 직전에 누른 점프도 착지하자마자 나감', '0.1~0.15초'],
  ['varjump', '가변 점프', 'variable jump height', '짧게 누르면 낮게, 길게 누르면 높게', '떼면 상승 속도 ×0.5'],
  ['apex', '정점 체공', 'apex hang', '꼭대기 근처에서 중력을 줄여 잠깐 떠 있음', '중력 ×0.5'],
  ['fallmul', '낙하 가속', 'fall multiplier', '내려올 때 중력을 키워 묵직하게', '×1.5~2.5'],
  ['fastfall', '빠른 낙하', 'fast fall', '공중에서 아래를 누르면 빨리 떨어짐', ''],
  ['play_maxfall', '최대 낙하 속도', 'terminal velocity', '오래 떨어져도 속도 상한을 넘지 않음', ''],
  ['corner', '코너 보정', 'corner correction', '모서리에 머리가 걸리면 옆으로 살짝 밀어 통과', '4~6px'],
  ['ledge', '턱 오르기 보정', 'ledge assist', '조금 모자란 턱은 밀어 올려 줌', ''],
  ['walljump', '벽점프 여유', 'wall-jump leniency', '벽에서 조금 떨어져도 벽점프 인정', '2~4px, 0.1초'],
  ['accel', '가속·감속', 'acceleration', '출발은 붙고 멈출 땐 살짝 미끄러짐', '최고속 도달 0.1~0.2초'],
]);
F('ctrl', 'n', [
  ['cancel', '공격 선입력·캔슬 창', 'input queue & cancel window', '공격 후반에 누른 다음 공격을 저장했다 이어 줌. 회피로 끊을 수 있는 구간도 지정', '후반 30~40% 구간'],
  ['aimassist', '조준 보정', 'aim assist / magnetism', '근접 공격·사격 방향을 가까운 적 쪽으로 살짝 끌어 줌', '각도 10~20°'],
  ['stickcurve', '스틱 응답 곡선', 'deadzone & response curve', '패드 데드존과 곡선으로 미세 조작과 빠른 회전을 함께', '데드존 0.15~0.2, 지수 1.5~2'],
]);

F('skill', 'r', [
  ['sk_charge', '기 모으기', 'charge-up', '빛 입자가 총구로 모이며 커짐', '단계별 색 변화'],
  ['sk_muzzle', '총구 섬광', 'muzzle flash', '쏘는 순간 1~2프레임 불꽃', ''],
  ['sk_trail', '발사체 꼬리', 'projectile trail', '날아가는 탄 뒤로 점점 가늘어지는 리본', ''],
  ['sk_homing', '유도탄', 'homing projectile', '회전 속도 한계 안에서 표적을 쫓아 휘어짐', '초당 180~360°'],
  ['sk_boom', '겹친 폭발', 'layered explosion', '섬광·충격 링·파편·연기를 시차를 두고 겹침', ''],
  ['sk_laser', '예고선 레이저', 'telegraphed laser', '가는 예고선 뒤 굵은 빔과 잔광', '예고 0.4~0.8초'],
  ['sk_pattern', '탄막 패턴', 'bullet patterns', '부채꼴·나선으로 탄을 흩뿌림', ''],
  ['sk_casing', '탄피', 'shell casings', '쏠 때마다 탄피가 튀어 바닥에 남음', ''],
  ['sk_chain', '연쇄 번개', 'chain lightning', '맞은 적에서 가까운 적으로 번개가 옮겨 감', '3~5회'],
  ['sk_pierce', '관통·튕김', 'pierce & ricochet', '맞아도 사라지지 않고 뚫거나 튕김', ''],
  ['sk_split', '분열탄', 'split shot', '맞은 탄이 작은 탄 여러 개로 갈라짐', ''],
  ['sk_scorch', '그을음 자국', 'scorch decal', '폭발 자리에 자국이 남았다 식으며 옅어짐', ''],
  ['st_poison', '독', 'poison DoT', '몸이 초록으로 물들고 거품', ''],
  ['st_burn', '화상', 'burn DoT', '불꽃이 피어오르고 붉게 깜빡임', ''],
  ['st_freeze', '빙결', 'freeze', '얼어 멈췄다 풀릴 때 깨짐', ''],
  ['st_shock', '감전', 'shock', '지지직 떨리고 작은 번개', ''],
  ['st_slow', '둔화', 'slow', '끈적한 방울이 붙고 느려짐', ''],
  ['st_stun', '기절', 'stun stars', '머리 위 별이 돌고 비틀거림', ''],
  ['st_heal', '회복', 'heal over time', '십자 반짝이가 위로 올라감', ''],
  ['st_shield', '보호막', 'shield bubble', '맞으면 금이 가다 깨지는 막', ''],
  ['st_aura', '버프 오라', 'buff aura', '발밑 고리와 솟는 화살표', ''],
  ['st_icons', '상태 아이콘', 'status icons + timer', '머리 위 아이콘과 남은 시간 링', ''],
  ['st_dotnum', '지속 피해 숫자', 'DoT numbers', '지속 피해 숫자를 속성 색으로 작게', ''],
]);
F('skill', 'n', [
  ['elemreact', '원소 반응', 'elemental reaction', '두 상태가 겹치면 새 효과(화상+빙결=증기 폭발)와 전용 글자', ''],
  ['graze', '스침 보상', 'graze', '탄이 몸을 아슬하게 스치면 불꽃과 게이지 보상', '판정보다 4~8px 큰 원'],
  ['stackpip', '표식 누적', 'stack pips', '같은 효과가 쌓일 때마다 점이 하나씩 차고 다 차면 폭발', '3~5칸'],
  ['cleanse', '정화', 'cleanse burst', '상태이상이 풀릴 때 몸에서 색이 빠져나가는 짧은 폭발', ''],
]);

F('loot', 'r', [
  ['coinburst', '코인 분수', 'coin burst', '처치하면 코인이 사방으로 튀어 통통 튐', '3~20개'],
  ['magnet', '자석 흡수', 'pickup magnet', '반경 안 아이템이 점점 빨라지며 빨려 옴', '반경 100~600px'],
  ['flyhud', 'HUD로 날아가기', 'fly to HUD', '주운 것이 화면 구석 카운터로 날아가 꽂힘', '0.3~1초'],
  ['beam', '빛기둥', 'loot beam', '좋은 드롭 위로 등급 색 빛기둥', ''],
  ['levelup', '레벨업', 'level-up burst', '빛 고리와 큰 글자가 튀어나옴', ''],
  ['rarity', '등급 색', 'rarity colors', '등급마다 테두리·이름 색을 다르게', '회·초·파·보·주'],
  ['shine', '반짝임 스윕', 'shine sweep', '아이템 위로 빛줄기가 지나감', ''],
  ['hpbar', '딜레이 체력바', 'delayed health bar', '깎인 만큼 밝은 잔상 바가 늦게 줄어듦', '200~1500ms'],
  ['combo', '콤보 카운터', 'combo counter', '연타 수가 커지며 흔들리고 끊기면 사라짐', '끊김 1~2초'],
  ['btnpress', '버튼 눌림', 'button press', '누르면 눌렸다 튕기듯 복귀', ''],
  ['cooldown', '쿨타임 게이지', 'cooldown radial', '시계 방향으로 차오르고 다 차면 튐', ''],
  ['countup', '숫자 카운트업', 'count-up', '점수가 촤라락 오르다 크게 튐', ''],
  ['popup', '팝업 바운스', 'popup bounce', '창이 조금 크게 나왔다 제자리', ''],
  ['stagger', '순차 등장', 'staggered entry', '보상 칸이 하나씩 차례로 들어옴', '칸당 40~80ms'],
  ['toast', '획득 알림', 'pickup toast', '알림이 옆에서 들어와 쌓였다 사라짐', ''],
]);
F('loot', 'n', [
  ['chest', '상자 열기 기대감', 'chest open anticipation', '흔들림→틈새로 빛→팡 열림 3단계로 뜸 들이기, 등급이 높을수록 길게', '1~2.5초'],
  ['xpbar', '경험치 넘침', 'XP bar overflow', '레벨업 시 바가 끝까지 찼다 비고 남은 만큼 다시 차오름', ''],
  ['offscreen', '화면 밖 표시', 'off-screen indicator', '화면 밖 적·아이템을 가장자리 화살표로 가리킴', '거리 따라 크기'],
  ['lowhp', '저체력 경고', 'low HP state', '심장 박동음·채도 감소·가장자리 박동으로 위기 알림', '체력 25% 이하'],
]);

F('cam', 'r', [
  ['camfollow', '부드러운 추적', 'smooth follow', '카메라가 살짝 늦게 따라옴', 'lerp 0.08~0.15'],
  ['deadzone', '데드존', 'dead zone', '가운데 상자 안에서는 카메라 고정', ''],
  ['lookahead', '룩어헤드', 'look-ahead', '진행 방향 앞을 더 보여 줌', '화면 폭의 10~20%'],
  ['platsnap', '착지 기준 세로 고정', 'platform snap', '점프 중엔 세로로 안 따라감', ''],
  ['camzoom', '속도 줌', 'dynamic zoom', '빨리 달리면 멀어지고 멈추면 당겨짐', ''],
  ['attract', '관심 지점 끌림', 'camera attractor', '보물·보스 근처에서 그쪽으로 끌림', ''],
  ['roll', '회전 흔들림', 'rotational shake', '착지·강타 때 살짝 기울었다 복귀', '1~3°'],
  ['parallax', '패럴랙스', 'parallax', '먼 배경은 느리게, 앞은 빠르게', ''],
  ['bloom', '블룸', 'bloom', '밝은 빛이 번지며 빛남', ''],
  ['vignette', '비네트', 'vignette', '가장자리를 어둡게 해 시선을 모음', ''],
  ['grade', '컬러 그레이딩', 'color grading', '전체 색감을 차갑게·따뜻하게', ''],
  ['grain', '필름 그레인', 'film grain', '자글자글한 노이즈', ''],
  ['outline', '외곽선', 'sprite outline', '캐릭터 둘레에 진한 테두리', '1~2px'],
  ['pixel', '픽셀화', 'pixelate', '낮은 해상도로 그려 키움', ''],
  ['crt', 'CRT 스캔라인', 'CRT scanlines', '가로줄과 둥근 모서리', ''],
  ['dither', '팔레트·디더링', 'palette dithering', '적은 색과 점무늬 명암', ''],
  ['fade', '페이드', 'fade', '검게 어두워졌다 밝아짐', '0.3~0.6초'],
  ['iris', '아이리스', 'iris in/out', '캐릭터 중심 원이 오므라들며 암전', ''],
  ['wipe', '와이프', 'wipe', '검은 면이 한쪽으로 쓸고 지나감', ''],
  ['dissolve', '디졸브', 'dither dissolve', '점점이 흩어지며 장면이 바뀜', ''],
  ['letterbox', '레터박스', 'letterbox', '연출 때 위아래 검은 띠', ''],
  ['bossintro', '보스 등장', 'boss intro card', '멈춘 화면에 이름 카드가 미끄러져 들어옴', ''],
  ['typewriter', '타이핑 대사', 'typewriter text', '한 글자씩 찍히고 강조 글자가 떨림', '초당 20~40자'],
]);
F('cam', 'n', [
  ['distort', '충격 굴절', 'shockwave distortion', '폭발 지점에서 화면 자체가 링 모양으로 일그러져 퍼짐(링 그림이 아니라 굴절)', '0.3초, 세기 0.02~0.05'],
  ['speedblur', '속도 블러', 'motion blur on dash', '대시·돌진 중 진행 방향으로 화면이나 캐릭터를 번지게', ''],
  ['focus', '초점 이동', 'depth of field pull', '대화·보스 등장 때 배경을 흐리고 대상에 초점', ''],
]);

F('world', 'r', [
  ['ambient', '떠다니는 입자', 'ambient particles', '불티·먼지가 배경에 천천히 떠다님', ''],
  ['landdust', '점프·착지 먼지', 'jump & land dust', '발밑에서 먼지가 퍼짐', ''],
  ['rundust', '달리기 먼지', 'run dust', '발마다 작은 먼지', ''],
  ['decal', '자국', 'decals', '발자국·벤 자국이 바닥에 남았다 바램', ''],
  ['perm', '남는 잔해', 'permanence', '부서진 조각이 사라지지 않고 쌓임', ''],
  ['smoke', '연기', 'smoke puffs', '큰 충격 뒤 연기가 피어올라 흩어짐', ''],
  ['daynight', '낮밤', 'day/night', '시간 따라 하늘·조명 색이 바뀜', ''],
  ['light2d', '2D 조명·그림자', '2D lights', '광원 주변만 밝고 뒤로 그림자', ''],
  ['flicker', '깜빡이는 불빛', 'flicker', '횃불 밝기가 살랑 흔들림', ''],
  ['fog', '안개', 'layered fog', '바닥 안개가 천천히 흐름', ''],
  ['rain', '비', 'rain', '빗줄기와 바닥 물보라', ''],
  ['snow', '눈', 'snow', '눈송이가 좌우로 흔들리며 내림', ''],
  ['wind', '바람 흔들림', 'wind sway', '풀이 흔들리고 지나가면 눌림', ''],
  ['lightning', '번개', 'lightning', '번쩍 뒤 실루엣이 남고 어두워짐', ''],
  ['sfxhit', '타격음', 'hit sound', '닿는 순간 짧고 단단한 소리', ''],
  ['sfxbass', '저음 보강', 'bass thump', '배에 울리는 저음 한 겹', '40~80Hz'],
  ['sfxlayer', '소리 겹치기', 'layered sfx', '휘두름·접촉·울림을 겹쳐 두껍게', ''],
  ['sfxpitch', '피치 랜덤', 'pitch variation', '같은 소리도 매번 조금씩 다르게', '±5~10%'],
  ['haptic', '진동', 'haptics', '맞을 때 기기를 짧게 떨게', '20~60ms'],
  ['bounce', '중력·반발', 'bounce', '부딪힐 때마다 점점 낮게 튐', ''],
  ['friction', '마찰', 'friction', '미끄러지다 서서히 멈춤', ''],
  ['rope', '로프·사슬', 'Verlet rope', '처지고 출렁이는 줄', ''],
  ['cloth', '천·머리카락', 'Verlet cloth', '깃발·목도리가 펄럭임', ''],
  ['ragdoll', '래그돌', 'ragdoll', '관절마다 꺾이며 쓰러짐', ''],
  ['water', '물 출렁임', 'water springs', '수면이 스프링처럼 출렁이며 파도가 퍼짐', ''],
  ['phys_buoy', '부력', 'buoyancy', '물체가 둥실 떠오름', ''],
  ['phys_jelly', '젤리', 'soft body', '부딪히면 찌그러졌다 돌아옴', ''],
  ['phys_blast', '폭발 충격', 'radial impulse', '폭발 중심에서 주변 물체를 밀어냄', '거리 따라 감쇠'],
  ['trajpreview', '포물선 미리보기', 'trajectory preview', '던지기 전 날아갈 길을 점선으로', ''],
]);
F('world', 'n', [
  ['duck', '사운드 덕킹', 'audio ducking', '강타·폭발 순간 배경음을 잠깐 낮춰 타격음이 뚫고 나오게', '-6~-12dB, 0.3초'],
  ['dynmusic', '전투 강도 음악', 'adaptive music layers', '적 수·위기도에 따라 드럼·베이스 층을 더하고 뺌', ''],
  ['bgm', '배경음악 루프', 'music loops + crossfade', '장면마다 마을·던전 곡을 이어 틀고, 보스가 나오면 보스 곡으로 겹쳐 넘김', '8초 루프, 0.8초 크로스페이드'],
  ['combopitch', '콤보 피치 상승', 'combo pitch ramp', '연타할수록 타격음·획득음 음높이를 조금씩 올림', '타당 +1반음, 최대 +12'],
  ['reverb', '공간 잔향', 'reverb zones', '복도·동굴·교실마다 다른 울림', ''],
]);

F('brain', 'r', [
  ['patrol', '순찰', 'patrol', '정해진 길을 돌며 모퉁이에서 두리번', ''],
  ['vision', '시야각', 'vision cone + LOS', '부채꼴 시야, 벽 뒤는 못 봄', '60~120°'],
  ['top_hear', '청각 감지', 'hearing', '벽 너머 소리를 듣고 확인하러 옴', ''],
  ['alert', '경계 표시', 'alert ! / ?', '발견하면 !, 놓치면 ?', ''],
  ['chase', '추적·도주', 'seek & flee', '발견하면 쫓고 불리하면 도망', ''],
  ['top_lastseen', '마지막 위치 수색', 'last known position', '놓친 자리까지 가서 두리번', ''],
  ['fsm', '상태 머신', 'FSM', '순찰·의심·추적·공격·복귀 상태 전환', ''],
  ['telegraph', '공격 예고', 'attack telegraph', '치기 전 바닥에 위험 범위 표시', '0.4~1초'],
  ['astar', 'A* 길찾기', 'A*', '벽을 돌아가는 최단 경로', ''],
  ['flowfield', '플로우 필드', 'flow field', '칸마다 방향, 떼가 따라 흐름', '적 다수에 유리'],
  ['boids', '군집', 'boids', '겹치지 않고 떼 지어 움직임', ''],
  ['top_flank', '포위', 'flanking slots', '여럿이 자리를 나눠 에워쌈', ''],
  ['top_avoid', '장애물 회피', 'feeler avoidance', '앞쪽 더듬이로 장애물을 비켜 감', ''],
  ['seed', '시드 고정', 'fixed seed', '같은 숫자면 같은 맵', ''],
  ['noise', '노이즈 지형', 'Perlin heightmap', '높낮이로 물·땅·산을 나눔', ''],
  ['map_biome', '바이옴 색칠', 'biomes', '높이·습도로 지형 색 결정', ''],
  ['cave', '동굴 생성', 'cellular automata', '무작위 점을 다듬어 동굴로', '4~5회 반복'],
  ['walk', '랜덤 워크', 'drunkard walk', '비틀비틀 걸으며 길을 팜', ''],
  ['bsp', 'BSP 던전', 'BSP rooms', '공간을 반씩 쪼개 방과 복도', ''],
  ['wfc', 'WFC', 'wave function collapse', '타일 규칙을 지키며 한 칸씩 확정', ''],
  ['poisson', '포아송 배치', 'Poisson disk', '물체를 겹치지 않게 고르게', ''],
  ['map_flood', '고립 구역 제거', 'flood fill', '못 가는 구멍을 벽으로 메움', ''],
  ['map_connect', '복도로 잇기', 'connect regions', '끊긴 구역을 복도로 이음', ''],
  ['autotile', '오토타일', 'autotiling bitmask', '경계에 맞는 모서리 타일 자동 선택', ''],
  ['map_exit', '입구·출구 배치', 'BFS start/exit', '가장 먼 두 지점에 입구·출구', ''],
]);
F('brain', 'n', [
  ['director', 'AI 디렉터', 'pacing director', '긴장도를 재서 몰아칠 때와 쉬게 할 때를 정하고 스폰을 조절', '고조→정점→휴식 반복'],
  ['spawnwarn', '스폰 예고', 'spawn telegraph', '적이 나오기 0.5~1초 전 바닥 표시로 억울한 피격 방지', ''],
  ['spatialhash', '공간 해시', 'spatial hash grid', '적 수백 마리의 충돌·밀어내기를 칸 단위로 묶어 빠르게', '칸 = 적 지름의 2배'],
  ['prefabroom', '손으로 만든 방 조합', 'handmade room stitching', '직접 만든 방 조각을 규칙대로 이어 붙여 무작위와 디자인을 함께', ''],
]);

F('puzzle', 'r', [
  ['pz_swap', '스왑 트윈', 'swap tween', '두 칸이 미끄러지듯 자리를 바꿈', '0.15초'],
  ['pz_bad', '틀린 스왑 되돌리기', 'invalid swap bounce', '안 맞으면 되돌아오며 도리도리', ''],
  ['pz_flash', '매치 반짝임', 'match flash', '맞춘 칸이 하얗게 번쩍', ''],
  ['pz_pop', '팝', 'pop scale-out', '부풀었다 쪼그라들며 사라짐', ''],
  ['pz_burst', '조각 파티클', 'burst', '같은 색 조각이 튐', ''],
  ['pz_fall', '낙하 바운스', 'fall bounce', '떨어져 바닥에서 통 튐', ''],
  ['pz_stagger', '열별 시차', 'staggered fall', '열마다 조금씩 늦게 떨어짐', ''],
  ['pz_combo', '연쇄 글자', 'cascade combo', '연쇄마다 글자가 커지고 배수', ''],
  ['pz_score', '점수 날아가기', 'score fly', '+점수가 점수판으로 날아감', ''],
  ['pz_hint', '힌트 흔들기', 'idle hint', '가만히 있으면 둘 곳이 꿈틀', '3~5초'],
  ['pz_bomb', '줄 폭탄', 'line bomb', '4개 맞추면 한 줄을 지우는 블록', ''],
  ['pz_shake', '보드 흔들림', 'board shake', '큰 연쇄 때 판이 덜컹', ''],
]);
F('puzzle', 'n', [
  ['rewind', '되감기', 'undo rewind', '실수를 되돌릴 때 칸들이 거꾸로 날아 제자리', ''],
  ['lastmove', '마지막 수 경고', 'last move warning', '남은 수가 적으면 숫자가 뛰고 판 테두리가 붉게', ''],
]);

/* 무대에서 실제로 보이는 연출: [최소, 최대, 기본, 단위, 간격]. 단위 'on'은 켜기/끄기만 */
var LIVE = {
  hitstop: [20, 300, 90, 'ms', 10], hitjit: [2, 14, 6, 'px', 1], shake: [10, 100, 45, '', 5],
  kick: [4, 40, 16, 'px', 1], knock: [10, 120, 46, 'px', 2], recoil: [4, 40, 12, 'px', 1],
  flash: [30, 200, 80, 'ms', 10], spark: [4, 40, 16, '개', 1], wave: [60, 300, 150, 'px', 10],
  dmgnum: [60, 160, 100, '%', 5], trail: [2, 12, 6, '장', 1], slowmo: [20, 60, 35, '%', 5],
  zoom: [102, 115, 106, '%', 1], scrflash: [0, 0, 0, 'on', 1],
  anti: [50, 200, 100, '%', 10], squash: [50, 200, 100, '%', 10], follow: [50, 200, 100, '%', 10], smear: [0, 0, 0, 'on', 1],
  hpbar: [200, 1500, 600, 'ms', 50], combo: [0, 0, 0, 'on', 1],
  coinburst: [3, 20, 8, '개', 1], magnet: [100, 600, 320, 'px', 20], flyhud: [300, 1000, 550, 'ms', 50],
  sfxhit: [10, 100, 70, '%', 5], sfxbass: [10, 100, 60, '%', 5],
  crit: [0, 50, 25, '%', 5], dmgmerge: [0, 0, 0, 'on', 1], radial: [0, 0, 0, 'on', 1],
  killcam: [0, 0, 0, 'on', 1], groggy: [0, 0, 0, 'on', 1], combopitch: [0, 0, 0, 'on', 1], duck: [0, 0, 0, 'on', 1],
  parry: [0, 0, 0, 'on', 1], wallsplat: [0, 0, 0, 'on', 1], juggle: [0, 0, 0, 'on', 1], hitmark: [0, 0, 0, 'on', 1], stackpip: [0, 0, 0, 'on', 1], elemreact: [0, 0, 0, 'on', 1],
  cleanse: [0, 0, 0, 'on', 1], chest: [0, 0, 0, 'on', 1], focus: [0, 0, 0, 'on', 1], distort: [0, 0, 0, 'on', 1], dynmusic: [0, 0, 0, 'on', 1], reverb: [0, 0, 0, 'on', 1],
  cancel: [0, 0, 0, 'on', 1], turnflip: [0, 0, 0, 'on', 1], stepsync: [0, 0, 0, 'on', 1], hitdir: [0, 0, 0, 'on', 1], offscreen: [0, 0, 0, 'on', 1], lowhp: [0, 0, 0, 'on', 1],
  dodge: [0, 0, 0, 'on', 1], graze: [0, 0, 0, 'on', 1], aimassist: [0, 0, 0, 'on', 1], director: [0, 0, 0, 'on', 1], spawnwarn: [0, 0, 0, 'on', 1], spatialhash: [0, 0, 0, 'on', 1],
  bgm: [10, 100, 60, '%', 5], telegraph: [0, 0, 0, 'on', 1], rain: [0, 0, 0, 'on', 1], snow: [0, 0, 0, 'on', 1], fog: [0, 0, 0, 'on', 1],
  parallax: [0, 0, 0, 'on', 1], coyote: [0, 0, 0, 'on', 1], buffer: [0, 0, 0, 'on', 1], varjump: [0, 0, 0, 'on', 1], landdust: [0, 0, 0, 'on', 1],
  xpbar: [0, 0, 0, 'on', 1], speedblur: [0, 0, 0, 'on', 1], stickcurve: [0, 0, 0, 'on', 1], rewind: [0, 0, 0, 'on', 1], lastmove: [0, 0, 0, 'on', 1], prefabroom: [0, 0, 0, 'on', 1],
};

/* 무대 장면. 목록에 없는 연출은 훈련장(arena)에서 보임 */
var SCENES = [['arena', '훈련장'], ['horde', '무리 전투'], ['puzzle', '퍼즐'], ['rooms', '방 생성'], ['village', '마을'], ['runner', '달리기']];
var SCENE_OF = {
  hitdir: 'horde', offscreen: 'horde', lowhp: 'horde', dodge: 'horde', graze: 'horde', aimassist: 'horde', director: 'horde',
  spawnwarn: 'horde', spatialhash: 'horde', xpbar: 'horde', speedblur: 'horde', stickcurve: 'horde',
  rewind: 'puzzle', lastmove: 'puzzle', prefabroom: 'rooms', telegraph: 'horde',
  rain: 'village', snow: 'village', fog: 'village',
  parallax: 'runner', coyote: 'runner', buffer: 'runner', varjump: 'runner', landdust: 'runner',
};

if (typeof module !== 'undefined') module.exports = { GROUPS: GROUPS, FX: FX, LIVE: LIVE, SCENES: SCENES, SCENE_OF: SCENE_OF };
