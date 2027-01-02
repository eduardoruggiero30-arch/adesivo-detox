/* Visitantes ao vivo: cada aba aberta do site avisa aqui a cada ~25s. */
const URL_ = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const end = (c) => { res.statusCode = c; res.end(); };
  if (req.method !== "POST" || !URL_ || !KEY) return end(204);
  try {
    const b = typeof req.body === "object" && req.body ? req.body : JSON.parse(await new Promise((ok) => { let s = ""; req.on("data", (c) => (s += c)); req.on("end", () => ok(s || "{}")); }));
    const sid = String(b.sid || "");
    if (!/^[a-z0-9]{16,40}$/i.test(sid)) return end(204);
    const pagina = String(b.pagina || "").slice(0, 40);
    const row = { sessao: sid, pagina, visto_em: new Date().toISOString() };
    if (b.utm_source) row.utm_source = String(b.utm_source).slice(0, 60);
    await fetch(URL_ + "/rest/v1/visitas?on_conflict=sessao", {
      method: "POST",
      headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(row)
    });
  } catch (e) { /* silencioso: nunca atrapalha a navegação */ }
  return end(204);
};
