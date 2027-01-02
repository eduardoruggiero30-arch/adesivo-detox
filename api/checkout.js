/* ==========================================================================
   ADESIVO DETOX — BACKEND DO CHECKOUT (Appmax API v1 + Supabase)
   POST: grava o pedido no Supabase e cria cliente, pedido e pagamento na Appmax.
   GET ?parcelas=VALOR: devolve o total de cada parcela (juros da Appmax).

   Cartão: o navegador tokeniza com o Appmax JS (os dados do cartão vão direto
   para a Appmax). Aqui só chega o token — número e CVV nunca passam por este servidor.
   Variáveis: APPMAX_CLIENT_ID, APPMAX_CLIENT_SECRET, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
   ========================================================================== */
const db = require("./_lib/db");
const appmax = require("./_lib/appmax");

/* Preços conferidos no servidor (nunca confie no preço enviado pelo navegador). */
const KITS = {
  kit5:  { sku: "ADT-KIT5",  nome: "Kit Adesivo Detox 5 adesivos",  preco: 6990 },
  kit10: { sku: "ADT-KIT10", nome: "Kit Adesivo Detox 10 adesivos", preco: 9790 },
  kit20: { sku: "ADT-KIT20", nome: "Kit Adesivo Detox 20 adesivos", preco: 10990 },
  kit30: { sku: "ADT-KIT30", nome: "Kit Adesivo Detox 30 adesivos", preco: 16990 }
};
const BUMPS = {
  adesivos10: { sku: "ADT-EXTRA10",    nome: "+10 Adesivos Detox", preco: 4990 },
  envio:      { sku: "ADT-ENVIO-PRIO", nome: "Envio Priorizado",   preco: 990 }
};
const FRETES = { // centavos — mantenha igual aos fretes do js/config.js
  regular:  { nome: "Envio Regular (3 a 7 dias úteis)", preco: 0 },
  retirada: { nome: "Retirada no Galpão - Nova Iguaçu",   preco: 0 },
  expresso: { nome: "Envio Expresso (24 horas)",        preco: 1990 }
};
const DESCONTO_PIX = 0; // % — mantenha igual ao descontoPix do js/config.js
const dig = (v) => String(v || "").replace(/\D/g, "");
const reais = (c) => Math.round(c) / 100;

module.exports = async function handler(req, res) {
  const send = (code, obj) => { res.statusCode = code; res.setHeader("Content-Type", "application/json"); res.setHeader("Cache-Control", "no-store"); res.end(JSON.stringify(obj)); };
  if (!appmax.configurado()) return send(500, { ok: false, mensagem: "Pagamento não configurado." });

  /* ---- Parcelas ---- */
  if (req.method === "GET") {
    const v = Math.round(+new URL(req.url, "http://x").searchParams.get("parcelas") * 100);
    if (!(v > 0 && v < 10000000)) return send(400, { ok: false });
    try {
      const d = await appmax.post("/v1/payments/installments", { installments: 12, total_value: v, settings: true });
      /* formato real: { parcels: { "1": 169.9, "2": 178.36 ... } } (reais);
         formato da doc: { installments: { "1": { total: 16990 } } } (centavos) */
      const out = {};
      if (d.parcels) Object.keys(d.parcels).forEach((n) => { out[n] = +d.parcels[n]; });
      else Object.keys(d.installments || {}).forEach((n) => { out[n] = reais(d.installments[n].total); });
      return send(200, { ok: true, parcelas: out });
    } catch (e) { return send(502, { ok: false }); }
  }
  if (req.method !== "POST") return send(405, { ok: false });

  let pedidoId = null, fase = "inicio";
  try {
    const body = typeof req.body === "object" && req.body ? req.body : JSON.parse(await readBody(req));
    const kitId = body.kit && body.kit.id, kit = KITS[kitId];
    if (!kit) return send(400, { ok: false, mensagem: "Kit inválido." });
    const c = body.cliente || {}, a = body.endereco || {}, p = body.pagamento || {};
    const metodo = p.metodo === "cartao" ? "cartao" : "pix";
    if (metodo === "cartao" && !/^[\w-]{8,200}$/.test(p.token || "")) return send(400, { ok: false, mensagem: "Não foi possível validar o cartão. Confira os dados e tente novamente." });
    const cpf = dig(c.cpf), fone = dig(c.telefone), cep = dig(a.cep);
    if (cpf.length !== 11 || fone.length < 10 || cep.length !== 8 || !c.email || !c.nome) return send(400, { ok: false, mensagem: "Confira os seus dados e tente novamente." });

    const extrasIds = [...new Set(Array.isArray(body.extras) ? body.extras : [])].filter((id) => BUMPS[id]);
    const itens = [kit].concat(extrasIds.map((id) => BUMPS[id]))
      .map((i) => ({ sku: i.sku, name: i.nome, quantity: 1, unit_value: i.preco, type: "physical" }));
    const subtotal = itens.reduce((t, i) => t + i.unit_value, 0);
    const desconto = metodo === "pix" ? Math.round(subtotal * DESCONTO_PIX / 100) : 0;
    const freteId = FRETES[body.frete] ? body.frete : "regular", frete = FRETES[freteId].preco;
    const total = subtotal - desconto + frete;
    const partes = String(c.nome).trim().split(/\s+/);
    const first = partes[0], last = partes.slice(1).join(" ") || partes[0];
    const ipOk = /^[0-9a-f.:]{3,45}$/i.test(body.ip || "");
    const ip = ipOk ? body.ip : ((req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "127.0.0.1");
    const utm = body.utm && typeof body.utm === "object" ? body.utm : null;

    /* 0) Pedido no banco (status: iniciado) */
    fase = "banco";
    const row = await db.criarPedido({
      status: "iniciado", metodo, kit: kitId, extras: extrasIds, subtotal: reais(subtotal), desconto: reais(desconto), total: reais(total),
      frete: freteId, frete_valor: reais(frete),
      nome: String(c.nome).trim(), email: String(c.email).trim(), telefone: fone, cpf,
      cep, rua: a.rua, numero: a.numero, complemento: a.complemento || null, bairro: a.bairro, cidade: a.cidade, uf: a.uf,
      utm
    }).catch((e) => { console.error("[checkout] banco:", e.message); return null; });
    pedidoId = row && row.id;
    const chave = (pedidoId || cpf + "-" + Date.now()) + "-";

    /* 1) Cliente */
    fase = "cliente";
    const cli = await appmax.post("/v1/customers", {
      first_name: first, last_name: last, email: String(c.email).trim(), phone: fone, document_number: cpf,
      address: { postcode: cep, street: a.rua, number: String(a.numero || "s/n"), complement: a.complemento || "", district: a.bairro, city: a.cidade, state: a.uf },
      ip, products: itens,
      tracking: utm ? { utm_source: utm.utm_source || "", utm_campaign: utm.utm_campaign || "" } : undefined
    });
    const customerId = (cli.customer && cli.customer.id) || cli.customer_id || cli.id;
    if (!customerId) throw Object.assign(new Error("Cliente não criado"), { appmax: true });

    /* 2) Pedido (frete grátis) */
    fase = "pedido";
    const ord = await appmax.post("/v1/orders", {
      customer_id: customerId, products_value: subtotal, discount_value: desconto, shipping_value: frete,
      products: itens, metadata: { pedido_id: pedidoId || "", frete: FRETES[freteId].nome }
    }, chave + "order");
    const orderId = (ord.order && ord.order.id) || ord.order_id || ord.id;
    if (!orderId) throw Object.assign(new Error("Pedido não criado"), { appmax: true });
    if (pedidoId) await db.atualizarPedido(pedidoId, { appmax_customer_id: String(customerId), appmax_order_id: String(orderId), status: "aguardando_pagamento" }).catch(() => {});

    /* 3) Pagamento */
    fase = "pagamento";
    if (metodo === "pix") {
      const pay = await appmax.post("/v1/payments/pix", { order_id: orderId, payment_data: { pix: { document_number: cpf } } }, chave + "pix");
      const pg = pay.payment || pay;
      return send(200, {
        ok: true, id: pedidoId, pedido: orderId, total: reais(total),
        pix_qrcode: pg.pix_qrcode ? (/^data:|^https?:/.test(pg.pix_qrcode) ? pg.pix_qrcode : "data:image/png;base64," + pg.pix_qrcode) : "",
        pix_codigo: pg.pix_emv || "", pix_expira: pg.pix_expiration_date || ""
      });
    }

    const pay = await appmax.post("/v1/payments/credit-card", {
      order_id: orderId, customer_id: customerId,
      payment_data: { credit_card: {
        token: p.token, holder_document_number: cpf, holder_name: String(p.nome || c.nome).trim().slice(0, 60),
        installments: Math.min(Math.max(parseInt(p.parcelas, 10) || 1, 1), 12), soft_descriptor: "ADESIVODETOX"
      } },
      metadata: { pedido_id: pedidoId || "" }
    }, chave + "card");
    const stAppmax = (pay.order && pay.order.status) || pay.status || "";
    const st = appmax.status(stAppmax) || "em_analise";
    if (pedidoId) await db.atualizarPedido(pedidoId, { status: st, evento_appmax: "credit-card:" + stAppmax }).catch(() => {});
    return send(200, { ok: true, id: pedidoId, pedido: orderId, total: reais(total), status: st, pago: st === "pago" });
  } catch (e) {
    /* nunca registre o corpo da requisição */
    console.error("[checkout] falha em", fase + ":", e.appmax ? e.status + " " + e.message : e.message);
    if (pedidoId) await db.atualizarPedido(pedidoId, { status: fase === "pagamento" ? "recusado" : "iniciado", evento_appmax: (fase + ": " + String(e.message)).slice(0, 200) }).catch(() => {});
    const msg = fase === "pagamento"
      ? "Pagamento não aprovado" + (e.appmax && e.message ? ": " + e.message : ".") + " Confira os dados ou tente pagar com Pix."
      : "Não foi possível concluir agora. Confira os seus dados e tente novamente.";
    return send(402, { ok: false, mensagem: msg });
  }
};

function readBody(req) {
  return new Promise((ok, no) => { let s = ""; req.on("data", (c) => (s += c)); req.on("end", () => ok(s || "{}")); req.on("error", no); });
}
