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
    loader.innerHTML = '<div class="in"><svg viewBox="0 0 600 260"><path pathLength="1" d="M300 130C370 26 562 18 562 130S370 234 300 130 38 18 38 130s192 104 262 0z"/></svg><img src="' + root + 'assets/img/logo-br-infinite-branco.png" alt=""></div>';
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
    $$(".hero2 h1, .hero h1, .big, .finale h2, .panel3 h3").forEach(splitWords);
    $$(".hero2 .pic:not(.infx), .hero .photo, .fronts .ph").forEach(function (p) { p.classList.add("reveal"); });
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
      var r = mani.getBoundingClientRect(), p = clamp(-r.top / (r.height - vh), 0, 1), n = Math.round(p * 1.2 * maniWords.length);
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
    $$(".split").forEach(function (el, k) {
      if (el.closest(".hero2, .hero")) { el.style.setProperty("--d", (120 + k * 60) + "ms"); requestAnimationFrame(function () { el.classList.add("on"); }); }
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
