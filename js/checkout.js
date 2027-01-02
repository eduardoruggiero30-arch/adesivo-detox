/* ==========================================================================
   ADESIVO DETOX — CHECKOUT
   Página única: identificação, entrega e pagamento (cartão, Pix, boleto).
   O pagamento é feito pelo SEU servidor (LOJA.checkoutApi), que conversa com a
   Appmax. Este arquivo nunca guarda nem registra dados de cartão.
   ========================================================================== */
(function () {
  "use strict";
  var L = window.LOJA || {};
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var form = $("[data-ck-form]");
  if (!form) return;

  function brl(n) { return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).replace(/\s/g, " "); }
  function dig(v) { return String(v || "").replace(/\D/g, ""); }
  var toastEl = $("[data-toast]"), tt;
  function toast(m) { toastEl.textContent = m; toastEl.classList.add("is-on"); clearTimeout(tt); tt = setTimeout(function () { toastEl.classList.remove("is-on"); }, 3200); }

  /* ---------- Kit ---------- */
  var KITS = (L.kits || []).filter(function (k) { return typeof k.preco === "number" && k.preco > 0; });
  var q = new URLSearchParams(location.search);
  var kit = KITS.filter(function (k) { return k.id === q.get("kit"); })[0] ||
            KITS.filter(function (k) { return k.id === L.kitPadrao; })[0] || KITS[0];
  if (!kit) { form.innerHTML = '<div class="ck-card"><p>Nenhum kit disponível. <a href="index.html">Voltar à loja</a></p></div>'; return; }

  var sel = $("[data-kit-select]");
  sel.innerHTML = KITS.map(function (k) { return '<option value="' + k.id + '">Kit ' + k.qtd + " adesivos — " + brl(k.preco) + "</option>"; }).join("");
  function renderKit() {
    sel.value = kit.id;
    var img = $("[data-kit-img]"); img.src = kit.miniatura || kit.imagem || "assets/img/produto-1.webp"; img.alt = "Kit " + kit.qtd + " adesivos";
    $("[data-kit-name]").textContent = "Kit Adesivo Detox — " + kit.qtd + " adesivos";
    $("[data-kit-sub]").textContent = kit.qtd + " noites de uso";
    $("[data-kit-price]").textContent = brl(kit.preco);
    updateTotals();
    var u = new URL(location.href); u.searchParams.set("kit", kit.id); history.replaceState(null, "", u);
  }
  sel.addEventListener("change", function () { kit = KITS.filter(function (k) { return k.id === sel.value; })[0] || kit; renderKit(); });

  /* resumo recolhível (celular) */
  var sum = $(".ck-sum"), tog = $("[data-sum-toggle]");
  tog.addEventListener("click", function () {
    var open = !sum.classList.contains("is-open");
    sum.classList.toggle("is-open", open); tog.setAttribute("aria-expanded", open);
    $("b", tog).textContent = open ? "Ocultar resumo" : "Ver resumo do pedido";
  });

  /* ---------- Ofertas extras (bumps) e totais ---------- */
  var BUMPS = (L.bumps || []).filter(function (b) { return b && b.id && b.preco > 0; });
  var PIXOFF = Math.max(0, Math.min(50, +L.descontoPix || 0));
  function esc(t) { var d = document.createElement("div"); d.textContent = t; return d.innerHTML; }
  if (BUMPS.length) {
    $("[data-bumps]").innerHTML = BUMPS.map(function (b) {
      return '<label class="ck-bump"><input type="checkbox" name="bump" value="' + esc(b.id) + '"><span class="ck-check" aria-hidden="true"></span>' +
        '<span class="ck-bump__info">' + (b.selo ? '<span class="ck-bump__tag">' + esc(b.selo) + "</span>" : "") +
        "<b>" + esc(b.titulo) + "</b>" + (b.descricao ? "<small>" + esc(b.descricao) + "</small>" : "") + "</span>" +
        '<strong class="ck-bump__price">+ ' + brl(b.preco) + "</strong></label>";
    }).join("");
    $("[data-bumps-box]").hidden = false;
    $$('input[name="bump"]').forEach(function (c) { c.addEventListener("change", function () { c.closest(".ck-bump").classList.toggle("is-on", c.checked); updateTotals(); }); });
  }
  if (PIXOFF) { var po = $("[data-pix-off]"); po.textContent = PIXOFF + "% OFF"; po.hidden = false; }
  function bumpsSel() { return BUMPS.filter(function (b) { var c = $('input[name="bump"][value="' + b.id + '"]'); return c && c.checked; }); }
  function cents(n) { return Math.round(n * 100) / 100; }
  /* ---------- Frete ---------- */
  var FRETES = (L.fretes && L.fretes.length) ? L.fretes : [{ id: "regular", titulo: "Envio Regular", descricao: "", preco: 0 }];
  $("[data-fretes]").innerHTML = FRETES.map(function (f, i) {
    return '<label class="ck-frete' + (i ? "" : " is-on") + '"><input type="radio" name="frete" value="' + esc(f.id) + '"' + (i ? "" : " checked") + '><span class="ck-frete__r" aria-hidden="true"></span>' +
      '<span class="ck-frete__t"><b>' + esc(f.titulo) + "</b><small>" + esc(f.descricao || "") + "</small></span>" +
      '<strong class="' + (f.preco > 0 ? "" : "is-free") + '">' + (f.preco > 0 ? brl(f.preco) : "Grátis") + "</strong></label>";
  }).join("");
  function freteSel() { var c = $('input[name="frete"]:checked'); return FRETES.filter(function (f) { return c && f.id === c.value; })[0] || FRETES[0]; }
  $$('input[name="frete"]').forEach(function (r) {
    r.addEventListener("change", function () {
      $$(".ck-frete").forEach(function (l) { l.classList.toggle("is-on", $("input", l).checked); });
      updateTotals();
    });
  });
  function totals() {
    var extras = bumpsSel().reduce(function (t, b) { return t + b.preco; }, 0);
    var sub = cents(kit.preco + extras);
    var off = (metodo() === "pix" && PIXOFF) ? cents(sub * PIXOFF / 100) : 0;
    var fr = freteSel().preco || 0;
    return { extras: extras, sub: sub, off: off, frete: fr, total: cents(sub - off + fr) };
  }
  function updateTotals() {
    var t = totals();
    $("[data-subtotal]").textContent = brl(kit.preco);
    $("[data-sum-extras]").innerHTML = bumpsSel().map(function (b) { return "<div><dt>" + esc(b.titulo) + "</dt><dd>" + brl(b.preco) + "</dd></div>"; }).join("") +
      (t.off ? '<div><dt>Desconto Pix (' + PIXOFF + '%)</dt><dd class="ck-free">− ' + brl(t.off) + "</dd></div>" : "");
    $$("[data-total]").forEach(function (el) { el.textContent = brl(t.total); });
    var sf = $("[data-sum-frete]"); sf.textContent = t.frete > 0 ? brl(t.frete) : "Grátis"; sf.classList.toggle("ck-free", !(t.frete > 0));
    renderParcelas(cents(t.sub + t.frete));
  }

  /* ---------- Parcelas ---------- */
  var PARC = {};
  function renderParcelas(valor) {
    valor = valor || kit.preco;
    var selEl = $("[data-parcelas]"), atual = +selEl.value || 1;
    var max = Math.max(1, L.parcelasMax || 1), sj = Math.max(1, L.parcelasSemJuros || 1), h = "", tab = PARC[valor];
    for (var n = 1; n <= max; n++) {
      var tot = tab && tab[n];
      if (tab && !tot) continue;
      h += '<option value="' + n + '">' + (tot
        ? n + "x de " + brl(Math.round(tot / n * 100) / 100) + (tot <= valor + 0.001 ? " sem juros" : " (total " + brl(tot) + ")")
        : n <= sj ? n + "x de " + brl(Math.round(valor / n * 100) / 100) + " sem juros" : n + "x (com juros da operadora)") + "</option>";
    }
    selEl.innerHTML = h;
    if (atual && selEl.querySelector('option[value="' + atual + '"]')) selEl.value = atual;
    if (!tab && L.checkoutApi && !PARC["p" + valor]) {
      PARC["p" + valor] = 1;
      fetch(L.checkoutApi + "?parcelas=" + valor).then(function (r) { return r.json(); }).then(function (d) {
        if (d && d.ok && d.parcelas) { PARC[valor] = d.parcelas; var t = totals(); if (cents(t.sub + t.frete) === valor) renderParcelas(valor); }
      }).catch(function () {});
    }
  }

  /* ---------- Estados ---------- */
  $("#uf").insertAdjacentHTML("beforeend", "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ").map(function (u) { return '<option value="' + u + '">' + u + "</option>"; }).join(""));

  /* ---------- Máscaras ---------- */
  var MASK = {
    tel: function (v) { v = dig(v).slice(0, 11); return v.length <= 10 ? v.replace(/^(\d{0,2})(\d{0,4})(\d{0,4}).*/, function (m, a, b, c) { return (a ? "(" + a : "") + (a.length === 2 ? ") " : "") + b + (c ? "-" + c : ""); }) : v.replace(/^(\d{2})(\d{5})(\d{0,4}).*/, "($1) $2-$3"); },
    cpf: function (v) { v = dig(v).slice(0, 11); return v.replace(/^(\d{3})(\d)/, "$1.$2").replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d)/, ".$1-$2"); },
    cep: function (v) { v = dig(v).slice(0, 8); return v.length > 5 ? v.slice(0, 5) + "-" + v.slice(5) : v; },
    cc: function (v) { return dig(v).slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 "); },
    exp: function (v) { v = dig(v).slice(0, 4); return v.length > 2 ? v.slice(0, 2) + "/" + v.slice(2) : v; }
  };
  $$("[data-mask]").forEach(function (i) {
    i.addEventListener("input", function () { i.value = MASK[i.getAttribute("data-mask")](i.value); });
  });
  $("#cvv").addEventListener("input", function () { this.value = dig(this.value).slice(0, 4); });

  /* ---------- Validação ---------- */
  function cpfOk(v) {
    v = dig(v); if (v.length !== 11 || /^(\d)\1+$/.test(v)) return false;
    for (var t = 9; t < 11; t++) { var s = 0; for (var i = 0; i < t; i++) s += v[i] * (t + 1 - i); if (((s * 10) % 11) % 10 !== +v[t]) return false; }
    return true;
  }
  function luhn(v) { v = dig(v); if (v.length < 13) return false; var s = 0, alt = false; for (var i = v.length - 1; i >= 0; i--) { var n = +v[i]; if (alt) { n *= 2; if (n > 9) n -= 9; } s += n; alt = !alt; } return s % 10 === 0; }
  function expOk(v) { var m = /^(\d{2})\/(\d{2})$/.exec(v); if (!m || +m[1] < 1 || +m[1] > 12) return false; var d = new Date(2000 + +m[2], +m[1], 1); return d > new Date(); }
  var RULES = {
    nome: [function (v) { return v.trim().split(/\s+/).length >= 2; }, "Digite seu nome e sobrenome."],
    email: [function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()); }, "Digite um e-mail válido."],
    telefone: [function (v) { var d = dig(v); return d.length === 10 || d.length === 11; }, "Digite o celular com DDD."],
    cpf: [cpfOk, "CPF inválido."],
    cep: [function (v) { return dig(v).length === 8; }, "Digite um CEP válido."],
    rua: [function (v) { return v.trim().length > 2; }, "Digite o endereço."],
    numero: [function (v) { return v.trim().length > 0; }, "Digite o número."],
    bairro: [function (v) { return v.trim().length > 1; }, "Digite o bairro."],
    cidade: [function (v) { return v.trim().length > 1; }, "Digite a cidade."],
    uf: [function (v) { return !!v; }, "Escolha o estado."],
    cartao_numero: [luhn, "Número do cartão inválido."],
    cartao_nome: [function (v) { return v.trim().length > 3; }, "Digite o nome do cartão."],
    cartao_validade: [expOk, "Validade inválida."],
    cartao_cvv: [function (v) { return /^\d{3,4}$/.test(v); }, "CVV inválido."]
  };
  var CARD = ["cartao_numero", "cartao_nome", "cartao_validade", "cartao_cvv"];
  function check(input, show) {
    var r = RULES[input.name]; if (!r) return true;
    var f = input.closest(".ck-f"), ok = r[0](input.value);
    var m = $(".ck-msg", f);
    if (show || f.classList.contains("is-err")) {
      f.classList.toggle("is-err", !ok); f.classList.toggle("is-ok", ok && !!input.value);
      if (!ok && !m) { m = document.createElement("span"); m.className = "ck-msg"; f.appendChild(m); }
      if (m) m.textContent = ok ? "" : r[1];
      input.setAttribute("aria-invalid", ok ? "false" : "true");
    }
    return ok;
  }
  $$("input, select", form).forEach(function (i) {
    i.addEventListener("blur", function () { if (i.value) check(i, true); });
    i.addEventListener("input", function () { check(i, false); });
  });

  /* ---------- CEP (ViaCEP) ---------- */
  var addr = $("[data-addr]"), cepIn = $("#cep"), lastCep = "";
  function showAddr() { addr.hidden = false; }
  cepIn.addEventListener("input", function () {
    var c = dig(cepIn.value); if (c.length !== 8 || c === lastCep) return; lastCep = c;
    fetch("https://viacep.com.br/ws/" + c + "/json/").then(function (r) { return r.json(); }).then(function (d) {
      showAddr();
      if (d.erro) { toast("CEP não encontrado. Preencha o endereço."); $("#rua").focus(); return; }
      $("#rua").value = d.logradouro || ""; $("#bairro").value = d.bairro || ""; $("#cidade").value = d.localidade || ""; $("#uf").value = d.uf || "";
      ["#rua", "#bairro", "#cidade", "#uf"].forEach(function (s) { if ($(s).value) check($(s), true); });
      ($("#rua").value ? $("#num") : $("#rua")).focus();
    }).catch(function () { showAddr(); toast("Não foi possível buscar o CEP. Preencha o endereço."); });
  });

  /* ---------- Etapas: só libera a próxima com a anterior correta ---------- */
  var STEPS = $$("[data-step]");
  function stepEl(n) { return $('[data-step="' + n + '"]'); }
  function aberta() { var s = STEPS.filter(function (x) { return !x.classList.contains("is-locked") && !x.classList.contains("is-done"); })[0]; return s ? +s.getAttribute("data-step") : 3; }
  function validarEtapa(n) {
    var el = stepEl(n), first = null;
    if (n === 2) {
      if (dig(cepIn.value).length === 8) showAddr();
      if (addr.hidden) { check(cepIn, true); return cepIn; }
    }
    $$("input[name], select[name]", el).forEach(function (i) {
      if (!RULES[i.name] || CARD.indexOf(i.name) > -1) return;
      if (!check(i, true) && !first) first = i;
    });
    return first;
  }
  function resumo(n) {
    var v = function (id) { return ($("#" + id).value || "").trim(); };
    if (n === 1) return "<b>" + esc(v("nome")) + "</b><br>" + esc(v("email")) + "<br>" + esc(v("tel")) + " · CPF " + esc(v("cpf"));
    return "<b>" + esc(v("rua") + ", " + v("num")) + "</b>" + (v("comp") ? " · " + esc(v("comp")) : "") + "<br>" + esc(v("bairro") + " · " + v("cidade") + "/" + v("uf")) + " · CEP " + esc(v("cep")) + "<br><b>" + esc(freteSel().titulo) + "</b> · " + (freteSel().preco > 0 ? brl(freteSel().preco) : "Grátis");
  }
  function mostrar(n) {
    STEPS.forEach(function (el) {
      var i = +el.getAttribute("data-step");
      el.classList.toggle("is-locked", i > n);
      if (i >= n) el.classList.remove("is-done");
      var lk = $("[data-lock]", el); if (lk) lk.hidden = i <= n;
      var sm = $("[data-sum]", el); if (sm && i >= n) sm.hidden = true;
    });
  }
  function avancar(n) {
    var el = stepEl(n), err = $("[data-step-err]", el), first = validarEtapa(n);
    if (first) {
      err.textContent = "Preencha corretamente os campos em vermelho para continuar.";
      err.hidden = false;
      first.focus(); first.scrollIntoView({ block: "center", behavior: "smooth" });
      return false;
    }
    err.hidden = true;
    el.classList.add("is-done");
    var sm = $("[data-sum]", el); $("[data-sum-txt]", sm).innerHTML = resumo(n); sm.hidden = false;
    mostrar(n + 1); el.classList.add("is-done"); sm.hidden = false;
    for (var k = 1; k < n; k++) { stepEl(k).classList.add("is-done"); $("[data-sum]", stepEl(k)).hidden = false; }
    var nx = stepEl(n + 1);
    setTimeout(function () {
      nx.scrollIntoView({ block: "start", behavior: "smooth" });
      var f = $("input:not([type=radio]):not([type=checkbox])", $(".ck-step__body", nx));
      if (f && n + 1 === 2 && !f.value) f.focus({ preventScroll: true });
    }, 60);
    return true;
  }
  $$("[data-next]").forEach(function (b) { b.addEventListener("click", function () { avancar(+b.getAttribute("data-next")); }); });
  $$("[data-edit]").forEach(function (b) {
    b.addEventListener("click", function () {
      var n = +b.closest("[data-step]").getAttribute("data-step");
      mostrar(n);
      for (var k = 1; k < n; k++) stepEl(k).classList.add("is-done");
      stepEl(n).scrollIntoView({ block: "start", behavior: "smooth" });
    });
  });
  /* corrigiu o campo? some o aviso vermelho da etapa */
  STEPS.forEach(function (el) {
    el.addEventListener("input", function () {
      var err = $("[data-step-err]", el); if (err && !err.hidden && !$(".ck-f.is-err", el)) err.hidden = true;
    });
  });

  /* ---------- Forma de pagamento ---------- */
  function metodo() { return ($('input[name="metodo"]:checked') || {}).value || "cartao"; }
  function syncPay() {
    var m = metodo();
    $$(".ck-tile").forEach(function (o) { o.classList.toggle("is-on", $("input", o).checked); });
    if (typeof updateTotals === "function" && kit) updateTotals();
    $$("[data-pay]").forEach(function (b) { b.hidden = b.getAttribute("data-pay") !== m; });
    $("[data-submit-txt]").textContent = m === "pix" ? "Finalizar e gerar Pix" : m === "boleto" ? "Finalizar e gerar boleto" : "Finalizar compra";
  }
  $$('input[name="metodo"]').forEach(function (r) { r.addEventListener("change", syncPay); });

  /* ---------- Envio ---------- */
  var errBox = $("[data-form-err]"), btn = $("[data-submit]");
  function fail(msg) { errBox.textContent = msg; errBox.hidden = false; }
  form.addEventListener("submit", function (e) {
    e.preventDefault(); errBox.hidden = true;
    var cur = aberta();
    if (cur < 3) { avancar(cur); return; } /* Enter nas etapas 1 e 2 = Continuar */
    if (dig(cepIn.value).length === 8) showAddr();
    var m = metodo(), first = null;
    $$("input[name], select[name]", form).forEach(function (i) {
      if (!RULES[i.name]) return;
      if (CARD.indexOf(i.name) > -1 && m !== "cartao") return;
      if (i.closest("[data-addr]") && addr.hidden) return;
      if (!check(i, true) && !first) first = i;
    });
    if (addr.hidden && !first) { first = cepIn; check(cepIn, true); }
    if (first) { first.focus(); first.scrollIntoView({ block: "center", behavior: "smooth" }); return; }

    if (!L.checkoutApi) {
      fail("O pagamento ainda está sendo conectado. Para comprar agora, fale com o nosso suporte no WhatsApp: (21) 97352-6091 ou (21) 97560-5337.");
      return;
    }

    var v = function (n) { var el = form.elements[n]; return el ? el.value.trim() : ""; };
    var payload = {
      kit: { id: kit.id, qtd: kit.qtd, nome: "Kit Adesivo Detox " + kit.qtd + " adesivos", preco: kit.preco },
      cliente: { nome: v("nome"), email: v("email"), telefone: dig(v("telefone")), cpf: dig(v("cpf")) },
      endereco: { cep: dig(v("cep")), rua: v("rua"), numero: v("numero"), complemento: v("complemento"), bairro: v("bairro"), cidade: v("cidade"), uf: v("uf") },
      extras: bumpsSel().map(function (b) { return b.id; }),
      frete: freteSel().id,
      utm: window.adtUtm ? window.adtUtm() : null,
      pagamento: { metodo: m }
    };
    payload.ip = APX.ip || "";
    if (m === "cartao" && !(L.appmaxExternalId && window.AppmaxScripts)) {
      fail("O pagamento com cartão está indisponível no momento. Escolha o Pix para concluir a sua compra.");
      return;
    }
    if (window.adtTrack) window.adtTrack("AddPaymentInfo", { value: totals().total, currency: "BRL" });
    btn.disabled = true; $("[data-submit-txt]").textContent = "Processando...";
    carregando(true, m === "cartao" ? "Validando seu cartão com segurança..." : "Gerando o seu código Pix...");
    var passo = m === "cartao" ? tokenizar(v) : Promise.resolve(null);
    passo.then(function (tk) {
      if (tk) payload.pagamento = { metodo: "cartao", token: tk, nome: v("cartao_nome"), parcelas: +v("parcelas") || 1 };
      return fetch(L.checkoutApi, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (res) {
        var d = res.d || {};
        if (!res.ok || d.ok === false) throw new Error(d.mensagem || "Pagamento não aprovado. Confira os dados ou escolha outra forma de pagamento.");
        done(m, d);
      })
      .catch(function (err) { fail(err.message || "Não foi possível concluir. Tente novamente."); })
      .then(function () {
        carregando(false);
        btn.disabled = false; syncPay();
        /* limpa os dados do cartão da tela depois da tentativa */
        if (m === "cartao") ["cc", "cvv"].forEach(function (id) { $("#" + id).value = ""; });
      });
  });

  /* ---------- Carregando ---------- */
  function carregando(on, txt) {
    var el = $("[data-loading]"); if (!el) return;
    if (txt) $("[data-loading-txt]").textContent = txt;
    el.hidden = !on; document.body.classList.toggle("is-loading", !!on);
  }

  /* ---------- Appmax JS (IP + cartão tokenizado direto na Appmax) ---------- */
  var APX = { ip: "", espera: null };
  var apxForm = $("[data-apx-card]");
  apxForm.addEventListener("submit", function (e) { e.preventDefault(); });
  function limparApx() { $$("input", apxForm).forEach(function (i) { i.value = ""; }); }
  function tokenizar(v) {
    return new Promise(function (ok, no) {
      var ex = v("cartao_validade").split("/");
      apxForm.elements["card-number"].value = dig(v("cartao_numero"));
      apxForm.elements["card-holder-name"].value = v("cartao_nome");
      apxForm.elements["exp-month"].value = ex[0];
      apxForm.elements["exp-year"].value = ex[1];
      apxForm.elements["cvv"].value = v("cartao_cvv");
      var t = setTimeout(function () { APX.espera = null; limparApx(); no(new Error("Não foi possível validar o cartão. Tente novamente ou pague com Pix.")); }, 30000);
      APX.espera = {
        ok: function (tk) { clearTimeout(t); APX.espera = null; limparApx(); ok(tk); },
        no: function () { clearTimeout(t); APX.espera = null; limparApx(); no(new Error("Não foi possível validar o cartão. Confira número, validade e CVV.")); }
      };
      if (apxForm.requestSubmit) apxForm.requestSubmit(); else apxForm.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    });
  }
  function iniciarApx() {
    if (!window.AppmaxScripts) return;
    var op = {
      onIp: function (d) { APX.ip = (d && d.ip) || ""; },
      onTokenize: function (d) { var tk = d && (d.token || d); if (APX.espera) APX.espera.ok(String(tk)); },
      onError: function (err) { if (err && err.stage === "tokenize" && APX.espera) APX.espera.no(); }
    };
    if (L.appmaxExternalId) op.externalId = L.appmaxExternalId;
    try { window.AppmaxScripts.init(op); } catch (e) {}
  }
  if (window.AppmaxScripts) iniciarApx(); else window.addEventListener("load", iniciarApx);

  /* ---------- Tela final ---------- */
  function purchase(d) {
    if (!window.adtTrack || purchase.done) return; purchase.done = true;
    window.adtTrack("Purchase", { value: d.total || totals().total, currency: "BRL", content_ids: [kit.id], content_type: "product" }, { eventID: String(d.id || d.pedido || "") });
  }
  function pollPix(d) {
    if (!d.id) return; var n = 0;
    var t = setInterval(function () {
      if (++n > 180) return clearInterval(t); /* ~15 min */
      fetch("/api/pedido-status?id=" + encodeURIComponent(d.id)).then(function (r) { return r.json(); }).then(function (s) {
        if (s && s.status === "pago") {
          clearInterval(t); purchase(d);
          $("[data-done-title]").textContent = "Pagamento confirmado!";
          $("[data-done-txt]").textContent = "Recebemos o seu Pix. " + entregaMsg();
          $("[data-done-pix]").hidden = true;
          $("[data-done-support]").hidden = false;
        }
      }).catch(function () {});
    }, 5000);
  }
  function entregaMsg() {
    var f = freteSel();
    if (f.id === "retirada") return "Você escolheu retirar no Galpão em Nova Iguaçu: vamos te chamar no WhatsApp com o endereço e o horário assim que o pedido estiver disponível (em até 2 dias úteis).";
    if (f.id === "expresso") return "Você escolheu o Envio Expresso: seu pedido será entregue em até 24 horas e você receberá o acompanhamento no WhatsApp.";
    return "Seu pedido será postado no dia seguinte e você receberá o código de rastreio (entrega em 3 a 7 dias úteis).";
  }
  function done(m, d) {
    $(".ck-grid").hidden = true; $(".ck-notice").hidden = true;
    var box = $("[data-done]"); box.hidden = false;
    var pedido = d.pedido ? " Pedido nº " + d.pedido + "." : "";
    if (m === "pix" && (d.pix_qrcode || d.pix_codigo)) {
      $("[data-done-title]").textContent = "Falta só pagar o Pix";
      $("[data-done-txt]").textContent = "Copie o código abaixo e cole no app do seu banco para pagar." + pedido;
      $("[data-done-pix]").hidden = false;
      /* sem aviso de WhatsApp enquanto o Pix não é pago: o pagamento é só pelo banco */
      $("[data-done-support]").hidden = true;
      if (d.pix_qrcode) $("[data-pix-qr]").src = d.pix_qrcode; else $("[data-pix-qr]").hidden = true;
      $("[data-pix-code]").value = d.pix_codigo || "";
      pollPix(d);
      $("[data-pix-copy]").addEventListener("click", function () {
        var t = $("[data-pix-code]"); t.select();
        (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(function () { toast("Código Pix copiado!"); }, function () { document.execCommand("copy"); toast("Código Pix copiado!"); });
      });
    } else if (m === "boleto" && d.boleto_url) {
      $("[data-done-title]").textContent = "Boleto gerado!";
      $("[data-done-txt]").textContent = "Pague até o vencimento. Após a compensação, seu pedido é postado." + pedido;
      var a = $("[data-done-boleto]"); a.href = d.boleto_url; a.hidden = false;
    } else if (m === "cartao" && d.status && d.status !== "pago") {
      purchase(d);
      $("[data-done-title]").textContent = "Pagamento em análise";
      $("[data-done-txt]").textContent = "Seu cartão foi autorizado e o pagamento está em análise de segurança, o que costuma levar poucos minutos. Assim que for aprovado, seu pedido é postado." + pedido;
    } else {
      purchase(d);
      $("[data-done-title]").textContent = "Compra confirmada!";
      $("[data-done-txt]").textContent = "Obrigado! " + entregaMsg() + pedido;
    }
    window.scrollTo(0, 0);
  }

  /* ---------- Rodapé ---------- */
  $("[data-year]").textContent = new Date().getFullYear();
  if (L.cnpj) $("[data-cnpj]").textContent = " · CNPJ " + L.cnpj;

  /* sem External ID da Appmax o cartão fica oculto (só Pix) */
  if (!L.appmaxExternalId) { var ct = $('input[name="metodo"][value="cartao"]'); if (ct) { ct.closest(".ck-tile").hidden = true; } }
  renderKit(); syncPay();
  if (window.adtTrack) window.adtTrack("InitiateCheckout", { value: kit.preco, currency: "BRL", content_ids: [kit.id], content_type: "product", num_items: 1 });
})();
