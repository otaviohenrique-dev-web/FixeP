# Gera os ícones 48x48 das ferramentas e materiais de coleta (desenhados em 24x24 e ampliados 2x, sem suavização).
from PIL import Image, ImageDraw
O, M, C, W, E = (32, 26, 28, 255), (139, 144, 152, 255), (206, 212, 218, 255), (122, 84, 50, 255), (166, 118, 70, 255)

def icone(nome, formas):
    im = Image.new("RGBA", (24, 24))
    d = ImageDraw.Draw(im)
    for tipo, pts, cor in formas:
        if tipo == "p": d.polygon(pts, fill=cor, outline=O)
        else:
            d.line(pts, fill=O, width=4); d.line(pts, fill=cor, width=2)
    im.resize((48, 48), Image.NEAREST).save(f"assets/items/item_{nome}.png")

icone("ferr_picareta_t1", [("l", [(5, 20), (16, 8)], W), ("p", [(5, 4), (14, 3), (20, 9), (21, 18), (17, 11), (12, 7)], M)])
icone("ferr_machado_t1", [("l", [(5, 21), (17, 5)], W), ("p", [(12, 3), (4, 7), (5, 14), (11, 15), (15, 8)], M), ("p", [(5, 8), (5, 12), (8, 13)], C)])
icone("ferr_foice_t1", [("l", [(6, 21), (11, 14)], W), ("p", [(10, 15), (19, 12), (20, 6), (15, 2), (6, 4), (14, 5), (16, 9), (9, 12)], M)])
icone("minerio_cobre", [("p", [(3, 17), (6, 9), (12, 5), (19, 9), (21, 17), (15, 21), (7, 21)], (109, 101, 95, 255)),
                        ("p", [(8, 10), (11, 12), (9, 15), (6, 13)], (217, 133, 69, 255)), ("p", [(15, 10), (18, 13), (15, 15), (13, 12)], (240, 168, 100, 255)), ("p", [(11, 16), (14, 18), (11, 20), (9, 18)], (217, 133, 69, 255))])
icone("tora_pinheiro", [("p", [(3, 14), (15, 4), (21, 10), (9, 20)], W), ("l", [(7, 14), (15, 8)], E), ("p", [(3, 14), (6, 13), (10, 16), (9, 20), (5, 19)], (217, 178, 120, 255))])
icone("folha_sangue", [("p", [(5, 20), (4, 11), (10, 5), (20, 3), (18, 13), (12, 19)], (184, 50, 60, 255)), ("l", [(4, 21), (16, 7)], (239, 106, 94, 255))])

# ---------------- profissões de coleta: faca de esfola e os materiais (Ferro Bruto já tem ícone)
icone("ferr_faca_esfola_t1", [("l", [(5, 20), (10, 15)], W), ("p", [(9, 13), (18, 3), (21, 3), (20, 9), (12, 17)], M), ("l", [(8, 12), (13, 18)], E)])

def rgb(h, k=1.0): return tuple(min(255, int(int(h[i:i + 2], 16) * k)) for i in (1, 3, 5)) + (255,)

def pedra(c, v): return [("p", [(3, 18), (6, 9), (12, 5), (19, 9), (21, 18), (14, 21), (7, 21)], rgb(c, 0.75)), ("p", [(7, 11), (12, 6), (13, 13), (8, 16)], rgb(c, 1.15)),
                         ("p", [(15, 11), (19, 15), (15, 18), (13, 14)], rgb(c, 1.4))] + ([("p", [(12, 2), (15, 8), (12, 12), (9, 8)], rgb(c, 1.25))] if v else [])
def cristal(c, v): return [("p", [(9, 21), (7, 9), (11, 2), (15, 9), (14, 21)], rgb(c)), ("p", [(3, 21), (3, 14), (6, 11), (9, 17), (9, 21)], rgb(c, 0.7)),
                           ("p", [(14, 21), (16, 12), (20, 9), (21, 17), (19, 21)], rgb(c, 0.8)), ("l", [(11, 7), (11, 15)], rgb(c, 1.5))]
def folhas(c, v): return [("l", [(12, 22), (12, 12)], (90, 100, 60, 255)), ("p", [(12, 17), (3, 15), (4, 8), (10, 11)], rgb(c, 0.8)), ("p", [(12, 15), (21, 13), (20, 6), (14, 9)], rgb(c)),
                          ("p", [(12, 12), (8, 6), (12, 2), (16, 6)], rgb(c, 1.25))] + ([("p", [(5, 21), (3, 18), (7, 17), (9, 21)], rgb(c, 1.1))] if v else [])
def flor(c, v): return [("l", [(12, 22), (12, 12)], (90, 100, 60, 255)), ("p", [(12, 19), (5, 17), (8, 15)], (96, 120, 70, 255))] + [("p", p, rgb(c, k)) for p, k in (
    ([(12, 11), (4, 12), (3, 6), (9, 7)], 0.8), ([(12, 11), (20, 12), (21, 6), (15, 7)], 0.8), ([(12, 11), (7, 3), (12, 1), (17, 3)], 1.1), ([(12, 14), (9, 11), (12, 8), (15, 11)], 1.5))]
def couro(c, v): return [("p", [(5, 3), (9, 6), (15, 6), (19, 3), (21, 8), (18, 11), (21, 19), (17, 21), (13, 18), (9, 21), (3, 19), (6, 11), (3, 8)], rgb(c)),
                         ("p", [(9, 9), (15, 9), (14, 15), (10, 15)], rgb(c, 1.25 if v else 0.75))]
def osso(c, v): return [("l", [(7, 17), (17, 7)], rgb(c)), ("p", [(3, 16), (7, 14), (10, 18), (7, 21), (5, 19), (2, 20)], rgb(c)), ("p", [(14, 5), (17, 3), (19, 5), (22, 4), (21, 8), (17, 10)], rgb(c)), ("l", [(11, 10), (14, 14)], O)]
def orgao(c, v): return [("p", [(12, 21), (4, 13), (4, 7), (8, 4), (12, 8), (16, 4), (20, 7), (20, 13)], rgb(c)), ("p", [(6, 8), (8, 7), (9, 10), (7, 12)], rgb(c, 1.45)), ("l", [(12, 8), (14, 3), (17, 1)], rgb(c, 0.65))]
def tora(c, v): return [("p", [(3, 14), (15, 4), (21, 10), (9, 20)], rgb(c)), ("l", [(7, 14), (15, 8)], rgb(c, 1.35)), ("p", [(3, 14), (6, 13), (10, 16), (9, 20), (5, 19)], rgb(c, 1.7))] + (
    [("p", [(14, 15), (20, 16), (22, 21), (16, 20)], rgb(c, 0.8))] if v else [])

for nome, forma, cor, v in [
    ("pedra_negra", pedra, "#4a4655", 0), ("prata_palida", pedra, "#b9cbd9", 1), ("obsidiana_sangrenta", cristal, "#8e1c2a", 0), ("estilhaco_eclipse", cristal, "#7a4ee0", 1), ("minerio_alma", pedra, "#3fd6bb", 1),
    ("musgo_cinzento", folhas, "#8d9a8a", 1), ("erva_cicuta", folhas, "#6f9a3a", 0), ("flor_cadaver", flor, "#b0456a", 0), ("esporo_nevoa", orgao, "#a9c4e8", 0), ("lagrima_mandragora", orgao, "#3fa9e8", 0), ("lotus_vazio", flor, "#9a4ae0", 0),
    ("couro_rasgado", couro, "#8a5a3c", 0), ("osso_fendido", osso, "#d8cfb4", 0), ("escama_quimera", cristal, "#2f8f77", 0), ("glandula_acida", orgao, "#9cc02c", 0), ("coracao_petrificado", orgao, "#7d7888", 0), ("pele_demonio", couro, "#b02c24", 1),
    ("madeira_podre", tora, "#5f5a34", 0), ("tronco_cinzento", tora, "#7d7a73", 0), ("madeira_sangue", tora, "#8a2a2a", 0), ("ebano_retorcido", tora, "#3a2c3f", 1), ("raiz_arvore_forca", tora, "#9a7434", 1), ("cerne_petrificado", cristal, "#6f9fb0", 1),
]:
    icone(f"mat_{nome}", forma(cor, v))

# ---------------- ferramentas de grau 2 e 3 (mesma forma da de grau 1, outro metal) e materiais de mãos vazias
for grau, metal, fio in [(2, "#7fa9d6", "#dcefff"), (3, "#d9822e", "#ffd98a")]:
    m, c = rgb(metal), rgb(fio)
    icone(f"ferr_picareta_t{grau}", [("l", [(5, 20), (16, 8)], W), ("p", [(5, 4), (14, 3), (20, 9), (21, 18), (17, 11), (12, 7)], m), ("l", [(9, 5), (14, 6)], c)])
    icone(f"ferr_machado_t{grau}", [("l", [(5, 21), (17, 5)], W), ("p", [(12, 3), (4, 7), (5, 14), (11, 15), (15, 8)], m), ("p", [(5, 8), (5, 12), (8, 13)], c)])
    icone(f"ferr_foice_t{grau}", [("l", [(6, 21), (11, 14)], W), ("p", [(10, 15), (19, 12), (20, 6), (15, 2), (6, 4), (14, 5), (16, 9), (9, 12)], m), ("l", [(12, 4), (17, 7)], c)])
    icone(f"ferr_faca_esfola_t{grau}", [("l", [(5, 20), (10, 15)], W), ("p", [(9, 13), (18, 3), (21, 3), (20, 9), (12, 17)], m), ("l", [(8, 12), (13, 18)], c)])

def lascas(c, v): return [("p", [(3, 19), (5, 13), (10, 12), (12, 18), (8, 21)], rgb(c)), ("p", [(12, 19), (14, 12), (20, 13), (21, 19), (16, 21)], rgb(c, 0.8)), ("p", [(8, 11), (11, 4), (16, 7), (14, 12)], rgb(c, 1.2))]
def galhos(c, v): return [("l", [(3, 19), (21, 7)], rgb(c)), ("l", [(5, 6), (19, 19)], rgb(c, 0.8)), ("l", [(13, 13), (14, 3)], rgb(c, 1.3))]
def fibras(c, v): return [("l", [(11, 21), (4, 5)], rgb(c, 0.8)), ("l", [(12, 21), (11, 3)], rgb(c, 1.2)), ("l", [(13, 21), (20, 6)], rgb(c)), ("l", [(8, 17), (16, 17)], rgb(c, 0.55))]
for nome, forma, cor in [("pedra_solta", lascas, "#a8a29a"), ("galho_caido", galhos, "#8a6a48"), ("fibra_silvestre", fibras, "#b9a566"), ("resto_carcaca", osso, "#b0786c")]:
    icone(f"mat_{nome}", forma(cor, 0))
