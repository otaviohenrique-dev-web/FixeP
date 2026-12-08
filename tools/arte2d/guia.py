"""Gera um guia de ângulo para o Gemini: volumes simples na MESMA projeção do jogo (chão 64x46: arestas a 36 graus, câmera a 46 graus).
Uso: python tools/arte2d/guia.py destino.png"""
import sys
from PIL import Image, ImageDraw

TX, TY, ALT = 32, 23, 31  # um tile no chão (x, y na tela) e um tile de altura

def guia(destino):
    im = Image.new("RGB", (1024, 1024), (255, 0, 255))
    d = ImageDraw.Draw(im)
    # (célula, comprimento, largura, altura das paredes, altura do telhado, escala)
    for (cx, cy), L, W, H, T, k in (((0, 0), 4, 3, 2, 1.6, 1.7), ((1, 0), 3, 3, 1.7, 1.4, 1.7), ((0, 1), 5, 2, 0.6, 0, 1.8), ((1, 1), 4, 1.6, 0.8, 0, 2.0)):
        def p(x, y, z):  # x cresce para baixo-direita, y para baixo-esquerda
            x, y = x - L / 2, y - W / 2
            return (256 + cx * 512 + (x - y) * TX * k, 300 + cy * 512 + ((x + y) * TY - z * ALT) * k)
        face = lambda pts, cor: d.polygon([p(*q) for q in pts], fill=cor, outline=(20, 20, 20), width=4)
        face([(0, 0, 0), (L, 0, 0), (L, W, 0), (0, W, 0)], (90, 90, 90))
        face([(0, W, 0), (L, W, 0), (L, W, H), (0, W, H)], (150, 150, 150))   # parede comprida (frente, esquerda)
        face([(L, 0, 0), (L, W, 0), (L, W, H), (L, 0, H)], (110, 110, 110))   # parede curta (frente, direita)
        if T:
            face([(0, 0, H), (L, 0, H), (L, W / 2, H + T), (0, W / 2, H + T)], (180, 180, 180))
            face([(L, 0, H), (L, W / 2, H + T), (L, W, H)], (110, 110, 110))
            face([(0, W, H), (L, W, H), (L, W / 2, H + T), (0, W / 2, H + T)], (215, 215, 215))
        else:
            face([(0, 0, H), (L, 0, H), (L, W, H), (0, W, H)], (210, 210, 210))
    im.save(destino)

if __name__ == "__main__":
    guia(sys.argv[1])
