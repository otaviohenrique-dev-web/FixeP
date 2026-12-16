"""Pós-processo do paper-doll: 512 -> 128 px com a MESMA escala e deslocamento para todas as camadas e frames
(pés em (64,104)), paletas (corpo+cabelo / todo o equipamento) somando <= 32 cores, contorno de 1 px, camadas de acento
em branco (o jogo pinta com a cor da raridade), folhas + JSON por camada, ordem de desenho por direção (ordem.json) e
prévias de jogo: sem equipamento, cada peça vestida sozinha e o conjunto completo.
Uso: python pos_camadas.py <render> <saida> [cor_acento_hex] [--camadas <pasta>]   (padrão: laranja #ff9a4d das referências)
--camadas: além das folhas de prévia, grava os atlas APARADOS do jogo (marco M2) em <pasta>/<slot>_<variante>_<posset>_loco.png|json,
quadros 128x128 com `spriteSourceSize`, nomes `anim_dir_NN` (ver docs/PERSONAGENS_MODULARES.md §2.1)."""
import sys, os, json
from PIL import Image, ImageFilter, ImageChops
OPCOES_COM_VALOR = ("--camadas", "--classe")
ARGS = [a for i, a in enumerate(sys.argv) if i and a not in OPCOES_COM_VALOR and not (i > 1 and sys.argv[i - 1] in OPCOES_COM_VALOR)]
CLASSE = sys.argv[sys.argv.index("--classe") + 1] if "--classe" in sys.argv else "warrior"   # warrior | archer (M6)
CAMADAS_OUT = sys.argv[sys.argv.index("--camadas") + 1] if "--camadas" in sys.argv else None
R, OUT = ARGS[0], ARGS[1]
COR_ACENTO = tuple(int((ARGS[2] if len(ARGS) > 2 else "ff9a4d")[i:i + 2], 16) for i in (0, 2, 4))
os.makedirs(OUT, exist_ok=True)
SEM_ACENTO = ("roupa", "elmo") if CLASSE in ("mage", "archer") else ("roupa",)   # peças sem camada de acento (o capuz não tem)
PECAS = [p for p in ("roupa", "botas", "couraca", "gibao", "veste", "manto", "capa", "elmo", "espada", "arco", "maca", "varinha", "escudo") if os.path.isdir(os.path.join(R, p))]
BASE = ["corpo", "cabelo"] + PECAS
PALETAS = {"pele": (["corpo", "cabelo", "roupa"], 14), "equip": ([p for p in PECAS if p != "roupa"], 15)}   # 14 + 15 + contorno + acento = 31
CONTORNO = (16, 13, 18, 255)
# ordem de desenho (de trás para a frente) por direção; o acento de cada peça vai logo depois dela
ORDEM = {
    "se": ["capa", "escudo", "corpo", "roupa", "botas", "couraca", "cabelo", "elmo", "espada"],
    "ne": ["escudo", "corpo", "roupa", "botas", "couraca", "capa", "cabelo", "elmo", "espada"],
}
if CLASSE == "archer":   # o arco (mão esquerda) vai por cima de tudo; a oclusão já vem assada do render
    ORDEM = {"se": ["corpo", "roupa", "botas", "gibao", "cabelo", "elmo", "arco"], "ne": ["corpo", "roupa", "botas", "gibao", "cabelo", "elmo", "arco"]}
if CLASSE == "cleric":   # vestes por cima do corpo, cabelo, maça (mão direita) por cima de tudo
    ORDEM = {"se": ["corpo", "roupa", "veste", "cabelo", "maca"], "ne": ["corpo", "roupa", "veste", "cabelo", "maca"]}
if CLASSE == "mage":   # manto por cima do corpo, cabelo, varinha (mão direita) por cima de tudo
    ORDEM = {"se": ["corpo", "roupa", "botas", "manto", "cabelo", "elmo", "varinha"], "ne": ["corpo", "roupa", "botas", "manto", "cabelo", "elmo", "varinha"]}
ORDEM["sw"], ORDEM["nw"] = ORDEM["se"], ORDEM["ne"]
anims_dirs = sorted({f.rsplit("_", 1)[0] for f in os.listdir(os.path.join(R, "corpo")) if f.endswith(".png")})

ref = Image.open(os.path.join(R, "corpo", "idle_se_01.png")).getchannel("A").point(lambda a: 255 if a > 40 else 0).getbbox()
ESC = 88 / (ref[3] - ref[1])          # corpo com ~88 px: sobra espaço em cima para elmo/crista e ataques
OX = 64 - (ref[0] + ref[2]) / 2 * ESC
OY = 104 - ref[3] * ESC

def reduzir(img):
    w = round(img.width * ESC)
    p = img.resize((w, w), Image.BOX)
    q = Image.new("RGBA", (128, 128), (0, 0, 0, 0)); q.alpha_composite(p, (round(OX), round(OY)))
    q.putalpha(q.getchannel("A").point(lambda v: 255 if v >= 110 else 0))
    return q

def paleta(frames, n):
    vis = [c[:3] for f in frames for c in f.get_flattened_data() if c[3]]
    if not vis: return None
    a = Image.new("RGB", (len(vis), 1)); a.putdata(vis)
    return a.quantize(colors=n, method=Image.Quantize.FASTOCTREE, kmeans=3, dither=Image.Dither.NONE)

def contorno(f):
    a = f.getchannel("A"); borda = a.filter(ImageFilter.MaxFilter(3))
    o = Image.new("RGBA", f.size, (0, 0, 0, 0)); o.paste(Image.new("RGBA", f.size, CONTORNO), mask=borda); o.alpha_composite(f)
    return o

def carregar(cam):
    return {ad: [reduzir(Image.open(os.path.join(R, cam, f)).convert("RGBA")) for f in sorted(os.listdir(os.path.join(R, cam))) if f.startswith(ad + "_")] for ad in anims_dirs}

saida = {}
for nome, (cams, n) in PALETAS.items():
    cru = {c: carregar(c) for c in cams if os.path.isdir(os.path.join(R, c))}
    pal = paleta([f for fs in cru.values() for lst in fs.values() for f in lst], n)
    for c, porad in cru.items():
        saida[c] = {}
        for ad, fs in porad.items():
            res = []
            for f in fs:
                a = f.getchannel("A"); rgb = Image.new("RGB", f.size); rgb.paste(f.convert("RGB"), mask=a)
                q = rgb.quantize(palette=pal, dither=Image.Dither.NONE).convert("RGBA") if pal else f; q.putalpha(a)
                res.append(contorno(q))
            saida[c][ad] = res
for p in [p for p in PECAS if p not in SEM_ACENTO]:  # acento: branco onde há acento
    cam = p + "_acento"; saida[cam] = {}
    for ad in anims_dirs:
        res = []
        for f in sorted(os.listdir(os.path.join(R, cam))):
            if not f.startswith(ad + "_"): continue
            q = reduzir(Image.open(os.path.join(R, cam, f)).convert("RGBA"))
            m = ImageChops.multiply(q.getchannel("A"), q.convert("L").point(lambda v: 255 if v > 60 else 0))
            w = Image.new("RGBA", q.size, (255, 255, 255, 0)); w.putalpha(m); res.append(w)
        saida[cam][ad] = res

# folhas + JSON por camada
for cam, porad in saida.items():
    lista = [(ad, i, f) for ad in anims_dirs for i, f in enumerate(porad[ad])]
    cols = min(len(lista), 16); linhas = (len(lista) + cols - 1) // cols
    sheet = Image.new("RGBA", (128 * cols, 128 * linhas), (0, 0, 0, 0)); frames = []; tags = []
    for k, (ad, i, f) in enumerate(lista):
        x, y = (k % cols) * 128, (k // cols) * 128; sheet.paste(f, (x, y))
        frames.append({"filename": f"{cam} {ad} {i}", "frame": {"x": x, "y": y, "w": 128, "h": 128}, "rotated": False, "trimmed": False,
                       "spriteSourceSize": {"x": 0, "y": 0, "w": 128, "h": 128}, "sourceSize": {"w": 128, "h": 128},
                       "duration": 240 if ad.startswith("idle") else 120})
        if i == 0: tags.append({"name": ad, "from": k, "to": k + len(porad[ad]) - 1, "direction": "forward"})
    sheet.save(os.path.join(OUT, f"{cam}.png"))
    json.dump({"frames": frames, "meta": {"app": "FrixeP pos_camadas.py (json-array do Aseprite)", "image": f"{cam}.png", "size": {"w": sheet.width, "h": sheet.height}, "scale": "1", "frameTags": tags}},
              open(os.path.join(OUT, f"{cam}.json"), "w"), indent=1)
json.dump({"ordem_por_direcao": ORDEM, "espelho": {"sw": "se", "nw": "ne"},
           "regra": "desenhar de trás para a frente; o acento de cada peça vai logo depois dela, tingido com a cor da raridade; com elmo, não desenhar 'cabelo'"},
          open(os.path.join(OUT, "ordem.json"), "w"), indent=1, ensure_ascii=False)

# prévias de jogo
FUNDO = (64, 60, 54, 255)
def tingir(acento, cor):
    t = Image.new("RGBA", acento.size, (*cor, 255)); t.putalpha(acento.getchannel("A")); return t
def compor(ad, i, vestido):
    d = ad.rsplit("_", 1)[1]; ordem = ORDEM.get(d, ORDEM["se"])
    b = Image.new("RGBA", (128, 128), FUNDO)
    for cam in ordem:
        if cam not in saida: continue
        if cam == "cabelo" and "elmo" in vestido: continue
        if cam == "roupa" and any(a in vestido for a in ("couraca", "manto", "veste", "gibao")): continue
        if cam in PECAS and cam not in vestido: continue
        b.alpha_composite(saida[cam][ad][i])
        if cam in PECAS and cam not in SEM_ACENTO: b.alpha_composite(tingir(saida[cam + "_acento"][ad][i], COR_ACENTO))
    return b
ESTADOS = [("sem", [])] + [(p, [p]) for p in PECAS] + [("completo", PECAS)]
if CLASSE == "mage": ESTADOS += [("so_roupao", ["manto", "varinha"]), ("roupao_elmo", ["manto", "elmo", "varinha"])]   # roupão sozinho (cabeça e pés à mostra), com elmo, e o completo com botas
if CLASSE == "archer": ESTADOS += [("so_roupa", ["gibao", "arco"]), ("roupa_capuz", ["gibao", "elmo", "arco"])]   # roupa sozinha (cabeça e pés à mostra), com capuz, e o completo com sapatos
k = 3
for ad in anims_dirs:
    n = len(saida["corpo"][ad])
    fila = Image.new("RGBA", (128 * k * n, 128 * k * len(ESTADOS)), FUNDO)
    quadros = []
    for i in range(n):
        q = Image.new("RGBA", (128 * 2 * len(ESTADOS), 128 * 2), FUNDO)
        for j, (nome, vest) in enumerate(ESTADOS):
            c = compor(ad, i, vest)
            fila.paste(c.resize((128 * k, 128 * k), Image.NEAREST), (i * 128 * k, j * 128 * k))
            q.paste(c.resize((256, 256), Image.NEAREST), (j * 256, 0))
        quadros.append(q.convert("P", palette=Image.ADAPTIVE))
    fila.save(os.path.join(OUT, f"previa_{ad}.png"))
    quadros[0].save(os.path.join(OUT, f"previa_{ad}.gif"), save_all=True, append_images=quadros[1:], duration=120 if ad.startswith("walk") else 240, loop=0, disposal=2)
cores = len({c[:3] for cam in BASE if cam in saida for fs in saida[cam].values() for f in fs for c in f.get_flattened_data() if c[3]})
# atlas aparados do jogo (marco M2)
STEMS_ARCHER = {"corpo": ("corpo_base_archer_m1", "se ne sw nw"), "cabelo": ("cabelo_longo_archer_m1", "se ne sw nw"), "roupa": ("roupa_basica_archer_m", "se ne sw nw"),
                "gibao": ("gibao_couro_archer_m", "se ne sw nw"), "elmo": ("capuz_cacador_archer", "se ne sw nw"), "botas": ("botas_sapato_couro_archer", "se ne sw nw"), "arco": ("arco_cacador_archer", "se ne sw nw")}
STEMS_CLERIC = {"corpo": ("corpo_base_cleric_m1", "se ne sw nw"), "cabelo": ("cabelo_bob_cleric_m1", "se ne sw nw"), "roupa": ("roupa_basica_cleric_m", "se ne sw nw"),
                "veste": ("veste_linho_cleric_m", "se ne sw nw"), "maca": ("maca_aco_cleric", "se ne sw nw")}
STEMS_MAGE = {"corpo": ("corpo_base_mage_m1", "se ne sw nw"), "cabelo": ("cabelo_rabo_mage_m1", "se ne sw nw"), "roupa": ("roupa_basica_mage_m", "se ne sw nw"),
              "manto": ("manto_arcano_mage_m", "se ne sw nw"), "elmo": ("capuz_arcano_mage_m", "se ne sw nw"), "botas": ("botas_sandalias_arcanas_mage_m", "se ne sw nw"), "varinha": ("varinha_carvalho_mage", "se ne sw nw")}
STEMS = {"corpo": ("corpo_base_warrior_m1", "sw nw se ne"), "cabelo": ("cabelo_curto_warrior_m1", "se ne sw nw"), "roupa": ("roupa_basica_warrior_m", "se ne sw nw"),
         "couraca": ("couraca_ferro_warrior_m", "se ne sw nw"), "espada": ("espada_ferro_warrior_m", "se ne sw nw"),
         "elmo": ("elmo_ferro_warrior_m", "se ne sw nw"), "botas": ("botas_ferro_warrior_m", "se ne sw nw"),
         "capa": ("capa_ferro_warrior", "se ne sw nw"), "escudo": ("escudo_ferro_warrior", "se ne sw nw")}   # 4 diagonais para tudo que segue a pose (o espelho de SE/NE saía deslocado do corpo em SW/NW; feedback do M2)
# nomes dos quadros renderizados -> animação do jogo; grupo de carregamento (igual a grupoDaAnim em sprites-core.ts)
ANIM_JOGO = {"idle": "idle", "walk": "walk", "hit": "hit", "dodge": "dodge", "attack1": "attack", "skill1": "skill", "death": "death"}
GRUPOS = {"loco": ("idle", "walk", "hit", "dodge"), "combat": ("attack", "skill", "death")}
DURACAO = {"idle": 240, "death": 160}
def exportar(cam, stem, dirs):
    for grupo, anims in GRUPOS.items():
        quadros, tags = [], []
        for src in sorted({a.rsplit("_", 1)[0] for a in anims_dirs}):
            an = ANIM_JOGO.get(src)
            if an not in anims: continue
            for d in dirs:
                ini = len(quadros)
                for i, f in enumerate(saida[cam][f"{src}_{d}"]):
                    bb = f.getchannel("A").getbbox() or (0, 0, 1, 1)
                    quadros.append((f"{an}_{d}_{i:02d}", f.crop(bb), bb, DURACAO.get(an, 120)))
                tags.append({"name": f"{an}_{d}", "from": ini, "to": len(quadros) - 1, "direction": "forward"})
        if not quadros: continue
        W = 512; x = y = h = 0; pos = []
        for _, im, _, _ in quadros:
            if x + im.width + 1 > W: x, y, h = 0, y + h + 1, 0
            pos.append((x, y)); x += im.width + 1; h = max(h, im.height)
        H = 1
        while H < y + h: H *= 2
        atlas = Image.new("RGBA", (W, H), (0, 0, 0, 0)); frames = []
        for (nome, im, bb, dur), (px_, py_) in zip(quadros, pos):
            atlas.paste(im, (px_, py_))
            frames.append({"filename": nome, "frame": {"x": px_, "y": py_, "w": im.width, "h": im.height}, "rotated": False, "trimmed": True,
                           "spriteSourceSize": {"x": bb[0], "y": bb[1], "w": im.width, "h": im.height}, "sourceSize": {"w": 128, "h": 128}, "duration": dur})
        base = f"{stem}_{grupo}"
        atlas.save(os.path.join(CAMADAS_OUT, base + ".png"), optimize=True)
        json.dump({"frames": frames, "meta": {"image": base + ".png", "size": {"w": W, "h": H}, "frameTags": tags}}, open(os.path.join(CAMADAS_OUT, base + ".json"), "w"), separators=(",", ":"))
        print(base, len(frames), "quadros", f"{W}x{H}")
if CAMADAS_OUT:
    os.makedirs(CAMADAS_OUT, exist_ok=True)
    for cam, (stem, dirs) in ({"archer": STEMS_ARCHER, "cleric": STEMS_CLERIC, "mage": STEMS_MAGE}.get(CLASSE, STEMS)).items():
        if cam in saida: exportar(cam, stem, dirs.split())
        if cam + "_acento" in saida: exportar(cam + "_acento", stem.replace(cam + "_", cam + "_acento_", 1), dirs.split())
print("ok; cores (com contorno):", cores, "+ acento; estados:", [e for e, _ in ESTADOS], "; animações:", anims_dirs)
