/* ==========================================================================
   ADESIVO DETOX — BACKEND DO CHECKOUT (Appmax + Supabase)
   Função serverless da Vercel (Node 18+). Recebe o pedido do checkout.html,
   grava no Supabase e cria cliente, pedido e pagamento na Appmax.

   Variáveis de ambiente (cadastre na Vercel, nunca no código):
     APPMAX_TOKEN               chave de API da Appmax
     APPMAX_BASE_URL            opcional — sandbox: https://homolog.sandboxappmax.com.br/api/v3
     SUPABASE_URL               ex.: https://xxxx.supabase.co
     SUPABASE_SERVICE_ROLE_KEY  chave service_role do Supabase

   ⚠️  Confira endpoints e campos com a documentação da sua conta Appmax e teste
   primeiro no sandbox. Dados do cartão só passam por aqui para a Appmax: nunca
   são gravados no banco nem em log.
   ========================================================================== */
const db = require("./_lib/db");

const BASE = process.env.APPMAX_BASE_URL || "https://admin.appmax.com.br/api/v3";
const TOKEN = process.env.APPMAX_TOKEN;

/* Preços conferidos no servidor (nunca confie no preço enviado pelo navegador). */
const KITS = {
  kit5:  { sku: "ADT-KIT5",  nome: "Kit Adesivo Detox 5 adesivos",  preco: 69.90 },
  kit10: { sku: "ADT-KIT10", nome: "Kit Adesivo Detox 10 adesivos", preco: 97.90 },
  kit20: { sku: "ADT-KIT20", nome: "Kit Adesivo Detox 20 adesivos", preco: 109.90 },
  kit30: { sku: "ADT-KIT30", nome: "Kit Adesivo Detox 30 adesivos", preco: 169.90 }
};
const BUMPS = {
  adesivos10: { sku: "ADT-EXTRA10",    nome: "+10 Adesivos Detox", preco: 49.90 },
  envio:      { sku: "ADT-ENVIO-PRIO", nome: "Envio Priorizado",   preco: 9.90 }
};
const DESCONTO_PIX = 0; // % — mantenha igual ao descontoPix do js/config.js
const r2 = (n) => Math.round(n * 100) / 100;

async function appmax(path, body) {
  const r = await fetch(BASE + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.assign({ "access-token": TOKEN }, body))
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.success === false) {
    const e = new Error((d && (d.text || d.message)) || "Erro na Appmax"); e.appmax = true; throw e;
  }
  return d.data || d;
}

module.exports = async function handler(req, res) {
  const send = (code, obj) => { res.statusCode = code; res.setHeader("Content-Type", "application/json"); res.setHeader("Cache-Control", "no-store"); res.end(JSON.stringify(obj)); };
  if (req.method !== "POST") return send(405, { ok: false });
  if (!TOKEN) return send(500, { ok: false, mensagem: "Pagamento não configurado." });

  let pedidoId = null;
  try {
    const body = typeof req.body === "object" && req.body ? req.body : JSON.parse(await readBody(req));
    const kit = KITS[body.kit && body.kit.id];
    if (!kit) return send(400, { ok: false, mensagem: "Kit inválido." });
    const c = body.cliente || {}, a = body.endereco || {}, p = body.pagamento || {};
    const metodo = p.metodo === "cartao" ? "cartao" : "pix";
    const extrasIds = [...new Set(Array.isArray(body.extras) ? body.extras : [])].filter((id) => BUMPS[id]);
    const itens = [{ sku: kit.sku, name: kit.nome, qty: 1, price: kit.preco }]
      .concat(extrasIds.map((id) => ({ sku: BUMPS[id].sku, name: BUMPS[id].nome, qty: 1, price: BUMPS[id].preco })));
    const subtotal = r2(itens.reduce((t, i) => t + i.price, 0));
    const desconto = metodo === "pix" ? r2(subtotal * DESCONTO_PIX / 100) : 0;
    const total = r2(subtotal - desconto);
    const [first, ...rest] = String(c.nome || "").trim().split(/\s+/);
    const ip = (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "127.0.0.1";

    /* 0) Pedido no banco (status: iniciado) */
    const row = await db.criarPedido({
      status: "iniciado", metodo, kit: body.kit.id, extras: extrasIds, subtotal, desconto, total,
      nome: c.nome, email: c.email, telefone: c.telefone, cpf: c.cpf,
      cep: a.cep, rua: a.rua, numero: a.numero, complemento: a.complemento || null, bairro: a.bairro, cidade: a.cidade, uf: a.uf,
      utm: body.utm || null
    }).catch((e) => { console.error("[checkout] banco:", e.message); return null; });
    pedidoId = row && row.id;

    /* 1) Cliente */
    const customer = await appmax("/customer", {
      firstname: first, lastname: rest.join(" "), email: c.email, telephone: c.telefone,
      postcode: a.cep, address_street: a.rua, address_street_number: a.numero,
      address_street_complement: a.complemento || "", address_street_district: a.bairro,
      address_city: a.cidade, address_state: a.uf, ip,
      products: itens.map((i) => ({ product_sku: i.sku, product_qty: 1 }))
    });

    /* 2) Pedido (frete grátis) */
    const order = await appmax("/order", { customer_id: customer.id, total, shipping: 0, discount: desconto, products: itens });
    if (pedidoId) await db.atualizarPedido(pedidoId, { appmax_customer_id: customer.id, appmax_order_id: order.id, status: "aguardando_pagamento" }).catch(() => {});

    /* 3) Pagamento */
    const base = { cart: { order_id: order.id }, customer: { customer_id: customer.id } };
    if (metodo === "pix") {
      const pay = await appmax("/payment/pix", Object.assign(base, { payment: { pix: { document_number: c.cpf } } }));
      return send(200, { ok: true, id: pedidoId, pedido: order.id, total, pix_qrcode: pay.pix_qrcode, pix_codigo: pay.pix_emv });
    }
    const cc = p.cartao || {};
    await appmax("/payment/credit-card", Object.assign(base, {
      payment: { CreditCard: {
        number: cc.numero, cvv: cc.cvv, month: cc.mes, year: cc.ano, name: cc.nome,
        document_number: c.cpf, installments: Math.min(Math.max(+cc.parcelas || 1, 1), 12),
        soft_descriptor: "ADESIVODETOX"
      } }
    }));
    if (pedidoId) await db.atualizarPedido(pedidoId, { status: "pago" }).catch(() => {});
    return send(200, { ok: true, id: pedidoId, pedido: order.id, total, pago: true });
  } catch (e) {
    /* nunca registre o corpo da requisição (contém dados de cartão) */
    console.error("[checkout] falha:", e.appmax ? e.message : "erro interno");
    if (pedidoId) await db.atualizarPedido(pedidoId, { status: "recusado" }).catch(() => {});
    return send(402, { ok: false, mensagem: e.appmax ? "Pagamento não aprovado: " + e.message : "Não foi possível concluir. Tente novamente." });
  }
};

function readBody(req) {
  return new Promise((ok, no) => { let s = ""; req.on("data", (c) => (s += c)); req.on("end", () => ok(s || "{}")); req.on("error", no); });
}
