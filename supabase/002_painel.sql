-- ==========================================================================
-- ADESIVO DETOX — PAINEL (controle de envio + visitantes ao vivo)
-- Cole em: Supabase > SQL Editor > New query > Run. Pode rodar mais de uma vez.
-- ==========================================================================

-- Controle de envio dos pedidos
alter table public.pedidos add column if not exists enviado     boolean not null default false;
alter table public.pedidos add column if not exists enviado_em  timestamptz;
alter table public.pedidos add column if not exists observacao  text;
create index if not exists pedidos_status_idx on public.pedidos (status);

-- Visitantes (uma linha por sessão de navegação; atualizada a cada ~25s)
create table if not exists public.visitas (
  sessao       text primary key,
  pagina       text,
  primeira_em  timestamptz not null default now(),
  visto_em     timestamptz not null default now(),
  utm_source   text
);
create index if not exists visitas_visto_idx on public.visitas (visto_em desc);
create index if not exists visitas_primeira_idx on public.visitas (primeira_em desc);
alter table public.visitas enable row level security;

-- Limpeza: apaga sessões com mais de 90 dias (rode de vez em quando, se quiser)
-- delete from public.visitas where visto_em < now() - interval '90 days';
