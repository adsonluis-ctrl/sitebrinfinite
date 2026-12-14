/* BR Infinite — cadastro de corretor em 4 passos (mesmo fluxo da Baeta, com melhorias).
   ENVIO: o cadastro vai direto para o Infinite Broker (função receber_cadastro_site no Supabase).
   Os documentos seguem pelo WhatsApp do consultor (ainda não sobem para o sistema). */
(function () {
  var SEG = window.SEGURADORAS || [];
  var form = document.getElementById("form");
  var KEY = "brinfinite-cadastro";
  var escolhidas = new Set();
  var arquivos = {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var root = "../";

  /* ---------- passo 1: seguradoras ---------- */
  var pick = $("#pick");
  pick.innerHTML = SEG.map(function (s) {
    return '<button type="button" aria-pressed="false" data-slug="' + s.slug + '" aria-label="' + esc(s.nome) + '"><img src="' + (window.BR_T || root) + "assets/img/seguradoras/" + s.logo + '" alt=""></button>';
  }).join("");
  function marca(slug, on) {
    var b = pick.querySelector('[data-slug="' + slug + '"]'); if (!b) return;
    if (on) escolhidas.add(slug); else escolhidas.delete(slug);
    b.setAttribute("aria-pressed", on);
  }
  pick.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    marca(b.dataset.slug, !escolhidas.has(b.dataset.slug)); $("#e1").hidden = true; salva();
  });

  /* ---------- navegação entre passos ---------- */
  var atual = 1;
  function vai(n) {
    $$(".pane").forEach(function (p) { p.hidden = +p.dataset.p !== n; });
    $$(".stepper div").forEach(function (d) { var s = +d.dataset.s; d.className = s === n ? "on" : s < n ? "ok" : ""; });
    atual = n;
    if (n === 3) montaDocs();
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  $$("[data-go]").forEach(function (b) {
    b.addEventListener("click", function () {
      var n = +b.dataset.go;
      if (n > atual && !valida(atual)) return;
      vai(n);
    });
  });

  /* ---------- PF / PJ ---------- */
  function tipo() { var r = $('input[name="tipo"]:checked'); return r ? r.value : "pj"; }
  function aplicaTipo() {
    var t = tipo();
    $$("[data-show]").forEach(function (el) { el.hidden = el.dataset.show !== t; });
    var soPJ = SEG.filter(function (s) { return escolhidas.has(s.slug) && s.pf === false; }).map(function (s) { return s.nome; });
    var av = $("#pf-aviso");
    if (t === "pf" && soPJ.length) {
      av.hidden = false;
      av.innerHTML = "<b>Atenção:</b> " + esc(soPJ.join(", ")) + (soPJ.length > 1 ? " só fazem" : " só faz") + " cadastro de corretora (pessoa jurídica). Se você tem CNPJ, escolha Pessoa jurídica.";
    } else av.hidden = true;
  }
  $$('input[name="tipo"]').forEach(function (r) { r.addEventListener("change", function () { aplicaTipo(); salva(); }); });
  $$('input[name="pedido"]').forEach(function (r) { r.addEventListener("change", function () { $("#transf").hidden = r.value !== "Transferência" || !r.checked; }); });

  /* ---------- sócios ---------- */
  var nSocio = 0;
  function addSocio(v) {
    nSocio++; var i = nSocio; v = v || {};
    var f = function (k, l, t, req, ex) { return '<div class="f"><label for="s' + i + k + '">' + l + (req ? " <em>*</em>" : "") + '</label><input id="s' + i + k + '" name="socio' + i + "_" + k + '" type="' + (t || "text") + '"' + (req ? " data-req" : "") + (ex || "") + ' value="' + esc(v[k] || "") + '"></div>'; };
    var d = document.createElement("div"); d.className = "socio";
    d.innerHTML = "<h4>Sócio " + i + "</h4>" + (i > 1 ? '<button type="button" class="rm">Remover</button>' : "") +
      '<div class="fields">' + f("nome", "Nome completo", "text", true) + f("cargo", "Cargo", "text", true) + f("cpf", "CPF", "text", true, ' data-mask="cpf" inputmode="numeric"') + f("rg", "RG", "text", true) +
      f("nascimento", "Nascimento", "date", true) + f("participacao", "% de participação", "number", true, ' min="0" max="100"') + f("email", "E-mail", "email", true) + f("celular", "Celular", "tel", true, ' data-mask="tel"') + "</div>";
    $("#socios").appendChild(d);
    var rm = d.querySelector(".rm"); if (rm) rm.addEventListener("click", function () { d.remove(); salva(); });
  }
  $("#add-socio").addEventListener("click", function () { addSocio(); });

  /* ---------- máscaras e buscas automáticas ---------- */
  var M = {
    cpf: function (v) { return v.replace(/\D/g, "").slice(0, 11).replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2"); },
    cnpj: function (v) { return v.replace(/\D/g, "").slice(0, 14).replace(/^(\d{2})(\d)/, "$1.$2").replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d)/, ".$1/$2").replace(/(\d{4})(\d)/, "$1-$2"); },
    cep: function (v) { return v.replace(/\D/g, "").slice(0, 8).replace(/(\d{5})(\d)/, "$1-$2"); },
    tel: function (v) { v = v.replace(/\D/g, "").slice(0, 11); return v.length > 10 ? v.replace(/(\d{2})(\d{5})(\d{0,4})/, "($1) $2-$3") : v.replace(/(\d{2})(\d{0,4})(\d{0,4})/, "($1) $2-$3").replace(/-$/, ""); }
  };
  form.addEventListener("input", function (e) {
    var el = e.target, m = el.dataset && el.dataset.mask;
    if (m && M[m]) el.value = M[m](el.value);
    if (el.classList) el.classList.remove("bad");
    if (/^mix_/.test(el.name)) mix();
    if (el.name === "cep" && el.value.replace(/\D/g, "").length === 8) buscaCEP(el.value);
    if (el.name === "cnpj" && el.value.replace(/\D/g, "").length === 14) buscaCNPJ(el.value);
    salva();
  });
  function poe(n, v) { var el = form.elements[n]; if (el && v && !el.value) el.value = v; }
  function buscaCEP(cep) {
    fetch("https://viacep.com.br/ws/" + cep.replace(/\D/g, "") + "/json/").then(function (r) { return r.json(); }).then(function (d) {
      if (d.erro) return; poe("endereco", d.logradouro); poe("bairro", d.bairro); poe("cidade", d.localidade); poe("uf", d.uf); salva();
    }).catch(function () {});
  }
  function buscaCNPJ(c) {
    fetch("https://brasilapi.com.br/api/cnpj/v1/" + c.replace(/\D/g, "")).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d) return; poe("razao", d.razao_social); poe("fantasia", d.nome_fantasia || d.razao_social);
      poe("cep", d.cep ? M.cep(String(d.cep)) : ""); poe("endereco", d.logradouro); poe("numero", d.numero); poe("complemento", d.complemento); poe("bairro", d.bairro); poe("cidade", d.municipio); poe("uf", d.uf); salva();
    }).catch(function () {});
  }

  /* ---------- distribuição da carteira ---------- */
  function mix() {
    var t = ["mix_auto", "mix_mass", "mix_vida", "mix_saude"].reduce(function (a, n) { return a + (parseInt(form.elements[n].value, 10) || 0); }, 0);
    var bar = $("#mixbar"); bar.firstElementChild.style.width = Math.min(t, 100) + "%";
    bar.className = "bar" + (t === 100 ? " full" : t > 100 ? " over" : "");
    $("#mixtxt").textContent = "Preenchido: " + t + "% de 100%";
    return t;
  }

  /* ---------- validação ---------- */
  function visivel(el) { return !el.closest("[data-show][hidden]") && !el.closest("#transf[hidden]"); }
  function valida(n) {
    if (n === 1) { if (!escolhidas.size) { $("#e1").hidden = false; return false; } return true; }
    if (n === 2) {
      var erros = [], primeiro = null;
      $$(".acc").forEach(function (a) { a.classList.remove("err"); });
      $$("[data-req]", $('[data-p="2"]')).forEach(function (el) {
        if (!visivel(el)) return;
        var ok = el.type === "radio" ? !!form.querySelector('input[name="' + el.name + '"]:checked') : el.value.trim() !== "";
        if (el.type === "email" && ok) ok = /\S+@\S+\.\S+/.test(el.value);
        if (el.dataset.mask === "cpf" && ok) ok = el.value.replace(/\D/g, "").length === 11;
        if (el.dataset.mask === "cnpj" && ok) ok = el.value.replace(/\D/g, "").length === 14;
        if (!ok) { el.classList.add("bad"); var acc = el.closest(".acc"); if (acc) { acc.classList.add("err"); acc.open = true; } primeiro = primeiro || el; erros.push(el); }
      });
      var t = mix(); var e2 = $("#e2");
      if (t !== 100) { erros.push("mix"); var a = $("#mixbar").closest(".acc"); a.classList.add("err"); a.open = true; primeiro = primeiro || form.elements.mix_auto; }
      var soPJ = tipo() === "pf" && SEG.some(function (s) { return escolhidas.has(s.slug) && s.pf === false; });
      if (soPJ) { erros.push("pf"); }
      if (erros.length) {
        e2.hidden = false;
        e2.textContent = soPJ ? "Algumas seguradoras escolhidas só aceitam pessoa jurídica. Troque para Pessoa jurídica ou volte e desmarque essas seguradoras." :
          (t !== 100 && erros.length === 1 ? "A distribuição da carteira precisa somar 100%." : "Faltam alguns campos obrigatórios. Eles estão marcados em vermelho.");
        if (primeiro && primeiro.focus) primeiro.focus({ preventScroll: false });
        return false;
      }
      e2.hidden = true; return true;
    }
    return true;
  }

  /* ---------- passo 3: documentos ---------- */
  function docsNecessarios() {
    var t = tipo(), mapa = {}, pend = [];
    SEG.forEach(function (s) {
      if (!escolhidas.has(s.slug)) return;
      var lista = t === "pf" && s.pf ? s.pfDocs : s.pjDocs;
      if (!s.docsOk) pend.push(s.nome);
      lista.forEach(function (d) { (mapa[d] = mapa[d] || []).push(s.nome); });
    });
    return { mapa: mapa, pend: pend };
  }
  function slugDoc(d) { return d.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-"); }
  function montaDocs() {
    var r = docsNecessarios();
    $("#docs-aviso").innerHTML = r.pend.length ? '<div class="alert">A lista de documentos de ' + esc(r.pend.join(", ")) + " ainda está sendo confirmada. Se faltar algo, o seu consultor avisa.</div>" : "";
    $("#uploads").innerHTML = Object.keys(r.mapa).map(function (d) {
      var id = "doc-" + slugDoc(d), f = arquivos[id];
      return '<div class="up' + (f ? " done" : "") + '" data-doc="' + id + '"><b>' + esc(d) + '</b><span class="tags">Pedido por: ' + esc(r.mapa[d].join(", ")) + '</span><span class="fn">' + (f ? esc(f.name) : "") + '</span>' +
        '<label class="pickf" for="' + id + '">' + (f ? "Trocar arquivo" : "Escolher arquivo ou tirar foto") + '</label><input type="file" id="' + id + '" accept=".pdf,.jpg,.jpeg,.png,image/*,application/pdf"></div>';
    }).join("");
  }
  $("#uploads").addEventListener("change", function (e) {
    var inp = e.target, f = inp.files && inp.files[0], box = inp.closest(".up");
    if (!f) return;
    if (f.size > 15 * 1024 * 1024) { alertar("O arquivo " + f.name + " passa de 15 MB. Envie um arquivo menor."); inp.value = ""; return; }
    arquivos[inp.id] = f; box.classList.add("done"); box.querySelector(".fn").textContent = f.name; box.querySelector(".pickf").textContent = "Trocar arquivo";
  });
  function alertar(t) { var e = $("#e3"); e.hidden = false; e.textContent = t; }

  /* assinatura */
  var cv = $("#sig"), cx = cv.getContext("2d"), riscou = false, desenhando = false;
  var lw = 0;
  function ajusta() { var r = cv.getBoundingClientRect(); if (!r.width || Math.round(r.width) === lw) return; lw = Math.round(r.width); cv.width = r.width * 2; cv.height = r.height * 2; cx.scale(2, 2); cx.lineWidth = 2.2; cx.lineCap = "round"; cx.strokeStyle = "#141213"; riscou = false; }
  var ro = new ResizeObserver(ajusta); ro.observe(cv);
  function pos(e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  cv.addEventListener("pointerdown", function (e) { desenhando = true; cv.setPointerCapture(e.pointerId); var p = pos(e); cx.beginPath(); cx.moveTo(p[0], p[1]); e.preventDefault(); });
  cv.addEventListener("pointermove", function (e) { if (!desenhando) return; var p = pos(e); cx.lineTo(p[0], p[1]); cx.stroke(); riscou = true; });
  cv.addEventListener("pointerup", function () { desenhando = false; });
  $("#sig-clear").addEventListener("click", function () { cx.clearRect(0, 0, cv.width, cv.height); riscou = false; });

  $("#finalizar").addEventListener("click", function () {
    var r = docsNecessarios(), faltam = Object.keys(r.mapa).filter(function (d) { return !arquivos["doc-" + slugDoc(d)]; });
    if (faltam.length && !$("#depois").checked) { alertar("Faltam " + faltam.length + " documento(s): " + faltam.join(", ") + ". Anexe ou marque que vai enviar depois."); return; }
    if (!riscou) { alertar("Falta a sua assinatura no quadro."); return; }
    if (!$("#aceite").checked) { alertar("Para enviar, marque que leu e aceita os Termos de uso e a Política de privacidade."); return; }
    $("#e3").hidden = true;
    var dados = coleta(); dados.faltam = faltam;
    // os arquivos ainda não sobem para o sistema: todos os documentos seguem pelo WhatsApp do consultor
    dados.faltam = Object.keys(r.mapa);
    var bt = $("#finalizar"), txt = bt.textContent;
    bt.disabled = true; bt.textContent = "Enviando...";
    enviarCadastro(dados).then(function () { final(dados); }).catch(function (err) {
      try { console.error("cadastro:", err); } catch (e) {}
      alertar(err && err.amigavel ? err.amigavel : "Não conseguimos enviar o cadastro agora. Verifique a internet e clique de novo em Finalizar. Se continuar, fale com o consultor no WhatsApp.");
    }).then(function () { bt.disabled = false; bt.textContent = txt; });
  });

  /* ---------- envio para o Infinite Broker ----------
     Chama a função receber_cadastro_site do Supabase do Infinite Broker: ela cria a corretora
     (ou acrescenta as seguradoras novas se o CNPJ/CPF já existir) e guarda o cadastro em cadastros_site.
     A chave publishable é pública por natureza; a função valida os dados do lado do banco. */
  var IB = {
    url: "https://ypvzbndcnemyeehiibcb.supabase.co",
    key: "sb_publishable_RUXFIUZ_1JOEVoSpcO51FQ_oZdYAJjb"
  };
  function enviarCadastro(dados) {
    try { localStorage.setItem(KEY + "-enviado", JSON.stringify(dados)); } catch (e) {}
    var p = {};
    for (var k in dados) p[k] = dados[k];
    p.seguradoras_slug = Array.from(escolhidas);
    p.origem = "site";
    return fetch(IB.url + "/rest/v1/rpc/receber_cadastro_site", {
      method: "POST",
      headers: { apikey: IB.key, Authorization: "Bearer " + IB.key, "Content-Type": "application/json" },
      body: JSON.stringify({ p: p })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) {
          var e = new Error("cadastro " + r.status + " " + (j && j.message));
          if (j && /inválido|obrigatório|Escolha/.test(j.message || "")) e.amigavel = "Confira os dados: " + j.message + ".";
          throw e;
        }
        try { localStorage.removeItem(KEY + "-enviado"); } catch (e2) {}
        dados.matricula = j && j.matricula;
        return j;
      });
    });
  }

  function coleta() {
    var o = { seguradoras: SEG.filter(function (s) { return escolhidas.has(s.slug); }).map(function (s) { return s.nome; }), tipo: tipo() };
    $$("input, select", form).forEach(function (el) {
      if (!el.name || el.type === "file" || !visivel(el)) return;
      if ((el.type === "radio" || el.type === "checkbox") && !el.checked) return;
      o[el.name] = el.value;
    });
    return o;
  }

  function final(d) {
    var nome = d.tipo === "pf" ? d.nome : d.razao;
    $("#cons").innerHTML = SEG.filter(function (s) { return escolhidas.has(s.slug); }).map(function (s) {
      var c = s.consultor || {};
      return '<div class="cons"><img class="sl" src="' + (window.BR_T || root) + "assets/img/seguradoras/" + s.logo + '" alt="' + esc(s.nome) + '"><div><b>' + esc(c.nome || "Consultor " + s.nome) + "</b><small>Vai acompanhar o seu cadastro na " + esc(s.nome) + "</small></div></div>";
    }).join("");
    var msg = "Olá! Acabei de fazer o cadastro no site da BR Infinite.\n" +
      (nome ? "Nome/Razão social: " + nome + "\n" : "") + (d.cnpj ? "CNPJ: " + d.cnpj + "\n" : d.cpf ? "CPF: " + d.cpf + "\n" : "") +
      (d.susep ? "SUSEP: " + d.susep + "\n" : "") + "Seguradoras: " + d.seguradoras.join(", ") + "\n" + (d.cidade ? "Cidade: " + d.cidade + "/" + (d.uf || "") + "\n" : "") +
      (d.pedido ? "Pedido: " + d.pedido + "\n" : "") + (d.faltam && d.faltam.length ? "Documentos que vou enviar por aqui: " + d.faltam.join(", ") : "");
    $("#wa-final").href = window.BR && BR.waLink ? BR.waLink(msg) : "#";
    vai(4);
    try { localStorage.removeItem(KEY); } catch (e) {}
  }

  /* ---------- rascunho salvo no navegador ---------- */
  function salva() {
    try {
      var o = { seg: Array.from(escolhidas), socios: $$(".socio").length, campos: {} };
      $$("input, select", form).forEach(function (el) {
        if (!el.name || el.type === "file") return;
        if (el.type === "radio") { if (el.checked) o.campos[el.name] = el.value; return; }
        if (el.type === "checkbox") return;
        o.campos[el.name] = el.value;
      });
      localStorage.setItem(KEY, JSON.stringify(o));
    } catch (e) {}
  }
  function restaura() {
    var o = null; try { o = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
    var n = o && o.socios ? o.socios : 1;
    for (var i = 0; i < n; i++) addSocio();
    if (o) {
      (o.seg || []).forEach(function (s) { marca(s, true); });
      Object.keys(o.campos || {}).forEach(function (k) {
        var els = form.querySelectorAll('[name="' + k + '"]');
        els.forEach(function (el) { if (el.type === "radio") el.checked = el.value === o.campos[k]; else el.value = o.campos[k]; });
      });
    }
    var h = decodeURIComponent((location.hash || "").slice(1));
    if (h && SEG.some(function (s) { return s.slug === h; })) marca(h, true);
    $("#transf").hidden = !($('input[name="pedido"]:checked') || {}).value || $('input[name="pedido"]:checked').value !== "Transferência";
    aplicaTipo(); mix();
  }
  pick.addEventListener("click", aplicaTipo);
  restaura();

  /* documentos por seguradora: agora numa página própria (../documentos/) */
})();
