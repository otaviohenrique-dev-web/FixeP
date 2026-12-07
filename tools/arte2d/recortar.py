# Tira o fundo magenta, reduz para o tamanho do jogo e limita a 32 cores.
import sys
from PIL import Image

def recortar(origem, destino, lado):
    im = Image.open(origem).convert("RGB")
    rgba = im.convert("RGBA")
    px = rgba.load()
    for y in range(rgba.height):
        for x in range(rgba.width):
            r, g, b, _ = px[x, y]
            sobra = min(r, b) - g  # quanto de magenta há no pixel
            if sobra > 55:
                px[x, y] = (0, 0, 0, 0)
            elif sobra > 0:  # franja da borda: tira o magenta e mantém o resto da cor
                px[x, y] = (r - sobra, g, b - sobra, 255)
    rgba = rgba.crop(rgba.getbbox())
    k = (lado - 8) / max(rgba.size)
    # redução com alfa pré-multiplicado (sem halo magenta) e borda dura
    pq = rgba.convert("RGBa").resize((round(rgba.width * k), round(rgba.height * k)), Image.LANCZOS).convert("RGBA")
    alfa = pq.getchannel("A").point(lambda a: 255 if a >= 128 else 0)
    cores = pq.convert("RGB").quantize(32, method=Image.MEDIANCUT, dither=Image.Dither.NONE).convert("RGBA")
    cores.putalpha(alfa)
    tela = Image.new("RGBA", (lado, lado), (0, 0, 0, 0))
    tela.paste(cores, ((lado - cores.width) // 2, lado - cores.height - 4), cores)
    tela.save(destino)

if __name__ == "__main__":
    recortar(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 320)
