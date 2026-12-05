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
