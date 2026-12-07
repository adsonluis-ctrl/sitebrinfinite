/* BR Infinite — configuração e comportamento comum a todas as páginas.
   Para trocar telefone, WhatsApp ou links, edite só o objeto BR abaixo. */
window.BR = {
  whatsapp: "5561999999999",            // PROVISÓRIO: número oficial do WhatsApp (só dígitos, com 55 + DDD)
  whatsappTexto: "Olá! Vim pelo site da BR Infinite e quero falar com um consultor.",
  areaDoCorretor: "https://infinite-broker.pages.dev", // Infinite Broker
  email: "contato@brinfinite.com.br"     // PROVISÓRIO
};

(function () {
  document.documentElement.classList.add("js");

  // links de WhatsApp: <a data-wa="mensagem opcional">
  function waLink(msg) {
    return "https://wa.me/" + BR.whatsapp + "?text=" + encodeURIComponent(msg || BR.whatsappTexto);
  }
  window.BR.waLink = waLink;
  document.querySelectorAll("[data-wa]").forEach(function (a) {
    a.href = waLink(a.getAttribute("data-wa"));
    a.target = "_blank";
    a.rel = "noopener";
  });
  document.querySelectorAll("[data-broker]").forEach(function (a) { a.href = BR.areaDoCorretor; a.rel = "noopener"; });
  document.querySelectorAll("[data-email]").forEach(function (a) { a.href = "mailto:" + BR.email; a.textContent = BR.email; });

  // link de documentos dentro do card do menu de seguradoras
  document.querySelectorAll(".m2doc").forEach(function (x) {
    x.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); location.href = x.getAttribute("data-href"); });
  });

  // fecha menus ao clicar fora ou num link
  document.addEventListener("click", function (e) {
    document.querySelectorAll("details.drop[open], details.burger[open]").forEach(function (d) {
      if (!d.contains(e.target) || e.target.closest("a")) d.removeAttribute("open");
    });
  });

  // abas (Como funciona > áreas de suporte)
  document.querySelectorAll("[data-tabs]").forEach(function (box) {
    var btns = box.querySelectorAll(".tabs button");
    btns.forEach(function (b) {
      b.addEventListener("click", function () {
        btns.forEach(function (x) {
          var on = x === b;
          x.setAttribute("aria-selected", on);
          document.getElementById(x.getAttribute("aria-controls")).hidden = !on;
        });
      });
    });
  });

  // a entrada suave ao rolar fica em motion.js

  // consultor da seguradora (páginas de seguradora): preenche a partir de dados.js
  var c = document.querySelector("[data-consultor]");
  if (c && window.SEGURADORAS) {
    var s = window.SEGURADORAS.find(function (x) { return x.slug === c.getAttribute("data-consultor"); });
    if (s && s.consultor && s.consultor.nome) {
      c.querySelector(".nome").textContent = s.consultor.nome;
      if (s.consultor.foto) c.querySelector(".pic").innerHTML = '<img src="' + c.getAttribute("data-root") + s.consultor.foto + '" alt="">';
      var b = c.querySelector("a.btn");
      if (s.consultor.whatsapp) b.href = "https://wa.me/" + s.consultor.whatsapp + "?text=" + encodeURIComponent("Olá, " + s.consultor.nome + "! Vim pela página da " + s.nome + " no site da BR Infinite.");
      var p = c.querySelector(".prov"); if (p) p.remove();
    }
  }

  var y = document.getElementById("ano");
  if (y) y.textContent = new Date().getFullYear();
})();
