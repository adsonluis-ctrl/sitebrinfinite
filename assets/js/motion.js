/* BR Infinite — movimento cinematográfico. Sem bibliotecas.
   Respeita "reduzir movimento": nesse caso mostra tudo parado e legível. */
(function () {
  var D = document, H = D.documentElement, W = window;
  var reduce = W.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = W.matchMedia("(pointer: fine)").matches;
  if (reduce) H.classList.add("reduce");
  var INF = 'M300 130C370 26 562 18 562 130S370 234 300 130 38 18 38 130s192 104 262 0z';
  var root = (D.querySelector('script[src*="motion.js"]').getAttribute("src") || "").replace(/assets\/js\/motion\.js.*$/, "");

  function $$(s, c) { return Array.prototype.slice.call((c || D).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- preloader (só na primeira visita da sessão) e cortina entre páginas ---------- */
  var seen = false; try { seen = sessionStorage.getItem("bri-intro") === "1"; } catch (e) {}
  var cameByLink = false; try { cameByLink = sessionStorage.getItem("bri-nav") === "1"; sessionStorage.removeItem("bri-nav"); } catch (e) {}
  var loader = null;
  if (!reduce && D.body.hasAttribute("data-intro") && !seen) {
    loader = D.createElement("div");
    loader.className = "loader";
    loader.innerHTML = '<svg viewBox="0 0 600 260"><path pathLength="1" d="' + INF + '"/></svg><img src="' + root + 'assets/img/logo-br-infinite-branco.png" alt=""><span class="cnt">00</span>';
    D.body.appendChild(loader);
    var cnt = loader.querySelector(".cnt"), t0 = performance.now();
    (function tick(t) { var p = clamp((t - t0) / 2000, 0, 1); cnt.textContent = String(Math.round(p * 100)).padStart(2, "0"); if (p < 1) requestAnimationFrame(tick); })(t0);
    try { sessionStorage.setItem("bri-intro", "1"); } catch (e) {}
  }
  var curtain = null;
  if (!reduce) {
    curtain = D.createElement("div");
    curtain.className = "curtain" + (cameByLink ? " cover" : "");
    curtain.innerHTML = '<svg viewBox="0 0 600 260"><path d="' + INF + '"/></svg>';
    D.body.appendChild(curtain);
  }
  function start() {
    if (loader) {
      setTimeout(function () { loader.classList.add("out"); setTimeout(go, 350); setTimeout(function () { loader.remove(); }, 1300); }, 2100);
    } else if (curtain && cameByLink) {
      requestAnimationFrame(function () { curtain.classList.add("lift"); setTimeout(function () { curtain.className = "curtain"; }, 700); go(); });
    } else go();
  }
  // troca de página com cortina
  if (curtain) D.addEventListener("click", function (e) {
    var a = e.target.closest("a"); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    var href = a.getAttribute("href"); if (!href || href.charAt(0) === "#" || a.target === "_blank" || a.hasAttribute("download") || a.hasAttribute("data-broker") || a.hasAttribute("data-wa") || a.hasAttribute("data-email")) return;
    var u; try { u = new URL(a.href, location.href); } catch (er) { return; }
    if (u.origin !== location.origin || /^mailto|^tel/.test(href)) return;
    if (u.pathname === location.pathname && u.hash) return;
    e.preventDefault();
    try { sessionStorage.setItem("bri-nav", "1"); } catch (er) {}
    curtain.className = "curtain"; void curtain.offsetWidth; curtain.classList.add("cover");
    setTimeout(function () { location.href = u.href; }, 560);
  });
  W.addEventListener("pageshow", function (e) { if (e.persisted && curtain) curtain.className = "curtain"; });

  /* ---------- texto palavra a palavra ---------- */
  function split(el) {
    var i = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/), frag = D.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(D.createTextNode(" ")); return; }
            var w = D.createElement("span"); w.className = "w";
            var s = D.createElement("span"); s.textContent = p; s.style.setProperty("--i", i++);
            w.appendChild(s); frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== "BR") walk(n);
      });
    })(el);
    el.classList.add("split");
  }

  /* ---------- revelar ao entrar na tela ---------- */
  var io = "IntersectionObserver" in W && !reduce ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var t = e.target;
      t.classList.add(t.classList.contains("split") ? "on" : "in");
      if (t.hasAttribute("data-count")) count(t);
      io.unobserve(t);
    });
  }, { threshold: .15, rootMargin: "0px 0px -6% 0px" }) : null;
  function watch(el) { if (io) io.observe(el); else { el.classList.add("in", "on"); if (el.hasAttribute("data-count")) count(el, true); } }

  /* ---------- contadores ---------- */
  function count(el, now) {
    var end = parseFloat(el.getAttribute("data-count")), pre = el.getAttribute("data-pre") || "", suf = el.getAttribute("data-suf") || "";
    var out = el.querySelector(".v") || el;
    if (now || reduce) { out.textContent = pre + end + suf; return; }
    var t0 = performance.now(), dur = 1800;
    (function f(t) { var p = clamp((t - t0) / dur, 0, 1), k = 1 - Math.pow(1 - p, 4); out.textContent = pre + Math.round(end * k) + suf; if (p < 1) requestAnimationFrame(f); })(t0);
  }

  /* ---------- rolagem: um laço só ---------- */
  var top = D.querySelector(".top"), prog = D.createElement("div"); prog.className = "progress"; D.body.appendChild(prog);
  var hero = D.querySelector(".cine"), mani = D.querySelector(".mani"), flow = D.querySelector(".flow"), panels = $$(".panel3"), pars = $$("[data-par]");
  var maniWords = [], flowItems = flow ? $$("li", flow) : [];
  var lastY = 0, ticking = false;
  function onScroll() {
    var y = W.scrollY, vh = W.innerHeight, dh = H.scrollHeight - vh;
    prog.style.setProperty("--sp", dh > 0 ? y / dh : 0);
    if (top) {
      top.classList.toggle("solid", y > 40 || !top.classList.contains("over"));
      top.classList.toggle("hide", y > 500 && y > lastY + 4 && !top.querySelector("details[open]"));
      if (y < lastY - 4 || y < 500) top.classList.remove("hide");
    }
    lastY = y;
    if (reduce) return;
    if (hero) hero.style.setProperty("--hp", clamp(y / vh, 0, 1).toFixed(4));
    if (mani) {
      if (!maniWords.length) maniWords = $$(".mani p span");
      var r = mani.getBoundingClientRect(), p = clamp(-r.top / (r.height - vh), 0, 1);
      var n = Math.round(p * 1.15 * maniWords.length);
      maniWords.forEach(function (w, i) { w.classList.toggle("lit", i < n); });
    }
    if (flow) {
      var fr = flow.getBoundingClientRect(), fp = clamp((vh * .75 - fr.top) / (fr.height + vh * .2), 0, 1);
      flow.style.setProperty("--fp", fp.toFixed(3));
      flowItems.forEach(function (li, i) { li.classList.toggle("lit", fp >= i / flowItems.length + .02); });
    }
    if (panels.length && W.innerWidth > 820) panels.forEach(function (pn, i) {
      var nx = panels[i + 1]; if (!nx) return;
      var a = pn.getBoundingClientRect(), b = nx.getBoundingClientRect();
      pn.style.setProperty("--sk", clamp((a.bottom - b.top) / a.height, 0, 1).toFixed(3));
    });
    pars.forEach(function (el) {
      var rr = el.getBoundingClientRect(); if (rr.bottom < -200 || rr.top > vh + 200) return;
      var c = (rr.top + rr.height / 2 - vh / 2) / vh;
      el.style.transform = "translate3d(0," + (c * parseFloat(el.getAttribute("data-par")) * 100).toFixed(1) + "px,0)";
    });
  }
  W.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { onScroll(); ticking = false; }); } }, { passive: true });
  W.addEventListener("resize", onScroll);

  /* ---------- depoimentos em cena ---------- */
  function scenes() {
    $$("[data-scene]").forEach(function (box) {
      var figs = $$("figure", box), dots = box.parentNode.querySelector(".dots"), i = 0, timer, dur = 8000;
      if (!figs.length || !dots) return;
      dots.style.setProperty("--dur", dur + "ms");
      dots.innerHTML = figs.map(function (f, k) { return '<button type="button" aria-label="Depoimento ' + (k + 1) + '"></button>'; }).join("");
      var bs = $$("button", dots);
      function show(k) {
        figs.forEach(function (f, j) { f.classList.toggle("on", j === k); f.setAttribute("aria-hidden", j !== k); });
        bs.forEach(function (b, j) { b.classList.remove("on"); if (j === k) { void b.offsetWidth; b.classList.add("on"); } });
        i = k; clearTimeout(timer); if (!reduce) timer = setTimeout(function () { show((i + 1) % figs.length); }, dur);
      }
      bs.forEach(function (b, k) { b.addEventListener("click", function () { show(k); }); });
      show(0);
    });
  }

  /* ---------- mouse: cursor, botões magnéticos, brilho e inclinação ---------- */
  function mouse() {
    if (!fine || reduce) return;
    var cur = D.createElement("div"); cur.className = "cur"; D.body.appendChild(cur);
    var mx = -100, my = -100, cx = -100, cy = -100;
    D.addEventListener("mousemove", function (e) { mx = e.clientX; my = e.clientY; cur.classList.add("on"); }, { passive: true });
    D.addEventListener("mouseleave", function () { cur.classList.remove("on"); });
    (function loop() { cx += (mx - cx) * .2; cy += (my - cy) * .2; cur.style.transform = "translate3d(" + cx + "px," + cy + "px,0)"; requestAnimationFrame(loop); })();
    D.addEventListener("mouseover", function (e) { cur.classList.toggle("big", !!e.target.closest(".segs2 a,.marq a,.photo,.panel3 .v,.ofc>div")); });
    $$(".btn").forEach(function (b) {
      b.addEventListener("mousemove", function (e) { var r = b.getBoundingClientRect(); b.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * .22) + "px," + ((e.clientY - r.top - r.height / 2) * .3) + "px)"; });
      b.addEventListener("mouseleave", function () { b.style.transform = ""; });
    });
    $$(".segs2 a").forEach(function (a) {
      a.addEventListener("mousemove", function (e) { var r = a.getBoundingClientRect(); a.style.setProperty("--mx", (e.clientX - r.left) + "px"); a.style.setProperty("--my", (e.clientY - r.top) + "px"); });
    });
    $$(".dark").forEach(function (s) {
      var g = s.querySelector(".glow"); if (!g) return;
      s.addEventListener("mousemove", function (e) { var r = s.getBoundingClientRect(); g.style.setProperty("--gx", ((e.clientX - r.left) / r.width * 100) + "%"); g.style.setProperty("--gy", ((e.clientY - r.top) / r.height * 100) + "%"); });
    });
    $$(".mock").forEach(function (m) {
      var s = m.querySelector(".scr");
      m.addEventListener("mousemove", function (e) { var r = m.getBoundingClientRect(); s.style.setProperty("--ry", ((e.clientX - r.left) / r.width - .5) * 16 + "deg"); s.style.setProperty("--rx", -((e.clientY - r.top) / r.height - .5) * 12 + "deg"); });
      m.addEventListener("mouseleave", function () { s.style.removeProperty("--ry"); s.style.removeProperty("--rx"); });
    });
  }

  /* ---------- montar ---------- */
  function prepare() {
    // manifesto: cada palavra vira um span que acende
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
          } else if (n.nodeType === 1) { walk(n, gold || n.tagName === "EM"); if (n.tagName === "EM") n.replaceWith.apply(n, Array.prototype.slice.call(n.childNodes)); }
        });
      })(p, false);
    });
    // títulos: palavra a palavra
    $$(".cine h1, .hero h1, .big, .finale h2, [data-split]").forEach(function (el) { if (!reduce) split(el); });
    // atrasos em cascata entre irmãos
    $$(".rv").forEach(function (el) {
      var sibs = $$(":scope > .rv", el.parentNode), k = sibs.indexOf(el);
      if (k > 0) el.style.setProperty("--rd", Math.min(k, 6) * 90 + "ms");
    });
    // traços do infinito desenham
    $$(".traco").forEach(function (s) { var p = s.querySelector("path"); if (p) { p.setAttribute("pathLength", "1"); s.classList.add("draw"); } });
    // fotos com máscara e parallax
    $$(".photo, .bento .tall .pic").forEach(function (p) { p.classList.add("rv-img"); });
  }
  function go() {
    $$(".split").forEach(function (el, k) {
      if (el.closest(".cine, .hero")) { el.style.setProperty("--d", (300 + k * 80) + "ms"); requestAnimationFrame(function () { el.classList.add("on"); }); }
      else if (el.closest(".scene")) el.classList.add("on");
      else watch(el);
    });
    $$(".rv, .rv-img, .traco.draw, [data-count], .mock").forEach(watch);
    onScroll();
  }

  if (!reduce) prepare();
  scenes(); mouse(); onScroll();
  if (D.readyState === "complete") start(); else W.addEventListener("load", start);
  // segurança: se a página demorar para carregar, mostra assim mesmo
  setTimeout(function () { if (!D.querySelector(".split.on, .rv.in")) { start = function () {}; go(); if (loader) loader.classList.add("out"); if (curtain) curtain.className = "curtain"; } }, 4500);
})();
