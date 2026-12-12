"""SotD 띠 그림 → 도트판(카이렌 장면의 '도트' 그림체). 사용자 소유 그림이라 game-assets·CC0 묶음에는 넣지 않음.

python tools/sotd_px.py  (gamefx 폴더에서, sotd.py 다음에)
  sotd/px/<띠 이름>.webp  도트 띠(무손실)
  sotd-px.js              var SOTD_PX = { 'Kairen/Run': {...sotd.js 항목, file, w, h, k}, ... }
도트 1px = 월드 PX_W px이 되게 줄임(장면의 frame()이 k만 바꿔 같은 자리에 그림).
저주받은 기사는 낱장 그림이 발목 아래가 잘려 있어 유니티 원본 전투 시트에서 다시 자름(배경 지우고 망토 가장자리 회색 벗김).
"""
import json
import sys
from collections import Counter
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT.parent / "game-assets/tools"))
from process import apply_palette, load_palette  # noqa: E402

PAL = load_palette(ROOT.parent / "game-assets/palette.hex")
OUT = ROOT / "sotd/px"
PX_W = 2                                   # 도트 1px = 월드 2px
U = 100                                    # scene-kairen.js U(유닛당 px)
VS = {"Kairen": 1, "SkeletonSwordsman": 0.44, "GraveGhoul": 0.44, "WraithArcher": 0.44, "CursedKnight": 1}   # scene-kairen.js VS
OUTLINE = (20, 16, 28, 255)
SHEET = Path("C:/UnityProjects/SwordOfTheDead/My project/Assets/_Game/Art/Enemies/CursedKnight/Sheets/CursedKnight_CombatSpriteSheet_v002.png")
CK_ROWS = [("Idle", 7), ("Walk", 7), ("Attack", 10), ("HeavyAttack", 12), ("Hurt", 4), ("Death", 10)]
CK_COLS, CK_PEEL, CK_BLOB = 12, 6, 8
CK_FEET = 1.0                              # 낱장(발목에서 잘림) 키와 같게: 시트 그림은 망토·불꽃이 더 커서 발 몫을 더하면 일러스트판보다 커 보임


def mode_resize(img, w2, h2):
    """팔레트 색으로 정리된 img를 w2×h2로: 칸마다 가장 많은 불투명 색, 칸 절반 넘게 투명이면 투명."""
    px, (w, h) = img.load(), img.size
    xs = [i * w // w2 for i in range(w2 + 1)]
    ys = [i * h // h2 for i in range(h2 + 1)]
    out = Image.new("RGBA", (w2, h2), (0, 0, 0, 0))
    for ty in range(h2):
        for tx in range(w2):
            c, area = Counter(), 0
            for y in range(ys[ty], max(ys[ty + 1], ys[ty] + 1)):
                for x in range(xs[tx], max(xs[tx + 1], xs[tx] + 1)):
                    area += 1
                    if px[x, y][3]:
                        c[px[x, y]] += 1
            if c and sum(c.values()) * 2 >= area:
                out.putpixel((tx, ty), c.most_common(1)[0][0])
    return out


def outline(img):
    """비어 있는 칸 중 상하좌우에 그림이 닿은 곳을 어두운 색으로."""
    a = np.asarray(img).copy()
    on = a[..., 3] > 0
    near = nd.binary_dilation(on) & ~on
    a[near] = OUTLINE
    return Image.fromarray(a, "RGBA")


def clean(fr):
    """띠에 구워진 프레임 이름표(R01…)·바닥 그림자 지우기: 가장 큰 덩어리 근처만 남기고, 아래 20%의 연회색은 뺌."""
    a = np.asarray(fr).copy()
    on = a[..., 3] > 8
    lab, n = nd.label(on)
    if n > 1:
        sizes = nd.sum(on, lab, range(1, n + 1))
        near = nd.binary_dilation(lab == 1 + int(np.argmax(sizes)), iterations=6)
        on &= np.isin(lab, [i for i in range(1, n + 1) if (near & (lab == i)).any()])
    rgb = a[..., :3].astype(int)
    low = np.zeros_like(on)
    low[int(on.shape[0] * 0.8):] = True
    grey = rgb.max(2) - rgb.min(2) < 25
    flat = (rgb.max(2) - rgb.min(2) <= 2) & (rgb.mean(2) > 95)       # 그림자 가운데: 채도 0인 중간 회색(장화는 채도 4~7)
    on &= ~(low & ((grey & ((rgb.mean(2) > 140) | (a[..., 3] < 250))) | flat))   # 바닥 그림자
    # 그림자를 지우면 끊기는 이름표 글자: 다시 가장 큰 덩어리 근처만 남김
    lab, n = nd.label(on)
    if n > 1:
        sizes = nd.sum(on, lab, range(1, n + 1))
        near = nd.binary_dilation(lab == 1 + int(np.argmax(sizes)), iterations=3)
        on &= np.isin(lab, [i for i in range(1, n + 1) if (near & (lab == i)).any()])
    a[..., 3] = np.where(on, a[..., 3], 0)
    return Image.fromarray(a, "RGBA")


def strip_of(frames, fw, fh):
    sheet = Image.new("RGBA", (fw * len(frames), fh))
    for i, f in enumerate(frames):
        sheet.paste(outline(mode_resize(apply_palette(f, PAL), fw, fh)), (i * fw, 0))
    return sheet


def save(it, sheet, fw, fh, k, extra=None):
    name = Path(it["file"]).stem + ".webp"
    sheet.save(OUT / name, lossless=True)
    return {**it, "file": f"sotd/px/{name}", "n": sheet.width // fw, "w": fw, "h": fh, "k": k, **(extra or {})}


def from_strip(it):
    strip = Image.open(ROOT / it["file"]).convert("RGBA")
    f = U * VS[it["who"]] / it.get("ppu", 128) / it["k"] / PX_W     # 띠 px → 도트 px
    fw, fh = max(1, round(it["w"] * f)), max(1, round(it["h"] * f))
    frames = [clean(strip.crop((i * it["w"], 0, (i + 1) * it["w"], it["h"]))) for i in range(it["n"])]
    return save(it, strip_of(frames, fw, fh), fw, fh, it["k"] * fw / it["w"])


def knight_mask(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    L, sat = a.mean(2), a.max(2) - a.min(2)
    blue = (b > r + 40) & (b >= g) & (sat > 70)
    fg = (L < 105) | (blue & (L < 215)) | ((b > g + 18) & (r > g + 8) & (L < 150))
    fg = nd.binary_fill_holes(nd.binary_closing(nd.binary_opening(fg), iterations=2))
    lab, n = nd.label(fg)
    fg = np.isin(lab, [i + 1 for i, s in enumerate(nd.sum(fg, lab, range(1, n + 1))) if s >= 25])
    blend = (L > 72) & (sat < 30) & ~blue        # 망토 반투명 끝이 시트 회색 바탕과 섞인 색: 바깥부터 벗김
    for _ in range(CK_PEEL):
        fg &= ~(fg & ~nd.binary_erosion(fg) & blend)
    gray = fg & (L > 118) & (sat < 38)           # 구멍 메우기로 안에 갇힌 바탕
    gl, gn = nd.label(gray)
    return fg & ~np.isin(gl, [i + 1 for i, s in enumerate(nd.sum(gray, gl, range(1, gn + 1))) if s >= CK_BLOB])


def knight(by):
    a = np.asarray(Image.open(SHEET).convert("RGB")).astype(int)
    fg = knight_mask(a)
    rowsum, gaps = fg.sum(1), [0]
    for _ in range(len(CK_ROWS) - 1):            # 줄 경계: 전경이 끊긴 가로줄
        y = gaps[-1] + 60
        while rowsum[y] or rowsum[y + 1]:
            y += 1
        gaps.append(y)
    gaps.append(a.shape[0])
    cw = a.shape[1] / CK_COLS
    src = Image.fromarray(np.dstack([a, fg * 255]).astype("uint8"), "RGBA")
    old = by["Idle"]                              # 낱장 Idle 키(원본 px, 발 빼고) → 월드 키
    world_h = (old["h"] / old["k"]) * CK_FEET * U * VS["CursedKnight"] / old.get("ppu", 128)
    yb = np.nonzero(fg[gaps[0]:gaps[1], :int(cw)].any(1))[0]
    f = world_h / PX_W / (yb[-1] - yb[0] + 1)     # 시트 px → 도트 px
    out = {}
    for (name, nf), y0, y1 in zip(CK_ROWS, gaps, gaps[1:]):
        cells = [src.crop((round(i * cw), y0, round((i + 1) * cw), y1)) for i in range(nf)]
        fw, fh = round(cw * f), round((y1 - y0) * f)
        sheet = strip_of(cells, fw, fh)
        al = np.asarray(sheet.crop((0, 0, fw, fh)))[..., 3] > 0   # 첫 프레임 발 = 피벗
        foot_y = np.nonzero(al.any(1))[0][-1] + 1
        cols = np.nonzero(al[max(0, foot_y - fh // 8):foot_y].any(0))[0]
        out[name] = save(by[name], sheet, fw, fh, 1.0, {"sw": fw, "sh": fh, "ox": 0, "oy": 0,
                                                       "ppu": U * VS["CursedKnight"] / PX_W, "pivot": [float(cols.mean()) / fw, 1 - foot_y / fh]})
    return out


def main():
    s = (ROOT / "sotd.js").read_text(encoding="utf-8")
    items = [x for x in json.loads(s[s.index("["):s.rindex("]") + 1]) if x["kind"] == "sprite" and x["who"] in VS]
    OUT.mkdir(parents=True, exist_ok=True)
    res = {}
    for it in items:
        if it["who"] != "CursedKnight":
            res[f"{it['who']}/{it['name']}"] = e = from_strip(it)
            print(it["who"], it["name"], e["w"], "x", e["n"], flush=True)
    for name, e in knight({x["name"]: x for x in items if x["who"] == "CursedKnight"}).items():
        res[f"CursedKnight/{name}"] = e
    js = "/* tools/sotd_px.py가 만듦: SotD 띠의 도트판(사용자 소유 그림, CC0 아님) */\nvar SOTD_PX = " + json.dumps(res, ensure_ascii=False) + ";\n"
    (ROOT / "sotd-px.js").write_text(js, encoding="utf-8")
    print("도트 띠", len(res), "개 → sotd/px, sotd-px.js")


if __name__ == "__main__":
    main()
