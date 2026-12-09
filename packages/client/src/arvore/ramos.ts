// Registro dos ramos da Árvore do Destino, na ordem em que aparecem em volta do personagem (o primeiro fica no topo).
// COMO PLUGAR UM RAMO NOVO (fase 3C): crie um RamoProvedor ({ ramo, construir(ctx) → NoDef[] }) e troque o
// placeholder de mesmo id nesta lista. Nada no layout, na tela ou nos testes precisa mudar.
import type { RamoProvedor, NoDef } from "./modelo";
import { PROVEDOR_COMBATE } from "./combate";
import { PROVEDOR_PROFISSOES } from "./profissoes";
import { PROVEDOR_TALENTOS } from "./talentos";
import { PROVEDOR_VARIACOES } from "./variacoes";

/** Ramo ainda sem conteúdo: um único nó bloqueado "em breve". */
export function ramoEmBreve(id: string, nome: string, cor: string, fase: string, desc: string, icone: string): RamoProvedor {
  return {
    ramo: { id, nome, cor, emBreve: true },
    construir: (): NoDef[] => [{
      id, ramo: id, pai: null, nome, icone, estado: "bloqueado", emBreve: true, grupo: true, subtitulo: `Em breve · ${fase}`, descricao: desc,
      requisitos: [], recompensas: [], desbloqueios: [], linhas: ["Este ramo chega nas próximas atualizações. Por enquanto use o atalho de sempre."],
    }],
  };
}

export const RAMOS: RamoProvedor[] = [
  PROVEDOR_COMBATE,
  PROVEDOR_PROFISSOES,
  PROVEDOR_TALENTOS,
  PROVEDOR_VARIACOES,
  ramoEmBreve("craft", "Craft e Produção", "#e0b04a", "Fase 3C", "Receitas, refino e produção de equipamento.", "martelo"),
];
