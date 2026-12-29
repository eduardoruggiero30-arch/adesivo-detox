/* ==========================================================================
   ADESIVO DETOX — WEBHOOK DA APPMAX
   A Appmax avisa aqui quando um pedido muda de status (Pix pago, estorno etc.).
   Cadastre na Appmax a URL:
     https://SEU-DOMINIO/api/appmax-webhook?token=O_MESMO_VALOR_DE_APPMAX_WEBHOOK_TOKEN
   Variável de ambiente: APPMAX_WEBHOOK_TOKEN (um texto secreto qualquer, longo).
   ⚠️  Confira na documentação da Appmax os nomes exatos dos eventos e campos.
   ========================================================================== */
const db = require("./_lib/db");

const STATUS = [
  [/paid|aprovad|pago|integrated|approved/i, "pago"],
  [/refund|estorn|chargeback/i, "estornado"],
  [/cancel/i, "cancelado"],
  [/pending|pendente|waiting/i, "aguardando_pagamento"]
];

module.exports = async function handler(req, res) {
  const end = (code, txt) => { res.statusCode = code; res.end(txt || ""); };
  if (req.method !== "POST") return end(405);
  const secret = process.env.APPMAX_WEBHOOK_TOKEN;
  const url = new URL(req.url, "http://x");
  if (!secret || url.searchParams.get("token") !== secret) return end(401);

  try {
    const body = typeof req.body === "object" && req.body ? req.body : JSON.parse(await readBody(req));
    const data = body.data || body;
    const orderId = data.order_id || (data.order && data.order.id) || data.id;
    const evento = String(body.event || data.status || "");
    const status = (STATUS.find(([re]) => re.test(evento)) || [])[1];
    if (orderId && status) await db.atualizarPorAppmax(orderId, { status, evento_appmax: evento });
    return end(200, "ok");
  } catch (e) {
    console.error("[webhook] falha:", e.message);
    return end(200, "ok"); // responde 200 para a Appmax não reenviar em loop; o erro fica no log
  }
};

function readBody(req) {
  return new Promise((ok, no) => { let s = ""; req.on("data", (c) => (s += c)); req.on("end", () => ok(s || "{}")); req.on("error", no); });
}
