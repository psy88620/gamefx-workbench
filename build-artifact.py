"""Claude 아티팩트로 올릴 묶음 만들기: python build-artifact.py <출력 폴더>

아티팩트는 파일 512개까지라 도트 그림(px/ 655장)을 팩마다 아틀라스 PNG 한 장(pxa/<팩>.png)으로 묶는다.
index.html에서 px.js 뒤의 스크립트들은 로더(px-atlas.js)가 아틀라스를 잘라 PX_DATA(그림 주소)를 채운 다음
차례로 불러온다. GitHub Pages판은 지금처럼 px/ 파일을 그대로 쓴다.
"""
import json
import math
import re
import shutil
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent


def main() -> int:
    if len(sys.argv) < 2:
        print("사용: python build-artifact.py <출력 폴더>")
        return 1
    out = Path(sys.argv[1])
    shutil.rmtree(out, ignore_errors=True)
    out.mkdir(parents=True)

    def copy(rel: str) -> None:
        d = out / rel
        d.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / rel, d)

    for f in (ROOT / "art").iterdir():
        copy(f"art/{f.name}")
    for f in (ROOT / "fxlib").iterdir():
        if f.name != "test.js":
            copy(f"fxlib/{f.name}")
    for f in (ROOT / "sotd").glob("*.webp"):   # SwordOfTheDead 그림(사용자 소유) — 동작마다 띠 한 장
        copy(f"sotd/{f.name}")
    for f in (ROOT / "sotd/px").glob("*.webp"):   # 그 도트판(tools/sotd_px.py)
        copy(f"sotd/px/{f.name}")
    copy("px/LICENSE.txt")
    copy("px/palette.hex")
    copy("snd-data.js")

    # 팩마다 아틀라스: 가장 큰 그림 크기의 칸을 정사각형에 가깝게 늘어놓음
    sheets, total = [], 0
    for pack in sorted(d for d in (ROOT / "px").iterdir() if d.is_dir()):
        files = sorted(pack.rglob("*.png"))
        ims = [Image.open(f).convert("RGBA") for f in files]
        cw, ch = max(i.width for i in ims), max(i.height for i in ims)
        cols = max(1, math.ceil(math.sqrt(len(ims))))
        rows = math.ceil(len(ims) / cols)
        atlas = Image.new("RGBA", (cols * cw, rows * ch), (0, 0, 0, 0))
        items = {}
        for k, (f, im) in enumerate(zip(files, ims)):
            x, y = (k % cols) * cw, (k // cols) * ch
            atlas.paste(im, (x, y))
            items[f.relative_to(ROOT / "px").with_suffix("").as_posix()] = [x, y, im.width, im.height]
        (out / "pxa").mkdir(exist_ok=True)
        atlas.save(out / "pxa" / f"{pack.name}.png", optimize=True)
        sheets.append({"src": f"pxa/{pack.name}.png", "items": items})
        total += len(files)

    html = (ROOT / "index.html").read_text(encoding="utf-8")
    tag = '<script src="px.js"></script>'
    after = html.split(tag, 1)
    if len(after) != 2:
        raise SystemExit("index.html에 px.js 스크립트가 없음")
    rest = re.findall(r'<script src="([^"]+)"></script>', after[1])
    for s in ["data.js", "px.js", *rest]:
        copy(s)
    loader = """// 자동 생성(build-artifact.py): 아틀라스를 잘라 PX_DATA를 채운 뒤 나머지 스크립트를 차례로 불러온다
var PX_DATA = {};
(function () {
  var SHEETS = %s, REST = %s, left = SHEETS.length;
  function next(i) { if (i >= REST.length) return; var s = document.createElement('script'); s.src = REST[i]; s.onload = function () { next(i + 1); }; document.body.appendChild(s); }
  function done() { if (--left === 0) next(0); }
  SHEETS.forEach(function (sh) {
    var im = new Image();
    im.onload = function () {
      try {
        var c = document.createElement('canvas'), x = c.getContext('2d');
        for (var rel in sh.items) { var r = sh.items[rel]; c.width = r[2]; c.height = r[3]; x.clearRect(0, 0, r[2], r[3]); x.drawImage(im, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]); PX_DATA[rel] = c.toDataURL('image/png'); }
      } catch (e) { /* 자를 수 없으면 px/ 주소로 돌아감 */ }
      done();
    };
    im.onerror = done;
    im.src = sh.src;
  });
})();
""" % (json.dumps(sheets, separators=(",", ":")), json.dumps(rest))
    (out / "px-atlas.js").write_text(loader, encoding="utf-8")
    body = re.sub(r'\s*<script src="[^"]+"></script>', "", after[1])
    (out / "index.html").write_text(after[0] + tag + '\n<script src="px-atlas.js"></script>' + body, encoding="utf-8")

    n = sum(1 for p in out.rglob("*") if p.is_file())
    print(f"도트 {total}장 → 아틀라스 {len(sheets)}장, 파일 {n}개 → {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
