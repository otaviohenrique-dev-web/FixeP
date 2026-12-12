-- FrixeP: Skills V2. As variações "skill3" (E) e "ultimate" (R) viram um único slot "e" (a skill da arma equipada).
-- Se havia as duas, vale a "ultimate". Ids que deixaram de existir (Escudo Firme/de Ferro/Provocador) são descartados na leitura
-- (limparEscolhas) e o personagem volta à base. Os loadouts salvos (coluna loadouts) são migrados na leitura (limparLoadouts).
update characters
set variacoes = (
  jsonb_strip_nulls(
    (variacoes::jsonb - 'skill3' - 'ultimate')
    || jsonb_build_object('e', coalesce(variacoes::jsonb->>'ultimate', variacoes::jsonb->>'skill3'))
  )
)::text
where variacoes like '%"skill3"%' or variacoes like '%"ultimate"%';
