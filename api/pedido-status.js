/* Consulta o status de um pedido (a tela do Pix pergunta a cada 5 s se já foi pago).
   Se o banco ainda diz "aguardando", confere direto na Appmax (no máximo a cada 15 s),
   assim o pagamento é confirmado mesmo se o webhook atrasar. */
const db = require("./_lib/db");
const appmax = require("./_lib/appmax");

module.exports = async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  const id = new URL(req.url, "http://x").searchParams.get("id") || "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) { res.statusCode = 400; return res.end('{"ok":false}'); }
  try {
    let p = await db.buscarPedido(id);
    if (!p) { res.statusCode = 404; return res.end('{"ok":false}'); }
    const pendente = p.status === "aguardando_pagamento" || p.status === "em_analise";
    if (pendente && p.appmax_order_id && appmax.configurado() && Date.now() - new Date(p.atualizado_em).getTime() > 15000) {
      try {
        const o = await appmax.get("/v1/orders/" + encodeURIComponent(p.appmax_order_id));
        const st = appmax.status(o.order && o.order.status) || p.status;
        await db.atualizarPedido(id, { status: st }); // também renova atualizado_em (limita consultas)
        p.status = st;
      } catch (e) { console.error("[status] appmax:", e.message); }
    }
    res.end(JSON.stringify({ ok: true, status: p.status, total: p.total }));
  } catch (e) {
    res.statusCode = 500; res.end('{"ok":false}');
  }
};
