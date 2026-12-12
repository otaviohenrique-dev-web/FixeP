# Skills V2 do Clérigo

Linha a linha da tabela "Clérigo" de `REVISAO_SKILLS_5X5.md`.

| Linha | Estado |
|---|---|
| Raio, Cura em Área, Cura Focada (Q alt, fora de combate, já coberta por `curandeiro.mjs`) | mantidos; textos revisados |
| W Compressor de Ar | +12 de dano na puxada; 12 s e 1,2 s de atordoamento; no PvP o dano vale mesmo contra quem resiste, puxada e atordoamento dividem a resistência progressiva |
| E Cajado / Luz Divina | mantido; variações revisadas |
| E Cetro / Julgamento | 18 s, 35 de Mana, 28 de dano, raio 2,6 |
| E Maça / Martelo Sagrado | 26 s, 50 de Mana, 32 de dano; cura 50% do dano EFETIVO (monstros ou jogadores), teto de 3 alvos por uso |
| D Bênção, Prece de Mana, Aura de Coragem | comportamento já correto; textos corrigidos (vale a maior proteção; mana independe de feridos; não soma com Brado) |
| R Cura de Emergência, Purificar, Escudo da Fé | Purificar já limpava todos os aliados da área; texto corrigido |
| F Passo Sagrado | sem aliado, avanço curto (4 tiles) até a mira, nunca além dela |
| F Pés Alados, Âncora Santa | Âncora descrita como só em você |
| Variações do E | novas: Martelo Pesado, Piedoso e Veloz (`ve(...)` com `acao: SkillKey`) |

Não coube: variações para a Cura Focada (as de Q valem só para Cura em Área); o atordoamento depois da puxada em chefes segue sem a resistência de chefe (comportamento anterior).
Falta rodar localmente as suítes de integração do Clérigo (`clerigo-skills.mjs`, `curandeiro.mjs`, `mana.mjs`, `classes.mjs`); o CI as roda.
