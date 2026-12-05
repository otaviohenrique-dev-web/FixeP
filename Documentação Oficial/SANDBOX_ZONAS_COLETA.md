# Diretrizes de Design Sandbox, Zonas e Sistema de Coleta — FrixeP

**Status:** Alinhamento oficial para a Fase 2 (`ZONAS.md` / `REQ-2.1` a `REQ-2.3` e `REQ-3.3`)  
**Objetivo:** Estruturar a transição do FrixeP para um MMORPG Sandbox 2.5D focado em economia movida por jogadores, coleta de recursos, progressão de risco entre zonas e preparação estrutural para conquista futura de territórios.

---

## 1. Pilares da Adaptação para Sandbox

* **Economia Guiada por Jogadores:** Equipamentos de alto nível (incluindo raridade *Ancestral*) dependem de materiais brutos coletados nas zonas e processados/forjados na Ferreira.
* **Liberdade de Progressão:** As 5 missões de tutorial permanecem como introdução; a cadeia linear deixa de ser obrigatória para avançar no mundo, dando lugar à exploração, coleta, comércio no Mercado e contratos dinâmicos.
* **Escalada de Risco e Recompensa:** O mundo inicia com **1 cidade segura (Brasalume) + 3 zonas de `240x240` tiles**, evoluindo de áreas totalmente seguras para zonas com PvP e drop de mochila.
* **Preparação para Territórios:** Os mapas `.tmj` já reservam pontos estratégicos (*Points of Interest*) prontos para receber mecânicas de domínio territorial em atualizações futuras.

---

## 2. Arquitetura das Áreas Iniciais

| Área | Dimensão | Regra de PvP e Morte | Instância de Coleta | Recursos Principais |
| :--- | :--- | :--- | :--- | :--- |
| **Brasalume** (Cidade) | `120x120` | **Segura** (PvP bloqueado) | N/A (Hub social) | Ferreira, Baú (Vault) e Mercado Central |
| **Zona 1 — Orla de Cinzas** | `240x240` | **Segura** (PvP bloqueado) | Individual por jogador | Cobre Bruto, Pinheiro Jovem, Sangue-folha (Tier 1) |
| **Zona 2 — Bosque Retorcido** | `240x240` | **PvP com Drop de Mochila** (mantém equipado) | Global (disputada) | Ferro Negro, Carvalho Cinzento, Cristal Bruto (Tier 2) |
| **Zona 3 — Fenda do Eclipse** | `240x240` | **PvP Livre com Drop de Mochila** | Global (disputada) | Umbrário, Raiz do Abismo, Gemas e Chefes (Tier 3) |

### Fluxo de Conexões (Rotas)
* `Brasalume <-> Zona 1 (Orla de Cinzas) <-> Zona 2 (Bosque Retorcido) <-> Zona 3 (Fenda do Eclipse)`
* Não há teleporte direto entre Brasalume e as Zonas 2 ou 3, garantindo rotas de transporte com risco real para coletores e mercadores.

---

## 3. Parâmetros Fechados de Design (`ZONAS.md` / `REQ-2.1`)

* **Tempo de Travessia (`240x240` tiles):**
  * **A pé:** ~`2m30s` (`150 segundos`, velocidade base de `1.6 tiles/s`).
  * **Com montaria em galope (futuro):** ~`1m30s` (`90 segundos`, multiplicador `1.67x`).
* **Densidade de Nós de Coleta:**
  * Média de **90 a 110 nós** por zona `240x240`.
  * **70%** distribuídos ao longo de estradas, bordas e áreas abertas.
  * **30%** concentrados em Pontos de Interesse (POIs) de maior risco e disputa.
* **Uso de Ferramentas de Coleta:**
  * Picareta, Machado, Foice e Faca de Esfola **não precisam ser equipados na mão**.
  * Basta possuir a ferramenta com o *tier* adequado na mochila para habilitar a coleta mantendo a arma principal equipada.
* **Regras de Interação e PvP:**
  * Coleta exige canalização de `2.5s` a `5.0s` e é **interrompida** ao se mover ou sofrer dano.
  * Ao morrer em PvP nas Zonas 2 e 3, o jogador **derruba apenas os itens da mochila** em um espólio no chão, mantendo seus equipamentos vestidos e moedas protegidos.

---

## 4. Especificação Técnica (`packages/shared/src/coleta.ts`)

```typescript
export type TipoFerramenta = 'picareta' | 'machado' | 'foice' | 'faca_esfola';

export type ModoPvpZona = 'segura' | 'pvp_drop_mochila';

export interface DefinicaoRecurso {
  id: string;
  nome: string;
  tier: 1 | 2 | 3;
  ferramentaNecessaria: TipoFerramenta;
  tierMinimoFerramenta: 1 | 2 | 3;
  tempoColetaMs: number;
  cargasMaximas: number;
  respawnSegundos: number;
  itemDropId: string;
  quantidadeMin: number;
  quantidadeMax: number;
  xpProfissao: number;
}

export interface ConfiguracaoZona {
  id: string;
  nome: string;
  larguraTiles: number;
  alturaTiles: number;
  modoPvp: ModoPvpZona;
  nosIndividuaisPorJogador: boolean;
  conexoesPermitidas: string[];
}

export const VELOCIDADE_BASE_TILES_SEG = 1.6;
export const MULTIPLICADOR_MONTARIA_GALOPE = 1.67;

export const RECURSOS_COLETA: Record<string, DefinicaoRecurso> = {
  cobre_bruto: {
    id: 'cobre_bruto',
    nome: 'Veio de Cobre',
    tier: 1,
    ferramentaNecessaria: 'picareta',
    tierMinimoFerramenta: 1,
    tempoColetaMs: 3000,
    cargasMaximas: 3,
    respawnSegundos: 60,
    itemDropId: 'minerio_cobre',
    quantidadeMin: 1,
    quantidadeMax: 3,
    xpProfissao: 10,
  },
  madeira_comum: {
    id: 'madeira_comum',
    nome: 'Pinheiro Jovem',
    tier: 1,
    ferramentaNecessaria: 'machado',
    tierMinimoFerramenta: 1,
    tempoColetaMs: 3000,
    cargasMaximas: 3,
    respawnSegundos: 60,
    itemDropId: 'tora_pinheiro',
    quantidadeMin: 1,
    quantidadeMax: 3,
    xpProfissao: 10,
  },
  erva_simples: {
    id: 'erva_simples',
    nome: 'Broto de Sangue-folha',
    tier: 1,
    ferramentaNecessaria: 'foice',
    tierMinimoFerramenta: 1,
    tempoColetaMs: 2500,
    cargasMaximas: 2,
    respawnSegundos: 45,
    itemDropId: 'folha_sangue',
    quantidadeMin: 1,
    quantidadeMax: 2,
    xpProfissao: 10,
  },
  ferro_bruto: {
    id: 'ferro_bruto',
    nome: 'Veio de Ferro Negro',
    tier: 2,
    ferramentaNecessaria: 'picareta',
    tierMinimoFerramenta: 2,
    tempoColetaMs: 4000,
    cargasMaximas: 4,
    respawnSegundos: 150,
    itemDropId: 'minerio_ferro',
    quantidadeMin: 1,
    quantidadeMax: 3,
    xpProfissao: 25,
  },
  madeira_nobre: {
    id: 'madeira_nobre',
    nome: 'Carvalho Cinzento',
    tier: 2,
    ferramentaNecessaria: 'machado',
    tierMinimoFerramenta: 2,
    tempoColetaMs: 4000,
    cargasMaximas: 4,
    respawnSegundos: 150,
    itemDropId: 'tora_carvalho',
    quantidadeMin: 1,
    quantidadeMax: 3,
    xpProfissao: 25,
  },
  gema_bruta: {
    id: 'gema_bruta',
    nome: 'Afloramento Cristalino',
    tier: 2,
    ferramentaNecessaria: 'picareta',
    tierMinimoFerramenta: 2,
    tempoColetaMs: 4500,
    cargasMaximas: 2,
    respawnSegundos: 240,
    itemDropId: 'cristal_bruto',
    quantidadeMin: 1,
    quantidadeMax: 2,
    xpProfissao: 35,
  },
  metal_ancestral: {
    id: 'metal_ancestral',
    nome: 'Veio de Umbrário',
    tier: 3,
    ferramentaNecessaria: 'picareta',
    tierMinimoFerramenta: 3,
    tempoColetaMs: 5000,
    cargasMaximas: 5,
    respawnSegundos: 300,
    itemDropId: 'minerio_umbrario',
    quantidadeMin: 1,
    quantidadeMax: 2,
    xpProfissao: 60,
  },
  erva_sombria: {
    id: 'erva_sombria',
    nome: 'Raiz do Abismo',
    tier: 3,
    ferramentaNecessaria: 'foice',
    tierMinimoFerramenta: 3,
    tempoColetaMs: 4500,
    cargasMaximas: 3,
    respawnSegundos: 240,
    itemDropId: 'raiz_abismo',
    quantidadeMin: 1,
    quantidadeMax: 2,
    xpProfissao: 55,
  },
};

export const ZONAS_INICIAIS: Record<string, ConfiguracaoZona> = {
  brasalume: {
    id: 'brasalume',
    nome: 'Brasalume',
    larguraTiles: 120,
    alturaTiles: 120,
    modoPvp: 'segura',
    nosIndividuaisPorJogador: true,
    conexoesPermitidas: ['zona_1'],
  },
  zona_1: {
    id: 'zona_1',
    nome: 'Orla de Cinzas',
    larguraTiles: 240,
    alturaTiles: 240,
    modoPvp: 'segura',
    nosIndividuaisPorJogador: true,
    conexoesPermitidas: ['brasalume', 'zona_2'],
  },
  zona_2: {
    id: 'zona_2',
    nome: 'Bosque Retorcido',
    larguraTiles: 240,
    alturaTiles: 240,
    modoPvp: 'pvp_drop_mochila',
    nosIndividuaisPorJogador: false,
    conexoesPermitidas: ['zona_1', 'zona_3'],
  },
  zona_3: {
    id: 'zona_3',
    nome: 'Fenda do Eclipse',
    larguraTiles: 240,
    alturaTiles: 240,
    modoPvp: 'pvp_drop_mochila',
    nosIndividuaisPorJogador: false,
    conexoesPermitidas: ['zona_2'],
  },
};
```

---

## 5. Configuração JSON do Servidor (`packages/server/data/zonas/zonas_config.json`)

```json
{
  "versao": 1,
  "padrao_mapa": {
    "largura_tiles": 240,
    "altura_tiles": 240,
    "tile_width_px": 64,
    "tile_height_px": 46,
    "tempo_travessia_pe_seg": 150,
    "tempo_travessia_montaria_seg": 90
  },
  "zonas": [
    {
      "id": "zona_1",
      "nome": "Orla de Cinzas",
      "arquivo_tmj": "zona_1_orla_cinzas.tmj",
      "pvp": "segura",
      "drop_morte_pvp": "nenhum",
      "nos_coleta": {
        "total_aproximado": 90,
        "instanciado_por_jogador": true,
        "distribuicao": [
          { "recurso_id": "cobre_bruto", "quantidade": 35 },
          { "recurso_id": "madeira_comum", "quantidade": 35 },
          { "recurso_id": "erva_simples", "quantidade": 20 }
        ]
      },
      "portais": [
        { "id": "portal_para_brasalume", "destino_zona": "brasalume", "destino_spawn": "entrada_sul" },
        { "id": "portal_para_zona_2", "destino_zona": "zona_2", "destino_spawn": "entrada_oeste" }
      ],
      "territorios": []
    },
    {
      "id": "zona_2",
      "nome": "Bosque Retorcido",
      "arquivo_tmj": "zona_2_bosque_retorcido.tmj",
      "pvp": "pvp_drop_mochila",
      "drop_morte_pvp": "apenas_mochila",
      "nos_coleta": {
        "total_aproximado": 100,
        "instanciado_por_jogador": false,
        "distribuicao": [
          { "recurso_id": "ferro_bruto", "quantidade": 35 },
          { "recurso_id": "madeira_nobre", "quantidade": 35 },
          { "recurso_id": "gema_bruta", "quantidade": 15 },
          { "recurso_id": "cobre_bruto", "quantidade": 15 }
        ]
      },
      "portais": [
        { "id": "portal_para_zona_1", "destino_zona": "zona_1", "destino_spawn": "entrada_leste" },
        { "id": "portal_para_zona_3", "destino_zona": "zona_3", "destino_spawn": "entrada_norte" }
      ],
      "territorios": [
        {
          "id": "posto_serraria_antiga",
          "nome": "Serraria Antiga",
          "ativo": false,
          "bonus_futuro": "+15% rendimento de madeira e ferro na zona"
        }
      ]
    },
    {
      "id": "zona_3",
      "nome": "Fenda do Eclipse",
      "arquivo_tmj": "zona_3_fenda_eclipse.tmj",
      "pvp": "pvp_drop_mochila",
      "drop_morte_pvp": "apenas_mochila",
      "nos_coleta": {
        "total_aproximado": 110,
        "instanciado_por_jogador": false,
        "distribuicao": [
          { "recurso_id": "metal_ancestral", "quantidade": 40 },
          { "recurso_id": "erva_sombria", "quantidade": 35 },
          { "recurso_id": "gema_bruta", "quantidade": 20 },
          { "recurso_id": "ferro_bruto", "quantidade": 15 }
        ]
      },
      "portais": [
        { "id": "portal_para_zona_2", "destino_zona": "zona_2", "destino_spawn": "entrada_sul" }
      ],
      "territorios": [
        {
          "id": "cidadela_cinza",
          "nome": "Cidadela Cinza",
          "ativo": false,
          "bonus_futuro": "+20% rendimento de Umbrário e controle de taxa do portal"
        }
      ]
    }
  ]
}
```

---

## 6. Padrão de Objetos no Tiled (`.tmj` — Camada `pontos`)

### Nó de Coleta (Objeto Pontual)
```json
{
  "name": "no_ferro_01",
  "type": "coleta",
  "x": 1420,
  "y": 980,
  "properties": [
    { "name": "recurso_id", "type": "string", "value": "ferro_bruto" },
    { "name": "poi", "type": "bool", "value": true }
  ]
}
```

### Área Reservada para Território Futuro (Polígono)
```json
{
  "name": "territorio_serraria",
  "type": "territorio",
  "x": 3200,
  "y": 2800,
  "properties": [
    { "name": "territorio_id", "type": "string", "value": "posto_serraria_antiga" }
  ]
}
```


