from pathlib import Path
from PIL import Image, ImageDraw

base = Path(__file__).parent / "lote_02"
labels = [
    "Banco horizontal", "Banco vertical", "Caixas", "Barris",
    "Lampião", "Braseiro", "Jardineira", "Arbusto",
    "Chafariz", "Cão", "Menino", "Menina",
    "Carregador", "Aventureira", "Carroça", "Mural",
]
sheet = Image.new("RGB", (4 * 240, 4 * 220), "#494a47")
draw = ImageDraw.Draw(sheet)
for index, label in enumerate(labels):
    path = next((base / f"item_{index}").rglob("*.png"))
    art = Image.open(path).convert("RGBA")
    art.thumbnail((190, 180), Image.Resampling.NEAREST)
    x, y = (index % 4) * 240, (index // 4) * 220
    sheet.paste(art, (x + (240 - art.width) // 2, y + 5), art)
    draw.text((x + 12, y + 190), f"{index:02d} {label}", fill="#f0e7d6")
sheet.save(base.parent / "lote_02_preview.png")
