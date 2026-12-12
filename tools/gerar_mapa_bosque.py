"""Gera o mapa exclusivo do Bosque Retorcido (packages/server/data/mapas/bosque_retorcido.tmj).
Usa os tiles do atlas estendido por tools/gerar_mapa_orla.py (rode aquele antes se o atlas ainda não tiver MOSS/BOG).
Uso: python tools/gerar_mapa_bosque.py ; depois: npx tsx tools/ajustar_nos_bosque.mts
Esboço: mata fechada; um rio corta o mapa de leste a oeste com TRÊS pontes (x 70, 120, 170); a Árvore-Arco marca a ponte central;
pântano SO (ervas), clareira SE (madeira), pedreira NO (minério), covil NE (peles; toca do Lobo Alfa para a etapa 2).
"""
import json, math, random, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gerar_mapa_orla import (WATER, SHALLOW, ASH, BURNT, ROCK, WOOD, MOSS, BOG, STONE, GRASS, SAND, hrand, ruido, var, W, H)

from limpar_estruturas import limpar, irregular

RAIZ = Path(__file__).resolve().parent.parent
TMJ = RAIZ / "packages/server/data/mapas/bosque_retorcido.tmj"
BASE_X = (70, 120, 170)  # pontes

def rio(x): return 120 + 8 * math.sin(x / 26.0) + 3 * math.sin(x / 9.0 + 1)

def eixo(bx, y):  # eixo de uma estrada norte-sul que cruza o rio exatamente na ponte
    k = min(1.0, abs(y - rio(bx)) / 18.0)
    if bx == 120: k *= min(1.0, max(0.0, min(y - 14, 232 - y) / 26.0))
    return bx + 6 * math.sin(y / 33.0 + bx) * k

def arco(deco, col):
    """Árvore-Arco na boca sul da ponte central, atravessada: só se entra na ponte passando entre os dois troncos."""
    cx, cy = 120, 121
    for y in range(cy - 2, cy + 8):
        for x in range(cx - 5, cx + 6):
            if deco[y * W + x]: deco[y * W + x] = 0; col[y * W + x] = 0
    deco[cy * W + cx] = 5
    # troncos em (118,122) e (122,121); os vizinhos fecham a passagem por fora até a água
    for x, y in ((cx - 3, cy), (cx - 2, cy), (cx - 2, cy + 1), (cx + 2, cy), (cx + 3, cy), (cx + 3, cy - 1)): col[y * W + x] = 1
    return cx, cy

def gerar():
    chao = [0] * (W * H); deco = [0] * (W * H); col = [0] * (W * H)
    I = lambda x, y: y * W + x
    dentro = lambda x, y: 0 <= x < W and 0 <= y < H
    livre = [[False] * W for _ in range(H)]
    rnd = random.Random(77); arv = random.Random(9)

    def set_chao(x, y, base, bloq=False):
        if not dentro(x, y): return
        chao[I(x, y)] = base + var(x, y); col[I(x, y)] = 1 if bloq else 0; deco[I(x, y)] = 0

    def agua(x, y): return WATER <= chao[I(x, y)] < WATER + 8

    # solo: musgo escuro com manchas de grama e terra queimada; pântano a sudoeste
    for y in range(H):
        for x in range(W):
            n = ruido(x, y, 8, 1) + 0.4 * ruido(x, y, 3, 2)
            base = MOSS
            if n > 1.1: base = GRASS
            elif n < 0.45: base = BURNT
            if 14 <= x <= 96 and 148 <= y <= 228 and ruido(x, y, 10, 4) > 0.42: base = BOG
            set_chao(x, y, base)
    # lagoas do pântano (rasas, bloqueiam)
    for _ in range(26):
        cx, cy, r = rnd.randrange(24, 90), rnd.randrange(155, 222), rnd.randrange(2, 5)
        for y in range(cy - r, cy + r + 1):
            for x in range(cx - r, cx + r + 1):
                if math.hypot(x - cx, y - cy) <= r: set_chao(x, y, SHALLOW, True)
    # rio: fundo no meio, raso nas margens (ambos bloqueiam)
    for x in range(W):
        ry = rio(x)
        for y in range(H):
            d = abs(y - ry)
            if d <= 3: set_chao(x, y, WATER, True)
            elif d <= 5: set_chao(x, y, SHALLOW, True)
    # bordas: rocha (parede do mapa), com o corredor da estrada central aberto
    for y in range(H):
        for x in range(W):
            if x < 6 or x >= 234 or ((y < 12 or y >= 237) and abs(x - 120) > 4): set_chao(x, y, ROCK, True)

    def caminho(pts, larg, base=SAND):
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) or 1
            for i in range(n + 1):
                x = x0 + (x1 - x0) * i / n; y = y0 + (y1 - y0) * i / n
                for dx in range(-larg, larg + 1):
                    for dy in range(-larg, larg + 1):
                        if math.hypot(dx, dy) <= larg + .3:
                            xx, yy = int(round(x)) + dx, int(round(y)) + dy
                            if dentro(xx, yy) and not agua(xx, yy):
                                set_chao(xx, yy, base); livre[yy][xx] = True

    def reserva(x0, y0, w, h):
        for y in range(y0, y0 + h):
            for x in range(x0, x0 + w):
                if dentro(x, y): livre[y][x] = True

    # estradas norte-sul (central, oeste e leste) e conectores
    caminho([(round(eixo(120, y)), y) for y in range(238, 7, -2)], 2)
    caminho([(round(eixo(70, y)), y) for y in range(192, 52, -2)], 1)
    caminho([(round(eixo(170, y)), y) for y in range(192, 52, -2)], 1)
    c = lambda bx, y: round(eixo(bx, y))
    caminho([(c(70, 190), 190), (c(120, 190), 190), (c(170, 190), 190)], 1)   # conector sul
    caminho([(c(70, 55), 55), (c(120, 55), 55), (c(170, 55), 55)], 1)         # conector norte
    caminho([(c(70, 190), 190), (40, 192), (36, 204)], 1)                       # ao pântano
    caminho([(c(170, 190), 190), (200, 192), (206, 204)], 1)                    # à clareira
    caminho([(c(70, 55), 55), (42, 52), (36, 44)], 1)                           # à pedreira
    caminho([(c(170, 55), 55), (196, 50), (200, 40)], 1)                        # ao covil
    # pontes de madeira (cinco de largura) e Árvore-Arco na central
    for bx in BASE_X:
        for x in range(bx - 2, bx + 3):
            for y in range(int(rio(x)) - 7, int(rio(x)) + 8):
                if agua(x, y) or abs(y - rio(x)) <= 6: set_chao(x, y, WOOD, False) if abs(y - rio(x)) <= 5.5 else None
                livre[y][x] = True
        reserva(bx - 4, int(rio(bx)) - 9, 9, 19)
    # pedreira (NO): piso de pedra com rochedos bloqueados
    for y in range(24, 88):
        for x in range(14, 94):
            if not agua(x, y) and not livre[y][x] and ruido(x, y, 14, 6) > 0.5: set_chao(x, y, STONE if hrand(x, y, 3) < .6 else ASH)
    for _ in range(70):
        x, y = rnd.randrange(16, 92), rnd.randrange(26, 86)
        if livre[y][x]: continue
        for dx in range(rnd.choice([1, 2, 2, 3])):
            for dy in range(rnd.choice([1, 2])): set_chao(x + dx, y + dy, ROCK, True)
    # covil (NE): anel de rocha com abertura ao sul, piso queimado (toca do Lobo Alfa na etapa 2)
    lx, ly, r = 192, 30, 8
    for y in range(ly - r - 1, ly + r + 2):
        for x in range(lx - r - 1, lx + r + 2):
            d = math.hypot(x - lx, (y - ly) * 1.0)
            if d <= r - 1: set_chao(x, y, BURNT)
            elif d <= r + .4 and not (y > ly + r - 3 and abs(x - lx) <= 1): set_chao(x, y, ROCK, True)
    reserva(lx - r - 2, ly - r - 2, 2 * r + 5, 2 * r + 5)
    caminho([(200, 40), (lx, ly + r + 1)], 1)
    # clareira (SE): sem árvores; tocos e arbustos
    reserva(160, 160, 62, 62)
    for y in range(160, 222):
        for x in range(160, 222):
            if not agua(x, y) and not col[I(x, y)] and ruido(x, y, 10, 8) > 0.3 and chao[I(x, y)] in range(MOSS, MOSS + 4): set_chao(x, y, GRASS)

    # mata fechada: árvores bloqueiam; arbustos não. Nunca sobre estradas, pontes e áreas reservadas
    for y in range(8, 236):
        for x in range(8, 232):
            if livre[y][x] or col[I(x, y)] or agua(x, y): continue
            if chao[I(x, y)] in range(SAND, SAND + 4) or chao[I(x, y)] in range(WOOD, WOOD + 4) or chao[I(x, y)] in range(STONE, STONE + 4): continue
            dens = 0.085 * (0.5 + ruido(x, y, 11, 5))
            if chao[I(x, y)] in range(BOG, BOG + 4): dens *= 0.35
            r1, r2, r3 = arv.random(), arv.random(), arv.random()
            if r1 < dens: deco[I(x, y)] = 2 if r2 < .45 else (1 if r2 < .85 else 3)
            elif r3 < 0.05: deco[I(x, y)] = 4
    for i, d in enumerate(deco):
        if d in (1, 2, 3): col[i] = 2
    # Árvore-Arco: troncos altos dos dois lados da ponte central
    for dy in (-12, -10, -8):
        for dx in (-4, 4):
            x, y = 120 + dx, int(rio(120)) + dy
            if not agua(x, y): deco[I(x, y)] = 1; col[I(x, y)] = 2
    arco(deco, col)
    # entrada e saída livres
    for y in list(range(226, 240)) + list(range(8, 22)):
        for x in range(114, 127):
            if chao[I(x, y)] not in range(ROCK, ROCK + 4): deco[I(x, y)] = 0; col[I(x, y)] = 0
    return chao, deco, col

# manchas geradas em retângulo (pântano, pedreira, clareira): [x0, y0, x1, y1, chãos a esfumar]
MANCHAS = [(14, 148, 96, 228, (BOG,)), (14, 24, 93, 87, (ASH,)), (160, 160, 221, 221, (GRASS,))]

AREAS = {
    "prata_palida": "20,20,92,92", "obsidiana_sangrenta": "20,20,92,92",             # pedreira (NO)
    "flor_cadaver": "20,150,95,226", "esporo_nevoa": "20,150,95,226",                 # pântano (SO)
    "escama_quimera": "150,14,226,92", "glandula_acida": "150,14,226,92",             # covil (NE)
    "madeira_sangue": "148,150,226,226", "ebano_retorcido": "148,150,226,226",        # clareira (SE)
}

def main():
    chao, deco, col = gerar()
    limpar(chao, col, var)
    irregular(chao, var, ruido, MANCHAS, MOSS)
    antigo = json.loads(TMJ.read_text(encoding="utf8"))
    base = [o for o in antigo["layers"][3]["objects"] if o["type"] != "coleta"]
    objs = list(base); nid = max(o["id"] for o in base) + 1
    for rec, area in AREAS.items():
        x0, y0, x1, y1 = (int(v) for v in area.split(","))
        for i in range(6):
            objs.append({"id": nid, "name": f"{rec}_{i + 1}", "type": "coleta", "point": True, "x": int(((x0 + x1) // 2 + .5) * 46), "y": int(((y0 + y1) // 2 + .5) * 46), "width": 0, "height": 0,
                         "properties": [{"name": "recurso_id", "type": "string", "value": rec}, {"name": "poi", "type": "bool", "value": True}, {"name": "area", "type": "string", "value": area}]})
            nid += 1
    antigo["layers"][0]["data"] = chao; antigo["layers"][1]["data"] = deco; antigo["layers"][2]["data"] = col
    antigo["layers"][3]["objects"] = objs; antigo["nextobjectid"] = nid
    TMJ.write_text(json.dumps(antigo, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    print("mapa gravado | bloqueados:", sum(col), "| árvores:", sum(1 for d in deco if d in (1, 2, 3)))

if __name__ == "__main__":
    main()
