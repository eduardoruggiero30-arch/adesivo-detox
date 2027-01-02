/* ==========================================================================
   ADESIVO DETOX — PAINEL (front)
   Lê /api/admin. Em localhost, ?demo=1 mostra dados fictícios só para ver o visual.
   ========================================================================== */
(function () {
  "use strict";
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var API = "/api/admin";
  var TZ = "America/Sao_Paulo";
  var KITS = { kit5: "Kit 5 Adesivos", kit10: "Kit 10 Adesivos", kit20: "Kit 20 Adesivos", kit30: "Kit 30 Adesivos" };
  var KIT_ORD = ["kit5", "kit10", "kit20", "kit30"];
  var FRETES = { regular: "Envio Regular (3 a 7 dias)", retirada: "Retirada no Galpão - Nova Iguaçu", expresso: "Envio Expresso (24 horas)" };
  var freteTxt = function (p) { return (FRETES[p.frete] || FRETES.regular) + " · " + (+p.frete_valor ? brl(p.frete_valor) : "Grátis"); };
  var BUMPS = { adesivos10: "+10 Adesivos", envio: "Envio Priorizado" };
  var ST = { pago: "Pago", aguardando_pagamento: "Aguardando", em_analise: "Em análise", iniciado: "Não finalizado", recusado: "Recusado", cancelado: "Cancelado", estornado: "Estornado" };
  var local = /^(localhost|127\.|192\.168\.)/.test(location.hostname);
  var DEMO = local && /[?&]demo=1/.test(location.search);

  var state = { token: sessionStorage.getItem("pn_t") || "", data: null, periodo: "30", tab: "todos", q: "" };

  /* ---------- formatação ---------- */
  var brl = function (v) { return (+v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }); };
  var num = function (v) { return (+v || 0).toLocaleString("pt-BR"); };
  var dia = function (d) { return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d); }; // AAAA-MM-DD
  var fData = function (iso) { return new Date(iso).toLocaleDateString("pt-BR", { timeZone: TZ }); };
  var fHora = function (iso) { return new Date(iso).toLocaleTimeString("pt-BR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var soNum = function (s) { return String(s || "").replace(/\D/g, ""); };
  var fCpf = function (s) { s = soNum(s); return s.length === 11 ? s.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4") : s; };
  var fTel = function (s) { s = soNum(s); return s.length === 11 ? s.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3") : s.length === 10 ? s.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3") : s; };
  var fCep = function (s) { s = soNum(s); return s.length === 8 ? s.replace(/(\d{5})(\d{3})/, "$1-$2") : s; };
  var nPed = function (p) { return "#" + String(p.id || "").replace(/-/g, "").slice(0, 6).toUpperCase(); };
  var wa = function (p) { var t = soNum(p.telefone); if (!t) return ""; if (t.length <= 11) t = "55" + t; return "https://wa.me/" + t + "?text=" + encodeURIComponent("Olá, " + (p.nome || "").split(" ")[0] + "! Aqui é da Adesivo Detox, sobre o seu pedido " + nPed(p) + "."); };
  var endereco = function (p) { return [p.rua && (p.rua + ", " + (p.numero || "s/n")), p.complemento, p.bairro].filter(Boolean).join(" · "); };
  var endHtml = function (p) {
    return [p.rua && esc(p.rua + ", " + (p.numero || "s/n")), p.complemento && '<mark class="pn-comp">' + esc(p.complemento) + "</mark>", p.bairro && esc(p.bairro)].filter(Boolean).join(" · ");
  };
  var cidade = function (p) { return [p.cidade, p.uf].filter(Boolean).join(" / ") + (p.cep ? " · CEP " + fCep(p.cep) : ""); };
  var pago = function (p) { return p.status === "pago"; };

  var ICON = {
    money: '<svg viewBox="0 0 24 24"><path d="M12 3v18M17 7.5c0-1.9-2.2-3-5-3s-5 1.1-5 3 2.2 2.6 5 3.2 5 1.4 5 3.3-2.2 3-5 3-5-1.1-5-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    bag: '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6L5 8zm4 0V6a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    tick: '<svg viewBox="0 0 24 24"><path d="M4 12h4l2-6 4 12 2-6h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    box: '<svg viewBox="0 0 24 24"><path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5v-9zM3.5 7.5 12 12l8.5-4.5M12 12v9" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    eye: '<svg viewBox="0 0 24 24"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    conv: '<svg viewBox="0 0 24 24"><path d="M4 18 10 12l4 4 6-8M15 8h5v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    users: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.8c1.7.8 2.8 2.5 3 5.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    wa: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.5 14.1c-.2.6-1.3 1.2-1.8 1.3-.5 0-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.2 1.6 2 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.2z"/></svg>'
  };

  /* ---------- API ---------- */
  function api(method, acao, body) {
    if (DEMO) return Promise.resolve(demo(acao, body));
    var opt = { method: method, headers: { "Content-Type": "application/json" } };
    if (state.token) opt.headers.Authorization = "Bearer " + state.token;
    if (body) opt.body = JSON.stringify(Object.assign({ acao: acao }, body));
    return fetch(API + (method === "GET" ? "?acao=" + acao : ""), opt).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (r.status === 401 && acao !== "login") { sair(); throw new Error(d.erro || "Sessão expirada."); }
        if (!r.ok || d.ok === false) throw new Error(d.erro || "Erro " + r.status);
        return d;
      });
    });
  }

  /* ---------- login ---------- */
  function mostrarLogin() { $("[data-app]").hidden = true; $("[data-login]").hidden = false; setTimeout(function () { $("#senha").focus(); }, 50); }
  function sair() { state.token = ""; sessionStorage.removeItem("pn_t"); clearInterval(state.timer); mostrarLogin(); }
  $("[data-login-form]").addEventListener("submit", function (e) {
    e.preventDefault();
    var err = $("[data-login-err]"), btn = e.target.querySelector("button");
    err.hidden = true; btn.disabled = true; btn.textContent = "Entrando...";
    api("POST", "login", { senha: $("#senha").value }).then(function (d) {
      state.token = d.token; sessionStorage.setItem("pn_t", d.token); $("#senha").value = ""; iniciar();
    }).catch(function (x) { err.textContent = x.message; err.hidden = false; })
      .then(function () { btn.disabled = false; btn.textContent = "Entrar"; });
  });
  $("[data-logout]").addEventListener("click", sair);

  /* ---------- carregar ---------- */
  function carregar(silencioso) {
    var b = $("[data-refresh]"); b.style.opacity = ".5";
    return api("GET", "dados").then(function (d) {
      state.data = d; render();
      $("[data-upd]").textContent = "Atualizado às " + new Date().toLocaleTimeString("pt-BR", { timeZone: TZ, hour: "2-digit", minute: "2-digit", second: "2-digit" });
    }).catch(function (x) { if (!silencioso) toast(x.message); }).then(function () { b.style.opacity = ""; });
  }
  function iniciar() {
    $("[data-login]").hidden = true; $("[data-app]").hidden = false; $("[data-demo]").hidden = !DEMO;
    carregar();
    clearInterval(state.timer);
    state.timer = setInterval(function () { if (!document.hidden) carregar(true); }, 30000);
  }
  $("[data-refresh]").addEventListener("click", function () { carregar(); });

  /* ---------- período ---------- */
  function intervalo() {
    var hoje = dia(new Date()), p = state.periodo;
    if (p === "tudo") return { de: "0000", ate: "9999", nome: "Todo o período" };
    if (p === "hoje") return { de: hoje, ate: hoje, nome: "Hoje, " + new Date().toLocaleDateString("pt-BR", { timeZone: TZ, day: "2-digit", month: "long" }) };
    if (p === "ontem") { var o = dia(new Date(Date.now() - 864e5)); return { de: o, ate: o, nome: "Ontem" }; }
    var n = +p; return { de: dia(new Date(Date.now() - (n - 1) * 864e5)), ate: hoje, nome: "Últimos " + n + " dias" };
  }
  function noPeriodo(iso) { var r = intervalo(), d = dia(new Date(iso)); return d >= r.de && d <= r.ate; }
  $("[data-periods]").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-p]"); if (!b) return;
    state.periodo = b.dataset.p;
    [].forEach.call(this.children, function (x) { x.classList.toggle("is-on", x === b); });
    render();
  });

  /* ---------- render ---------- */
  function render() {
    var D = state.data; if (!D) return;
    var todos = D.pedidos || [];
    var P = todos.filter(function (p) { return noPeriodo(p.criado_em); });
    var pagos = P.filter(pago);
    var fat = soma(pagos);
    var aguard = P.filter(function (p) { return p.status === "aguardando_pagamento"; });
    var aEnviar = todos.filter(function (p) { return pago(p) && !p.enviado; }); // sempre todos os períodos
    var hoje = dia(new Date());
    var pagosHoje = todos.filter(function (p) { return pago(p) && dia(new Date(p.criado_em)) === hoje; });
    var clientes = {}; pagos.forEach(function (p) { clientes[soNum(p.cpf) || p.email] = 1; });
    var r = intervalo();
    var visitas = (D.visitantes.lista30d || []).filter(function (v) { var d = dia(new Date(v.primeira_em)); return d >= r.de && d <= r.ate; }).length;
    var visitasOk = state.periodo !== "tudo";
    var conv = visitasOk && visitas ? (pagos.length / visitas * 100) : null;
    var ger = P.filter(function (p) { return p.status !== "iniciado"; }).length;

    $("[data-period-label]").textContent = r.nome + " · " + num(P.length) + (P.length === 1 ? " pedido registrado" : " pedidos registrados");
    $("[data-live]").textContent = num(D.visitantes.aoVivo);
    $("[data-live-ck]").textContent = D.visitantes.noCheckout ? "(" + D.visitantes.noCheckout + " no checkout)" : "";

    $("[data-kpis]").innerHTML = [
      kpi("hero", "money", "Faturamento pago", brl(fat), num(pagos.length) + (pagos.length === 1 ? " pedido pago" : " pedidos pagos")),
      kpi("", "tick", "Vendido hoje", brl(soma(pagosHoje)), num(pagosHoje.length) + " pedido(s) pago(s) hoje"),
      kpi("", "bag", "Ticket médio", brl(pagos.length ? fat / pagos.length : 0), num(Object.keys(clientes).length) + " cliente(s) diferentes"),
      kpi("warn", "clock", "Aguardando pagamento", num(aguard.length), brl(soma(aguard)) + " em Pix/cartão pendente"),
      kpi("blue", "box", "A enviar", num(aEnviar.length), aEnviar.length ? "pagos e ainda não marcados" : "tudo enviado"),
      kpi("", "users", "Ao vivo agora", num(D.visitantes.aoVivo), num(D.visitantes.noCheckout) + " no checkout · " + num(D.visitantes.ultimas24h) + " visitas em 24h"),
      kpi("pur", "eye", "Visitantes no período", visitasOk ? num(visitas) : "—", visitasOk ? "pessoas que abriram a loja" : "escolha até 30 dias"),
      kpi("", "conv", "Conversão", conv == null ? "—" : conv.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%", ger ? num(pagos.length) + " pagos de " + num(ger) + " checkouts enviados" : "visitas que viraram compra")
    ].join("");

    grafico(todos);
    kits(pagos); metodos(pagos); bumps(pagos);
    pedidos(P, todos);
  }
  function soma(l) { return l.reduce(function (s, p) { return s + (+p.total || 0); }, 0); }
  function kpi(t, ic, l, v, s) {
    return '<div class="pn-kpi' + (t ? " pn-kpi--" + t : "") + '"><div class="pn-kpi__l"><span class="pn-kpi__i">' + ICON[ic] + "</span>" + l + '</div><div class="pn-kpi__v">' + v + '</div><div class="pn-kpi__s">' + esc(s) + "</div></div>";
  }

  function grafico(todos) {
    var p = state.periodo, n = p === "7" ? 7 : p === "tudo" ? 60 : 30;
    if (p === "hoje" || p === "ontem") n = 14;
    var dias = [];
    for (var i = n - 1; i >= 0; i--) dias.push(dia(new Date(Date.now() - i * 864e5)));
    var tot = {}, qt = {};
    todos.filter(pago).forEach(function (x) { var d = dia(new Date(x.criado_em)); tot[d] = (tot[d] || 0) + (+x.total || 0); qt[d] = (qt[d] || 0) + 1; });
    var max = Math.max.apply(null, dias.map(function (d) { return tot[d] || 0; }).concat([1]));
    var s = 0;
    $("[data-chart]").className = "pn-bars" + (n > 16 ? " is-dense" : "");
    $("[data-chart]").innerHTML = dias.map(function (d) {
      var v = tot[d] || 0; s += v; var h = Math.max(1, Math.round(v / max * 100));
      var rot = d.slice(8, 10) + "/" + d.slice(5, 7);
      return '<div class="pn-bar' + (v ? "" : " is-zero") + '" style="--h:' + h + '%"><em>' + rot + " · " + brl(v) + " · " + (qt[d] || 0) + " ped.</em><i style=\"height:" + h + '%"></i><span>' + rot + "</span></div>";
    }).join("");
    $("[data-chart-sum]").textContent = "últimos " + n + " dias · " + brl(s);
  }
  function hb(l, v, max, lado) {
    return '<div class="pn-hb"><div class="pn-hb__t"><b>' + esc(l) + "</b><span>" + lado + '</span></div><div class="pn-hb__bg"><i style="width:' + (max ? Math.round(v / max * 100) : 0) + '%"></i></div></div>';
  }
  function kits(pagos) {
    var c = {}, f = {};
    pagos.forEach(function (p) { c[p.kit] = (c[p.kit] || 0) + 1; f[p.kit] = (f[p.kit] || 0) + (+p.total || 0); });
    var max = Math.max.apply(null, KIT_ORD.map(function (k) { return c[k] || 0; }).concat([1]));
    $("[data-kits]").innerHTML = KIT_ORD.map(function (k) {
      var pct = pagos.length ? Math.round((c[k] || 0) / pagos.length * 100) : 0;
      return hb(KITS[k], c[k] || 0, max, num(c[k] || 0) + " · " + pct + "% · " + brl(f[k] || 0));
    }).join("");
  }
  function metodos(pagos) {
    var px = pagos.filter(function (p) { return p.metodo === "pix"; }), cc = pagos.filter(function (p) { return p.metodo !== "pix"; });
    $("[data-metodos]").innerHTML =
      '<div class="pn-mini"><span class="pn-met"><i></i>Pix</span><b>' + num(px.length) + " · " + brl(soma(px)) + "</b></div>" +
      '<div class="pn-mini"><span class="pn-met is-cc"><i></i>Cartão</span><b>' + num(cc.length) + " · " + brl(soma(cc)) + "</b></div>";
  }
  function bumps(pagos) {
    $("[data-bumps]").innerHTML = Object.keys(BUMPS).map(function (b) {
      var n = pagos.filter(function (p) { return (p.extras || []).indexOf(b) > -1; }).length;
      var pct = pagos.length ? Math.round(n / pagos.length * 100) : 0;
      return '<div class="pn-mini"><span>' + BUMPS[b] + "</span><b>" + num(n) + " · " + pct + "%</b></div>";
    }).join("");
  }

  /* ---------- pedidos ---------- */
  var TABS = [
    ["todos", "Todos", function (p) { return p.status !== "iniciado"; }],
    ["enviar", "A enviar", function (p) { return pago(p) && !p.enviado; }],
    ["enviados", "Enviados", function (p) { return pago(p) && p.enviado; }],
    ["aguardando", "Aguardando pagamento", function (p) { return p.status === "aguardando_pagamento" || p.status === "em_analise"; }],
    ["recusados", "Recusados / cancelados", function (p) { return /recusado|cancelado|estornado/.test(p.status); }],
    ["abandonados", "Não finalizados", function (p) { return p.status === "iniciado"; }]
  ];
  function pedidos(P, todos) {
    var base = state.tab === "enviar" ? todos : P; // "A enviar" mostra tudo que falta, de qualquer data
    $("[data-tabs]").innerHTML = TABS.map(function (t) {
      var n = (t[0] === "enviar" ? todos : P).filter(t[2]).length;
      return '<button type="button" data-tab="' + t[0] + '"' + (state.tab === t[0] ? ' class="is-on"' : "") + ">" + t[1] + " <b>" + num(n) + "</b></button>";
    }).join("");
    var f = TABS.filter(function (t) { return t[0] === state.tab; })[0][2];
    var q = state.q.toLowerCase().trim(), qn = soNum(q);
    var L = base.filter(f).filter(function (p) {
      if (!q) return true;
      var hay = [p.nome, p.email, p.cidade, p.bairro, p.rua, nPed(p), KITS[p.kit]].join(" ").toLowerCase();
      return hay.indexOf(q) > -1 || (qn.length >= 3 && (soNum(p.cpf).indexOf(qn) > -1 || soNum(p.telefone).indexOf(qn) > -1));
    });
    if (state.tab === "enviar") L = L.slice().reverse(); // mais antigos primeiro: envia na ordem
    state.lista = L;
    $("[data-empty]").hidden = L.length > 0;
    $("[data-rows]").innerHTML = L.map(linha).join("");
    $("[data-cards]").innerHTML = L.map(cartao).join("");
  }
  function statusTag(p) {
    if (pago(p) && p.enviado) return '<span class="pn-st st-enviado">Enviado</span>';
    return '<span class="pn-st st-' + esc(p.status) + '">' + (ST[p.status] || esc(p.status)) + "</span>";
  }
  function check(p) {
    return '<button type="button" class="pn-check' + (p.enviado ? " is-on" : "") + '" data-env="' + esc(p.id) + '"' + (pago(p) ? "" : " disabled") +
      ' title="' + (pago(p) ? (p.enviado ? "Enviado em " + (p.enviado_em ? fData(p.enviado_em) + " " + fHora(p.enviado_em) : "") + ". Clique para desmarcar." : "Marcar como enviado") : "Só pedidos pagos podem ser enviados") + '" aria-label="Enviado"></button>';
  }
  function itens(p) {
    var fr = p.frete === "retirada" ? '<span class="pn-tag pn-tag--ret">Retirada no galpão</span>' : p.frete === "expresso" ? '<span class="pn-tag pn-tag--exp">Expresso 24h</span>' : "";
    return "<b>" + esc(KITS[p.kit] || p.kit) + "</b>" + fr + (p.extras || []).map(function (x) { return '<span class="pn-tag">' + esc(BUMPS[x] || x) + "</span>"; }).join("");
  }
  function metodo(p) { return '<span class="pn-met' + (p.metodo === "pix" ? "" : " is-cc") + '"><i></i>' + (p.metodo === "pix" ? "Pix" : "Cartão") + "</span>"; }
  function linha(p) {
    var w = wa(p);
    return '<tr data-open="' + esc(p.id) + '"' + (p.enviado ? ' class="is-sent"' : "") + ">" +
      '<td class="c-chk">' + check(p) + "</td>" +
      '<td class="pn-nowrap"><b>' + fData(p.criado_em) + '</b><span class="pn-sub">' + fHora(p.criado_em) + " · " + nPed(p) + "</span></td>" +
      "<td><b>" + esc(p.nome) + '</b><span class="pn-sub">' + esc(p.email) + "</span></td>" +
      '<td class="pn-nowrap">' + esc(fCpf(p.cpf)) + "</td>" +
      '<td class="pn-nowrap">' + (w ? '<a class="pn-wa" href="' + w + '" target="_blank" rel="noopener">' + ICON.wa + esc(fTel(p.telefone)) + "</a>" : "—") + "</td>" +
      '<td class="pn-addr">' + endHtml(p) + '<span class="pn-sub">' + esc(cidade(p)) + "</span></td>" +
      "<td>" + itens(p) + "</td>" +
      "<td>" + metodo(p) + "</td>" +
      '<td class="c-num"><span class="pn-money">' + brl(p.total) + "</span></td>" +
      "<td>" + statusTag(p) + "</td></tr>";
  }
  function cartao(p) {
    var w = wa(p);
    return '<div class="pn-oc' + (p.enviado ? " is-sent" : "") + '" data-open="' + esc(p.id) + '">' +
      '<div class="pn-oc__top"><span class="pn-sub">' + fData(p.criado_em) + " às " + fHora(p.criado_em) + " · " + nPed(p) + "</span>" + statusTag(p) + "</div>" +
      '<div class="pn-oc__b"><b style="font-size:16px">' + esc(p.nome) + "</b>" +
      '<span class="pn-sub">CPF ' + esc(fCpf(p.cpf)) + " · " + esc(p.email) + "</span>" +
      "<span>" + endHtml(p) + '<span class="pn-sub">' + esc(cidade(p)) + "</span></span>" +
      "<div>" + itens(p) + "</div></div>" +
      '<div class="pn-oc__row">' + check(p) + (w ? '<a class="pn-wa" href="' + w + '" target="_blank" rel="noopener">' + ICON.wa + esc(fTel(p.telefone)) + "</a>" : "") + metodo(p) + '<span class="pn-money">' + brl(p.total) + "</span></div></div>";
  }

  $("[data-tabs]").addEventListener("click", function (e) { var b = e.target.closest("[data-tab]"); if (b) { state.tab = b.dataset.tab; render(); } });
  $("[data-search]").addEventListener("input", function () { state.q = this.value; render(); });

  /* ---------- enviado ---------- */
  function achar(id) { return (state.data.pedidos || []).filter(function (p) { return p.id === id; })[0]; }
  function marcar(id, btn) {
    var p = achar(id); if (!p || !pago(p)) return;
    var v = !p.enviado; if (btn) btn.disabled = true;
    api("POST", "enviado", { id: id, enviado: v }).then(function (d) {
      Object.assign(p, d.pedido || { enviado: v, enviado_em: v ? new Date().toISOString() : null });
      render(); if (!$("[data-drawer]").hidden) abrir(id);
      toast(v ? "Pedido " + nPed(p) + " marcado como enviado" : "Pedido " + nPed(p) + " voltou para A enviar");
    }).catch(function (x) { toast(x.message); if (btn) btn.disabled = false; });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-env]");
    if (b) { e.stopPropagation(); marcar(b.dataset.env, b); return; }
    if (e.target.closest("a")) return;
    var o = e.target.closest("[data-open]"); if (o) abrir(o.dataset.open);
    if (e.target.closest("[data-close]")) fechar();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") fechar(); });

  /* ---------- detalhe ---------- */
  function dl(pares) { return '<dl class="pn-dl">' + pares.filter(function (x) { return x[1]; }).map(function (x) { return "<dt>" + x[0] + "</dt><dd>" + x[1] + "</dd>"; }).join("") + "</dl>"; }
  function abrir(id) {
    var p = achar(id); if (!p) return;
    var w = wa(p), u = p.utm || {};
    var end = [p.rua && (p.rua + ", " + (p.numero || "s/n")), p.complemento, p.bairro, [p.cidade, p.uf].filter(Boolean).join(" - "), p.cep && "CEP " + fCep(p.cep)].filter(Boolean).join("\n");
    var extras = (p.extras || []).map(function (x) { return BUMPS[x] || x; }).join(", ");
    $("[data-drawer-body]").innerHTML =
      '<div class="pn-dr__h">' + statusTag(p) + '<h2 id="dr-t">' + esc(p.nome) + '</h2><span class="pn-muted">Pedido ' + nPed(p) + " · " + fData(p.criado_em) + " às " + fHora(p.criado_em) + "</span></div>" +
      (pago(p) ? '<button type="button" class="pn-bigcheck' + (p.enviado ? " is-on" : "") + '" data-env="' + esc(p.id) + '"><span class="pn-check' + (p.enviado ? " is-on" : "") + '"></span>' +
        (p.enviado ? "Enviado" + (p.enviado_em ? " em " + fData(p.enviado_em) + " às " + fHora(p.enviado_em) : "") : "Marcar como enviado") + "</button><div style=\"height:14px\"></div>" : "") +
      '<div class="pn-dr__sec"><h3>Cliente</h3>' + dl([["Nome", esc(p.nome)], ["CPF", esc(fCpf(p.cpf))], ["E-mail", esc(p.email)], ["WhatsApp", esc(fTel(p.telefone))]]) +
        '<div class="pn-dr__act">' + (w ? '<a class="pn-btn" style="background:#16A34A" href="' + w + '" target="_blank" rel="noopener">' + ICON.wa + "Chamar no WhatsApp</a>" : "") +
        '<button type="button" class="pn-btn pn-btn--ghost" data-copy="' + esc(p.nome + "\n" + end + "\nCPF " + fCpf(p.cpf) + "\nTel " + fTel(p.telefone)) + '">Copiar dados de envio</button></div></div>' +
      '<div class="pn-dr__sec"><h3>Endereço de entrega</h3><div style="white-space:pre-line;font-weight:600;color:var(--ink)">' + esc(end || "—") + "</div></div>" +
      '<div class="pn-dr__sec"><h3>Pedido</h3>' + dl([["Produto", esc(KITS[p.kit] || p.kit)], ["Extras", esc(extras || "Nenhum")], ["Pagamento", p.metodo === "pix" ? "Pix" : "Cartão de crédito"], ["Subtotal", p.subtotal != null ? brl(p.subtotal) : ""], ["Desconto", +p.desconto ? "− " + brl(p.desconto) : ""], ["Frete", esc(freteTxt(p))], ["Nº Appmax", esc(p.appmax_order_id || "")]]) +
        '<div class="pn-dr__tot"><span>Total</span><span>' + brl(p.total) + "</span></div></div>" +
      '<div class="pn-dr__sec"><h3>Anotação interna</h3><textarea data-obs="' + esc(p.id) + '" maxlength="500" placeholder="Ex.: código de rastreio, combinado com a cliente...">' + esc(p.observacao || "") + '</textarea><div class="pn-dr__act"><button type="button" class="pn-btn" data-obs-save="' + esc(p.id) + '">Salvar anotação</button></div></div>' +
      '<div class="pn-dr__sec"><h3>Origem da venda</h3>' + (Object.keys(u).length ? dl([["Fonte", esc(u.utm_source)], ["Mídia", esc(u.utm_medium)], ["Campanha", esc(u.utm_campaign)], ["Conjunto", esc(u.utm_content)], ["Anúncio", esc(u.utm_term)]]) : '<span class="pn-muted">Acesso direto (sem UTM)</span>') + "</div>";
    $("[data-drawer]").hidden = false; document.body.style.overflow = "hidden";
  }
  function fechar() { $("[data-drawer]").hidden = true; document.body.style.overflow = ""; }
  $("[data-drawer]").addEventListener("click", function (e) {
    var c = e.target.closest("[data-copy]");
    if (c) { navigator.clipboard.writeText(c.dataset.copy).then(function () { toast("Dados de envio copiados"); }); return; }
    var s = e.target.closest("[data-obs-save]");
    if (s) {
      var id = s.dataset.obsSave, t = $('[data-obs="' + id + '"]').value;
      api("POST", "obs", { id: id, observacao: t }).then(function () { achar(id).observacao = t; toast("Anotação salva"); }).catch(function (x) { toast(x.message); });
    }
  });

  /* ---------- planilha (CSV para Excel) ---------- */
  $("[data-csv]").addEventListener("click", function () {
    var L = state.lista || [];
    if (!L.length) return toast("Nada para exportar neste filtro");
    var cab = ["Pedido", "Data", "Hora", "Status", "Enviado", "Nome", "CPF", "E-mail", "Telefone", "CEP", "Rua", "Número", "Complemento", "Bairro", "Cidade", "UF", "Kit", "Extras", "Pagamento", "Frete", "Total", "Anotação", "Fonte"];
    var q = function (v) { v = String(v == null ? "" : v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var linhas = L.map(function (p) {
      return [nPed(p), fData(p.criado_em), fHora(p.criado_em), ST[p.status] || p.status, p.enviado ? "Sim" : "Não", p.nome, fCpf(p.cpf), p.email, fTel(p.telefone), fCep(p.cep), p.rua, p.numero, p.complemento, p.bairro, p.cidade, p.uf,
        KITS[p.kit] || p.kit, (p.extras || []).map(function (x) { return BUMPS[x] || x; }).join(" + "), p.metodo === "pix" ? "Pix" : "Cartão", freteTxt(p), (+p.total || 0).toFixed(2).replace(".", ","), p.observacao, (p.utm || {}).utm_source].map(q).join(";");
    });
    var blob = new Blob(["\ufeff" + cab.join(";") + "\n" + linhas.join("\n")], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "pedidos-adesivo-detox-" + dia(new Date()) + ".csv"; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });

  var tt;
  function toast(m) { var t = $("[data-toast]"); t.textContent = m; t.classList.add("is-on"); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("is-on"); }, 2600); }

  /* ---------- demonstração (só localhost ?demo=1) ---------- */
  var FAKE;
  function demo(acao, body) {
    if (acao === "login") return { ok: true, token: "demo" };
    if (acao === "enviado") { var p = achar(body.id); return { ok: true, pedido: { enviado: body.enviado, enviado_em: body.enviado ? new Date().toISOString() : null } }; }
    if (acao === "obs") return { ok: true };
    if (!FAKE) {
      var nomes = ["Cliente Exemplo A", "Cliente Exemplo B", "Cliente Exemplo C", "Cliente Exemplo D", "Cliente Exemplo E", "Cliente Exemplo F", "Cliente Exemplo G", "Cliente Exemplo H"];
      var cid = [["Rio de Janeiro", "RJ"], ["Niterói", "RJ"], ["São Paulo", "SP"], ["Belo Horizonte", "MG"], ["Duque de Caxias", "RJ"], ["Campinas", "SP"]];
      var kp = { kit5: 69.9, kit10: 97.9, kit20: 109.9, kit30: 169.9 }, ks = ["kit30", "kit30", "kit20", "kit10", "kit5", "kit30", "kit20"];
      var sts = ["pago", "pago", "pago", "pago", "aguardando_pagamento", "pago", "recusado", "iniciado", "pago"];
      var seed = 7, rnd = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
      var list = [];
      for (var i = 0; i < 64; i++) {
        var k = ks[Math.floor(rnd() * ks.length)], ex = [], st = sts[Math.floor(rnd() * sts.length)];
        if (rnd() < .3) ex.push("adesivos10"); if (rnd() < .25) ex.push("envio");
        var tot = kp[k] + (ex.indexOf("adesivos10") > -1 ? 49.9 : 0) + (ex.indexOf("envio") > -1 ? 9.9 : 0);
        var c = cid[Math.floor(rnd() * cid.length)], t = Date.now() - Math.floor(rnd() * rnd() * 30 * 864e5);
        list.push({ id: (Math.floor(rnd() * 4e9) + 1e9).toString(16).slice(0, 8) + "-d3m0-4000-8000-" + ("00000000000" + i).slice(-12), criado_em: new Date(t).toISOString(), status: st, metodo: rnd() < .65 ? "pix" : "cartao", kit: k, extras: ex, subtotal: tot, desconto: 0, total: +tot.toFixed(2),
          nome: nomes[i % nomes.length], email: "exemplo" + i + "@email.com", telefone: "2199999" + ("0000" + i).slice(-4), cpf: "000000000" + ("00" + i).slice(-2), cep: "20040002", rua: "Rua de Exemplo", numero: String(10 + i), complemento: i % 3 ? "" : "Apto 101", bairro: "Centro", cidade: c[0], uf: c[1],
          frete: ["regular", "regular", "regular", "retirada", "expresso"][i % 5], frete_valor: i % 5 === 4 ? 19.9 : 0,
          enviado: st === "pago" && t < Date.now() - 2 * 864e5, enviado_em: null, observacao: "", utm: rnd() < .6 ? { utm_source: "facebook", utm_medium: "paid", utm_campaign: "Campanha Exemplo" } : {} });
      }
      list.sort(function (a, b) { return a.criado_em < b.criado_em ? 1 : -1; });
      var vis = []; for (var j = 0; j < 1400; j++) vis.push({ primeira_em: new Date(Date.now() - Math.floor(rnd() * 30 * 864e5)).toISOString() });
      FAKE = { ok: true, pedidos: list, visitantes: { aoVivo: 7, noCheckout: 2, ultimas24h: 96, lista30d: vis } };
    }
    return FAKE;
  }

  if (DEMO || state.token) iniciar(); else mostrarLogin();
})();
