"""Relevo das zonas: platôs com barranco, subidos por uma ou mais rampas. O combate continua plano no servidor; o barranco é parede na linha da beirada.
Grava a camada "altura" (em pixels de tela, por tile) no .tmj . O servidor barra o passo entre alturas diferentes. Uso: python tools/relevo.py   (idempotente)."""
import json, math
from pathlib import Path

W = H = 240
ALTO, PASSO = 60, 6  # altura do platô e quanto a rampa desce por tile
RAIZ = Path(__file__).resolve().parent.parent

# zona -> platôs (cx, cy, raio x, raio y, lados com rampa separados por espaço: "x" desce para baixo-direita, "y" para baixo-esquerda, "-x", "-y")
# A câmera só mostra os degraus de "x" e "y": todo platô começa por um deles; "-x" e "-y" são passagens extras pelos fundos.
PLATOS = {
    "orla_de_cinzas": [(150, 214, 13, 10, "y x"), (168, 188, 14, 11, "y x -x"), (148, 90, 12, 10, "y x"), (176, 92, 13, 13, "y x -y"),
                       (146, 34, 12, 9, "y x"), (97, 214, 8, 9, "x y"), (96, 62, 12, 14, "x y -x")],
    # Bosque: cristas compridas (diferente dos platôs redondos da Orla), ladeando o rio e as estradas, e os outeiros da pedreira e do covil.
    "bosque_retorcido": [(95, 142, 18, 7, "y x -y"), (145, 140, 7, 18, "x y -x"), (28, 112, 9, 20, "x y -y"), (214, 108, 8, 20, "y x -x"),
                         (95, 78, 7, 16, "x y -x"), (145, 76, 16, 7, "y x -y"), (62, 30, 18, 8, "y x"), (150, 30, 14, 9, "y x -x"),
                         (140, 180, 12, 8, "x y"), (212, 178, 9, 14, "y x")],
}

# onde o relevo não entra (x, y, raio): a chegada e os grupos de inimigos de packages/shared/src/zones.ts (sem desvio automático, o barranco prende)
PROTEGIDOS = {
    "orla_de_cinzas": [(120, 235, 36), (100, 200, 10), (145, 205, 10), (75, 200, 12), (150, 165, 11), (55, 130, 11), (85, 120, 13),
                       (165, 125, 15), (198, 150, 11), (85, 70, 13), (50, 60, 9), (200, 70, 11), (130, 40, 13)],
    "bosque_retorcido": [(120, 235, 36), (95, 205, 11), (150, 205, 11), (55, 185, 14), (190, 190, 12), (120, 160, 10), (45, 140, 12),
                         (195, 140, 12), (80, 95, 12), (160, 95, 12), (55, 55, 14), (110, 60, 12), (175, 65, 12), (120, 48, 10), (192, 30, 14)],
}

def gerar_alturas(platos, livre_de, pes=None):
    alt = [0] * (W * H)
    for cx, cy, rx, ry, lado in platos:
        topo = set()
        for y in range(cy - ry - 2, cy + ry + 3):
            for x in range(cx - rx - 2, cx + rx + 3):
                a = math.atan2(y - cy, x - cx)
                ondula = 1 + 0.12 * math.sin(a * 3 + cx) + 0.07 * math.sin(a * 7 + cy)
                if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= ondula ** 2 and not livre_de(x, y): topo.add((x, y))
        # tira pontas finas: fica só o que cabe num bloco 3x3 inteiro do platô
        blocos = [(x, y) for x, y in topo if all((x + i, y + j) in topo for i in (-1, 0, 1) for j in (-1, 0, 1))]
        topo = {(x + i, y + j) for x, y in blocos for i in (-1, 0, 1) for j in (-1, 0, 1)}
        rampas = []
        for nome in lado.split():
            dx, dy = {"x": (1, 0), "-x": (-1, 0), "y": (0, 1), "-y": (0, -1)}[nome]
            # as 5 fileiras da rampa começam na mesma linha: a ponta mais saliente do platô nessa faixa
            faixa = [(cx + abs(dy) * k, cy + abs(dx) * k) for k in range(-2, 3)]
            def sai(x, y):
                n = 0
                while (x + dx * (n + 1), y + dy * (n + 1)) in topo: n += 1
                return n
            borda = max(sai(x, y) for x, y in faixa)
            for x, y in faixa:
                for n in range(borda + 1): topo.add((x + dx * n, y + dy * n))
            rampas.append((dx, dy, faixa, borda))
        # só a parte ligada ao centro (recortes por estrada ou praia podem soltar pedaços)
        liga = {(cx, cy)} & topo; fila = list(liga)
        for x, y in fila:
            for v in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                if v in topo and v not in liga: liga.add(v); fila.append(v)
        for x, y in liga: alt[y * W + x] = ALTO
        for dx, dy, faixa, borda in rampas:
            for x, y in faixa:
                for n, h in enumerate(range(ALTO - PASSO, 0, -PASSO), 1):
                    i = (y + dy * (borda + n)) * W + x + dx * (borda + n)
                    alt[i] = max(alt[i], h)
            if pes is not None:  # o tile do chão logo depois da rampa
                x, y = faixa[2]; n = borda + ALTO // PASSO
                torto = len(liga) < 0.75 * math.pi * rx * ry  # recortado demais (sobra passarela fina até a rampa): recusado
                pes.append(-1 if torto else (y + dy * n) * W + x + dx * n)
    return alt

def alcance(col, alt):
    """Tiles alcançáveis a pé desde a chegada, sem atravessar barranco."""
    v = {235 * W + 120}; f = list(v)
    for i in f:
        for j in (i - 1, i + 1, i - W, i + W):
            if 0 <= j < W * H and j not in v and col[j] != 1 and abs(alt[i] - alt[j]) <= PASSO * 2: v.add(j); f.append(j)
    return v

def beiradas(alt):
    """Tiles do lado alto de um desnível maior que um passo de rampa."""
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            h = alt[y * W + x]
            if h and any(h - alt[j] > PASSO * 2 for j in (y * W + x - 1, y * W + x + 1, (y - 1) * W + x, (y + 1) * W + x)): yield y * W + x

def aplicar(mapa, platos, protegidos=()):
    camadas = {c["name"]: c for c in mapa["layers"]}
    chao, deco, col = (camadas[n]["data"] for n in ("chao", "decoracao", "colisao"))
    objetos = camadas["pontos"]["objects"]
    anterior = camadas.get("altura")
    if anterior:  # desfaz a colisão das beiradas antigas antes de refazer
        for i in anterior["bloqueadas"]:
            if col[i] == 1: col[i] = 0
        mapa["layers"].remove(anterior)
    AREIA = 33
    fixos = [(i % W, i // W, 8) for i, d in enumerate(deco) if d >= 5] + [(int(o["x"] // 46), int(o["y"] // 46), 3) for o in objetos] + list(protegidos)
    def livre_de(x, y):  # sem relevo sobre estradas, praia, água, paredão, peças grandes, portais e nós de coleta
        if not (4 <= x < W - 4 and 12 <= y < H - 12): return True
        for j in (-2, 0, 2):
            for k in (-2, 0, 2):
                g = (chao[(y + j) * W + x + k] - 1) // 4 * 4 + 1
                if g in (AREIA, 49, 53, 65, 69, 81): return True
        return any(abs(x - fx) <= r and abs(y - fy) <= r for fx, fy, r in fixos)
    pontos = [int(o["y"] // 46) * W + int(o["x"] // 46) for o in objetos]
    alt = [0] * (W * H)
    inicio = alcance(col, alt)
    def serve(novo, pes):  # a rampa e o platô não cobrem nada proibido, não encostam em outro platô e nenhum ponto fica bloqueado ou isolado
        tiles = [i for i, h in enumerate(novo) if h]
        if sum(1 for i in tiles if novo[i] == ALTO) < 80: return False
        if any(livre_de(i % W, i // W) or alt[i + d] for i in tiles for d in (0, -2, 2, -2 * W, 2 * W)): return False
        junto = [max(a, b) for a, b in zip(alt, novo)]
        chega = alcance(col, junto)
        return all(i in chega for i in pes) and all(i in chega for i in pontos if i in inicio) and len(inicio - chega) < 80
    desvios = sorted(((dx, dy) for dx in range(-30, 31, 2) for dy in range(-30, 31, 2)), key=lambda d: math.hypot(*d))
    for cx, cy, rx, ry, lado in platos:
        achou = None
        lados = lado.split()
        for n in range(len(lados), 0, -1):  # sem espaço para todas as rampas, tenta com menos antes de desistir do platô
            for menos in (0, 2, 4):
                for dx, dy in desvios:
                    if not (30 <= cx + dx < W - 30 and 26 <= cy + dy < H - 26): continue
                    pes = []
                    novo = gerar_alturas([(cx + dx, cy + dy, rx - menos, ry - menos, " ".join(lados[:n]))], livre_de, pes)
                    if serve(novo, pes): achou = novo; print("plato", (cx + dx, cy + dy), "entradas:", n); break
                if achou: break
            if achou: break
        if achou: alt = [max(a, b) for a, b in zip(alt, achou)]
        else: print("sem lugar para o platô", cx, cy)
    for i in beiradas(alt):  # sem vegetação pendurada na beirada
        if deco[i] in (1, 2, 3, 4):
            deco[i] = 0
            if col[i] == 2: col[i] = 0
    novas = []
    mapa["layers"].append({"id": max(c.get("id", 0) for c in mapa["layers"]) + 1, "name": "altura", "type": "tilelayer", "width": W, "height": H,
                           "x": 0, "y": 0, "opacity": 1, "visible": False, "data": alt, "bloqueadas": novas})
    return alt, novas

# Fenda: ilhas inteiras em alturas diferentes, subindo para o norte, com a rampa ao longo das pontes.
# A borda das ilhas já é abismo, então não nasce barranco no meio de área de luta.
ALTURA_ILHAS = {"sul": 0, "so": 12, "se": 12, "o": 24, "l": 24, "altar": 42, "no": 42, "ne": 42, "norte": 60}

def fenda():
    from gerar_mapa_fenda import ILHAS, PONTES, VOID
    p = RAIZ / "packages/server/data/mapas/fenda_do_eclipse.tmj"
    txt = p.read_text(encoding="utf8"); mapa = json.loads(txt)
    mapa["layers"] = [c for c in mapa["layers"] if c["name"] != "altura"]
    chao = mapa["layers"][0]["data"]
    borda = {n: r * 1.14 + 1 for n, (_, _, r) in ILHAS.items()}  # raio máximo do contorno irregular
    alt = [0] * (W * H)
    for i, g in enumerate(chao):
        if VOID <= g < VOID + 4: continue
        x, y = i % W, i // W
        ilha = next((n for n, (cx, cy, _) in ILHAS.items() if math.hypot(x - cx, y - cy) <= borda[n]), None)
        if ilha: alt[i] = ALTURA_ILHAS[ilha]; continue
        melhor = (1e9, 0)  # (distância até a ponte, altura naquele ponto dela)
        for a, b in PONTES:
            (x0, y0, _), (x1, y1, _) = ILHAS[a], ILHAS[b]
            comp = math.hypot(x1 - x0, y1 - y0)
            s = max(0.0, min(comp, ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / comp))
            d = math.hypot(x - x0 - (x1 - x0) * s / comp, y - y0 - (y1 - y0) * s / comp)
            t = max(0.0, min(1.0, (s - borda[a]) / (comp - borda[a] - borda[b])))
            if d < melhor[0]: melhor = (d, round(ALTURA_ILHAS[a] + (ALTURA_ILHAS[b] - ALTURA_ILHAS[a]) * t))
        alt[i] = melhor[1]
    mapa["layers"].append({"id": max(c.get("id", 0) for c in mapa["layers"]) + 1, "name": "altura", "type": "tilelayer", "width": W, "height": H,
                           "x": 0, "y": 0, "opacity": 1, "visible": False, "data": alt, "bloqueadas": []})
    p.write_text(json.dumps(mapa, ensure_ascii=False, separators=(",", ":")) + ("\n" if txt.endswith("\n") else ""), encoding="utf8", newline="\n")
    col = mapa["layers"][2]["data"]
    print("fenda_do_eclipse | altos:", sum(1 for h in alt if h), "| tiles que deixaram de ser alcançáveis:", len(alcance(col, [0] * (W * H)) - alcance(col, alt)))

def main():
    for nome, platos in PLATOS.items():
        p = RAIZ / f"packages/server/data/mapas/{nome}.tmj"
        txt = p.read_text(encoding="utf8"); mapa = json.loads(txt)
        col = mapa["layers"][2]["data"]
        antes = alcance(col, [0] * (W * H))
        alt, novas = aplicar(mapa, platos, PROTEGIDOS.get(nome, ()))
        isolados = [i for i in antes - alcance(col, alt) if col[i] != 1]
        bloq = next(c for c in mapa["layers"] if c["name"] == "altura")["bloqueadas"]
        for i in isolados:  # bolsões fechados pelo barranco: bloqueia, para nada nascer onde ninguém chega
            if col[i] == 0: col[i] = 1; bloq.append(i)
        p.write_text(json.dumps(mapa, ensure_ascii=False, separators=(",", ":")) + ("\n" if txt.endswith("\n") else ""), encoding="utf8", newline="\n")
        print(nome, "| tiles altos:", sum(1 for h in alt if h == ALTO), "| beiradas:", sum(1 for _ in beiradas(alt)), "| isolados:", len(isolados), [(i % W, i // W) for i in isolados][:8])

if __name__ == "__main__":
    main()
    fenda()
