"""Place the approved 85px NPC art on the project's 128px character canvas."""
from pathlib import Path
from PIL import Image

base = Path(__file__).resolve().parent
out = base.parents[2] / "npcs" / "brasalume"
for index, name in [(10, "boy"), (11, "girl"), (12, "porter"), (13, "adventurer")]:
    art = Image.open(base / f"lote_02_{index:02}.png").convert("RGBA")
    canvas = Image.new("RGBA", (128, 128))
    canvas.alpha_composite(art, ((128 - art.width) // 2, 128 - art.height))
    canvas.save(out / f"{name}.png")
