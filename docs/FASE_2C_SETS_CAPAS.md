# Fase 2C: conjuntos variados e capas universais

## Conjuntos (`packages/shared/src/sets.ts`, `items.ts`)
- 3 conjuntos por classe, de **3 peças de corpo** (armadura, elmo, botas), misturáveis. A capa saiu do conjunto (agora é universal), então o bônus completo é com 3 peças (campo `b3`; antes era `b4`): **2 peças = b2, 3 peças = só b3**. Conta-se por conjunto (campo `set` do item), nunca por classe; como são 3 slots, só um conjunto liga por vez.
- Ids: o 1º conjunto de cada classe mantém os ids antigos (`warrior_armor_rare`), os outros usam `<classe>_s1_...` e `<classe>_s2_...`. Itens gerados por tabela em `items.ts` (8 raridades, mesmos números de vida/defesa/recarga das peças antigas).
- Receitas (`crafting.ts`): mesma fórmula de antes; `familia` do pedido de craft = `s0|s1|s2` (ausente = `s0`).

| Classe | Conjunto (tema) | 2 peças | 3 peças |
|---|---|---|---|
| Guerreiro | Bastião (tanque) | +25 vida, +3% red. dano | +55 vida, +7% red. dano |
| | Carrasco (dano) | +4% poder, +2 crít. | +10% poder, +4 crít. |
| | Vigia (utilidade) | +3% CDR, +12 vida | +6% CDR, +25 vida, +0,5 rec/s |
| Arqueiro | Caçador (dano contínuo) | +4% poder, +2% CDR | +9% poder, +4% CDR |
| | Franco-atirador (crítico) | +3 crít. | +7 crít., +4% poder |
| | Sombra (mobilidade) | +3% CDR | +6% CDR, +3% red. dano |
| Clérigo | Sacro (cura) | +4% poder, +8 recurso | +9% poder, +16 recurso, +0,4 rec/s |
| | Penitente (dano sagrado) | +5% poder, +2 crít. | +11% poder, +4 crít. |
| | Oráculo (suporte) | +3% CDR, +8 recurso | +6% CDR, +18 recurso, +25 vida |
| Mago | Piromante (fogo) | +5% poder | +12% poder, +3 crít. |
| | Arcanista (recurso/recarga) | +10 recurso, +2% CDR | +24 recurso, +5% CDR, +0,5 rec/s |
| | Gélido (controle) | +3% CDR, +8 recurso | +6% CDR, +14 recurso, +4% red. dano |

Tetos de redução de dano e de recarga continuam valendo.

## Capas universais (sem classe, sem skill, sem conjunto)
Ids `cape_<familia>_<raridade>`. Só dão passiva, que escala por raridade (Inferior → Ancestral):
- **Andarilho**: +2/3/4/6/8/10/13/16% de velocidade de movimento **fora de combate** (mesma janela da regeneração, `PLAYER_REGEN_DELAY_S`).
- **Sobrevivente**: regenera 0,5/1/1,5/2,5/4/6/9/13 de vida por segundo, o tempo todo (usa o mesmo caminho do afixo Vitalidade).
- **Estudioso**: +2/3/4/5/6/7/8,5/10% de XP de proficiência (arredondamento sorteado, sem viés).
Craft: peça `capa`, `familia` = `andarilho|sobrevivente|estudioso`. Drops: a capa sorteia entre as 3 famílias.

## Migração
`migrateItemId`: toda `<classe>_cape_<raridade>` vira `cape_sobrevivente_<raridade>` ao carregar a mochila/equipamento (mesmo mecanismo dos itens antigos; nada some). A quest `cadeia_11_ossos_gelo` agora entrega `cape_sobrevivente_uncommon`.

## Arte
Sem arte nova: `arteDoItem` usa a arte do conjunto base para os conjuntos 2 e 3 e a arte da capa do Guerreiro para as capas universais; sem arquivo, o cliente cai no ícone genérico do tipo.
