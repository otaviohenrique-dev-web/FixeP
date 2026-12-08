"""Gera o mapa exclusivo da Orla de Cinzas (packages/server/data/mapas/orla_de_cinzas.tmj) e estende o atlas de chão
(assets/tiles/brasalume_ground_tiles.png) com os tiles novos: água, água rasa, cinza, terra queimada, rocha e madeira queimada.
Uso: python tools/gerar_mapa_orla.py   (na raiz do projeto). Determinístico: sempre o mesmo resultado.
Depois rode: npx tsx tools/ajustar_nos_orla.mts   (põe os pontos de coleta nas posições iniciais do servidor).
Orientação da grade: x cresce para leste (direita no esboço), y para o sul; no jogo a tela é girada 45 graus.
"""
import json, math, random
from pathlib import Path
from PIL import Image

from limpar_estruturas import limpar

RAIZ = Path(__file__).resolve().parent.parent
ATLAS = RAIZ / "assets/tiles/brasalume_ground_tiles.png"
TMJ = RAIZ / "packages/server/data/mapas/orla_de_cinzas.tmj"
W = H = 240
TW, TH = 64, 46

# ------------------------------------------------------------------ atlas: gids novos (49 em diante, 4 variações cada)
STONE, GRASS, SAND = 1, 17, 33
WATER, SHALLOW, ASH, BURNT, ROCK, WOOD, MOSS, BOG, VOID, OBSID, CRISTAL = 49, 53, 57, 61, 65, 69, 73, 77, 81, 85, 89

def hx(c): return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))

PALETAS = {
    "agua":   dict(base=["#2d5a82", "#295277", "#33648d"], marca="#5b92b8", tipo="onda"),
    "rasa":   dict(base=["#4d8f9c", "#56999f", "#488794"], marca="#d3e8e6", tipo="espuma"),
    "cinza":  dict(base=["#6d6963", "#625e58", "#77736c"], marca="#524e49", tipo="ponto", marca2="#88847c"),
    "queim":  dict(base=["#3d3935", "#35312e", "#46423d"], marca="#7a3b22", tipo="brasa", marca2="#2a2724"),
    "rocha":  dict(base=["#5a5760", "#4e4b55", "#67646e"], marca="#36343c", tipo="rachadura", marca2="#79767f"),
    "madeira": dict(base=["#5e4128", "#6c4b2e", "#52371f"], marca="#33210f", tipo="tabua", marca2="#2a2420"),
    "musgo":  dict(base=["#3b4a2c", "#344227", "#43532f"], marca="#29351f", tipo="ponto", marca2="#566a3b"),
    "vazio":  dict(base=["#0e0b18", "#120e1f", "#0a0813"], marca="#2a2144", tipo="ponto", marca2="#4b3d78"),
    "obsid":  dict(base=["#3a3446", "#332e3f", "#423b50"], marca="#242030", tipo="ponto", marca2="#5a5070"),
    "cristal": dict(base=["#5b3f8f", "#6a4aa3", "#4f3680"], marca="#2f1f52", tipo="rachadura", marca2="#c9b3ff"),
    "brejo":  dict(base=["#4a4a2c", "#41412a", "#545432"], marca="#2d2d1b", tipo="ponto", marca2="#6b6b3c"),
}
ORDEM = ["agua", "rasa", "cinza", "queim", "rocha", "madeira", "musgo", "brejo", "vazio", "obsid", "cristal"]

def estender_atlas():
    im = Image.open(ATLAS).convert("RGBA")
    if im.height >= 46 * 13:  # já estendido: recomeça do original (as 12 primeiras linhas)
        im = im.crop((0, 0, 256, 46 * 12))
    molde = im.crop((0, 4 * 46, 64, 5 * 46)).split()[3]  # losango do tile de grama
    out = Image.new("RGBA", (256, 46 * 23), (0, 0, 0, 0))
    out.paste(im, (0, 0))
    for n, nome in enumerate(ORDEM):
        p = PALETAS[nome]
        for v in range(4):
            rnd = random.Random(1000 * n + v)
            t = Image.new("RGBA", (64, 46), (0, 0, 0, 0)); px = t.load(); a = molde.load()
            # blocos de 4x3 px com três tons (manchas); depois detalhes
            grade = {(bx, by): rnd.choice([0, 0, 1, 2]) for bx in range(17) for by in range(16)}
            for y in range(46):
                for x in range(64):
                    if a[x, y] > 128:
                        px[x, y] = hx(p["base"][grade[(x // 4, y // 3)]]) + (255,)
            def pinta(x, y, cor):
                if 0 <= x < 64 and 0 <= y < 46 and a[x, y] > 128: px[x, y] = hx(cor) + (255,)
            tipo = p["tipo"]
            for _ in range(14):
                x, y = rnd.randrange(64), rnd.randrange(46)
                if tipo == "onda":
                    for d in range(3): pinta(x + d, y, p["marca"])
                elif tipo == "espuma":
                    pinta(x, y, p["marca"]); pinta(x + 1, y, p["marca"])
                elif tipo == "ponto":
                    pinta(x, y, p["marca"] if rnd.random() < .6 else p["marca2"])
                elif tipo == "brasa":
                    pinta(x, y, p["marca"] if rnd.random() < .12 else p["marca2"])
                elif tipo == "rachadura":
                    for d in range(4): pinta(x + d, y + (d // 2), p["marca"])
                    pinta(x + 1, y - 1, p["marca2"])
                elif tipo == "tabua":
                    pass
            if tipo == "tabua":
                for y in range(0, 46, 6):
                    for x in range(64): pinta(x, y, p["marca"])
                for _ in range(10): pinta(rnd.randrange(64), rnd.randrange(46), p["marca2"])
            k = n * 4 + v
            out.paste(t, ((k % 4) * 64, (12 + k // 4) * 46))
    out.save(ATLAS, optimize=True)

# ------------------------------------------------------------------ ruído
def hrand(x, y, s=0):
    h = (x * 374761393 + y * 668265263 + s * 2147483647) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((h ^ (h >> 16)) & 0xFFFF) / 65535.0

def ruido(x, y, esc, s=0):
    fx, fy = x / esc, y / esc; x0, y0 = int(math.floor(fx)), int(math.floor(fy)); tx, ty = fx - x0, fy - y0
    tx, ty = tx * tx * (3 - 2 * tx), ty * ty * (3 - 2 * ty)
    a, b = hrand(x0, y0, s), hrand(x0 + 1, y0, s); c, d = hrand(x0, y0 + 1, s), hrand(x0 + 1, y0 + 1, s)
    return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty

def var(x, y): return int(hrand(x, y, 7) * 4)

# ------------------------------------------------------------------ geometria
def costa(y): return 40 + 7 * math.sin(y / 19.0) + 4 * math.sin(y / 7.3 + 1.7) + 2 * math.sin(y / 3.1)
def borda_leste(y): return 208 + 5 * math.sin(y / 11 + .5) + 3 * math.sin(y / 4.3)
def estrada(y):
    k = min(1.0, max(0.0, (min(y - 14, 232 - y)) / 28.0))
    return 120 + 9 * math.sin((y - 120) / 38.0) * k

# peças grandes: (código na camada de decoração, x, y, meia largura e meia altura da base bloqueada, em pixels da tela)
# aldeia de pescadores queimada: 10 casa, 11 cabana, 12 cais (na beira da água), 13 barco virado
ALDEIA = [(10, 80, 198, 105, 60), (11, 88, 207, 85, 50), (10, 77, 209, 105, 60), (11, 63, 190, 85, 50), (11, 85, 216, 85, 50),
          *[(c, int(costa(y)) + d, y, 80, 40) for c, y, d in ((12, 198, 2), (13, 212, 4), (13, 106, 4), (13, 141, 4))]]

def marcos(deco, col):
    for codigo, cx, cy, a, b in ((6, int(costa(121)) + 5, 122, 140, 62), (7, int(costa(52)) + 5, 52, 75, 50),
                                 (8, 194, 51, 100, 55), (9, 163, 131, 95, 48), *ALDEIA):
        for dy in range(-7, 8):
            for dx in range(-7, 8):
                sx, sy = (dx - dy) * 32, (dx + dy) * 23
                i = (cy + dy) * W + cx + dx
                if deco[i] in (1, 2, 3, 4) and (sx / 220) ** 2 + (sy / 150) ** 2 <= 1:  # sem árvore em volta
                    if deco[i] != 4: col[i] = 0
                    deco[i] = 0
                if a and (sx / a) ** 2 + (sy / b) ** 2 <= 1: col[i] = 1
        if codigo == 12:  # cais: comprido no eixo x (da praia para a água)
            for dx in range(-2, 3): col[cy * W + cx + dx] = 1
        deco[cy * W + cx] = codigo

def gerar():
    chao = [0] * (W * H); deco = [0] * (W * H); col = [0] * (W * H)
    I = lambda x, y: y * W + x
    dentro = lambda x, y: 0 <= x < W and 0 <= y < H
    liso = [[None] * W for _ in range(H)]  # marcas de "não colocar árvore" (estradas, estruturas)
    livre = [[False] * W for _ in range(H)]

    def set_chao(x, y, base, bloq=False, forte=True):
        if not dentro(x, y): return
        chao[I(x, y)] = base + var(x, y)
        if bloq: col[I(x, y)] = 1
        elif forte: col[I(x, y)] = 0
        if forte: deco[I(x, y)] = 0

    # base: terra cinzenta com manchas queimadas, praia, mar e paredão
    for y in range(H):
        cx = costa(y); ex = borda_leste(y)
        for x in range(W):
            if x < cx - 5: set_chao(x, y, WATER, True)
            elif x < cx: set_chao(x, y, SHALLOW, True)
            elif x < cx + 8 + 2 * math.sin(y / 5.0): set_chao(x, y, SAND)
            elif x >= ex: set_chao(x, y, ROCK, True)
            else:
                n = ruido(x, y, 9, 1) + 0.4 * ruido(x, y, 3, 2)
                set_chao(x, y, BURNT if n > 1.02 else ASH)
    # bordas norte e sul: rocha, exceto o corredor da estrada
    for y in list(range(0, 12)) + list(range(237, H)):
        for x in range(W):
            if abs(x - 120) > 4: set_chao(x, y, ROCK, True)
    # paredão leste com recortes (falésias): rochedos soltos no piso da mina
    rnd = random.Random(42)
    for _ in range(90):
        y = rnd.randrange(20, 225); x = int(borda_leste(y)) - rnd.randrange(2, 17)
        for dx in range(rnd.choice([1, 2, 2, 3])):
            for dy in range(rnd.choice([1, 2, 2])):
                set_chao(x + dx, y + dy, ROCK, True)

    def caminho(pts, larg, base=SAND, passos=None):
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2) or 1
            for i in range(n + 1):
                x = x0 + (x1 - x0) * i / n; y = y0 + (y1 - y0) * i / n
                for dx in range(-larg, larg + 1):
                    for dy in range(-larg, larg + 1):
                        if math.hypot(dx, dy) <= larg + .3:
                            xx, yy = int(round(x)) + dx, int(round(y)) + dy
                            if dentro(xx, yy) and chao[I(xx, yy)] not in range(WATER, WATER + 8):
                                set_chao(xx, yy, base)
                                livre[yy][xx] = True

    # estrada principal (de y 238 a y 8)
    caminho([(round(estrada(y)), y) for y in range(238, 7, -2)], 2)
    for y in range(8, 240):  # largura 5 firme
        for dx in range(-2, 3): livre[y][int(round(estrada(y))) + dx] = True
    # desvios: laço oeste (aldeia queimada) e laço leste (campo de ossadas); ramal do forte
    rx = lambda y: round(estrada(y))
    caminho([(rx(172), 172), (98, 178), (80, 190), (66, 204), (72, 218), (92, 224), (rx(224), 224)], 1)
    caminho([(rx(128), 128), (148, 124), (164, 110), (180, 128), (172, 148), (rx(150), 150)], 1)
    caminho([(rx(62), 62), (150, 62), (176, 64)], 1)
    caminho([(rx(100), 100), (88, 96), (62, 98)], 1)   # trilha da estrada até o cemitério de naufrágios na praia

    def bloco(x0, y0, w, h, base, bloq):
        for y in range(y0, y0 + h):
            for x in range(x0, x0 + w): set_chao(x, y, base, bloq)
    def reserva(x0, y0, w, h):
        for y in range(y0, y0 + h):
            for x in range(x0, x0 + w):
                if dentro(x, y): livre[y][x] = True

    def casa(x0, y0, w, h, porta):  # casa queimada: paredes de madeira carbonizada, piso de pedra, uma porta
        bloco(x0, y0, w, h, STONE, False)
        for x in range(x0, x0 + w):
            set_chao(x, y0, WOOD, True); set_chao(x, y0 + h - 1, WOOD, True)
        for y in range(y0, y0 + h):
            set_chao(x0, y, WOOD, True); set_chao(x0 + w - 1, y, WOOD, True)
        px, py = {"S": (x0 + w // 2, y0 + h - 1), "N": (x0 + w // 2, y0), "E": (x0 + w - 1, y0 + h // 2), "W": (x0, y0 + h // 2)}[porta]
        set_chao(px, py, STONE, False)
        for _ in range(3):  # buracos no telhado/paredes: ruína
            set_chao(rnd.randrange(x0, x0 + w), rnd.choice([y0, y0 + h - 1]), BURNT, False)
        reserva(x0 - 2, y0 - 2, w + 4, h + 4)

    # aldeia de pescadores queimada (dentro do laço oeste)
    for (x0, y0, w, h, p) in [(70, 192, 6, 5, "E"), (80, 199, 5, 6, "N"), (72, 205, 6, 5, "E"), (63, 199, 5, 5, "E"), (80, 211, 6, 5, "N")]:
        casa(x0, y0, w, h, p)
    # forte em ruínas do Rei Ossudo (nordeste, fora da rota): anel de rocha com duas passagens
    fx0, fy0, fw, fh = 176, 46, 24, 20
    bloco(fx0, fy0, fw, fh, STONE, False)
    for x in range(fx0, fx0 + fw):
        set_chao(x, fy0, ROCK, True); set_chao(x, fy0 + fh - 1, ROCK, True)
    for y in range(fy0, fy0 + fh):
        set_chao(fx0, y, ROCK, True); set_chao(fx0 + fw - 1, y, ROCK, True)
    for gx, gy in [(fx0, fy0 + 10), (fx0, fy0 + 11), (fx0 + 10, fy0 + fh - 1), (fx0 + 11, fy0 + fh - 1), (fx0 + 6, fy0), (fx0 + fw - 1, fy0 + 7)]:
        set_chao(gx, gy, STONE, False)  # portões e brechas
    for tx, ty in [(fx0 + 3, fy0 + 4), (fx0 + 3, fy0 + 5), (fx0 + 15, fy0 + 12), (fx0 + 16, fy0 + 12), (fx0 + 8, fy0 + 7)]:
        bloco(tx, ty, 2, 2, ROCK, True)  # colunas caídas
    reserva(fx0 - 3, fy0 - 3, fw + 6, fh + 6)
    # farol na praia, ao norte: base de rocha 3x3 sobre um calçamento
    lx, ly = int(costa(52)) + 5, 52
    bloco(lx - 3, ly - 3, 7, 7, STONE, False); bloco(lx - 1, ly - 1, 3, 3, ROCK, True)
    reserva(lx - 5, ly - 5, 11, 11)
    # cemitério de naufrágios: cascos de madeira encalhados na praia
    for i, (wy, comp, vert) in enumerate([(104, 6, 0), (112, 5, 1), (121, 7, 0), (130, 5, 1), (139, 6, 0), (148, 5, 1)]):
        wx = int(costa(wy)) + 2 + (i % 3)
        for k in range(comp):
            set_chao(wx + (0 if vert else k), wy + (k if vert else 0), WOOD, True)
            set_chao(wx + (1 if vert else k), wy + ((k) if vert else 1), WOOD, True) if k % 2 == 0 else None
        reserva(wx - 1, wy - 1, 9, 9)

    arv = random.Random(5)
    # vegetação: mata morta (cipreste e bétula) a oeste da estrada; árvores esparsas no resto; arbustos
    for y in range(14, 232):
        for x in range(4, 206):
            if livre[y][x] or (chao[I(x, y)] - 1) // 4 * 4 + 1 not in (ASH, BURNT, SAND) or abs(x - estrada(y)) < 5: continue
            if x < costa(y) + 6: continue
            dens = 0.012
            if 64 <= x <= 114 and 28 <= y <= 152: dens = 0.16 * (0.4 + ruido(x, y, 12, 5))
            r1, r2, r3 = arv.random(), arv.random(), arv.random()
            if r1 < dens: deco[I(x, y)] = 2 if r2 < .5 else (3 if r2 < .85 else 1)
            elif r3 < 0.02 + (0.05 if 64 <= x <= 114 else 0): deco[I(x, y)] = 4
    # árvores bloqueiam; arbustos não
    for i, d in enumerate(deco):
        if d in (1, 2, 3): col[i] = 2
    # praia vira passagem livre mesmo depois da vegetação; garante o corredor e a entrada
    for y in range(8, 240):
        for dx in range(-3, 4):
            x = int(round(estrada(y))) + dx
            deco[I(x, y)] = 0
    for y in range(226, 240):
        for x in range(114, 127): deco[I(x, y)] = 0; col[I(x, y)] = 0 if chao[I(x, y)] not in range(ROCK, ROCK + 4) else 1
    for y in range(8, 20):
        for x in range(114, 127): deco[I(x, y)] = 0

    return chao, deco, col

# ------------------------------------------------------------------ nós de coleta (as posições finais saem de tools/ajustar_nos_orla.mts)
AREAS = {  # recurso -> retângulo [x0, y0, x1, y1] em tiles
    "pedra_solta": "28,40,64,225", "fibra_silvestre": "28,40,64,225", "resto_carcaca": "28,40,64,225", "galho_caido": "28,40,64,225",  # praia (mãos vazias)
    "ferro_bruto": "188,24,212,215", "pedra_negra": "188,24,212,215",                                                                  # falésias e mina
    "madeira_podre": "66,24,112,150", "tronco_cinzento": "66,24,112,150", "musgo_cinzento": "66,24,112,150", "erva_cicuta": "66,24,112,150",  # mata morta
    "couro_rasgado": "135,86,184,176", "osso_fendido": "135,86,184,176",                                                              # campo de ossadas
}

def main():
    estender_atlas()
    chao, deco, col = gerar()
    limpar(chao, col, var, madeira=True)
    marcos(deco, col)
    antigo = json.loads(TMJ.read_text(encoding="utf8"))
    base = [o for o in antigo["layers"][3]["objects"] if o["type"] != "coleta"]
    objs = list(base); nid = max(o["id"] for o in base) + 1
    for rec, area in AREAS.items():
        x0, y0, x1, y1 = (int(v) for v in area.split(","))
        for i in range(12):
            tx, ty = (x0 + x1) // 2, (y0 + y1) // 2
            objs.append({"id": nid, "name": f"{rec}_{i + 1}", "type": "coleta", "point": True, "x": int((tx + .5) * 46), "y": int((ty + .5) * 46), "width": 0, "height": 0,
                         "properties": [{"name": "recurso_id", "type": "string", "value": rec}, {"name": "poi", "type": "bool", "value": True}, {"name": "area", "type": "string", "value": area}]})
            nid += 1
    antigo["layers"][0]["data"] = chao; antigo["layers"][1]["data"] = deco; antigo["layers"][2]["data"] = col
    antigo["layers"][3]["objects"] = objs; antigo["nextobjectid"] = nid
    TMJ.write_text(json.dumps(antigo, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
    print("mapa gravado:", TMJ, "| bloqueados:", sum(col), "| árvores:", sum(1 for d in deco if d in (1, 2, 3)))

if __name__ == "__main__":
    main()
