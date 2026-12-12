-- FrixeP: profissões de coleta. XP por profissão e por personagem; o nível é calculado pelo código (shared/profissoes.ts).
-- RLS ligado e SEM políticas (igual às outras tabelas): o Supabase expõe o schema public pela API REST.
create table if not exists profissao_xp (
  personagem_id  uuid not null references characters(id) on delete cascade,
  profissao      text not null check (char_length(profissao) between 2 and 40),
  xp             integer not null default 0 check (xp >= 0),
  atualizado_em  timestamptz not null default now(),
  primary key (personagem_id, profissao)
);

alter table profissao_xp enable row level security;
