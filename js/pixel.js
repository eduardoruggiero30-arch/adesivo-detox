/* ==========================================================================
   ADESIVO DETOX — META PIXEL + UTMs
   Liga sozinho quando LOJA.metaPixelId estiver preenchido em js/config.js.
   Uso nas páginas: window.adtTrack("InitiateCheckout", { value: 169.9, currency: "BRL" })
   ========================================================================== */
(function () {
  var L = window.LOJA || {};

  /* Guarda as UTMs da primeira visita (para saber de qual anúncio veio a venda) */
  try {
    var q = new URLSearchParams(location.search), utm = {};
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"].forEach(function (k) { if (q.get(k)) utm[k] = q.get(k); });
    if (Object.keys(utm).length) sessionStorage.setItem("adt_utm", JSON.stringify(utm));
  } catch (e) {}
  window.adtUtm = function () { try { return JSON.parse(sessionStorage.getItem("adt_utm") || "null"); } catch (e) { return null; } };

  var id = String(L.metaPixelId || "").replace(/\D/g, "");
  window.adtTrack = function (ev, data, opts) { if (window.fbq && id) window.fbq("track", ev, data || {}, opts || {}); };
  if (!id) return;

  /* Código padrão do Meta Pixel */
  !function (f, b, e, v, n, t, s) {
    if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = [];
    t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
  }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
  window.fbq("init", id);
  window.fbq("track", "PageView");
})();
