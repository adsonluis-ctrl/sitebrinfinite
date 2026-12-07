/* BR Infinite — efeitos em versão leve.
   - Só mexe em transform/opacity; nada de blur, filtros ou textura animada.
   - A rolagem é lida uma vez por quadro, e só para os blocos que estão na tela.
   - Sem cursor personalizado. Com "reduzir movimento" ligado, tudo fica parado. */
(function () {
  var D = document, H = D.documentElement, W = window;
  var reduce = W.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = W.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (reduce) H.classList.add("reduce");
  var me = D.querySelector('script[src*="motion.js"]');
  var root = me ? me.getAttribute("src").replace(/assets\/js\/motion\.js.*$/, "") : "";

  // infinito do logo: clona o SVG que já está na página (menu) com ids novos
  function brinf(cls) {
    var src = D.querySelector("svg.brinf"); if (!src) return null;
    var c = src.cloneNode(true), id = Math.random().toString(36).slice(2, 7);
    c.setAttribute("class", cls + " brinf");
    var cp = c.querySelector("clipPath"), lg = c.querySelector("linearGradient"), g = c.querySelector("g[clip-path]"), r = c.querySelector(".bi-sh");
    if (cp) { cp.id = "bic" + id; g.setAttribute("clip-path", "url(#bic" + id + ")"); }
    if (lg) { lg.id = "big" + id; r.setAttribute("fill", "url(#big" + id + ")"); }
    return c.outerHTML;
  }
  function $$(s, c) { return Array.prototype.slice.call((c || D).querySelectorAll(s)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  var ss = { get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
             set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
             del: function (k) { try { sessionStorage.removeItem(k); } catch (e) {} } };

  /* ---------- abertura e cortina ---------- */
  var loader = null;
  if (!reduce && D.body.hasAttribute("data-intro") && ss.get("bri-intro") !== "1") {
    ss.set("bri-intro", "1");
    loader = D.createElement("div"); loader.className = "loader";
    loader.innerHTML = '<div class="in">' + (brinf("ld-inf") || "") + '<img src="' + root + 'assets/img/logo-br-infinite-branco.png" alt=""></div>';
    D.body.appendChild(loader);
  }
  // troca de página: feita pelo próprio navegador (@view-transition em motion.css)

  /* ---------- preparar ---------- */
  function splitWords(el) {
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var f = D.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { f.appendChild(D.createTextNode(" ")); return; }
            var w = D.createElement("span"), s = D.createElement("span");
            w.className = "w"; s.textContent = p; s.style.setProperty("--i", i++);
            w.appendChild(s); f.appendChild(w);
          });
          n.parentNode.replaceChild(f, n);
        } else if (n.nodeType === 1 && n.tagName !== "BR") walk(n);
      });
    })(el);
    el.classList.add("split");
  }
  if (!reduce) {
    $$(".hero2 h1, .hero h1, .ins-hero h1, .qs-hero h1, .big, .finale h2, .panel3 h3").forEach(splitWords);
    $$(".hero2 .pic:not(.infx), .hero .photo, .fronts .ph, .ins-photo").forEach(function (p) { p.classList.add("reveal"); });
    // manifesto
    $$(".mani p").forEach(function (p) {
      (function walk(node, gold) {
        Array.prototype.slice.call(node.childNodes).forEach(function (n) {
          if (n.nodeType === 3) {
            var f = D.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach(function (w) {
              if (!w) return; if (/^\s+$/.test(w)) { f.appendChild(D.createTextNode(" ")); return; }
              var s = D.createElement("span"); s.textContent = w; if (gold) s.className = "g"; f.appendChild(s);
            });
            n.parentNode.replaceChild(f, n);
          } else if (n.nodeType === 1) {
            var isEm = n.tagName === "EM"; walk(n, gold || isEm);
            if (isEm) { while (n.firstChild) n.parentNode.insertBefore(n.firstChild, n); n.remove(); }
          }
        });
      })(p, false);
    });
  }
  $$(".rv").forEach(function (el) {
    var k = $$(":scope > .rv", el.parentNode).indexOf(el);
    if (k > 0) el.style.setProperty("--rd", Math.min(k, 5) * 80 + "ms");
  });


  /* ---------- infinito do hero: o texto fica dentro da volta ----------
     Mede o bloco de texto e dimensiona o símbolo para que a volta envolva o texto.
     No celular o símbolo fica na vertical (texto na volta de cima). */
  (function () {
    var hero = D.querySelector(".hero2"), svg = hero && hero.querySelector(".infbig");
    if (!svg) return;
    var box = hero.querySelector(".wrap > div"), guide = svg.querySelector(".guide") || svg.querySelector("path");
    var geo = {};
    function measure(vert) {
      var key = vert ? "v" : "h"; if (geo[key]) return geo[key];
      var p = guide, L = p.getTotalLength(), x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (var i = 0; i <= 400; i++) {
        var pt = p.getPointAtLength(L * i / 400);
        if (vert ? pt.y > 300.5 : pt.x > 300.5) continue; // só a primeira volta
        x0 = Math.min(x0, pt.x); x1 = Math.max(x1, pt.x); y0 = Math.min(y0, pt.y); y1 = Math.max(y1, pt.y);
      }
      return (geo[key] = { w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, top: y0 });
    }
    var mode = "";
    function fit() {
      // tablet e celular: sem o infinito no hero
      if (W.innerWidth < 1024) { box.style.marginLeft = ""; hero.style.paddingTop = hero.style.paddingBottom = ""; return; }
      var vert = false, m = "h";
      var g = measure(vert);
      box.style.marginLeft = ""; hero.style.paddingTop = hero.style.paddingBottom = "";
      var r = box.getBoundingClientRect();
      // um retângulo cabe numa elipse se ela for ~1,45x maior que ele (√2 + folga)
      var k = vert ? 1.18 : 1.42, s = Math.max(r.width * k / g.w, r.height * k / g.h);
      var loopW = g.w * s, loopH = g.h * s;
      // espaço em cima e embaixo para a volta caber inteira
      var padV = Math.max(40, (loopH - r.height) / 2 + (vert ? 16 : 28));
      hero.style.paddingTop = padV + "px"; hero.style.paddingBottom = (vert ? padV * .35 : padV) + "px";
      // no computador, empurra o texto para a direita se a volta encostar na borda
      if (!vert) {
        var wr = box.parentNode.getBoundingClientRect(), need = 24 + (loopW - r.width) / 2;
        if (r.left < need) box.style.marginLeft = (need - wr.left) + "px";
      }
      r = box.getBoundingClientRect();
      var hr = hero.getBoundingClientRect();
      svg.style.right = "auto"; svg.style.transform = "none";
      svg.style.width = 600 * s + "px";
      svg.style.left = (r.left - hr.left + r.width / 2 - g.cx * s) + "px";
      svg.style.top = (r.top - hr.top + r.height / 2 - g.cy * s) + "px";
    }
    var t; W.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(fit, 120); });
    fit();
    if (D.fonts && D.fonts.ready) D.fonts.ready.then(fit);
    W.addEventListener("load", fit);
  })();


  /* menu quase transparente no topo */
  (function () {
    var top = D.querySelector(".top"); if (!top) return;
    function upd() { top.classList.toggle("at-top", W.scrollY < 24); }
    W.addEventListener("scroll", upd, { passive: true }); upd();
  })();

  /* ---------- revelar e contar ---------- */
  function count(el) {
    var end = parseFloat(el.getAttribute("data-count")), pre = el.getAttribute("data-pre") || "", out = el.querySelector(".v") || el;
    if (reduce) return;
    var t0 = performance.now();
    (function f(t) { var p = Math.min(1, (t - t0) / 1500), k = 1 - Math.pow(1 - p, 3); out.textContent = pre + Math.round(end * k); if (p < 1) requestAnimationFrame(f); })(t0);
  }
  var io = !reduce && "IntersectionObserver" in W ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var t = e.target; t.classList.add(t.classList.contains("split") ? "on" : "in");
      if (t.hasAttribute("data-count")) count(t);
      io.unobserve(t);
    });
  }, { threshold: .12, rootMargin: "0px 0px -6% 0px" }) : null;
  function watch(el) { if (io) io.observe(el); else el.classList.add("in", "on"); }

  /* ---------- rolagem: um cálculo por quadro, só do que está na tela ---------- */
  var prog = D.createElement("div"); prog.className = "progress"; D.body.appendChild(prog);
  var live = new Set(), mani = D.querySelector(".mani"), flow = D.querySelector(".flow"), panels = $$(".panel3"), pars = $$("[data-par]");
  var maniWords = mani ? $$("p span", mani) : [], flowLis = flow ? $$("li", flow) : [];
  var vio = !reduce && "IntersectionObserver" in W ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) live.add(e.target); else live.delete(e.target); });
    queue();
  }, { rootMargin: "200px 0px" }) : null;
  [mani, flow].concat(panels, pars).forEach(function (el) { if (el && vio) vio.observe(el); });

  var queued = false, vh = W.innerHeight;
  function queue() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
  function frame() {
    queued = false;
    var y = W.scrollY, dh = H.scrollHeight - vh;
    prog.style.transform = "scaleX(" + (dh > 0 ? y / dh : 0).toFixed(4) + ")";
    if (reduce) return;
    if (mani && live.has(mani)) {
      var r = mani.getBoundingClientRect(), p = clamp((vh * .9 - r.top) / (vh * .55 + r.height * .5), 0, 1), n = Math.round(p * maniWords.length);
      for (var i = 0; i < maniWords.length; i++) maniWords[i].classList.toggle("lit", i < n);
    }
    if (flow && live.has(flow)) {
      var fr = flow.getBoundingClientRect(), fp = clamp((vh * .8 - fr.top) / (fr.height + vh * .25), 0, 1);
      flow.style.setProperty("--fp", fp.toFixed(3));
      flowLis.forEach(function (li, k) { li.classList.toggle("lit", fp >= k / flowLis.length + .02); });
    }
    if (W.innerWidth > 820) for (var j = 0; j < panels.length - 1; j++) {
      if (!live.has(panels[j])) continue;
      var a = panels[j].getBoundingClientRect(), b = panels[j + 1].getBoundingClientRect();
      panels[j].style.setProperty("--sk", clamp((a.bottom - b.top) / a.height, 0, 1).toFixed(3));
    }
    pars.forEach(function (el) {
      if (!live.has(el)) return;
      var rr = el.getBoundingClientRect(), c = (rr.top + rr.height / 2 - vh / 2) / vh;
      el.style.transform = "translate3d(0," + (c * parseFloat(el.getAttribute("data-par")) * 100).toFixed(1) + "px,0)";
    });
  }
  W.addEventListener("scroll", queue, { passive: true });
  W.addEventListener("resize", function () { vh = W.innerHeight; queue(); });


  /* ---------- seguradoras: lista + painel ---------- */
  (function () {
    var rows = $$(".seg-row"), panes = $$(".seg-pane");
    if (!rows.length || !panes.length) return;
    function pick(slug) {
      rows.forEach(function (r) { r.classList.toggle("on", r.getAttribute("data-seg") === slug); });
      panes.forEach(function (p) { p.classList.toggle("on", p.getAttribute("data-seg") === slug); });
    }
    rows.forEach(function (r) {
      r.addEventListener("mouseenter", function () { pick(r.getAttribute("data-seg")); });
      r.addEventListener("focus", function () { pick(r.getAttribute("data-seg")); });
    });
  })();


  /* ---------- seguradoras girando no infinito (suave) + janela ao clicar ---------- */
  (function () {
    var orbit = D.querySelector(".orbit"); if (!orbit) return;
    var path = orbit.querySelector(".orb-inf .guide") || orbit.querySelector(".orb-inf .base"), bs = $$(".ob", orbit), infos = $$(".oi");
    var L = path.getTotalLength(), t = 0, speed = 1, target = 1, last = 0, visible = true;
    function place() {
      if (W.innerWidth < 1024) return;
      var w = orbit.clientWidth, h = orbit.clientHeight, s = w / 600, vbh = path.ownerSVGElement.viewBox.baseVal.height || 300, oy = (h - vbh * s) / 2;
      bs.forEach(function (b, i) {
        var pt = path.getPointAtLength(((t + i / bs.length) % 1) * L);
        b.style.transform = "translate3d(" + (pt.x * s).toFixed(1) + "px," + (pt.y * s + oy).toFixed(1) + "px,0)";
      });
    }
    function loop(now) {
      var dt = last ? Math.min(now - last, 50) : 0; last = now;
      speed += (target - speed) * Math.min(1, dt / 450);          // acelera e desacelera devagar
      if (visible && !reduce) t = (t + speed * dt / 90000) % 1;    // uma volta a cada 90 s
      place(); requestAnimationFrame(loop);
    }
    orbit.addEventListener("mouseenter", function () { target = .15; });
    orbit.addEventListener("mouseleave", function () { target = 1; });
    if ("IntersectionObserver" in W) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(orbit);
    requestAnimationFrame(loop);

    // janela com os detalhes da seguradora
    var modal = D.createElement("div"); modal.className = "segmodal"; modal.hidden = true;
    modal.innerHTML = '<div class="sm-box" role="dialog" aria-modal="true" aria-labelledby="sm-t"><button class="sm-x" type="button" aria-label="Fechar">×</button><div class="sm-body"></div></div>';
    D.body.appendChild(modal);
    var body = modal.querySelector(".sm-body"), opener = null;
    function open(slug, btn) {
      var info = infos.filter(function (o) { return o.getAttribute("data-seg") === slug; })[0]; if (!info) return;
      var img = btn.querySelector("img"), d = (W.SEGURADORAS || []).filter(function (x) { return x.slug === slug; })[0] || {};
      var ramos = $$(".oi-chips span", info).map(function (x) { return x.textContent; }).filter(function (x) { return x !== "Ramos a confirmar"; });
      var atende = d.pf === true ? "PF e PJ" : d.pf === false ? "Só PJ" : "A confirmar";
      var docs = d.docsOk ? (d.pjDocs || []).length : "—";
      var nome = info.querySelector("b").textContent;
      var INF = "M300 130C370 26 562 18 562 130S370 234 300 130 38 18 38 130s192 104 262 0z";
      body.innerHTML = '<div class="sm-side">' + (brinf("sm-inf") || "") + '<div class="sm-lg"><img src="' + img.getAttribute("src") + '" alt=""></div></div>' +
        '<div class="sm-main"><h3 id="sm-t">' + nome + '</h3>' +
        '<div class="sm-facts"><div><b>' + (ramos.length || "—") + '</b><small>ramos</small></div><div><b>' + atende + '</b><small>quem pode ter código</small></div><div><b>' + docs + '</b><small>documentos (PJ)</small></div></div>' +
        (ramos.length ? '<ul class="sm-ramos">' + ramos.map(function (r) { return "<li>" + r + "</li>"; }).join("") + "</ul>" : '<p class="muted">Ramos em confirmação com a seguradora.</p>') +
        '<a class="sm-cta" href="cadastro/index.html#' + slug + '">Cadastrar na ' + nome + '</a>' +
        '<div class="sm-sub"><a href="seguradoras/' + slug + '/index.html">Ver página</a><a href="documentos/index.html#' + slug + '">Documentos</a></div></div>';
      opener = btn; modal.hidden = false; requestAnimationFrame(function () { modal.classList.add("on"); });
      modal.querySelector(".sm-x").focus(); D.documentElement.style.overflow = "hidden";
    }
    function close() {
      modal.classList.remove("on"); D.documentElement.style.overflow = "";
      setTimeout(function () { modal.hidden = true; }, 280); if (opener) opener.focus();
    }
    bs.forEach(function (b) {
      b.addEventListener("click", function (e) { e.preventDefault(); open(b.getAttribute("data-seg"), b); });
    });
    modal.addEventListener("click", function (e) { if (e.target === modal || e.target.closest(".sm-x")) close(); });
    D.addEventListener("keydown", function (e) { if (e.key === "Escape" && !modal.hidden) close(); });
  })();


  /* ---------- abas que passam sozinhas ---------- */
  $$("[data-tabsx]").forEach(function (box) {
    var bs = $$(".tx-nav button", box), ps = $$(".tx-p", box), i = 0, timer, dur = 9000;
    box.style.setProperty("--txd", dur + "ms");
    function show(k) {
      i = k;
      bs.forEach(function (b, j) { b.classList.remove("on"); b.setAttribute("aria-selected", j === k); if (j === k) { void b.offsetWidth; b.classList.add("on"); } });
      ps.forEach(function (p, j) { p.classList.toggle("on", j === k); });
      clearTimeout(timer); if (!reduce) timer = setTimeout(next, dur);
    }
    function next() { if (box.classList.contains("hold")) { timer = setTimeout(next, 400); return; } show((i + 1) % bs.length); }
    bs.forEach(function (b, k) { b.addEventListener("click", function () { show(k); }); });
    box.addEventListener("mouseenter", function () { box.classList.add("hold"); });
    box.addEventListener("mouseleave", function () { box.classList.remove("hold"); });
    show(0);
  });

  /* ---------- depoimentos em cena ---------- */
  $$("[data-scene]").forEach(function (box) {
    var figs = $$("figure", box), dots = box.parentNode.querySelector(".dots"), i = 0, timer, dur = 8000;
    if (!figs.length || !dots) return;
    dots.style.setProperty("--dur", dur + "ms");
    dots.innerHTML = figs.map(function (f, k) { return '<button type="button" aria-label="Depoimento ' + (k + 1) + '"></button>'; }).join("");
    var bs = $$("button", dots);
    function show(k) {
      i = k;
      figs.forEach(function (f, j) { f.classList.toggle("on", j === k); f.setAttribute("aria-hidden", j !== k); });
      bs.forEach(function (b, j) { b.classList.remove("on"); if (j === k) { void b.offsetWidth; b.classList.add("on"); } });
      clearTimeout(timer); if (!reduce) timer = setTimeout(function () { show((i + 1) % figs.length); }, dur);
    }
    bs.forEach(function (b, k) { b.addEventListener("click", function () { show(k); }); });
    show(0);
  });

  /* ---------- mouse (sem cursor personalizado) ---------- */
  if (fine && !reduce) {
    $$(".btn").forEach(function (b) {
      b.addEventListener("mousemove", function (e) { var r = b.getBoundingClientRect(); b.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * .18).toFixed(1) + "px," + ((e.clientY - r.top - r.height / 2) * .25).toFixed(1) + "px)"; });
      b.addEventListener("mouseleave", function () { b.style.transform = ""; });
    });
    $$(".segs2 a").forEach(function (a) {
      a.addEventListener("mousemove", function (e) { var r = a.getBoundingClientRect(); a.style.setProperty("--mx", (e.clientX - r.left) + "px"); a.style.setProperty("--my", (e.clientY - r.top) + "px"); });
    });
    $$(".dark").forEach(function (s) {
      var g = s.querySelector(".glow"); if (!g) return;
      s.addEventListener("mousemove", function (e) { var r = s.getBoundingClientRect(); g.style.setProperty("--gx", (e.clientX - r.left) + "px"); g.style.setProperty("--gy", (e.clientY - r.top) + "px"); });
    });
  }

  /* ---------- começar ---------- */
  var started = false;
  function go() {
    if (started) return; started = true;
    var h2 = D.querySelector(".hero2"); if (h2) h2.classList.add("play");
    $$(".split").forEach(function (el, k) {
      if (el.closest(".hero2, .hero, .ins-hero, .qs-hero")) { el.style.setProperty("--d", (120 + k * 60) + "ms"); requestAnimationFrame(function () { el.classList.add("on"); }); }
      else watch(el);
    });
    $$(".hero2 .reveal, .hero .reveal").forEach(function (el) { requestAnimationFrame(function () { el.classList.add("in"); }); });
    $$(".rv, .reveal, .flow, [data-count]").forEach(watch);
    queue();
  }
  function start() {
    if (loader) setTimeout(function () { loader.classList.add("out"); setTimeout(go, 250); setTimeout(function () { loader.remove(); }, 1000); }, 1700);
    else go();
  }
  if (D.readyState !== "loading") start(); else D.addEventListener("DOMContentLoaded", start);
  // segurança: nunca deixar a página escondida
  setTimeout(function () { go(); if (loader) loader.classList.add("out"); }, 3500);
})();
