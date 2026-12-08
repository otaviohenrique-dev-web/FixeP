"""Tira das zonas selvagens as "construções" feitas só de ladrilho de chão (pisos quadriculados, paredes e lajes sem arte).
Estrutura no mapa agora é sempre uma peça de arte com a própria colisão. A rocha ligada à borda do mapa (paredão) fica."""

STONE, WATER, SHALLOW, ROCK, WOOD, VOID = 1, 49, 53, 65, 69, 81

def limpar(chao, col, var, w=240, h=240, madeira=False):
    base = lambda g: (g - 1) // 4 * 4 + 1
    viz = lambda i: [j for j, ok in ((i - 1, i % w > 0), (i + 1, i % w < w - 1), (i - w, i >= w), (i + w, i < w * (h - 1))) if ok]
    borda = {i for i in range(w * h) if base(chao[i]) == ROCK and (i % w in (0, w - 1) or i // w in (0, h - 1))}
    fila = list(borda)
    for i in fila:
        for j in viz(i):
            if j not in borda and base(chao[j]) == ROCK: borda.add(j); fila.append(j)
    alvos = {i for i in range(w * h) if base(chao[i]) == STONE or (madeira and base(chao[i]) == WOOD) or (base(chao[i]) == ROCK and i not in borda)}
    # cada ladrilho removido recebe o chão natural mais próximo
    fonte = {i: base(chao[i]) for i in range(w * h) if i not in alvos and base(chao[i]) not in (WATER, SHALLOW, ROCK, WOOD, VOID, STONE)}
    fila = list(fonte)
    for i in fila:
        for j in viz(i):
            if j not in fonte: fonte[j] = fonte[i]; fila.append(j)
    for i in alvos:
        chao[i] = fonte[i] + var(i % w, i // w); col[i] = 0

def irregular(chao, var, ruido, areas, base_fundo, w=240):
    """Desfaz o contorno reto de manchas de chão geradas dentro de um retângulo: perto das bordas vira o chão de fundo."""
    for x0, y0, x1, y1, bases in areas:
        cx, cy, rx, ry = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                i = y * w + x
                d = (((x - cx) / rx) ** 4 + ((y - cy) / ry) ** 4) ** 0.25  # retângulo de cantos redondos
                if (chao[i] - 1) // 4 * 4 + 1 in bases and d + 0.5 * ruido(x, y, 9, 11) + 0.12 * ruido(x, y, 3, 12) > 1.12:
                    chao[i] = base_fundo + var(x, y)
