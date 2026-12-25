"""Turn the raw Cycles stills into web images: add a soft bloom around the emissive
parts, then write WebP posters and compose the 1200x630 social card.

    python3 3d/finish_stills.py <raw_dir> <assets_dir>
"""
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

BLOOM_THRESHOLD = 205
BLOOM_RADII = (6, 22)
BLOOM_STRENGTH = 0.55
CARD_SIZE = (1200, 630)
CARD_INK = (7, 16, 32)
CARD_PAPER = (233, 239, 247)
CARD_SIGNAL = (92, 210, 255)
CARD_NAME = ("Shenulal", "Prasanna", "Bhaskaran")
CARD_ROLE = "Chief Technology & Innovation Officer"
CARD_PLACE = "Dubai, UAE"


def bloom(image: Image.Image) -> Image.Image:
    """Screen a blurred copy of the brightest pixels back over the image."""
    rgba = image.convert("RGBA")
    rgb = rgba.convert("RGB")
    alpha = rgba.getchannel("A")
    bright = rgb.point(lambda v: 0 if v < BLOOM_THRESHOLD else int((v - BLOOM_THRESHOLD) * 255 / (255 - BLOOM_THRESHOLD)))
    glow = Image.new("RGB", rgb.size)
    for radius in BLOOM_RADII:
        scaled = radius * rgb.width / 1400
        glow = ImageChops.add(glow, bright.filter(ImageFilter.GaussianBlur(scaled)).point(lambda v: int(v * BLOOM_STRENGTH)))
    lit = ImageChops.screen(rgb, glow)
    # let the glow spill slightly past the model's silhouette
    spill = glow.convert("L").point(lambda v: min(255, int(v * 1.6)))
    out = lit.convert("RGBA")
    out.putalpha(ImageChops.lighter(alpha, spill))
    return out


def save_webp(image: Image.Image, path: Path, width: int, quality: int = 82) -> None:
    height = round(image.height * width / image.width)
    image.resize((width, height), Image.LANCZOS).save(path, "WEBP", quality=quality, method=6)
    print(f"{path.name}: {path.stat().st_size / 1024:.0f} kB")


def display_font(font_path: Path, size: int, weight: int, width: int) -> ImageFont.FreeTypeFont:
    font = ImageFont.truetype(str(font_path), size)
    font.set_variation_by_axes([weight, width])
    return font


def social_card(model: Image.Image, font_path: Path) -> Image.Image:
    """Name and role on the left, the finished hero still on the right."""
    card = Image.new("RGB", CARD_SIZE, CARD_INK)
    size = 690
    still = model.resize((size, size), Image.LANCZOS)
    card.paste(still, (CARD_SIZE[0] - size + 120, (CARD_SIZE[1] - size) // 2 + 10), still)
    draw = ImageDraw.Draw(card)
    name_font = display_font(font_path, 112, 800, 68)
    y = 96
    for line in CARD_NAME:
        draw.text((72, y), line, font=name_font, fill=CARD_PAPER)
        y += 100
    draw.text((74, y + 34), CARD_ROLE, font=display_font(font_path, 31, 500, 108), fill=CARD_SIGNAL)
    draw.text((74, y + 82), CARD_PLACE, font=display_font(font_path, 26, 400, 100), fill=(163, 179, 202))
    return card


def main(raw_dir: str, assets_dir: str) -> None:
    raw, assets = Path(raw_dir), Path(assets_dir)
    out = assets / "img"
    out.mkdir(parents=True, exist_ok=True)
    finished = {}
    for name, widths in (("hero", (720, 1200)), ("exploded", (600, 1000))):
        finished[name] = bloom(Image.open(raw / f"{name}.png"))
        for width in widths:
            save_webp(finished[name], out / f"stack-{name}-{width}.webp", width)
    card = social_card(finished["hero"], assets / "fonts" / "archivo-latin-var.woff2")
    card.save(out / "social-card.jpg", "JPEG", quality=88, optimize=True, progressive=True)
    print(f"social-card.jpg: {(out / 'social-card.jpg').stat().st_size / 1024:.0f} kB")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
