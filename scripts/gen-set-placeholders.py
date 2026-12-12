"""Cria ícones provisórios para peças sem arte dos conjuntos s0/s1/s2.

Use somente para arquivos ausentes: a arte final colocada em assets/items nunca é sobrescrita.
Requer Pillow. Cada PNG tem 48 x 48 px, transparência externa e paleta curta sem dithering.
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1] / "assets" / "items"
RARITIES = {
    "junk": "#8a8f98", "common": "#f2f2f2", "uncommon": "#5fd17a",
    "rare": "#2f8bff", "epic": "#a855f7", "legendary": "#ff9d2e",
    "mythic": "#ff2e63", "ancestral": "#2de2e6",
}
CLASS = {
    "warrior": ("#8694a4", "#465367"),
    "archer": ("#779567", "#394f40"),
    "cleric": ("#e0d7ae", "#887d68"),
    "mage": ("#ad91ce", "#574b81"),
}
ACCENTS = {
    ("warrior", "s0"): "#a8c3d0", ("archer", "s0"): "#acd180",
    ("cleric", "s0"): "#f5dfa0", ("mage", "s0"): "#f4aa75",
    ("warrior", "s1"): "#c05e58", ("warrior", "s2"): "#72b8b2",
    ("archer", "s1"): "#e4bc66", ("archer", "s2"): "#9885c0",
    ("cleric", "s1"): "#df8d63", ("cleric", "s2"): "#9bc4d6",
    ("mage", "s1"): "#6faee6", ("mage", "s2"): "#9ce2ef",
}


def draw_icon(cls: str, set_key: str, part: str, rarity: str) -> Image.Image:
    image = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(image)
    light, dark = CLASS[cls]
    accent = ACCENTS[(cls, set_key)]
    d.rounded_rectangle((1, 1, 46, 46), radius=5, fill="#12121a", outline=RARITIES[rarity], width=2)
    d.rectangle((5, 5, 42, 42), outline="#292936")
    if part == "helmet":
        d.polygon([(9, 29), (11, 17), (18, 11), (30, 11), (37, 17), (39, 29)], fill=dark, outline=light)
        d.rectangle((10, 28, 38, 34), fill=light, outline=dark)
        d.rectangle((17, 32, 30, 37), fill=dark)
        if cls == "mage":
            d.polygon([(14, 17), (25, 7), (34, 17)], fill=light, outline=dark)
        elif cls == "archer":
            d.polygon([(31, 13), (37, 5), (34, 17)], fill=accent)
        elif cls == "cleric":
            d.rectangle((21, 8, 27, 18), fill=light)
    elif part == "armor":
        d.polygon([(14, 9), (20, 12), (28, 12), (34, 9), (40, 16), (35, 22), (34, 38), (14, 38), (13, 22), (8, 16)], fill=dark, outline=light)
        d.rectangle((18, 14, 30, 34), fill=light)
        d.rectangle((21, 18, 27, 31), fill=dark)
    else:
        d.polygon([(12, 9), (23, 9), (23, 30), (28, 35), (28, 39), (9, 39), (9, 32), (12, 29)], fill=dark, outline=light)
        d.polygon([(27, 9), (36, 9), (36, 29), (40, 33), (40, 39), (25, 39), (25, 32), (27, 29)], fill=dark, outline=light)
        d.rectangle((11, 32, 21, 35), fill=light)
        d.rectangle((27, 32, 36, 35), fill=light)
    # Insígnia do conjunto: visual próprio em todas as partes, sem letras ou números.
    if set_key == "s1":
        d.polygon([(24, 17), (19, 24), (24, 31), (29, 24)], fill=accent, outline="#f8e5b9")
        d.line([(24, 19), (24, 29)], fill="#f8e5b9", width=1)
    elif set_key == "s2":
        d.ellipse((18, 18, 30, 30), outline=accent, width=2)
        d.line([(24, 16), (24, 32), (16, 24), (32, 24)], fill=accent, width=2)
        d.point((24, 24), fill="#ffffff")
    else:
        d.polygon([(24, 16), (19, 24), (24, 32), (29, 24)], fill=accent)
        d.point((24, 24), fill="#ffffff")
    return image


if __name__ == "__main__":
    count = 0
    for cls in CLASS:
        for set_key in ("s0", "s1", "s2"):
            for part in ("helmet", "armor", "boots"):
                for rarity in RARITIES:
                    prefix = f"item_{cls}" + (f"_{set_key}" if set_key != "s0" else "")
                    path = ROOT / f"{prefix}_{part}_{rarity}.png"
                    if not path.exists():
                        draw_icon(cls, set_key, part, rarity).save(path)
                        count += 1
    print(f"{count} ícones provisórios criados; arquivos existentes preservados")
