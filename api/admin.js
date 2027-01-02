/* ==========================================================================
   ADESIVO DETOX — API DO PAINEL (/painel)
   Protegida por senha. Variáveis de ambiente na Vercel:
     ADMIN_PASSWORD              senha do painel (longa, só sua)
     SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY
   Ações:
     POST {acao:"login", senha}                 -> { token }   (vale 12 horas)
     GET  ?acao=dados          (Bearer token)   -> pedidos + visitantes
     POST {acao:"enviado", id, enviado}         -> marca/desmarca envio
     POST {acao:"obs", id, observacao}          -> anotação do pedido
   ========================================================================== */
const crypto = require("crypto");
const URL_ = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const SENHA = process.env.ADMIN_PASSWORD || "";
const H = { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" };

function assinar(exp) { return crypto.createHmac("sha256", SENHA + "|" + KEY).update(String(exp)).digest("hex"); }
function tokenValido(t) {
  const [exp, sig] = String(t || "").split(".");
  if (!exp || !sig || +exp < Date.now()) return false;
  const ok = assinar(exp);
  return sig.length === ok.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(ok));
}
function igual(a, b) {
  const x = crypto.createHash("sha256").update(String(a)).digest(), y = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}
async function sb(path, opts) {
  const r = await fetch(URL_ + "/rest/v1/" + path, Object.assign({ headers: H }, opts || {}));
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error((d && d.message) || "Supabase " + r.status);
  return d;
}
async function contar(path) {
  const r = await fetch(URL_ + "/rest/v1/" + path, { method: "HEAD", headers: Object.assign({ Prefer: "count=exact" }, H) });
  const m = /\/(\d+)$/.exec(r.headers.get("content-range") || "");
  return m ? +m[1] : 0;
}
function readBody(req) {
  return new Promise((ok, no) => { let s = ""; req.on("data", (c) => (s += c)); req.on("end", () => ok(s || "{}")); req.on("error", no); });
}

let tentativas = {}; // proteção simples contra chute de senha (por instância)

module.exports = async function handler(req, res) {
  const send = (c, o) => { res.statusCode = c; res.setHeader("Content-Type", "application/json"); res.setHeader("Cache-Control", "no-store"); res.end(JSON.stringify(o)); };
  if (!SENHA || !URL_ || !KEY) return send(500, { ok: false, erro: "Painel não configurado (ADMIN_PASSWORD / Supabase)." });
  const url = new URL(req.url, "http://x");
  const body = req.method === "POST" ? (typeof req.body === "object" && req.body ? req.body : JSON.parse(await readBody(req))) : {};
  const acao = body.acao || url.searchParams.get("acao");

  try {
    if (acao === "login") {
      const ip = (req.headers["x-forwarded-for"] || "").split(",")[0] || "ip";
      const t = tentativas[ip] || { n: 0, ate: 0 };
      if (t.ate > Date.now()) return send(429, { ok: false, erro: "Muitas tentativas. Aguarde 5 minutos." });
      await new Promise((r) => setTimeout(r, 400));
      if (!igual(body.senha || "", SENHA)) {
        t.n++; if (t.n >= 5) { t.ate = Date.now() + 5 * 60 * 1000; t.n = 0; } tentativas[ip] = t;
        return send(401, { ok: false, erro: "Senha incorreta." });
      }
      tentativas[ip] = { n: 0, ate: 0 };
      const exp = Date.now() + 12 * 60 * 60 * 1000;
      return send(200, { ok: true, token: exp + "." + assinar(exp) });
    }

    const tok = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    if (!tokenValido(tok)) return send(401, { ok: false, erro: "Sessão expirada. Entre novamente." });

    if (acao === "dados") {
      const agora = Date.now();
      const iso = (ms) => new Date(agora - ms).toISOString();
      const [pedidos, aoVivo, noCheckout, visitas24h, visitas7d] = await Promise.all([
        sb("pedidos?select=*&status=neq.teste&order=criado_em.desc&limit=5000"),
        contar("visitas?visto_em=gte." + iso(60 * 1000)),
        contar("visitas?pagina=eq.checkout&visto_em=gte." + iso(60 * 1000)),
        contar("visitas?visto_em=gte." + iso(24 * 3600 * 1000)),
        sb("visitas?select=primeira_em,utm_source&primeira_em=gte." + iso(30 * 24 * 3600 * 1000) + "&limit=20000")
      ]);
      return send(200, { ok: true, agora: new Date(agora).toISOString(), pedidos, visitantes: { aoVivo, noCheckout, ultimas24h: visitas24h, lista30d: visitas7d } });
    }

    if (acao === "enviado" && /^[0-9a-f-]{36}$/i.test(body.id || "")) {
      const v = !!body.enviado;
      const d = await sb("pedidos?id=eq." + body.id, { method: "PATCH", headers: Object.assign({ Prefer: "return=representation" }, H), body: JSON.stringify({ enviado: v, enviado_em: v ? new Date().toISOString() : null, atualizado_em: new Date().toISOString() }) });
      return send(200, { ok: true, pedido: d && d[0] });
    }

    if (acao === "obs" && /^[0-9a-f-]{36}$/i.test(body.id || "")) {
      const d = await sb("pedidos?id=eq." + body.id, { method: "PATCH", headers: Object.assign({ Prefer: "return=representation" }, H), body: JSON.stringify({ observacao: String(body.observacao || "").slice(0, 500) }) });
      return send(200, { ok: true, pedido: d && d[0] });
    }
    return send(400, { ok: false, erro: "Ação inválida." });
  } catch (e) {
    console.error("[admin]", e.message);
    return send(500, { ok: false, erro: "Erro ao acessar o banco." });
  }
};
