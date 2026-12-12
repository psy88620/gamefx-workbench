"""SwordOfTheDead 그림을 작업대 에셋 탭용으로 줄여 담는다.

python tools/sotd.py "C:/UnityProjects/SwordOfTheDead/My project/Assets/_Game/Art"
  → sotd/<id>.webp (한 동작 = 가로 띠 한 장, 프레임은 같은 칸 크기) + sotd.js (목록 SOTD)
- 프레임들의 합친 바운딩 박스로 잘라 칸 크기를 맞추고, 긴 변이 CELL을 넘으면 줄임
- 빼는 것: Backups·Repair·Review, 보스 SpritesHD·SideViewBatch01(같은 동작의 다른 판), _Clean, SourceSheets, Sheets, Placeholders, 목 없는 처형자(보스) 전부
- 한 폴더에 이름 앞부분이 다른 프레임 묶음이 섞여 있으면 따로 나눔
- 정렬 정보(장면에서 발 위치·크기를 맞추는 데 씀): sw,sh 원본 프레임 크기 · ox,oy 자른 시작점(원본 px, 위 왼쪽 기준)
  · k 줄인 배율(띠 px = 원본 px × k) · spriteMode·alignment·pivot([x,y] 0~1, 유니티처럼 아래 왼쪽 기준) · ppu(pixelsPerUnit)
  원본 좌표 (px,py)의 띠 좌표 = ((px-ox)*k, (py-oy)*k). 피벗 원본 좌표 = (pivot[0]*sw, (1-pivot[1])*sh)
- 원본 그림은 사용자 소유(CC0 아님). game-assets 저장소에는 넣지 않음
"""
import json
import re
import sys
from pathlib import Path

from PIL import Image

CELL = 256          # 프레임 칸의 긴 변 최대(px)
CONCEPT_W = 1400    # 설정 시트 가로 최대(px)
SKIP = re.compile(r'(backup|repair|review|SpritesHD|SideViewBatch01|_Clean|SourceSheets|[\\/]Sheets|Placeholders|HeadlessExecutioner)', re.I)   # 처형자 보스는 품질이 낮아 뺌(사용자 결정 12-12)
WHO = {'Kairen': '카이렌', 'HeadlessExecutioner': '목 없는 처형자', 'CursedKnight': '저주받은 기사', 'GraveGhoul': '무덤 구울',
       'SkeletonSwordsman': '해골 검사', 'WraithArcher': '망령 궁수'}
ROLE = {'Characters': '주인공', 'Bosses': '보스', 'Enemies': '적'}
OUT = Path(__file__).resolve().parent.parent
# 유니티 SpriteAlignment(0~8) → 피벗(아래 왼쪽 기준). 9 = Custom(spritePivot 사용)
ALIGN = {0: (.5, .5), 1: (0, 1), 2: (.5, 1), 3: (1, 1), 4: (0, .5), 5: (1, .5), 6: (0, 0), 7: (.5, 0), 8: (1, 0)}


def meta_of(png):
    """.png.meta에서 spriteMode·alignment·pivot·pixelsPerUnit를 읽음(없으면 유니티 기본값)"""
    m = Path(str(png) + '.meta')
    t = m.read_text(encoding='utf-8', errors='replace') if m.exists() else ''
    num = lambda key, d: float(x.group(1)) if (x := re.search(rf'^  {key}: ([-\d.]+)', t, re.M)) else d
    mode, align = int(num('spriteMode', 1)), int(num('alignment', 0))
    pv = re.search(r'^  spritePivot: \{x: ([-\d.]+), y: ([-\d.]+)\}', t, re.M)
    pivot = (float(pv.group(1)), float(pv.group(2))) if align == 9 and pv else ALIGN.get(align, (.5, .5))
    return {'spriteMode': mode, 'alignment': align, 'pivot': [round(pivot[0], 6), round(pivot[1], 6)],
            'ppu': int(p) if (p := num('spritePixelsToUnits', 100)) == int(p) else p}


def bbox_of(ims):
    box = None
    for im in ims:
        b = im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox()
        if b:
            box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
    return box


def strip(files, dest):
    ims = [Image.open(f).convert('RGBA') for f in files]
    box = bbox_of(ims)
    if box is None:
        raise ValueError(f'빈 그림: {files[0]}')
    w, h = box[2] - box[0], box[3] - box[1]
    k = min(1.0, CELL / max(w, h))
    cw, ch = max(1, round(w * k)), max(1, round(h * k))
    sheet = Image.new('RGBA', (cw * len(ims), ch))
    for i, im in enumerate(ims):
        sheet.paste(im.crop(box).resize((cw, ch), Image.LANCZOS), (i * cw, 0))
    sheet.save(dest, 'WEBP', quality=88, method=6)
    return {'w': cw, 'h': ch, 'sw': ims[0].width, 'sh': ims[0].height, 'ox': box[0], 'oy': box[1],
            'k': round(cw / w, 6), **meta_of(files[0])}


def anim_sets(art):
    """(역할, 누구, 종류, 동작 이름, [파일]) — 폴더 안을 이름 앞부분으로 나눔"""
    for d in sorted(p for p in art.rglob('*') if p.is_dir()):
        if SKIP.search(str(d.relative_to(art))):
            continue
        pngs = sorted(d.glob('*.png'))
        parts = d.relative_to(art).parts
        if len(pngs) < 2 or len(parts) < 3 or 'Concept' in parts:
            continue
        role, who, kind = parts[0], parts[1], 'vfx' if 'VFX' in parts else 'sprite'
        name = '/'.join(parts[parts.index('VFX' if kind == 'vfx' else 'Sprites') + 1:])
        groups = {}
        for f in pngs:
            groups.setdefault(re.sub(r'_?\d+(_HD)?$', '', f.stem), []).append(f)
        for prefix, fs in groups.items():
            if len(fs) < 2:
                continue
            label = name if len(groups) == 1 else f'{name} ({prefix.split("_")[0]})'
            yield role, who, kind, label, fs


def main(art):
    art = Path(art)
    dest = OUT / 'sotd'
    dest.mkdir(exist_ok=True)
    items, seen = [], set()
    for role, who, kind, name, fs in anim_sets(art):
        fid = re.sub(r'[^a-z0-9]+', '_', f'{who}_{kind}_{name}'.lower()).strip('_')
        if fid in seen:
            raise ValueError(f'이름 겹침: {fid}')
        seen.add(fid)
        al = strip(fs, dest / f'{fid}.webp')
        items.append({'role': ROLE[role], 'who': who, 'whoKo': WHO.get(who, who), 'kind': kind, 'name': name,
                      'file': f'sotd/{fid}.webp', 'n': len(fs), **al})
    for i, f in enumerate(sorted({p.name: p for p in art.glob('Characters/*/Concept/*/*.png')}.values())):
        im = Image.open(f).convert('RGBA')
        if im.width > CONCEPT_W:
            im = im.resize((CONCEPT_W, round(im.height * CONCEPT_W / im.width)), Image.LANCZOS)
        im.save(dest / f'concept_{i}.webp', 'WEBP', quality=85, method=6)
        items.append({'role': '설정', 'who': f.parts[-4], 'whoKo': WHO.get(f.parts[-4], f.parts[-4]), 'kind': 'concept',
                      'name': f.stem, 'file': f'sotd/concept_{i}.webp', 'n': 1, 'w': im.width, 'h': im.height})
    (OUT / 'sotd.js').write_text('// 자동 생성(tools/sotd.py). SwordOfTheDead 그림 목록 — 사용자 소유, CC0 아님\nconst SOTD = '
                                 + json.dumps(items, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    frames = sum(x['n'] for x in items)
    size = sum(p.stat().st_size for p in dest.glob('*.webp'))
    print(f'동작 {sum(x["kind"] != "concept" for x in items)}개 · 설정 시트 {sum(x["kind"] == "concept" for x in items)}장 · 프레임 {frames}장 · {size / 1e6:.1f}MB → sotd/')


if __name__ == '__main__':
    main(sys.argv[1])
