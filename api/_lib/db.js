/* Supabase (REST) — usado só no servidor, com a chave service_role em variável de ambiente. */
const URL_ = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

const ativo = () => !!(URL_ && KEY);

async function req(method, path, body) {
  if (!ativo()) return null;
  const r = await fetch(URL_ + "/rest/v1/" + path, {
    method,
    headers: {
      apikey: KEY, Authorization: "Bearer " + KEY,
      "Content-Type": "application/json", Prefer: "return=representation"
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error("Supabase " + r.status + ": " + (d && (d.message || d.hint) || "erro"));
  return Array.isArray(d) ? d[0] : d;
}

module.exports = {
  ativo,
  criarPedido: (p) => req("POST", "pedidos", p),
  atualizarPedido: (id, p) => req("PATCH", "pedidos?id=eq." + encodeURIComponent(id), Object.assign({ atualizado_em: new Date().toISOString() }, p)),
  atualizarPorAppmax: (orderId, p) => req("PATCH", "pedidos?appmax_order_id=eq." + encodeURIComponent(orderId), Object.assign({ atualizado_em: new Date().toISOString() }, p)),
  buscarPedido: async (id) => {
    if (!ativo()) return null;
    const r = await fetch(URL_ + "/rest/v1/pedidos?select=id,status,metodo,total,appmax_order_id,atualizado_em&id=eq." + encodeURIComponent(id), { headers: { apikey: KEY, Authorization: "Bearer " + KEY } });
    const d = await r.json().catch(() => []);
    return Array.isArray(d) ? d[0] : null;
  }
};
