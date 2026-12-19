/* Curam · swatch-wheel.js — Style & Color page.
   Turns the swatch grids in "Color DNA" and "Palette & Shades" into the same
   scroll-driven wheel as the front page: scrolling (or a sideways swipe) turns
   it right to left, a card lifts and grows on hover. One lap, then the page
   carries on below.
   The original .sw grids stay in the page (hidden), so nothing is lost
   without JavaScript or with reduced motion. */
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const TOP = 104; /* sticky top bar + tab bar */

  function lab(hex) {
    function lin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    const r = lin(parseInt(hex.slice(1, 3), 16)), g = lin(parseInt(hex.slice(3, 5), 16)), b = lin(parseInt(hex.slice(5, 7), 16));
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  }
  function rgbHex(c) {
    const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c || "");
    if (!m) return "#888888";
    return "#" + [m[1], m[2], m[3]].map(function (x) { return ("0" + (+x).toString(16)).slice(-2); }).join("");
  }
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function build(panel, defaultGroup, opts) {
    const grids = [].slice.call(panel.querySelectorAll(".sw"));
    if (!grids.length) return;
    const items = [];
    grids.forEach(function (g) {
      const h = g.previousElementSibling;
      const group = h && h.tagName === "H3" ? h.textContent.trim() : defaultGroup;
      [].slice.call(g.children).forEach(function (d) {
        const b = d.querySelector("b"), sp = d.querySelector("span");
        if (!b || !sp) return;
        const st = sp.querySelector("strong"), code = sp.querySelector("code");
        const clone = sp.cloneNode(true);
        [].slice.call(clone.querySelectorAll("strong,code")).forEach(function (n) { n.remove(); });
        const hex = code ? code.textContent.trim() : rgbHex(b.style.backgroundColor);
        items.push({
          group: group,
          name: st ? st.textContent.trim() : "",
          desc: clone.textContent.replace(/\s+/g, " ").trim(),
          hex: hex,
          color: /^#[0-9a-f]{6}$/i.test(hex) ? hex : rgbHex(b.style.backgroundColor),
        });
      });
    });
    const N = items.length;
    if (N < 2) return;

    const box = el("div", "swheel");
    box.style.setProperty("--n", N);
    const stage = el("div", "swheel-stage");
    const ring = el("div", "swheel-ring");
    const cards = items.map(function (it, i) {
      const c = el("div", "stamp" + (lab(it.color) > 0.66 ? " light" : ""));
      c.style.setProperty("--c", it.color);
      c.tabIndex = 0;
      const inn = el("div", "in");
      const n = el("div", "n");
      n.appendChild(el("span", null, it.group));
      n.appendChild(el("span", null, ("0" + (i + 1)).slice(-2) + " / " + N));
      const t = el("div", "t", it.name);
      t.appendChild(el("small", null, it.hex.toUpperCase()));
      inn.appendChild(n); inn.appendChild(el("div", "glyph")); inn.appendChild(t);
      c.appendChild(inn);
      ring.appendChild(c);
      return c;
    });
    const cap = el("div", "swheel-cap");
    cap.setAttribute("aria-live", "polite");
    const capG = el("span", "mono"), capT = el("span", "cap-t"), capD = el("p", "cap-d"), capH = el("span", "mono");
    cap.appendChild(capG); cap.appendChild(capT); cap.appendChild(capD); cap.appendChild(capH);
    stage.appendChild(ring); stage.appendChild(cap); box.appendChild(stage);

    const first = grids[0];
    const anchor = first.previousElementSibling && first.previousElementSibling.tagName === "H3" ? first.previousElementSibling : first;
    anchor.parentNode.insertBefore(box, anchor);
    if (opts && opts.centre && !window.matchMedia("(max-width: 860px)").matches) {
      /* lighting notes are pinned in the stage, to the left of the wheel */
      box.classList.add("swheel--centre");
      const lh = document.getElementById("03-how-lighting-affects-your-best-colors");
      if (lh) {
        const side = el("aside", "swheel-side");
        for (let ln = lh; ln; ) {
          const nx = ln.nextElementSibling;
          side.appendChild(ln);
          ln = nx;
        }
        box.parentNode.insertBefore(side, box.nextSibling);
      }
    }
    grids.forEach(function (g) {
      g.hidden = true;
      const h = g.previousElementSibling;
      if (h && h.tagName === "H3") h.hidden = true;
    });

    let pos = 0, target = 0, raf = 0, shown = -1, settleT = 0;

    function span() { return Math.max(1, box.offsetHeight - stage.offsetHeight); }
    function topFor(i, r) {
      return window.pageYOffset + r.top - TOP + (0.03 + 0.94 * (i / (N - 1))) * span();
    }
    function readTarget() {
      const r = box.getBoundingClientRect();
      /* 3% of the track at each end is a dwell on the first / last card, so the
         whole set is always reachable even if the page ends early */
      const p = ((TOP - r.top) / span() - 0.03) / 0.94;
      target = Math.min(1, Math.max(0, p)) * (N - 1);
    }
    function caption(i) {
      if (i === shown) return;
      shown = i;
      capG.textContent = items[i].group;
      capT.textContent = items[i].name;
      capD.textContent = items[i].desc;
      capH.textContent = items[i].hex.toUpperCase();
    }
    function layout() {
      if (!box.offsetHeight) return; /* tab not showing */
      const W = box.classList.contains("swheel--centre") ? document.documentElement.clientWidth : box.offsetWidth;
      if (box.classList.contains("swheel--centre")) {
        /* centre on the screen, not on the (off-centre) page column */
        const rr = ring.getBoundingClientRect();
        const cur = parseFloat(box.style.getPropertyValue("--shift")) || 0;
        const sh = cur + document.documentElement.clientWidth / 2 - (rr.left + rr.width / 2);
        box.style.setProperty("--shift", sh.toFixed(1) + "px");
      }
      const cw = cards[0].offsetWidth;
      const R = Math.max(W * 0.9, 520);
      const step = (cw * 1.12) / R;
      for (let i = 0; i < N; i++) {
        const o = i - pos;
        const ao = Math.abs(o), a = o * step;
        const x = R * Math.sin(a), y = R * (1 - Math.cos(a)) * 0.42;
        const s = 1 - Math.min(ao, 3) * 0.055;
        const op = Math.max(0, Math.min(1, 1 - (ao - 2.6) * 0.7));
        const c = cards[i];
        c.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) rotate(" +
          ((a * 180) / Math.PI * 0.6).toFixed(2) + "deg) scale(" + s.toFixed(3) + ")";
        c.style.opacity = op.toFixed(2);
        c.style.zIndex = String(100 - Math.round(ao * 10));
        c.style.pointerEvents = op < 0.15 ? "none" : "";
        c.style.visibility = op <= 0 ? "hidden" : "";
      }
      caption(Math.min(N - 1, Math.max(0, Math.round(pos))));
    }
    function tick() {
      raf = 0;
      pos += (target - pos) * 0.14;
      if (Math.abs(target - pos) < 0.001) pos = target;
      layout();
      if (pos !== target) raf = requestAnimationFrame(tick);
    }
    function settle() {
      const r = box.getBoundingClientRect();
      if (!box.offsetHeight || r.top > TOP || r.bottom < TOP + stage.offsetHeight - 1) return;
      const near = Math.round(target);
      if (Math.abs(target - near) < 0.02) return;
      window.scrollTo({ top: topFor(near, r), behavior: "smooth" });
    }
    function kick() {
      if (!box.offsetHeight) return;
      clearTimeout(settleT);
      settleT = setTimeout(settle, 160);
      readTarget();
      if (!raf) raf = requestAnimationFrame(tick);
    }
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    if (window.swipeScroll) swipeScroll(stage, function () {
      return (0.94 * span()) / (N - 1) / (cards[0].offsetWidth * 1.12);
    });
    if (window.ResizeObserver) new ResizeObserver(function () { readTarget(); pos = target; layout(); }).observe(box);
    box.addEventListener("focusin", function (e) {
      const i = cards.indexOf(e.target.closest && e.target.closest(".stamp"));
      if (i < 0) return;
      if (Math.abs(i - pos) < 0.5) return;
      window.scrollTo({ top: topFor(i, box.getBoundingClientRect()), behavior: "smooth" });
    });
    readTarget(); pos = target; layout();
  }

  build(document.getElementById("t-colordna"), "Colour", { centre: true });
  build(document.getElementById("t-palette"), "Signature shade");
})();
