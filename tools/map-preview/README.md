# Preview isolado de mapas

Ferramenta sem dependências para validar mapas `.tmj` exportados pelo Tiled antes de integrá-los ao cliente.

1. Abra `index.html` em um navegador.
2. Selecione o arquivo `.tmj`.
3. Alterne entre dia, entardecer e noite para conferir a leitura da iluminação.

O preview usa a projeção isométrica do jogo (`64×46` por tile), desenha a camada `chao` e marca objetos das camadas `objetos` e `pontos`. Ele é deliberadamente isolado e não altera o runtime do jogo.
