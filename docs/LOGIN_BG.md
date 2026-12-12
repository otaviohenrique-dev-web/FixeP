# Fundo da tela de login

A tela de login, a seleção e a criação de personagem usam uma ilustração **estática** de fundo (sem animação), com vinheta escura leve e o painel pergaminho por cima. O código está em `packages/client/src/login.ts` (objeto `LOGIN_BG`).

## Onde soltar a imagem
Salve em `assets/ui/` (mesma pasta das artes de loading), sem mexer em código:

| Arquivo | Uso |
| --- | --- |
| `login_bg.webp` ou `login_bg.jpg` | PC e celular deitado (paisagem) |
| `login_bg_mobile.webp` ou `login_bg_mobile.jpg` | opcional, celular em pé (retrato); sem ele usa a de paisagem |

Sem nenhum arquivo, aparece um gradiente escuro. Prefira `.webp` (a outra opção `.jpg` também funciona).

## Tamanho recomendado
- Paisagem: **2560 x 1440 px** (16:9), peso alvo abaixo de 400 KB em WebP.
- Retrato (opcional): **1080 x 2340 px**.
- A imagem é cortada com `object-fit: cover`, nunca esticada: mantenha o que importa no **centro** e deixe sobra nas bordas.
- Painel e logo ficam no meio; os **~14% de baixo** ficam livres para a assinatura FrixeP da própria arte. Não precisa desenhar espaço para o painel: ele é opaco.

## Ponto focal
`LOGIN_BG.focus` (paisagem) e `LOGIN_BG.focusMobile` (retrato) definem qual parte fica visível quando a tela corta a imagem (`object-position`). Padrão `"50% 40%"`; ex.: `"70% 50%"` puxa para a direita.
