#!/usr/bin/env python3
"""
Build script for Aarush Enterprises Aero-Drift Range cut-outs.
Run with the Python 3.12 venv:
  .\\.venv-cutouts\\Scripts\\python.exe scripts\\make-cutouts.py
"""

import argparse
import io
import json
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PRODUCTS_JSON = ROOT / "data" / "products.json"
RANGE_JSON = ROOT / "data" / "range.json"
SOURCE_DIR = ROOT / "images" / "source"
OUT_DIR = ROOT / "images" / "range"
REVIEW_IMG = ROOT / "docs" / "cutout-review.png"

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/131.0.0.0 Safari/537.36"
    ),
    "Referer": "https://www.arushenterprises.in/",
    "Accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
}

# Ordered 12 range items from spec overrides
RANGE_ITEMS = [
    {"num": "01", "productId": 2, "theme": "glacier", "giant": ["SS", "Feet"]},
    {"num": "02", "productId": 1, "theme": "aqua", "giant": ["Metal", "Feet"]},
    {"num": "03", "productId": 12, "theme": "olive", "giant": ["Nylon", "Pad"]},
    {"num": "04", "productId": 0, "theme": "volt", "giant": ["Black", "Feet"]},
    {"num": "05", "productId": 4, "theme": "sandstone", "giant": ["Zinc", "Swivel"]},
    {"num": "06", "productId": 13, "theme": "ember", "giant": ["Leg", "Leveler"], "isStart": True},
    {"num": "07", "productId": 6, "theme": "coral", "giant": ["Polish", "Pad"]},
    {"num": "08", "productId": 8, "theme": "rose", "giant": ["Nickel", "Pad"]},
    {"num": "09", "productId": 17, "theme": "burgundy", "giant": ["Chem", "Stud"]},
    {"num": "10", "productId": 18, "theme": "lavender", "giant": ["Carbon", "Anchor"]},
    {"num": "11", "productId": 20, "theme": "navy", "giant": ["Poly", "Pad"]},
    {"num": "12", "productId": 3, "theme": "panda", "giant": ["Swivel", "Stud"]},
]


def candidate_urls(base_url: str) -> list[str]:
    """Return URL variants from largest to smallest."""
    urls = []
    if "-500x500" in base_url:
        urls.append(base_url.replace("-500x500", "-1000x1000"))
        urls.append(base_url.replace("-500x500", ""))
        urls.append(base_url)
    else:
        urls.append(re.sub(r"(\.\w+)$", r"-1000x1000\1", base_url))
        urls.append(base_url)
        urls.append(re.sub(r"(\.\w+)$", r"-500x500\1", base_url))
    # Deduplicate preserving order
    seen = set()
    out = []
    for u in urls:
        if u not in seen:
            seen.add(u)
            out.append(u)
    return out


def find_local_source(num: str, slug: str) -> Path | None:
    if not SOURCE_DIR.exists():
        return None
    for pattern in (f"{num}-{slug}.*", f"{slug}.*"):
        matches = sorted(SOURCE_DIR.glob(pattern))
        if matches:
            return matches[0]
    return None


def fetch_largest_source(num: str, slug: str, image_url: str) -> tuple[str, Image.Image]:
    local_path = find_local_source(num, slug)
    if local_path is not None:
        img = Image.open(local_path).convert("RGB")
        return f"local:{local_path.relative_to(ROOT).as_posix()}", img

    best_url = None
    best_img = None
    best_width = -1
    errors = []

    for url in candidate_urls(image_url):
        req = urllib.request.Request(url, headers=HEADERS)
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                data = resp.read()
            img = Image.open(io.BytesIO(data)).convert("RGB")
            w, h = img.size
            if w > best_width:
                best_width = w
                best_url = url
                best_img = img
            if w >= 1000:
                break
        except (urllib.error.URLError, urllib.error.HTTPError, OSError) as exc:
            errors.append(f"{url} -> {exc}")

    if best_img is None:
        raise RuntimeError("All candidate URLs failed:\n  " + "\n  ".join(errors))
    return best_url, best_img


def compute_alpha_bbox(rgba: Image.Image, alpha_threshold: int = 8) -> tuple[int, int, int, int]:
    alpha = rgba.getchannel("A")
    mask = alpha.point(lambda a: 255 if a > alpha_threshold else 0)
    bbox = mask.getbbox()
    if not bbox:
        return (0, 0, rgba.width, rgba.height)
    return bbox


def build_review_sheet(entries: list[dict], out_path: Path) -> None:
    cols = 2
    rows = (len(entries) + cols - 1) // cols
    cell_w, cell_h = 680, 320
    pad = 16
    sheet = Image.new("RGBA", (cols * cell_w + pad * (cols + 1), rows * cell_h + pad * (rows + 1)), (16, 20, 28, 255))
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.load_default()

    # Checkerboard tile for cut-out preview
    tile = 16
    for idx, item in enumerate(entries):
        r, c = divmod(idx, cols)
        x0 = pad + c * (cell_w + pad)
        y0 = pad + r * (cell_h + pad)

        draw.rounded_rectangle([x0, y0, x0 + cell_w, y0 + cell_h], radius=12, fill=(24, 30, 42, 255), outline=(65, 78, 98, 255))
        header = f"{item['num']} {item['name']}  |  src: {item['src_w']}x{item['src_h']}  ->  cutout: {item['cut_w']}x{item['cut_h']}"
        draw.text((x0 + 14, y0 + 10), header, fill=(240, 244, 250, 255), font=font)

        box_y = y0 + 34
        box_h = cell_h - 48
        box_w = (cell_w - 36) // 2

        # Left: original on white
        orig_x = x0 + 12
        draw.rectangle([orig_x, box_y, orig_x + box_w, box_y + box_h], fill=(255, 255, 255, 255))
        orig_thumb = item["orig"].copy()
        orig_thumb.thumbnail((box_w - 12, box_h - 12), Image.Resampling.LANCZOS)
        sheet.paste(orig_thumb, (orig_x + (box_w - orig_thumb.width) // 2, box_y + (box_h - orig_thumb.height) // 2))

        # Right: cut-out on dark checkerboard
        cut_x = orig_x + box_w + 12
        for cy in range(box_y, box_y + box_h, tile):
            for cx in range(cut_x, cut_x + box_w, tile):
                even = ((cx - cut_x) // tile + (cy - box_y) // tile) % 2 == 0
                col = (44, 52, 66, 255) if even else (32, 38, 50, 255)
                draw.rectangle([cx, cy, min(cx + tile, cut_x + box_w), min(cy + tile, box_y + box_h)], fill=col)

        cut_thumb = item["cutout"].copy()
        cut_thumb.thumbnail((box_w - 12, box_h - 12), Image.Resampling.LANCZOS)
        sheet.alpha_composite(cut_thumb, (cut_x + (box_w - cut_thumb.width) // 2, box_y + (box_h - cut_thumb.height) // 2))

    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.convert("RGB").save(out_path, "PNG")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--allow-small", action="store_true", help="Proceed even if a source image is < 900px wide")
    args = parser.parse_args()

    try:
        from rembg import new_session, remove
    except ImportError as exc:
        print(f"ERROR: rembg is required inside .venv-cutouts ({exc})", file=sys.stderr)
        return 1

    products_data = json.loads(PRODUCTS_JSON.read_text(encoding="utf-8"))
    prod_by_id = {p["id"]: p for p in products_data["products"]}

    downloaded = []
    failures = []
    undersized = []

    print("1) Fetching largest available source images...")
    for spec in RANGE_ITEMS:
        prod = prod_by_id[spec["productId"]]
        slug = prod["slug"]
        try:
            src_url, img = fetch_largest_source(spec["num"], slug, prod["image"])
            w, h = img.size
            print(f"  [{spec['num']}] {prod['name']}: {w}x{h} <- {src_url}")
            downloaded.append((spec, prod, src_url, img))
            if w < 900:
                undersized.append((spec["num"], prod["name"], w, h, src_url))
        except Exception as exc:
            print(f"  [{spec['num']}] {prod['name']}: FAILED -> {exc}")
            failures.append((spec["num"], prod["name"], str(exc)))

    if failures:
        print("\nSTOPPED: Download failed for one or more products:", file=sys.stderr)
        for num, name, msg in failures:
            print(f"  - {num} {name}: {msg}", file=sys.stderr)
        return 2

    if undersized and not args.allow_small:
        print("\nSTOPPED: The following source images are under 900px wide:", file=sys.stderr)
        for num, name, w, h, url in undersized:
            print(f"  - {num} {name}: {w}x{h} ({url})", file=sys.stderr)
        print("Place higher-res originals in images/source/NN-slug.* or re-run with --allow-small.", file=sys.stderr)
        return 3

    print("\n2) Loading rembg model 'isnet-general-use'...")
    session = new_session("isnet-general-use")

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    SOURCE_DIR.mkdir(parents=True, exist_ok=True)

    range_records = []
    review_entries = []

    for spec, prod, src_url, orig_img in downloaded:
        slug = prod["slug"]
        num = spec["num"]

        # Save downloaded original into images/source for reference
        orig_out = SOURCE_DIR / f"{num}-{slug}.png"
        orig_img.save(orig_out, "PNG")

        print(f"  Removing background: {num} {prod['name']}...")
        cut = remove(
            orig_img,
            session=session,
            alpha_matting=True,
            alpha_matting_foreground_threshold=240,
            alpha_matting_background_threshold=10,
            alpha_matting_erode_size=10,
        ).convert("RGBA")

        ax0, ay0, ax1, ay1 = compute_alpha_bbox(cut, alpha_threshold=8)
        pad_px = 6
        cx0 = max(0, ax0 - pad_px)
        cy0 = max(0, ay0 - pad_px)
        cx1 = min(cut.width, ax1 + pad_px)
        cy1 = min(cut.height, ay1 + pad_px)
        trimmed = cut.crop((cx0, cy0, cx1, cy1))

        # Recompute exact tight bbox inside trimmed image for fitImg()
        tx0, ty0, tx1, ty1 = compute_alpha_bbox(trimmed, alpha_threshold=8)
        tw, th = trimmed.size
        bbox = [
            round(tx0 / tw, 4),
            round(ty0 / th, 4),
            round(tx1 / tw, 4),
            round(ty1 / th, 4),
        ]

        full_rel = f"images/range/{num}-{slug}.webp"
        thumb_rel = f"images/range/{num}-{slug}-thumb.webp"
        trimmed.save(ROOT / full_rel, "WEBP", quality=90, method=6)

        thumb = trimmed.copy()
        if thumb.width > 420:
            new_h = max(1, round(thumb.height * (420 / thumb.width)))
            thumb = thumb.resize((420, new_h), Image.Resampling.LANCZOS)
        thumb.save(ROOT / thumb_rel, "WEBP", quality=90, method=6)

        print(f"    -> saved {full_rel} ({tw}x{th}), thumb ({thumb.width}x{thumb.height}), bbox={bbox}")

        range_records.append({
            "num": num,
            "productId": prod["id"],
            "slug": slug,
            "name": prod["name"],
            "theme": spec["theme"],
            "giant": spec["giant"],
            "isStart": bool(spec.get("isStart", False)),
            "isNew": False,
            "scale": 1,
            "yOffset": 0,
            "image": full_rel,
            "thumb": thumb_rel,
            "width": tw,
            "height": th,
            "bbox": bbox,
            "sourceUrl": src_url,
            "sourceSize": [orig_img.width, orig_img.height],
        })

        review_entries.append({
            "num": num,
            "name": prod["name"],
            "src_w": orig_img.width,
            "src_h": orig_img.height,
            "cut_w": tw,
            "cut_h": th,
            "orig": orig_img,
            "cutout": trimmed,
        })

    RANGE_JSON.write_text(json.dumps({"items": range_records}, indent=2) + "\n", encoding="utf-8")
    build_review_sheet(review_entries, REVIEW_IMG)
    print(f"\nWrote {RANGE_JSON.relative_to(ROOT)} and {REVIEW_IMG.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
