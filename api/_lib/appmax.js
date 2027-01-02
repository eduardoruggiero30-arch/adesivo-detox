/* ==========================================================================
   Appmax API v1 (OAuth2 client_credentials) — só no servidor.
   Variáveis de ambiente na Vercel:
     APPMAX_CLIENT_ID / APPMAX_CLIENT_SECRET   credenciais da loja (painel Appmax > Aplicativos > API)
     APPMAX_AMBIENTE                           "producao" (padrão) ou "sandbox"
   Docs: https://docs.appmax.com.br
   ========================================================================== */
const SANDBOX = /sandbox/i.test(process.env.APPMAX_AMBIENTE || "");
const AUTH = SANDBOX ? "https://auth.sandboxappmax.com.br" : "https://auth.appmax.com.br";
const API = SANDBOX ? "https://api.sandboxappmax.com.br" : "https://api.appmax.com.br";
const ID = process.env.APPMAX_CLIENT_ID || "";
const SECRET = process.env.APPMAX_CLIENT_SECRET || "";

let cache = { token: "", exp: 0 }; // reaproveitado enquanto a função estiver "quente"

async function token() {
  if (cache.token && cache.exp > Date.now() + 60000) return cache.token;
  const r = await fetch(AUTH + "/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: ID, client_secret: SECRET }).toString()
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.access_token) { const e = new Error("Falha ao autenticar na Appmax (" + r.status + ")"); e.appmax = true; throw e; }
  cache = { token: d.access_token, exp: Date.now() + (d.expires_in || 3600) * 1000 };
  return cache.token;
}

/* Mensagem legível a partir dos formatos de erro da Appmax */
function mensagem(d, status) {
  if (!d) return "Erro " + status;
  const m = (d.errors && d.errors.message) || (d.error && d.error.message) || d.message || (d.data && d.data.message);
  if (typeof m === "string") return m;
  if (m && typeof m === "object") { const k = Object.keys(m)[0]; return k + ": " + [].concat(m[k])[0]; }
  return "Erro " + status;
}

async function chamar(method, path, body, idem) {
  const h = { Authorization: "Bearer " + (await token()), "Content-Type": "application/json", Accept: "application/json" };
  if (idem) h["Idempotency-Key"] = idem;
  const r = await fetch(API + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  const d = await r.json().catch(() => null);
  if (r.status === 401) cache = { token: "", exp: 0 };
  if (!r.ok) {
    const e = new Error(mensagem(d, r.status)); e.appmax = true; e.status = r.status;
    e.outcome = d && d.errors && d.errors.outcome; throw e;
  }
  return (d && d.data) || d || {};
}

/* Status da Appmax -> status do nosso banco/painel */
function status(s) {
  s = String(s || "").toLowerCase();
  if (/^(aprovado|integrado|pendente_integracao.*|chargeback_vencido)$/.test(s)) return "pago";
  if (s === "autorizado") return "em_analise";
  if (s === "pendente") return "aguardando_pagamento";
  if (s === "recusado_por_risco") return "recusado";
  if (s === "cancelado") return "cancelado";
  if (/^(estornado|chargeback_.*)$/.test(s)) return "estornado";
  return null;
}

module.exports = {
  configurado: () => !!(ID && SECRET),
  sandbox: SANDBOX,
  status,
  post: (path, body, idem) => chamar("POST", path, body, idem),
  get: (path) => chamar("GET", path)
};
