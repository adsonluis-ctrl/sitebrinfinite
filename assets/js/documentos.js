/* Documentos por seguradora: lê os dados de dados.js (os mesmos do formulário de cadastro). */
(function () {
  var S = window.SEGURADORAS || [], grid = document.querySelector(".dp-grid"), panel = document.querySelector(".dp-panel");
  if (!grid || !panel || !S.length) return;
  var root = "../";
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function atende(s) { return s.pf === true ? "Pessoa física e jurídica" : s.pf === false ? "Só pessoa jurídica" : "Pessoa física a confirmar"; }
  grid.innerHTML = S.map(function (s) {
    return '<button type="button" role="tab" data-slug="' + s.slug + '" aria-label="' + esc(s.nome) + '"><img src="' + (window.BR_T || root) + "assets/img/seguradoras/" + s.logo + '" alt=""><span>' + esc(s.nome) + "</span></button>";
  }).join("");
  function list(title, docs) {
    return '<div class="dp-col"><h3>' + title + ' <small>' + docs.length + ' itens</small></h3><ul>' + docs.map(function (d) { return "<li>" + esc(d) + "</li>"; }).join("") + "</ul></div>";
  }
  function show(slug, push) {
    var s = S.filter(function (x) { return x.slug === slug; })[0] || S[0];
    Array.prototype.forEach.call(grid.children, function (b) { var on = b.getAttribute("data-slug") === s.slug; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
    var cols = (s.pf && s.pfDocs.length ? list("Pessoa física", s.pfDocs) : "") + list("Pessoa jurídica", s.pjDocs);
    panel.innerHTML =
      '<div class="dp-top"><div class="dp-logo"><img src="' + (window.BR_T || root) + "assets/img/seguradoras/" + s.logo + '" alt="' + esc(s.nome) + '"></div><div><h2>' + esc(s.nome) + '</h2><span class="dp-tag">Atende: ' + atende(s) + "</span></div></div>" +
      (s.docsOk ? "" : '<p class="dp-warn">Lista ainda em confirmação com a seguradora. O seu consultor confirma o que falta.</p>') +
      '<div class="dp-cols' + (s.pf && s.pfDocs.length ? " two" : "") + '">' + cols + "</div>" +
      '<div class="row"><a class="btn" href="' + root + "cadastro/#" + s.slug + '">Cadastrar na ' + esc(s.nome) + '</a><a class="btn out" href="' + root + "seguradoras/" + s.slug + '/">Ver página da ' + esc(s.nome) + "</a></div>";
    panel.classList.remove("swap"); void panel.offsetWidth; panel.classList.add("swap");
    if (push) try { history.replaceState(null, "", "#" + s.slug); } catch (e) {}
    if (push && window.innerWidth < 900) panel.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  grid.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) show(b.getAttribute("data-slug"), true); });
  show((location.hash || "").slice(1), false);
})();
