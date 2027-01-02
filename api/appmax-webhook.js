/* ==========================================================================
   ADESIVO DETOX — WEBHOOK DA APPMAX
   A Appmax avisa aqui quando um pedido muda (Pix pago, cartão aprovado, estorno...).
   URL cadastrada no painel Appmax (Aplicativos > API > Webhooks):
     https://www.adesivodetox.online/api/appmax-webhook?token=APPMAX_WEBHOOK_TOKEN
   Se cadastrar também um "secret" lá, coloque o mesmo valor em APPMAX_WEBHOOK_SECRET:
   a assinatura (header Signature, HMAC-SHA256 do corpo) passa a ser conferida.
   Por segurança o status NÃO é lido do aviso: consultamos o pedido na Appmax.
   ========================================================================== */
const crypto = require("crypto");
const db = require("./_lib/db");
const appmax = require("./_lib/appmax");

function igual(a, b) { a = Buffer.from(String(a)); b = Buffer.from(String(b)); return a.length === b.length && crypto.timingSafeEqual(a, b); }

module.exports = async function handler(req, res) {
  const end = (code, txt) => { res.statusCode = code; res.end(txt || ""); };
  if (req.method !== "POST") return end(405);
  const tok = process.env.APPMAX_WEBHOOK_TOKEN, sec = process.env.APPMAX_WEBHOOK_SECRET;
  const url = new URL(req.url, "http://x");
  const raw = await readBody(req).catch(() => "");
  const assinatura = req.headers["signature"];
  const okToken = tok && igual(url.searchParams.get("token") || "", tok);
  const okAss = sec && assinatura && igual(crypto.createHmac("sha256", sec).update(raw).digest("hex"), String(assinatura).toLowerCase());
  if (sec && assinatura && !okAss) return end(401);
  if (!okToken && !okAss) return end(401);

  try {
    const body = raw ? JSON.parse(raw) : {};
    const data = body.data || {};
    const orderId = data.id || data.order_id || (data.order && data.order.id);
    const evento = String(body.event || "").slice(0, 120);
    if (!orderId) return end(200, "ok");
    const o = await appmax.get("/v1/orders/" + encodeURIComponent(orderId));
    const st = appmax.status(o.order && o.order.status);
    if (st) await db.atualizarPorAppmax(String(orderId), { status: st, evento_appmax: evento + ":" + o.order.status });
    return end(200, "ok");
  } catch (e) {
    console.error("[webhook] falha:", e.message);
    return end(500); // a Appmax tenta de novo (até 4 vezes)
  }
};

function readBody(req) {
  /* lê o corpo cru (necessário para conferir a assinatura) sem tocar em req.body */
  return new Promise((ok, no) => { let s = ""; req.on("data", (c) => (s += c)); req.on("end", () => ok(s)); req.on("error", no); });
}
