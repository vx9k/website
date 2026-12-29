# SPDX-License-Identifier: AGPL-3.0-or-later
"""Turns the renders in art/out into the files the site serves: a WebP of each scene by
night and by day in public/art, and the night one cut to 1200 by 630 for share images."""
from pathlib import Path
from PIL import Image

HERE = Path(__file__).parent
SITE = HERE.parent
SCENES = ["kthread", "hemalith", "arara", "tero", "suros", "hornero", "wt-nix"]

pictures = SITE / "public/art"
shares = SITE / "src/assets/share"
pictures.mkdir(parents=True, exist_ok=True)
shares.mkdir(parents=True, exist_ok=True)

for number, name in enumerate(SCENES):
    for time in ("night", "day"):
        image = Image.open(HERE / "out" / f"{number}-{time}.ppm")
        image.save(pictures / f"{name}-{time}.webp", quality=90, method=6)
        if time == "night":
            width, height = image.size
            cut = round(width * 630 / 1200)
            top = (height - cut) // 2
            share = image.crop((0, top, width, top + cut)).resize((1200, 630), Image.LANCZOS)
            share.save(shares / f"{name}.jpg", quality=88, optimize=True)
