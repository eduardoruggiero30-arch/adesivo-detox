/* Preenche os dados da empresa nas páginas de políticas a partir do js/config.js */
(function () {
  var L = window.LOJA || {};
  var falta = "[a preencher no config.js]";
  function each(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }

  each("[data-loja]", function (el) {
    var k = el.getAttribute("data-loja");
    var v = L[k];
    if (k === "whatsapp" && v) {
      var n = String(v).replace(/\D/g, "");
      var fmt = n.replace(/^55(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
      el.innerHTML = '<a href="https://wa.me/' + n + '" target="_blank" rel="noopener">' + fmt + "</a>";
      return;
    }
    if (k === "email" && v) {
      el.innerHTML = '<a href="mailto:' + v + '">' + v + "</a>";
      return;
    }
    if (v === undefined || v === null || v === "") {
      el.textContent = falta;
      el.classList.add("is-missing");
      return;
    }
    el.textContent = v;
  });

  var cur = document.querySelector(".legal__nav .is-current");
  if (cur) { var nv = cur.parentNode; nv.scrollLeft = cur.offsetLeft - nv.offsetLeft - 8; }

  var ano = document.querySelector("[data-ano]");
  if (ano) ano.textContent = new Date().getFullYear();
})();
