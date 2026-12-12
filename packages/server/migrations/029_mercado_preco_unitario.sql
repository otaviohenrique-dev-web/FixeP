-- FrixeP: Mercado com PREÇO POR UNIDADE (pedido do dono). Quem vende define o preço de UMA unidade; o servidor calcula o total
-- do lote (unidade x quantidade). Quem compra continua levando o lote inteiro e pagando o total.
--
-- Colunas depois desta migração:
--   unit_price = preço de UMA unidade, o que o vendedor definiu (inteiro >= 1). É o preço guardado e validado pelo servidor;
--                a busca, a ordenação "Mais barato/Mais caro" e a janela de preços usam ele.
--   price      = TOTAL do lote (unit_price x qty nas listagens novas). É o que o comprador paga e o vendedor recolhe; não muda depois de listar.
--   fee        = taxa de listagem (4% do total, paga ao listar). Inalterada.
--
-- Listagens que já existem (ativas, vendidas a recolher, vencidas): o preço antigo era o TOTAL, então o preço por unidade nasce de
-- total / quantidade, arredondado ao inteiro MAIS PRÓXIMO (meio para cima), nunca abaixo de 1. `price`, `fee` e `expires_at` NÃO são
-- alterados: o comprador paga exatamente o mesmo total de antes, o vendedor recolhe exatamente o mesmo valor, e o prazo gravado é
-- mantido (só as listagens NOVAS duram 30 dias). Quando o total não é múltiplo da quantidade (ex.: 1.000 por 24 = 41,67 por unidade)
-- o preço por unidade fica aproximado (42) e unit_price x qty (1.008) pode diferir de `price` (1.000); o total pago é sempre `price`, e a tela
-- mostra "≈" no preço por unidade dessas poucas listagens. Corrigir o total para unit_price x qty mudaria o que o comprador paga: por isso não se faz.
--
-- Como desfazer (se for preciso voltar ao servidor anterior): alter table market_listings drop column unit_price;
-- (o servidor anterior não preenche a coluna; ela é not null, então sem esse drop ele não consegue listar).
alter table market_listings add column if not exists unit_price integer;
update market_listings set unit_price = greatest(1, round(price::numeric / qty)::integer) where unit_price is null;
alter table market_listings alter column unit_price set not null;
alter table market_listings add constraint market_listings_unit_price_pos check (unit_price >= 1);
