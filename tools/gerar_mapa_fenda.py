"""Gera o mapa exclusivo da Fenda do Eclipse (packages/server/data/mapas/fenda_do_eclipse.tmj).
Antes (uma vez, ou se o atlas mudar): python -c "import sys; sys.path.insert(0,'tools'); import gerar_mapa_orla as g; g.estender_atlas()"
Uso: python tools/gerar_mapa_fenda.py ; depois: npx tsx tools/ajustar_nos_fenda.mts
Esboço: ilhas de rocha sobre o abismo. Um anel de sete ilhas se liga ao altar central (reservado ao world boss) por pontes;
única saída ao sul. Coleta de grau 3, uma ilha por profissão; o Soberano das Catacumbas fica na ilha do norte (etapa 2).
"""
import json, math, random, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from gerar_mapa_orla import (ROCK, BURNT, STONE, VOID, OBSID, CRISTAL, ASH, ruido, var, W, H)

from limpar_estruturas import limpar

RAIZ = Path(__file__).resolve().parent.parent
TMJ = RAIZ / "packages/server/data/mapas/fenda_do_eclipse.tmj"

# (nome, cx, cy, raio)
ILHAS = {
    "sul":     (120, 212, 16),   # chegada
    "so":      (58, 168, 19),    # floresta petrificada (madeira)
    "se":      (182, 168, 19),   # ruínas suspensas (ervas)
    "o":       (44, 104, 19),    # campo de cristais (minério)
    "l":       (196, 104, 19),   # ossário (peles)
    "no":      (66, 44, 16),
    "ne":      (174, 44, 16),
    "norte":   (120, 30, 19),    # Soberano das Catacumbas
    "altar":   (120, 108, 15),   # altar central (world boss, reservado)
}
PONTES = [("sul", "so"), ("sul", "se"), ("sul", "altar"), ("so", "o"), ("se", "l"), ("o", "no"), ("l", "ne"), ("no", "norte"), ("ne", "norte"),
          ("o", "altar"), ("l", "altar"), ("altar", "norte")]

def gerar():
    chao = [VOID + (x * 7 + y * 13) % 4 for y in range(H) for x in range(W)]
    deco = [0] * (W * H); col = [1] * (W * H)
    I = lambda x, y: y * W + x
    dentro = lambda x, y: 0 <= x < W and 0 <= y < H
    livre = [[False] * W for _ in range(H)]
    rnd = random.Random(31); arv = random.Random(13)
    ilha_de = {}  # tile -> nome (para decorar por ilha)

    def piso(x, y, base, bloq=False):
        if not dentro(x, y): return
        chao[I(x, y)] = base + var(x, y); col[I(x, y)] = 1 if bloq else 0; deco[I(x, y)] = 0

    # ilhas: contorno irregular
    for nome, (cx, cy, r) in ILHAS.items():
        for y in range(cy - r - 4, cy + r + 5):
            for x in range(cx - r - 4, cx + r + 5):
                if not dentro(x, y): continue
                a = math.atan2(y - cy, x - cx)
                raio = r * (0.86 + 0.28 * ruido(int(math.cos(a) * 9 + 50), int(math.sin(a) * 9 + 50), 3, 5))
                if math.hypot(x - cx, y - cy) <= raio:
                    n = ruido(x, y, 7, 2)
                    piso(x, y, BURNT if n < 0.34 else OBSID); ilha_de[(x, y)] = nome
    # pontes (largura 3), retas de centro a centro
    for a, b in PONTES:
        (x0, y0, _), (x1, y1, _) = ILHAS[a], ILHAS[b]
        n = int(max(abs(x1 - x0), abs(y1 - y0)) * 2)
        for i in range(n + 1):
            x = x0 + (x1 - x0) * i / n; y = y0 + (y1 - y0) * i / n
            for dx in range(-1, 2):
                for dy in range(-1, 2):
                    xx, yy = int(round(x)) + dx, int(round(y)) + dy
                    if dentro(xx, yy) and (xx, yy) not in ilha_de: piso(xx, yy, ASH); livre[yy][xx] = True
    # saída sul: ponte larga de 5 até o portal
    for y in range(220, 240):
        for x in range(118, 123): piso(x, y, ASH); livre[y][x] = True
    for y in range(226, 240):
        for x in range(114, 127):
            if abs(x - 120) <= 2: continue
    def reserva(cx, cy, r):
        for y in range(cy - r, cy + r + 1):
            for x in range(cx - r, cx + r + 1):
                if dentro(x, y) and math.hypot(x - cx, y - cy) <= r: livre[y][x] = True

    # caminhos livres: centro de cada ilha e pontes
    for nome, (cx, cy, r) in ILHAS.items(): reserva(cx, cy, 4)
    # altar: anel de rocha com quatro passagens, piso de pedra no centro
    cx, cy, r = ILHAS["altar"]
    for y in range(cy - 10, cy + 11):
        for x in range(cx - 10, cx + 11):
            d = math.hypot(x - cx, y - cy)
            if d <= 7: piso(x, y, STONE)
            elif d <= 8.4 and not (abs(x - cx) <= 1 or abs(y - cy) <= 1): piso(x, y, ROCK, True)
    reserva(cx, cy, 9)
    # ilha dos cristais (O): piso de cristal e rochedos
    cx, cy, r = ILHAS["o"]
    for (x, y), nm in list(ilha_de.items()):
        if nm == "o" and ruido(x, y, 5, 8) > 0.5: piso(x, y, CRISTAL)
    for _ in range(26):
        x, y = cx + rnd.randrange(-r, r), cy + rnd.randrange(-r, r)
        if ilha_de.get((x, y)) == "o" and math.hypot(x - cx, y - cy) > 5: piso(x, y, ROCK, True)
    # ossário (L): lajes de rocha em fileiras
    cx, cy, r = ILHAS["l"]
    for k in range(-3, 4):
        for j in (-9, -3, 3, 9):
            x, y = cx + k * 4 + 1, cy + j
            if ilha_de.get((x, y)) == "l" and abs(k) > 0: piso(x, y, ROCK, True); piso(x + 1, y, ROCK, True)
    # ruínas suspensas (SE): blocos de rocha quebrados
    cx, cy, r = ILHAS["se"]
    for _ in range(18):
        x, y = cx + rnd.randrange(-r, r), cy + rnd.randrange(-r, r)
        if ilha_de.get((x, y)) == "se" and math.hypot(x - cx, y - cy) > 5:
            for dx in range(rnd.choice([1, 2, 3])):
                for dy in range(rnd.choice([1, 2])): piso(x + dx, y + dy, ROCK, True)
    # ilha do Soberano (N): arena de pedra com colunas
    cx, cy, r = ILHAS["norte"]
    for y in range(cy - 9, cy + 10):
        for x in range(cx - 9, cx + 10):
            d = math.hypot(x - cx, y - cy)
            if d <= 8: piso(x, y, STONE)
    for ang in range(0, 360, 45):
        x, y = cx + round(math.cos(math.radians(ang)) * 8), cy + round(math.sin(math.radians(ang)) * 8)
        piso(x, y, ROCK, True); piso(x + 1, y, ROCK, True)
    reserva(cx, cy, 9)
    # floresta petrificada (SO): árvores secas (tingidas pelo véu da zona preta)
    for (x, y), nm in ilha_de.items():
        if nm == "so" and not livre[y][x] and col[I(x, y)] == 0 and arv.random() < 0.20: deco[I(x, y)] = 2 if arv.random() < .6 else 3
        elif nm in ("no", "ne", "o", "l", "se") and not livre[y][x] and col[I(x, y)] == 0 and arv.random() < 0.015: deco[I(x, y)] = 4
    for i, d in enumerate(deco):
        if d in (1, 2, 3): col[i] = 2
    # a chegada e o corredor ficam sempre livres
    for y in range(204, 240):
        for x in range(116, 125):
            if chao[I(x, y)] not in range(VOID, VOID + 4): deco[I(x, y)] = 0; col[I(x, y)] = 0
    return chao, deco, col

AREAS = {  # ilha de cada profissão (retângulo da ilha)
    "estilhaco_eclipse": "26,86,62,122", "minerio_alma": "26,86,62,122",                 # cristais (O)
    "lagrima_mandragora": "164,150,200,186", "lotus_vazio": "164,150,200,186",           # ruínas suspensas (SE)
    "coracao_petrificado": "178,86,214,122", "pele_demonio": "178,86,214,122",           # ossário (L)
    "raiz_arvore_forca": "40,150,76,186", "cerne_petrificado": "40,150,76,186",          # floresta petrificada (SO)
}

def main():
    chao, deco, col = gerar()
    limpar(chao, col, var)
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
    print("mapa gravado | livres:", W * H - sum(col), "| árvores:", sum(1 for d in deco if d in (1, 2, 3)))

if __name__ == "__main__":
    main()
