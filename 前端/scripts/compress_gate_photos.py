# -*- coding: utf-8 -*-
"""把 照片/校门 里的实拍图压缩成 web 友好的 gateN.jpg，输出到 public/images/"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "照片" / "校门"
DST = ROOT / "public" / "images"
DST.mkdir(parents=True, exist_ok=True)

mapping = {
    "1号门.webp": "gate1.jpg",
    "2号门.png": "gate2.jpg",
    "3号门.png": "gate3.jpg",
    "4号门.jpg": "gate4.jpg",
    "5号门.png": "gate5.jpg",
    "screenshot_20260815_120924_com.ss.hm.ugc.aweme.png": "gate6.jpg",
    "7号门.jpg": "gate7.jpg",
}

MAX_DIM = 1280
for src_name, dst_name in mapping.items():
    src = SRC / src_name
    if not src.exists():
        print(f"!! 缺失 {src_name}")
        continue
    img = Image.open(src).convert("RGB")
    w, h = img.size
    scale = min(1.0, MAX_DIM / max(w, h))
    if scale < 1.0:
        img = img.resize((round(w * scale), round(h * scale)), Image.LANCZOS)
    out = DST / dst_name
    img.save(out, "JPEG", quality=82, optimize=True, progressive=True)
    print(f"OK {src_name} ({w}x{h}) -> {dst_name} {img.size} {out.stat().st_size//1024}KB")
