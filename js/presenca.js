/* Avisa o painel que há alguém com a loja aberta (sem dados pessoais). */
(function () {
  if (!/^https?:$/.test(location.protocol) || /^(localhost|127\.|192\.168\.)/.test(location.hostname)) return;
  var sid;
  try {
    sid = sessionStorage.getItem("adt_sid");
    if (!sid) { sid = (Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 24); sessionStorage.setItem("adt_sid", sid); }
  } catch (e) { return; }
  var pagina = /checkout/.test(location.pathname) ? "checkout" : "loja";
  var utm = window.adtUtm && window.adtUtm();
  function ping() {
    if (document.visibilityState === "hidden") return;
    var body = JSON.stringify({ sid: sid, pagina: pagina, utm_source: utm && utm.utm_source });
    try {
      if (navigator.sendBeacon) navigator.sendBeacon("/api/presenca", new Blob([body], { type: "application/json" }));
      else fetch("/api/presenca", { method: "POST", headers: { "Content-Type": "application/json" }, body: body, keepalive: true });
    } catch (e) {}
  }
  ping();
  setInterval(ping, 25000);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") ping(); });
})();
