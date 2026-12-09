-- FrixeP: slots de habilidade (Fase 2A). Escolha da skill de cada peça (elmo D, peitoral R, botas F) como JSON { d, r, f } com índice 0–2; '{}' = primeira opção de todas.
alter table characters add column if not exists slots_skill text not null default '{}';
