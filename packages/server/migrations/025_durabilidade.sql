-- FrixeP: durabilidade do equipamento (0-100 %). NULL = 100 % (itens antigos e intactos).
-- Cair para inimigo gasta; a Ferreira de Brasalume conserta (ver packages/shared/src/durabilidade.ts).
alter table inventory_items add column if not exists du integer;
alter table equipment add column if not exists du integer;
alter table vault_items add column if not exists du integer;
alter table market_listings add column if not exists du integer;
