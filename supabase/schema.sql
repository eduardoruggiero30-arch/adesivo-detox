-- ==========================================================================
-- ADESIVO DETOX — TABELA DE PEDIDOS (Supabase)
-- Cole este arquivo inteiro em: Supabase > SQL Editor > New query > Run.
-- Dados de cartão NUNCA são gravados aqui.
-- ==========================================================================
create table if not exists public.pedidos (
  id                  uuid primary key default gen_random_uuid(),
  criado_em           timestamptz not null default now(),
  atualizado_em       timestamptz not null default now(),
  status              text not null default 'iniciado',   -- iniciado | aguardando_pagamento | pago | recusado | cancelado | estornado
  metodo              text not null,                      -- pix | cartao
  kit                 text not null,                      -- kit5 | kit10 | kit20 | kit30
  extras              text[] not null default '{}',       -- adesivos10 | envio
  subtotal            numeric(10,2) not null,
  desconto            numeric(10,2) not null default 0,
  total               numeric(10,2) not null,
  nome                text, email text, telefone text, cpf text,
  cep text, rua text, numero text, complemento text, bairro text, cidade text, uf text,
  appmax_customer_id  bigint,
  appmax_order_id     bigint,
  evento_appmax       text,
  utm                 jsonb
);

create index if not exists pedidos_appmax_order_idx on public.pedidos (appmax_order_id);
create index if not exists pedidos_criado_idx on public.pedidos (criado_em desc);

-- Segurança: só o servidor (chave service_role) lê e grava. Nenhum acesso público.
alter table public.pedidos enable row level security;
