# Progressão de nível 1 a 18 (missões, zonas e buracos)

XP para o próximo nível: `100 × 1,25^(nível−1)` (`xpToNext`). XP por abate: `20 × 0,03 × 1,45^(nível do inimigo−1)`.
Sem faixa de nível para entrar nas zonas; o que bloqueia é o `nivelMin` das missões (a Fenda só avisa abaixo do nível 16).

| Nível | Onde farmar | Missões disponíveis | Zona liberada |
|---|---|---|---|
| 1–2 | Orla de Cinzas, esqueletos nv 1–3 | Tutorial 1–5, ofícios 1–2 | Brasalume, Orla |
| 3–5 | Orla, esqueletos nv 3–5 | Cadeia 01–08 | Orla inteira |
| **6–7** | Orla, esqueletos nv 5–7 | **`rumo_1` a `rumo_6`** (novas), contrato 1 (nv 7) | — |
| 8–10 | Bosque, lobos nv 8–11 | Cadeia 09–17, Bosque 1–3, contratos 2–4 | Bosque Retorcido (cadeia_09) |
| **11–13** | Bosque, lobos nv 10–15, Lobo Alfa nv 11 | **`rumo_7` a `rumo_9`** (novas), contrato 4 | — |
| 14 | Bosque norte | `fenda_1`, contrato 5 | Fenda do Eclipse |
| **15** | Fenda, espectros nv 16–21 | **`rumo_10`** (nova) | — |
| 16 | Fenda | `fenda_2` | — |
| **17** | Fenda | **`rumo_11`** (nova) | — |
| 18+ | Fenda, Soberano nv 21 | contrato 6 (repetível) | — |

## Buracos encontrados (antes do PR)
- **Níveis 6 e 7:** a cadeia pulava de `cadeia_08` (nv 5) para `cadeia_09` (nv 8); só sobrava o contrato repetível `contrato_1`. O jogador chegava ao 6 e ficava sem objetivo até o 8, que o Bosque pede.
- **Níveis 11 a 13, 15 e 17:** nenhuma missão com esses `nivelMin` (só contratos repetíveis).
- **18 em diante:** continua só com contratos; fica para uma etapa futura.

## Correção: trilha `rumo_`
Onze missões em `packages/server/data/quests/rumo_*.json`, cada uma com um pré-requisito (cadeia linear), NPCs existentes (Garrick, ferreira, leiloeiro), objetivos de abater, coletar e falar. XP entre 10% e 35% do XP do nível. Nenhuma mecânica nova.
Ganchos: `rumo_1` exige `cadeia_08`; `rumo_7` exige `bosque_3`; `rumo_10` exige `fenda_1`; `rumo_11` exige `fenda_2`.
Teste: seção "Trilha de progressão" em `packages/server/test/quests.unit.ts` (nenhum nível de 3 a 17 sem missão, cadeia linear, XP e tamanho de texto).
