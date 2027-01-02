-- Opção de frete escolhida no checkout
alter table public.pedidos add column if not exists frete text, add column if not exists frete_valor numeric(10,2) default 0;
