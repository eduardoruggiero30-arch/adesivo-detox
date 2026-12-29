(function () {
  "use strict";

  var LOJA = window.LOJA || { kits: [] };
  var KITS = LOJA.kits || [];
  var DIAS = LOJA.diasRecomendados || 30;
  var POR_DIA = LOJA.adesivosPorDia || 1;

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  function brl(n) {
    return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }).replace(/ /g, " ");
  }
  function cents(n) { return Math.round(n * 100 + 1e-6) / 100; }
  function kitById(id) { for (var i = 0; i < KITS.length; i++) if (KITS[i].id === id) return KITS[i]; return null; }
  function noites(k) { return Math.floor(k.qtd / POR_DIA); }
  function temPreco(k) { return typeof k.preco === "number" && k.preco > 0; }

  /* ---------- Aviso ---------- */
  var toastEl = $(".toast"), toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove("is-on"); }, 3800);
  }

  /* ---------- Ícone do kit ---------- */
  function thumbSvg() {
    return '<svg viewBox="0 0 34 34" aria-hidden="true">' +
      '<rect x="3" y="7" width="20" height="24" rx="4" fill="#fff" stroke="#D5C8B4" transform="rotate(-8 13 19)"/>' +
      '<rect x="11" y="3" width="20" height="24" rx="4" fill="#fff" stroke="#D5C8B4"/>' +
      '<rect x="15.5" y="8" width="11" height="14" rx="2" fill="#CFE0C8"/></svg>';
  }

  /* ---------- Monta a lista de kits ---------- */
  function renderBundles(box, where) {
    var html = "";
    KITS.forEach(function (k) {
      var n = noites(k);
      var sub = n + (n === 1 ? " noite de uso" : " noites de uso");
      var price, off = 0;
      if (temPreco(k)) {
        off = k.de && k.de > k.preco ? Math.round((k.de - k.preco) / k.de * 100) : 0;
        price =
          (off ? "<s>" + brl(k.de) + "</s>" : "") +
          "<strong>" + brl(k.preco) + "</strong>" +
          "<small>" + brl(cents(k.preco / k.qtd)) + " cada</small>";
      } else {
        price = "<em>Preço a definir</em>";
      }
      html +=
        '<label class="bundle' + (k.destaque ? " bundle--best" : "") + '">' +
          (k.destaque ? '<span class="bundle__ribbon">Recomendado</span>' : "") +
          '<input type="radio" name="kit-' + where + '" value="' + k.id + '">' +
          '<span class="bundle__body">' +
            '<span class="bundle__radio" aria-hidden="true"></span>' +
            '<span class="bundle__thumb" aria-hidden="true">' +
              (k.miniatura ? '<img src="' + k.miniatura + '" alt="" width="200" height="200" loading="lazy">' : thumbSvg()) +
            "</span>" +
            '<span class="bundle__info">' +
              '<span class="bundle__name">Kit ' + k.qtd + " adesivos</span>" +
              '<span class="bundle__sub">' + sub + "</span>" +
            "</span>" +
            '<span class="bundle__price">' + price + "</span>" +
            '<span class="bundle__tags">' +
              (off ? '<span class="bundle__tag bundle__tag--save">Economize ' + off + "%</span>" : "") +
              (k.selo ? '<span class="bundle__tag">' + k.selo + "</span>" : "") +
            "</span>" +
          "</span>" +
        "</label>";
    });
    box.insertAdjacentHTML("beforeend", html);
  }

  var boxes = $$("[data-bundles]");
  boxes.forEach(function (b) { renderBundles(b, b.getAttribute("data-bundles")); });

  /* ---------- Seleção sincronizada ---------- */
  var atual = kitById(LOJA.kitPadrao) || KITS[KITS.length - 1];

  function bind(name, fn) { $$('[data-bind="' + name + '"]').forEach(fn); }

  function selecionar(id) {
    var k = kitById(id);
    if (!k) return;
    atual = k;
    $$('.bundles input[type="radio"]').forEach(function (r) { r.checked = r.value === id; });

    var n = noites(k);
    var preco = temPreco(k) ? brl(k.preco) : "Preço a definir";
    bind("price", function (el) { el.textContent = preco; });
    bind("kitname", function (el) { el.textContent = "Kit " + k.qtd + " adesivos"; });
    bind("days", function (el) { el.textContent = n; });
    if (k.imagem) bind("kitimg", function (el) {
      el.src = k.imagem;
      el.alt = "Kit com " + k.qtd + " adesivos";
    });
    if (k.miniatura) bind("kitthumb", function (el) { el.style.backgroundImage = "url('" + k.miniatura + "')"; });
    bind("bar", function (el) { el.style.width = Math.min(100, n / DIAS * 100) + "%"; });
    bind("hint", function (el) {
      el.textContent = n >= DIAS
        ? "Rotina completa de " + DIAS + " dias, como recomendamos."
        : "Cobre " + n + " das " + DIAS + " noites recomendadas. Para a rotina completa, escolha o kit de " + DIAS + ".";
    });
  }

  document.addEventListener("change", function (e) {
    var t = e.target;
    if (t && t.matches && t.matches('.bundles input[type="radio"]')) {
      selecionar(t.value);
      // a galeria do topo passa a mostrar a imagem do kit escolhido
      goTo(kitSlide);
    }
  });
  selecionar(atual && atual.id);

  /* ---------- Checkout ---------- */
  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest(".js-checkout");
    if (!btn) return;
    var k = kitById(btn.getAttribute("data-kit")) || atual;
    if (!k) return;
    if (!temPreco(k)) { toast("O kit " + k.qtd + " adesivos ainda não tem preço definido. Escolha outro kit."); return; }
    /* checkout externo (se definido no kit) ou o checkout próprio da loja */
    if (window.adtTrack) window.adtTrack("AddToCart", { content_ids: [k.id], content_type: "product", value: k.preco, currency: "BRL" });
    window.location.href = k.checkout || ("checkout.html?kit=" + encodeURIComponent(k.id));
  });

  /* Links de política ainda sem página */
  $$("[data-todo]").forEach(function (a) {
    a.addEventListener("click", function (e) { e.preventDefault(); toast("Página em preparação."); });
  });

  /* ---------- Galeria ---------- */
  var slides = $$(".gallery__main .slot--hero");
  var kitSlide = slides.indexOf($('[data-slide="kit"]'));
  var thumbs = $$(".gallery__thumbs .thumb");
  function goTo(i) {
    slides.forEach(function (s, j) { s.classList.toggle("is-active", i === j); });
    thumbs.forEach(function (t, j) { t.classList.toggle("is-active", i === j); t.setAttribute("aria-selected", i === j ? "true" : "false"); });
  }
  thumbs.forEach(function (t) { t.addEventListener("click", function () { goTo(+t.getAttribute("data-go")); }); });

  var startX = null, cur = 0;
  var main = $(".gallery__main");
  if (main) {
    main.addEventListener("touchstart", function (e) { startX = e.touches[0].clientX; }, { passive: true });
    main.addEventListener("touchend", function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      cur = thumbs.findIndex(function (t) { return t.classList.contains("is-active"); });
      if (Math.abs(dx) > 40) goTo((cur + (dx < 0 ? 1 : -1) + slides.length) % slides.length);
      startX = null;
    });
  }

  /* ---------- Prova social e urgência (valores reais do config) ---------- */
  (function () {
    var L = window.LOJA || {};
    if (typeof L.vendidos === "number" && L.vendidos > 0) {
      $$("[data-bind-sold]").forEach(function (el) { el.textContent = L.vendidos.toLocaleString("pt-BR"); });
      $$("[data-sold]").forEach(function (el) { el.hidden = false; });
    }
    if (typeof L.avaliacao === "number" && L.avaliacao > 0 && L.clientes) {
      $$("[data-bind-rating]").forEach(function (el) { el.textContent = String(L.avaliacao).replace(".", ","); });
      $$("[data-bind-clients]").forEach(function (el) { el.textContent = L.clientes; });
      $$("[data-proof]").forEach(function (el) { el.hidden = false; });
    }
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(L.ofertaTermina || "");
    if (!m && L.avisoDiario) {
      $$("[data-bind-urgency]").forEach(function (el) { el.textContent = L.avisoDiario; });
      $$("[data-urgency]").forEach(function (el) { el.hidden = false; });
    }
    if (m) {
      var fim = new Date(+m[1], +m[2] - 1, +m[3]);
      var hoje = new Date(); hoje.setHours(0, 0, 0, 0);
      var txt = "";
      if (+fim === +hoje) txt = "Oferta acaba hoje!";
      else if (fim > hoje) txt = "Oferta válida até " + m[3] + "/" + m[2];
      if (txt) {
        $$("[data-bind-urgency]").forEach(function (el) { el.textContent = txt; });
        $$("[data-urgency]").forEach(function (el) { el.hidden = false; });
      }
    }
  })();

  /* ---------- Carrossel de depoimentos (somente do config) ---------- */
  (function () {
    var L = window.LOJA || {};
    var list = (L.depoimentos || []).filter(function (d) { return d && d.nome && d.texto; });
    var box = $("[data-reviews]"), track = $("[data-reviews-track]");
    if (!box || !track) return;
    function esc(t) { var d = document.createElement("div"); d.textContent = t; return d.innerHTML; }
    function card(d, hide) {
      var n = Math.max(1, Math.min(5, d.nota || 5)), st = "";
      for (var i = 0; i < 5; i++) st += '<i class="' + (i < n ? "" : "off") + '"></i>';
      return '<figure class="review"' + (hide ? ' aria-hidden="true"' : "") + '>' +
        '<div class="review__head"><b>' + esc(d.nome) + '</b>' +
        (d.verificado ? '<span class="review__ok"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="currentColor"/><path d="M6 10.3l2.6 2.6L14 7.6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Verificado</span>' : "") +
        '</div><span class="stars stars--sm" aria-label="Nota ' + n + ' de 5">' + st + '</span>' +
        '<blockquote>"' + esc(d.texto) + '"</blockquote></figure>';
    }
    var n;
    if (list.length >= 3) {
      track.innerHTML = list.map(function (d) { return card(d, false); }).join("") +
                        list.map(function (d) { return card(d, true); }).join("");
      box.setAttribute("aria-label", "Comentários de clientes");
      n = list.length;
    } else {
      var orig = track.innerHTML;
      track.insertAdjacentHTML("beforeend", orig.replace(/<figure class="review/g, '<figure aria-hidden="true" class="review'));
      n = track.children.length / 2;
    }
    track.style.setProperty("--dur", Math.max(20, n * 6) + "s");
  })();

  /* ---------- Avaliações com fotos (abaixo do vídeo de cliente) — somente LOJA.avaliacoes ---------- */
  (function () {
    var L = window.LOJA || {};
    var list = (L.avaliacoes || []).filter(function (d) { return d && d.nome; });
    var sec = $("[data-rvs]");
    if (!sec || !list.length) return;
    function esc(t) { var d = document.createElement("div"); d.textContent = t; return d.innerHTML; }
    function temNota(d) { return typeof d.nota === "number" && d.nota >= 1; }
    function nota(d) { return Math.max(1, Math.min(5, Math.round(d.nota))); }
    var NOMES = { 5: "Excelente", 4: "Boa", 3: "Média", 2: "Ruim", 1: "Terrível" };
    var avaliadas = list.filter(temNota), total = list.length;
    var soma = 0, dist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    avaliadas.forEach(function (d) { var n = nota(d); soma += n; dist[n]++; });
    if (avaliadas.length) {
      var media = soma / avaliadas.length;
      $("[data-rvs-avg]").textContent = media.toFixed(1).replace(".", ",");
      $$("[data-rvs-stars] i").forEach(function (i, k) { if (k >= Math.round(media)) i.className = "off"; });
      $("[data-rvs-count]").textContent = "(" + avaliadas.length.toLocaleString("pt-BR") + ")";
      $("[data-rvs-dist]").innerHTML = [5, 4, 3, 2, 1].map(function (n) {
        var pct = Math.round(dist[n] / avaliadas.length * 1000) / 10;
        return '<div class="rvs__row"><span>' + NOMES[n] + '</span><span class="rvs__bg"><span style="width:' + pct + '%"></span></span><span class="rvs__pct">' + String(pct).replace(".", ",") + '%</span></div>';
      }).join("");
    } else {
      $(".rvs__avg").hidden = true; $("[data-rvs-dist]").hidden = true; sec.classList.add("rvs--nonotes");
    }
    var comFoto = list.filter(function (d) { return d.foto; }), temFoto = {};
    var w = $("[data-rvs-write]");
    if (w && L.whatsapp) {
      w.href = "https://wa.me/" + String(L.whatsapp).replace(/\D/g, "") + "?text=" + encodeURIComponent("Olá! Quero deixar minha avaliação do Adesivo Detox.");
      w.hidden = false;
    }
    var ok = '<svg class="rvs__ok" viewBox="0 0 20 20" aria-label="Compra verificada"><circle cx="10" cy="10" r="10" fill="currentColor"/><path d="M6 10.3l2.6 2.6L14 7.6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    function ini(d) { return d.nome.replace(/^(Dona|Seu|Sr\.?|Sra\.?)\s+/i, "").charAt(0).toUpperCase(); }
    function card(d) {
      var st = "";
      if (temNota(d)) { var n = nota(d); for (var i = 0; i < 5; i++) st += '<i class="' + (i < n ? "" : "off") + '"></i>'; st = '<span class="stars stars--sm" aria-label="Nota ' + n + ' de 5">' + st + '</span>'; }
      var tag = '<span class="rvs__user"><span class="rvs__letter">' + esc(ini(d)) + '</span>' + esc(d.nome) + '</span>';
      var body = (st || d.verificado ? '<div class="rvs__stars">' + st + (d.verificado ? ok + '<span class="rvs__vtxt">Compra verificada</span>' : "") + '</div>' : "") +
        (d.texto ? '<p>"' + esc(d.texto) + '"</p>' : "");
      return '<article class="rvs__item' + (d.foto ? "" : " rvs__item--txt") + '">' +
        (d.foto ? '<div class="rvs__img"><div class="rvs__ph" aria-hidden="true">' + esc(ini(d)) + '</div><img src="' + esc(d.foto) + '" alt="Foto enviada por ' + esc(d.nome) + '" loading="lazy" data-rvs-photo>' + tag + '</div>' : '<div class="rvs__head">' + tag + '</div>') +
        (body ? '<div class="rvs__body">' + body + '</div>' : "") + '</article>';
    }
    /* foto: tenta .webp, .jpg e .png; se não houver, fica o fundo com a inicial */
    function wirePhotos(root) {
      $$("img[data-rvs-photo]", root).forEach(function (img) {
        var base = img.getAttribute("src").replace(/\.(webp|jpe?g|png)$/i, ""), exts = ["webp", "jpg", "png"], k = 0;
        img.addEventListener("load", function () { img.parentNode.classList.add("has-photo"); });
        img.addEventListener("error", function () { k++; if (k < exts.length) img.src = base + "." + exts[k]; else img.remove(); });
      });
    }
    var filtros = [
      { id: "todas", txt: "Todas (" + total + ")", f: function () { return true; } },
      { id: "5", txt: "Excelente (" + dist[5] + ")", f: function (d) { return temNota(d) && nota(d) === 5; }, n: dist[5] },
      { id: "4", txt: "Boa (" + dist[4] + ")", f: function (d) { return temNota(d) && nota(d) === 4; }, n: dist[4] },
      { id: "fotos", txt: "Com fotos", f: function (d) { return !!temFoto[d.nome]; }, n: comFoto.length }
    ].filter(function (t) { return t.n === undefined || t.n > 0; });
    var tabs = $("[data-rvs-tabs]");
    function render(id) {
      var t = filtros.filter(function (x) { return x.id === id; })[0] || filtros[0];
      var items = list.filter(t.f), grid = $("[data-rvs-grid]");
      var nc = window.innerWidth >= 720 ? 3 : 2, cols = [];
      for (var c = 0; c < nc; c++) cols.push("");
      items.forEach(function (d, i) { cols[i % nc] += card(d); });
      grid.innerHTML = cols.map(function (h) { return '<div class="rvs__col">' + h + "</div>"; }).join("");
      grid.setAttribute("data-cols", nc); grid.setAttribute("data-f", t.id);
      wirePhotos(grid);
      $("[data-rvs-showing]").textContent = "Mostrando 1 – " + items.length + " de " + total.toLocaleString("pt-BR") + (total === 1 ? " avaliação" : " avaliações");
      $$("button", tabs).forEach(function (b) { var on = b.getAttribute("data-f") === t.id; b.classList.toggle("is-on", on); b.setAttribute("aria-selected", on); });
    }
    tabs.innerHTML = filtros.map(function (t) { return '<button type="button" role="tab" data-f="' + t.id + '">' + t.txt + '</button>'; }).join("");
    tabs.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) render(b.getAttribute("data-f")); });
    render("todas");
    window.addEventListener("resize", function () {
      var g = $("[data-rvs-grid]"), nc = window.innerWidth >= 720 ? 3 : 2;
      if (+g.getAttribute("data-cols") !== nc) render(g.getAttribute("data-f"));
    });
    /* miniaturas "Fotos dos clientes": só as fotos que existem */
    var mini = $("[data-rvs-mini]"), achadas = [];
    comFoto.forEach(function (d) {
      var base = d.foto.replace(/\.(webp|jpe?g|png)$/i, ""), exts = ["webp", "jpg", "png"];
      (function tryN(k) {
        if (k >= exts.length) return;
        var im = new Image();
        im.onload = function () {
          temFoto[d.nome] = true;
          var tb = $('[data-f="fotos"]', tabs); if (tb) tb.textContent = "Com fotos (" + (achadas.length + 1) + ")";
          achadas.push('<img src="' + esc(im.src) + '" alt="Foto enviada por ' + esc(d.nome) + '" loading="lazy">');
          mini.innerHTML = achadas.slice(0, 4).join("") + (achadas.length > 4 ? '<span class="rvs__more">+' + (achadas.length - 4) + '</span>' : "");
          $("[data-rvs-pics-box]").classList.add("has-pics");
        };
        im.onerror = function () { tryN(k + 1); };
        im.src = base + "." + exts[k];
      })(0);
    });
    sec.hidden = false;
  })();

  /* ---------- Fotos reais ----------
     Coloque arquivos em assets/img/ com o nome do data-photo (ex.: produto-1.webp ou .jpg).
     Se a foto existir, ela substitui a ilustração automaticamente. */
  $$("[data-photo]").forEach(function (fig) {
    var name = fig.getAttribute("data-photo");
    var exts = ["webp", "jpg", "png"];
    (function tryNext(i) {
      if (i >= exts.length) return;
      var img = new Image();
      img.onload = function () {
        img.alt = fig.getAttribute("data-alt") || "";
        img.decoding = "async";
        fig.appendChild(img);
        fig.classList.add("has-photo");
        var idx = slides.indexOf(fig);
        if (idx > -1 && thumbs[idx]) {
          var c = thumbs[idx].querySelector(".thumb__c");
          if (c) c.style.backgroundImage = "url('" + img.src + "')";
        }
      };
      img.onerror = function () { tryNext(i + 1); };
      img.src = "assets/img/" + name + "." + exts[i];
    })(0);
  });

  /* ---------- Barra fixa (mobile) ---------- */
  var sticky = $(".sticky");
  var heroBtn = $(".buybox .js-checkout");
  var offer = $("#oferta");
  if (sticky && heroBtn) {
    var shown = null;
    var update = function () {
      var hb = heroBtn.getBoundingClientRect();
      var ob = offer ? offer.getBoundingClientRect() : null;
      var offerOnScreen = ob && ob.bottom > 0 && ob.top < window.innerHeight;
      var show = hb.bottom < 0 && !offerOnScreen;
      if (show === shown) return;
      shown = show;
      sticky.classList.toggle("is-visible", show);
      sticky.setAttribute("aria-hidden", show ? "false" : "true");
      var b = sticky.querySelector(".btn");
      if (b) b.tabIndex = show ? 0 : -1;
    };
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () { ticking = false; update(); });
    }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ---------- Contatos do rodapé ---------- */
  var wa = $('[data-contact="whatsapp"]');
  if (wa && LOJA.whatsapp) {
    wa.querySelector("a").href = "https://wa.me/" + String(LOJA.whatsapp).replace(/\D/g, "");
    wa.hidden = false;
  }
  var em = $('[data-contact="email"]');
  if (em && LOJA.email) {
    var a = em.querySelector("a");
    a.href = "mailto:" + LOJA.email;
    a.textContent = LOJA.email;
    em.hidden = false;
  }
  var hr = $('[data-contact="horario"]');
  if (hr) { if (LOJA.horario) hr.textContent = LOJA.horario; else hr.hidden = true; }
  var cn = $('[data-contact="cnpj"]');
  if (cn && LOJA.cnpj) { cn.textContent = LOJA.cnpj; cn.hidden = false; }
})();

/* Vídeo: roda mudo em loop; ao tocar em "ouvir", volta ao início com som */
(function () {
  var v = document.querySelector('[data-vid]');
  if (!v) return;
  var on = document.querySelector('[data-vid-sound]');
  var off = document.querySelector('[data-vid-mute]');
  v.muted = true;
  var tryPlay = function () { var p = v.play(); if (p && p.catch) p.catch(function () {}); };
  tryPlay();
  function soundOn() {
    v.currentTime = 0; v.muted = false; v.volume = 1; tryPlay();
    on.hidden = true; off.hidden = false; v.classList.add('is-sound');
  }
  function soundOff() {
    v.muted = true; on.hidden = false; off.hidden = true; v.classList.remove('is-sound');
  }
  on.addEventListener('click', soundOn);
  off.addEventListener('click', soundOff);
  v.addEventListener('click', function () { v.muted ? soundOn() : soundOff(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) tryPlay();
        else if (!v.muted) soundOff();
      });
    }, { threshold: 0.25 }).observe(v);
  }
})();

/* Vídeos de clientes: tocam mudos em loop quando aparecem; ao tocar, recomeçam com som */
(function () {
  var vids = Array.prototype.slice.call(document.querySelectorAll('[data-cvid]'));
  if (!vids.length) return;
  function play(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  function btn(v) { return v.parentNode.querySelector('[data-cvid-sound]'); }
  function mute(v) { v.muted = true; var b = btn(v); if (b) b.hidden = false; v.classList.remove('is-sound'); }
  function load(v) { if (!v.src && v.getAttribute('data-src')) { v.src = v.getAttribute('data-src'); v.preload = 'auto'; } }
  function sound(v) {
    var main = document.querySelector('[data-vid]');
    if (main && !main.muted) { var off = document.querySelector('[data-vid-mute]'); if (off) off.click(); }
    vids.forEach(function (o) { if (o !== v) mute(o); });
    load(v); v.currentTime = 0; v.muted = false; v.volume = 1; play(v);
    var b = btn(v); if (b) b.hidden = true; v.classList.add('is-sound');
  }
  vids.forEach(function (v) {
    var b = btn(v);
    if (b) b.addEventListener('click', function () { sound(v); });
    v.addEventListener('click', function () { v.muted ? sound(v) : mute(v); });
  });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) { load(v); play(v); }
        else { if (!v.muted) mute(v); v.pause(); }
      });
    }, { rootMargin: '200px 0px', threshold: 0.01 });
    vids.forEach(function (v) { io.observe(v); });
  } else vids.forEach(function (v) { load(v); play(v); });
})();

/* Meta Pixel: visualização do produto */
if (window.adtTrack) window.adtTrack("ViewContent", { content_name: "Kit Adesivo Detox", content_type: "product", currency: "BRL" });
