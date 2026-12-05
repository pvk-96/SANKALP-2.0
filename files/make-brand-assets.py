#!/usr/bin/env python3
"""
make-brand-assets.py  -  SANKALP 2.0

Generates, from your transparent MVGR logo PNG:
  - mvgr-emblem-cream.webp/.png   cropped (no "MVGR(A)" wordmark), cream single-colour, tiny file
  - mvgr-emblem-red.webp          cropped, original red
  - favicon.svg, favicon.ico, favicon-32.png, apple-touch-icon.png, icon-192.png, icon-512.png
  - og-image.png                  1200x630 link preview (WhatsApp, LinkedIn, X, Slack)

Usage:
  pip install pillow numpy
  python make-brand-assets.py --logo path/to/mvgr-bg-removed.png --out ./public
  python make-brand-assets.py --logo logo.png --out ./public --palette oxford_wine
  python make-brand-assets.py --logo logo.png --bg "#0E1013" --text "#E4E7EA" --accent "#FF4D2E"

Palettes: iron_oxide (default), ink_cobalt, oxford_wine, petrol_blue, dusty_plum
Edit the TEXT block below to change the date, venue or tagline.
"""
import argparse, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

# ------------------------------------------------------------------ TEXT
TITLE = "SANKALP 2.0"
TAGLINE = "Build what matters."
KICKER = "24-HOUR HACKATHON"
DATE = "8-9 JANUARY 2027"
VENUE = "MVGR COLLEGE OF ENGINEERING (AUTONOMOUS), VIZIANAGARAM"
PARTNER = "IN COLLAB WITH HACKERRANK"

# --------------------------------------------------------------- PALETTES
PALETTES = {
    "iron_oxide":  dict(bg="#1D2533", text="#ECE8DF", muted="#8E9AAD", accent="#D4622B"),
    "ink_cobalt":  dict(bg="#14204A", text="#EEF0F8", muted="#8D9BC7", accent="#F5D547"),
    "oxford_wine": dict(bg="#2A1620", text="#F2E8E0", muted="#A38C94", accent="#E6C79C"),
    "petrol_blue": dict(bg="#12303A", text="#E8F0EE", muted="#86A8AE", accent="#F3E2A9"),
    "dusty_plum":  dict(bg="#2A2233", text="#EFE9EE", muted="#9C90A6", accent="#A9D6B8"),
}

# ------------------------------------------------------------------ FONTS
def find_font(candidates, size):
    for p in candidates:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()

SANS_BOLD = ["/usr/share/fonts/opentype/inter/Inter-Bold.otf",
             "/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf",
             "C:/Windows/Fonts/arialbd.ttf", "/Library/Fonts/Arial Bold.ttf",
             "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
             "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"]
SANS_BLACK = ["/usr/share/fonts/opentype/inter/Inter-Black.otf"] + SANS_BOLD
MONO = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
        "C:/Windows/Fonts/consola.ttf", "/System/Library/Fonts/Menlo.ttc",
        "/Library/Fonts/Courier New.ttf"]

def hex2rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

# ----------------------------------------------------------------- LOGO
def process_logo(logo_path, out_dir, cream_rgb):
    im = Image.open(logo_path).convert("RGBA")
    arr = np.array(im)
    alpha = arr[:, :, 3]

    # Find the gap between the emblem (+ motto + city) and the "MVGR(A)" wordmark.
    rows = (alpha > 20).sum(axis=1)
    content = np.nonzero(rows)[0]
    top = content[0]
    # first empty run longer than 8px that comes after 40% of the image height = gap before wordmark
    h = arr.shape[0]
    bottom = content[-1]
    empty = np.nonzero(rows == 0)[0]
    runs, start, prev = [], None, None
    for i in empty:
        if start is None: start = prev = i
        elif i == prev + 1: prev = i
        else: runs.append((start, prev)); start = prev = i
    if start is not None: runs.append((start, prev))
    gaps = [r for r in runs if r[0] > 0.4 * h and r[1] - r[0] > 8 and r[1] < bottom]
    emblem_bottom = gaps[0][0] if gaps else int(bottom)

    cols = np.nonzero((alpha[top:emblem_bottom] > 20).sum(axis=0))[0]
    box = (int(cols[0]), int(top), int(cols[-1]) + 1, int(emblem_bottom))
    cropped = im.crop(box)

    target_h = 480
    scale = target_h / cropped.height
    cropped = cropped.resize((round(cropped.width * scale), target_h), Image.LANCZOS)

    # red original
    cropped.save(os.path.join(out_dir, "mvgr-emblem-red.webp"), quality=88, method=6)

    # cream monochrome: keep detail by using "redness" as the mask (white details become cut-outs)
    a = np.array(cropped).astype(np.float32)
    redness = 1.0 - np.clip((a[:, :, 1] + a[:, :, 2]) / 2.0 / 255.0 * 1.15, 0, 1)
    mask = (a[:, :, 3] / 255.0) * np.clip(redness * 1.25, 0, 1)
    mask = np.clip(mask, 0, 1) ** 0.85
    out = np.zeros(a.shape, dtype=np.uint8)
    out[:, :, 0], out[:, :, 1], out[:, :, 2] = cream_rgb
    out[:, :, 3] = (mask * 255).astype(np.uint8)
    cream = Image.fromarray(out, "RGBA")
    cream.save(os.path.join(out_dir, "mvgr-emblem-cream.png"), optimize=True)
    cream.save(os.path.join(out_dir, "mvgr-emblem-cream.webp"), quality=90, method=6)
    return cream

# ----------------------------------------------------- DOT-MATRIX HELPERS
def text_mask(text, font, size_px):
    """Render text to an L mask sized to its tight bounding box."""
    tmp = Image.new("L", (size_px[0], size_px[1]), 0)
    d = ImageDraw.Draw(tmp)
    d.text((0, 0), text, font=font, fill=255)
    bbox = tmp.getbbox()
    return tmp.crop(bbox) if bbox else tmp

def draw_dot_text(img, text, font, x, y, pitch, radius, color, max_width=None, dry=False):
    big = Image.new("L", (4000, 1200), 0)
    ImageDraw.Draw(big).text((0, 0), text, font=font, fill=255)
    m = big.crop(big.getbbox())
    if max_width and m.width > max_width:
        s = max_width / m.width
        m = m.resize((int(m.width * s), int(m.height * s)), Image.LANCZOS)
    arr = np.array(m)
    cols = arr.shape[1] // pitch
    rows = arr.shape[0] // pitch
    if dry:
        return cols * pitch, rows * pitch
    d = ImageDraw.Draw(img, "RGBA")
    for r in range(rows):
        for c in range(cols):
            cx, cy = c * pitch + pitch // 2, r * pitch + pitch // 2
            if arr[cy, cx] > 127:
                d.ellipse([x + cx - radius, y + cy - radius, x + cx + radius, y + cy + radius], fill=color)
    return cols * pitch, rows * pitch

# ------------------------------------------------------------------ FAVICON
def make_favicons(out_dir, bg, cream, accent):
    # coarse dot-matrix "S" on a 7 x 9 lattice, sampled from a heavy glyph
    font = find_font(SANS_BLACK, 400)
    big = Image.new("L", (600, 600), 0)
    ImageDraw.Draw(big).text((0, 0), "S", font=font, fill=255)
    m = big.crop(big.getbbox()).resize((7, 9), Image.LANCZOS)
    grid = np.array(m) > 110

    def build(size, radius_frac=0.22, pad_frac=0.2):
        img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * radius_frac), fill=bg)
        pad = size * pad_frac
        cell_w = (size - 2 * pad) / 7
        cell_h = (size - 2 * pad) / 9
        cell = min(cell_w, cell_h)
        ox = (size - cell * 7) / 2
        oy = (size - cell * 9) / 2
        r = cell * 0.42
        for rr in range(9):
            for cc in range(7):
                if grid[rr, cc]:
                    cx, cy = ox + cc * cell + cell / 2, oy + rr * cell + cell / 2
                    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=cream)
        return img

    # SVG (scales perfectly, used as the modern favicon)
    svg = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">',
           f'<rect width="64" height="64" rx="14" fill="{rgb2hex(bg)}"/>']
    pad = 64 * 0.18
    cell = (64 - 2 * pad) / 9
    ox = (64 - cell * 7) / 2
    oy = (64 - cell * 9) / 2
    for rr in range(9):
        for cc in range(7):
            if grid[rr, cc]:
                svg.append(f'<circle cx="{ox + cc * cell + cell / 2:.2f}" cy="{oy + rr * cell + cell / 2:.2f}" '
                           f'r="{cell * 0.42:.2f}" fill="{rgb2hex(cream)}"/>')
    svg.append("</svg>")
    open(os.path.join(out_dir, "favicon.svg"), "w").write("".join(svg))

    big_icon = build(512)
    big_icon.save(os.path.join(out_dir, "icon-512.png"), optimize=True)
    build(192).save(os.path.join(out_dir, "icon-192.png"), optimize=True)
    # apple-touch: iOS rounds corners itself, so use a full-bleed square
    sq = Image.new("RGB", (180, 180), bg)
    inner = build(180, radius_frac=0, pad_frac=0.2).convert("RGBA")
    sq.paste(inner, (0, 0), inner)
    sq.save(os.path.join(out_dir, "apple-touch-icon.png"), optimize=True)
    build(32).save(os.path.join(out_dir, "favicon-32.png"), optimize=True)
    big_icon.save(os.path.join(out_dir, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)])

def rgb2hex(c):
    return "#%02x%02x%02x" % tuple(c)

# ------------------------------------------------------------------ OG IMAGE
def make_og(out_dir, emblem, bg, text, muted, accent):
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), bg)
    d = ImageDraw.Draw(img, "RGBA")

    # hairline frame
    d.rectangle([28, 28, W - 29, H - 29], outline=text + (36,), width=1)

    # emblem top-left
    eh = 92
    em = emblem.resize((round(emblem.width * eh / emblem.height), eh), Image.LANCZOS)
    img.paste(em, (64, 62), em)
    f_small = find_font(MONO, 17)
    d.text((64 + em.width + 22, 70), "ORGANISED BY", font=f_small, fill=muted)
    d.text((64 + em.width + 22, 96), "MVGR COLLEGE OF ENGINEERING (AUTONOMOUS), VIZIANAGARAM", font=f_small, fill=text)

    # kicker pill, top-right
    f_k = find_font(MONO, 17)
    kw = d.textlength(KICKER, font=f_k)
    d.rounded_rectangle([W - 64 - kw - 36, 70, W - 64, 108], radius=19, outline=accent + (255,), width=2)
    d.text((W - 64 - kw - 18, 79), KICKER, font=f_k, fill=accent)

    # dot-matrix title (measure first, then draw centred)
    pitch, radius = 10, 3.6
    f_title = find_font(SANS_BLACK, 330)
    tw, th = draw_dot_text(img, TITLE, f_title, 0, 0, pitch, radius, text, max_width=1072, dry=True)
    tx = (W - tw) // 2
    ty = 214
    draw_dot_text(img, TITLE, f_title, tx, ty, pitch, radius, text, max_width=1072)

    # tagline
    f_tag = find_font(SANS_BOLD, 58)
    tgw = d.textlength(TAGLINE, font=f_tag)
    d.text(((W - tgw) / 2, ty + th + 44), TAGLINE, font=f_tag, fill=text)

    # footer strip
    d.line([64, H - 118, W - 64, H - 118], fill=text + (46,), width=1)
    f_foot = find_font(MONO, 21)
    d.rectangle([64, H - 88, 72, H - 64], fill=accent)
    d.text((88, H - 90), DATE, font=f_foot, fill=text)
    d.text((88 + d.textlength(DATE, font=f_foot) + 26, H - 90), "VIZIANAGARAM", font=f_foot, fill=muted)
    pw = d.textlength(PARTNER, font=f_foot)
    d.text((W - 64 - pw, H - 90), PARTNER, font=f_foot, fill=muted)

    img.save(os.path.join(out_dir, "og-image.png"), optimize=True)

# ------------------------------------------------------------------- MAIN
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--logo", required=True)
    ap.add_argument("--out", default="./brand-assets")
    ap.add_argument("--palette", default="iron_oxide", choices=PALETTES.keys())
    ap.add_argument("--bg"); ap.add_argument("--text"); ap.add_argument("--muted"); ap.add_argument("--accent")
    a = ap.parse_args()

    p = dict(PALETTES[a.palette])
    for k in ("bg", "text", "muted", "accent"):
        if getattr(a, k): p[k] = getattr(a, k)
    bg, text, muted, accent = (hex2rgb(p[k]) for k in ("bg", "text", "muted", "accent"))

    os.makedirs(a.out, exist_ok=True)
    emblem = process_logo(a.logo, a.out, text)
    make_favicons(a.out, bg, text, accent)
    make_og(a.out, emblem, bg, text, muted, accent)
    print("Done. Files in", os.path.abspath(a.out))
    for f in sorted(os.listdir(a.out)):
        print(f"  {f:28s} {os.path.getsize(os.path.join(a.out, f)) / 1024:7.1f} KB")

if __name__ == "__main__":
    main()
