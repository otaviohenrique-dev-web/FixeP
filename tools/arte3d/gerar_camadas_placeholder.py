"""Gera camadas PLACEHOLDER (formas simples) do Guerreiro para provar o sistema de camadas do M1.
NAO e arte final: as camadas reais saem de personagem_mh.py + pos_camadas.py no M2.
Saida: assets/characters/layers/<slot>_<variante>_<posset>_<grupo>.png|json (quadro 128x128, pivo (64,104), com TRIM).
Uso: python tools/arte3d/gerar_camadas_placeholder.py
"""
import json, math, os
from PIL import Image, ImageDraw

Q = 128
PX, PY = 64, 104
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "assets", "characters", "layers")
SYM = ("se", "ne")                 # pecas simetricas: SW/NW espelham
ASYM = ("se", "ne", "sw", "nw")    # pecas assimetricas: 4 diagonais desenhadas
ANIMS = {"loco": {"idle": 4, "walk": 6}, "combat": {"attack": 5}}
OUTLINE = (24, 20, 28, 255)

def pose(anim, i, n):
    """(balanco das pernas, subida do corpo, avanco do braco da arma) por quadro"""
    t = i / n
    if anim == "walk":
        return math.sin(t * 2 * math.pi) * 9, abs(math.sin(t * 2 * math.pi)) * -2, math.sin(t * 2 * math.pi) * 4
    if anim == "attack":
        return 0, 0, -10 + 26 * math.sin(min(1, t * 1.4) * math.pi)
    return 0, math.sin(t * 2 * math.pi) * -1.2, 0

def sgn(d):  # lado da tela para onde a direcao olha
    return 1 if d in ("se", "ne") else -1

def desenhar(slot, anim, i, n, d):
    im = Image.new("RGBA", (Q, Q), (0, 0, 0, 0))
    g = ImageDraw.Draw(im)
    sw, up, arm = pose(anim, i, n)
    s = sgn(d)
    back = d in ("ne", "nw")
    cx, fy = PX, PY + up
    hip, sh = fy - 30, fy - 52
    if slot == "corpo":
        skin, dark = (222, 168, 128, 255), (150, 98, 80, 255)
        for k, off in ((-1, -sw), (1, sw)):          # pernas
            x = cx + k * 7
            g.rectangle([x - 4, hip, x + 4, PY - abs(off) * 0.2], fill=(70, 60, 80, 255))
            g.rectangle([x - 4 + off * 0.3, PY - 6, x + 5 + off * 0.3, PY], fill=dark)
        g.rectangle([cx - 11, sh, cx + 11, hip + 4], fill=(120, 90, 80, 255))      # tronco (roupa)
        g.rectangle([cx - 17, sh + 1, cx - 11, sh + 20], fill=skin)                # bracos
        g.rectangle([cx + 11, sh + 1, cx + 17, sh + 20], fill=skin)
        g.ellipse([cx - 9, sh - 20, cx + 9, sh - 2], fill=skin)                    # cabeca
        if not back:
            g.rectangle([cx + s * 2 - 1, sh - 13, cx + s * 2 + 1, sh - 11], fill=(40, 30, 30, 255))
        else:
            g.ellipse([cx - 9, sh - 21, cx + 9, sh - 7], fill=(60, 40, 30, 255))
        g.ellipse([cx + s * 15 - 4, sh + 17, cx + s * 15 + 4, sh + 25], fill=dark)  # punho da arma
    elif slot in ("couraca", "couraca_acento"):
        main = (130, 140, 160, 255) if slot == "couraca" else (255, 255, 255, 255)
        if slot == "couraca":
            g.rectangle([cx - 13, sh - 1, cx + 13, hip + 6], fill=main)
            g.ellipse([cx - 20, sh - 3, cx - 8, sh + 8], fill=(104, 114, 136, 255))
            g.ellipse([cx + 8, sh - 3, cx + 20, sh + 8], fill=(104, 114, 136, 255))
            g.polygon([(cx - 13, hip + 6), (cx + 13, hip + 6), (cx + 9, hip + 17), (cx - 9, hip + 17)], fill=(110, 120, 140, 255))
        else:  # frisos brancos para o tint
            g.rectangle([cx - 13, sh - 1, cx + 13, sh + 2], fill=main)
            g.rectangle([cx - 2, sh + 2, cx + 2, hip + 6], fill=main)
            g.rectangle([cx - 13, hip + 4, cx + 13, hip + 7], fill=main)
    elif slot in ("espada", "espada_acento"):
        hx, hy = cx + s * 15, sh + 21           # mao da arma
        dx = s * (arm * 0.6)
        tip = (hx + s * 10 + dx, hy - 40 - abs(arm) * 0.3)
        if back:
            tip = (hx + s * 4 + dx, hy - 36)
        if slot == "espada":
            g.line([(hx, hy), tip], fill=(205, 212, 224, 255), width=4)
            g.rectangle([hx - 2, hy - 2, hx + 2, hy + 8], fill=(110, 70, 40, 255))
        else:
            g.rectangle([hx - 6, hy - 5, hx + 6, hy - 2], fill=(255, 255, 255, 255))   # guarda
            g.ellipse([hx - 3, hy + 8, hx + 3, hy + 13], fill=(255, 255, 255, 255))    # pomo
    return im

def contorno(im):
    if im.getchannel("A").getbbox() is None:
        return im
    a = im.getchannel("A")
    px = a.load()
    out = im.copy()
    po = out.load()
    for y in range(Q):
        for x in range(Q):
            if px[x, y] == 0:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < Q and 0 <= ny < Q and px[nx, ny] > 0:
                        po[x, y] = OUTLINE
                        break
    return out

def gerar(slot, variante, grupo, dirs, outline=True):
    quadros = []   # (nome, imagem trimada, bbox)
    tags = []
    for anim, n in ANIMS[grupo].items():
        for d in dirs:
            ini = len(quadros)
            for i in range(n):
                im = desenhar(slot, anim, i, n, d)
                if outline and not slot.endswith("_acento"):
                    im = contorno(im)
                bb = im.getchannel("A").getbbox()
                if bb is None:  # camada sem pixels neste quadro: 1 pixel transparente para manter o indice
                    bb = (0, 0, 1, 1)
                quadros.append((f"{anim}_{d}_{i:02d}", im.crop(bb), bb))
            tags.append({"name": f"{anim}_{d}", "from": ini, "to": len(quadros) - 1, "direction": "forward"})
    # empacotamento simples em prateleiras
    W = 512
    x = y = h = 0
    pos = []
    for _, im, _ in quadros:
        if x + im.width + 1 > W:
            x, y, h = 0, y + h + 1, 0
        pos.append((x, y)); x += im.width + 1; h = max(h, im.height)
    H = 1
    while H < y + h: H *= 2
    atlas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    frames = []
    for (nome, im, bb), (px_, py_) in zip(quadros, pos):
        atlas.paste(im, (px_, py_))
        frames.append({"filename": nome, "frame": {"x": px_, "y": py_, "w": im.width, "h": im.height}, "rotated": False, "trimmed": True,
                       "spriteSourceSize": {"x": bb[0], "y": bb[1], "w": im.width, "h": im.height}, "sourceSize": {"w": Q, "h": Q}, "duration": 120})
    base = f"{slot}_{variante}_warrior_m1_{grupo}" if slot == "corpo" else f"{slot}_{variante}_warrior_m_{grupo}"
    os.makedirs(OUT, exist_ok=True)
    atlas.save(os.path.join(OUT, base + ".png"), optimize=True)
    with open(os.path.join(OUT, base + ".json"), "w") as f:
        json.dump({"frames": frames, "meta": {"image": base + ".png", "size": {"w": W, "h": H}, "frameTags": tags}}, f, separators=(",", ":"))
    print(base, len(frames), "quadros", f"{W}x{H}")

for grupo in ("loco", "combat"):
    gerar("corpo", "base", grupo, ASYM)            # corpo: 4 diagonais (mao da arma, ver doc §9)
    gerar("couraca", "ferro", grupo, SYM)
    gerar("couraca_acento", "ferro", grupo, SYM)
    gerar("espada", "ferro", grupo, ASYM)
    gerar("espada_acento", "ferro", grupo, ASYM)
