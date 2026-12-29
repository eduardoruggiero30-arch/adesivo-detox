/* Consulta o status de um pedido (usado pela tela do Pix para saber se já foi pago). */
const db = require("./_lib/db");

module.exports = async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  const id = new URL(req.url, "http://x").searchParams.get("id") || "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) { res.statusCode = 400; return res.end('{"ok":false}'); }
  try {
    const p = await db.buscarPedido(id);
    if (!p) { res.statusCode = 404; return res.end('{"ok":false}'); }
    res.end(JSON.stringify({ ok: true, status: p.status, total: p.total }));
  } catch (e) {
    res.statusCode = 500; res.end('{"ok":false}');
  }
};
