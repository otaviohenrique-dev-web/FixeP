-- FrixeP: proficiência de armas, mãos secundárias e peças (fase 1). XP por personagem e por chave de item-família
-- (ex.: arma:montante, sec:escudo_guerra); o nível é calculado pelo código (shared/proficiencia.ts).
-- RLS ligado e SEM políticas (igual às outras tabelas).
create table if not exists proficiencia_xp (
  personagem_id  uuid not null references characters(id) on delete cascade,
  chave          text not null check (char_length(chave) between 3 and 60),
  xp             integer not null default 0 check (xp >= 0),
  atualizado_em  timestamptz not null default now(),
  primary key (personagem_id, chave)
);

alter table proficiencia_xp enable row level security;
