# Adesivo Detox

Página de vendas + checkout próprio (Pix e cartão) com **Appmax** como gateway, pedidos no **Supabase** e **Meta Pixel**. Hospedagem: **Vercel**.

## Estrutura
- `index.html` — página de vendas · `checkout.html` — checkout · páginas de política
- `js/config.js` — preços, kits, ofertas, Pixel, contatos (edite aqui)
- `api/checkout.js` — cria cliente/pedido/pagamento na Appmax e grava no Supabase
- `api/appmax-webhook.js` — recebe da Appmax a confirmação de pagamento (Pix etc.)
- `api/pedido-status.js` — a tela do Pix consulta se o pagamento caiu
- `supabase/schema.sql` — tabela `pedidos`

## Variáveis de ambiente (Vercel > Settings > Environment Variables)
Veja `.env.example`. Nunca coloque chaves no código.

## Colocar no ar
1. Supabase: crie o projeto e rode `supabase/schema.sql` no SQL Editor.
2. Vercel: importe este repositório e cadastre as variáveis de ambiente.
3. Appmax: cadastre o webhook `https://SEU-DOMINIO/api/appmax-webhook?token=APPMAX_WEBHOOK_TOKEN`.
4. Meta: coloque o ID do Pixel em `metaPixelId` no `js/config.js`.
5. Teste no sandbox da Appmax (Pix e cartão) antes de trocar para produção.
