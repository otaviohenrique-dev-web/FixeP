-- FrixeP: proficiência passa para curva EXPONENCIAL (shared/proficiencia.ts: 4 × 1,065^(n−1) por nível).
-- proficiencia_xp guarda XP TOTAL; converte preservando o nível atual e a fração já feita dentro dele.
-- Curva antiga: round(3,5 × n^1,2). Arredondamento em numeric (meio para cima, igual ao Math.round do JS).
with niveis as (
  select n,
         round((3.5 * power(n::numeric, 1.2))::numeric)            as velho_prox,
         round((4 * power(1.065::numeric, n - 1))::numeric)        as novo_prox
  from generate_series(1, 100) n
), acum as (
  select n, velho_prox, novo_prox,
         coalesce(sum(velho_prox) over (order by n rows between unbounded preceding and 1 preceding), 0) as velho_ini,
         coalesce(sum(novo_prox)  over (order by n rows between unbounded preceding and 1 preceding), 0) as novo_ini
  from niveis
), conv as (
  select p.personagem_id, p.chave,
         (select a.novo_ini + case when a.n >= 100 then 0
                                   else floor(least(p.xp - a.velho_ini, a.velho_prox - 1) * a.novo_prox / a.velho_prox) end
            from acum a where a.velho_ini <= p.xp order by a.n desc limit 1) as novo_xp
  from proficiencia_xp p
)
update proficiencia_xp p set xp = conv.novo_xp::integer, atualizado_em = now()
  from conv where conv.personagem_id = p.personagem_id and conv.chave = p.chave and conv.novo_xp is not null;
