/* ===========================================================================
   CURAM · natal-wheel.js — page 15 (Natal Chart & Calendar)
   Turns each long tab into a two-ring wheel, like an emotion wheel:
     inner ring = the numbered sections (I, II, III …)
     outer ring = that section's sub-parts (A.1, A.2 …)
   Click a segment and its text opens beside the wheel, with the sub-parts as
   tabs. The text itself stays in the page HTML — this file only moves it.
   =========================================================================== */
(() => {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const PAL = [
    ["var(--accent)", "#f2f2f2"],
    ["color-mix(in srgb, var(--slate) 50%, #f2f2f2)", "#151515"],
    ["var(--navy)", "#f2f2f2"],
    ["var(--slate)", "#151515"],
    ["#151515", "#f2f2f2"],
    ["color-mix(in srgb, var(--accent) 38%, #f2f2f2)", "#151515"],
  ];
  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const pt = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
  const arc = (r0, r1, a0, a1) => {
    const [x0, y0] = pt(r1, a0), [x1, y1] = pt(r1, a1), [x2, y2] = pt(r0, a1), [x3, y3] = pt(r0, a0);
    const big = a1 - a0 > Math.PI ? 1 : 0;
    return `M${x0},${y0}A${r1},${r1} 0 ${big} 1 ${x1},${y1}L${x2},${y2}A${r0},${r0} 0 ${big} 0 ${x3},${y3}Z`;
  };
  const clean = (s) => s.replace(/\s+/g, " ").trim();
  const shortTitle = (s) => clean(s).replace(/\s*\([^)]*\)\s*/g, " ").trim();

  document.querySelectorAll(".doc > .panel").forEach((panel) => {
    const kids = [...panel.children];
    const firstH1 = kids.findIndex((n) => n.tagName === "H1");
    if (firstH1 < 0) return;
    const groups = [];
    let g = null;
    let cur = null;
    kids.slice(firstH1).forEach((n) => {
      if (n.tagName === "H1") {
        g = { h1: n, intro: [], subs: [] };
        groups.push(g);
        cur = g.intro;
      } else if (n.tagName === "H2") {
        const s = { h2: n, nodes: [] };
        g.subs.push(s);
        cur = s.nodes;
      } else cur.push(n);
    });
    // preface (before first h1): the contents strip is replaced by the wheel
    kids.slice(0, firstH1).forEach((n) => {
      if (n.matches("nav.toc, .toc")) n.style.display = "none";
    });
    const total = groups.length;
    groups.forEach((gr, i) => {
      const t = clean(gr.h1.textContent);
      const m = t.match(/^([IVXLC]+)\.\s*(.*)$/);
      gr.roman = m ? m[1] : String(i + 1);
      gr.title = m ? m[2] : t;
      gr.subs.forEach((s, k) => {
        const tt = clean(s.h2.textContent);
        const mm = tt.match(/^([A-Z]\.\d+)\s+(.*)$/);
        s.code = mm ? mm[1] : String(k + 1);
        s.title = shortTitle(mm ? mm[2] : tt);
      });
    });

    /* ---- shell ---- */
    const nw = document.createElement("div");
    nw.className = "nw";
    nw.innerHTML = `
      <div class="nw-wheel"><svg viewBox="-300 -300 600 600" role="group" aria-label="Sections of this tab"></svg>
        <p class="nw-hint">Inner ring · sections &nbsp;/&nbsp; outer ring · parts</p></div>
      <div class="nw-read" aria-live="polite">
        <div class="nw-eyebrow"></div>
        <h2 class="nw-title"></h2>
        <div class="nw-tabs" role="tablist"></div>
        <div class="nw-body"></div>
        <div class="nw-pg"><button type="button" class="nw-prev"></button><button type="button" class="nw-next"></button></div>
      </div>`;
    const store = document.createElement("div");
    store.className = "nw-store";
    kids[firstH1].before(nw);
    nw.after(store);
    kids.slice(firstH1).forEach((n) => store.appendChild(n));

    const svg = nw.querySelector("svg");
    const body = nw.querySelector(".nw-body");
    const tabs = nw.querySelector(".nw-tabs");
    const flat = [];
    groups.forEach((gr, gi) => {
      if (gr.intro.some((n) => clean(n.textContent) || n.querySelector("table"))) flat.push([gi, -1]);
      gr.subs.forEach((_, si) => flat.push([gi, si]));
      if (!gr.subs.length && !flat.some((f) => f[0] === gi)) flat.push([gi, -1]);
    });

    /* ---- wheel ---- */
    const weights = groups.map((gr) => Math.max(2.4, gr.subs.length));
    const W = weights.reduce((a, b) => a + b, 0);
    const GAP = 0.012;
    let a = -Math.PI / 2;
    const segs = [];
    const R = { i0: 72, i1: 156, o0: 162, o1: 264 };
    groups.forEach((gr, gi) => {
      const span = (weights[gi] / W) * Math.PI * 2;
      const [bg, fg] = PAL[gi % PAL.length];
      const wrap = el("g", { class: "nw-g", style: `--sc:${bg};--fg:${fg}` }, svg);
      const inner = el("path", { class: "nw-seg in", d: arc(R.i0, R.i1, a + GAP, a + span - GAP), tabindex: 0, role: "button", "aria-label": `${gr.roman}. ${gr.title}` }, wrap);
      el("title", {}, inner).textContent = `${gr.roman}. ${gr.title}`;
      const [lx, ly] = pt((R.i0 + R.i1) / 2, a + span / 2);
      const lt = el("text", { class: "nw-lab in", x: lx, y: ly, "text-anchor": "middle", "dominant-baseline": "central" }, wrap);
      lt.textContent = gr.roman;
      lt.style.fontSize = Math.max(13, Math.min(26, ((span * (R.i0 + R.i1)) / 2 / (gr.roman.length * 0.7)) * 0.8)) + 'px';
      segs.push({ gi, si: -1, path: inner, lab: lt, g: wrap });
      inner.addEventListener("click", () => select(gi, -1, true));
      const n = Math.max(1, gr.subs.length);
      for (let k = 0; k < n; k++) {
        const a0 = a + (span / n) * k, a1 = a + (span / n) * (k + 1);
        const sub = gr.subs[k];
        const p = el("path", { class: "nw-seg out" + (sub ? "" : " ghost"), d: arc(R.o0, R.o1, a0 + GAP, a1 - GAP), tabindex: 0, role: "button", "aria-label": sub ? `${sub.code} ${sub.title}` : `${gr.roman}. ${gr.title}` }, wrap);
        el("title", {}, p).textContent = sub ? `${sub.code} · ${sub.title}` : gr.title;
        let t2 = null;
        if (sub) {
          const [x, y] = pt((R.o0 + R.o1) / 2, (a0 + a1) / 2);
          t2 = el("text", { class: "nw-lab out", x, y, "text-anchor": "middle", "dominant-baseline": "central" }, wrap);
          t2.textContent = sub.code;
        }
        segs.push({ gi, si: sub ? k : -1, path: p, lab: t2, g: wrap, outer: true });
        p.addEventListener("click", () => select(gi, sub ? k : -1, true));
      }
      a += span;
    });
    el("circle", { class: "nw-core", r: 66 }, svg);
    const c1 = el("text", { class: "nw-c1", y: -6, "text-anchor": "middle" }, svg);
    const c2 = el("text", { class: "nw-c2", y: 22, "text-anchor": "middle" }, svg);
    svg.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.target.dispatchEvent(new MouseEvent("click"));
      }
    });

    /* ---- reading pane ---- */
    const park = () => [...body.childNodes].forEach((n) => store.appendChild(n));
    function select(gi, si, scroll) {
      const gr = groups[gi];
      const hasIntro = flat.some((f) => f[0] === gi && f[1] === -1);
      if (si === -1 && !hasIntro && gr.subs.length) si = 0;
      park();
      nw.querySelector(".nw-eyebrow").textContent = `${gr.roman} / ${groups[total - 1].roman}`;
      nw.querySelector(".nw-title").textContent = gr.title;
      tabs.innerHTML = "";
      if (gr.subs.length) {
        const mk = (label, k) => {
          const b = document.createElement("button");
          b.type = "button";
          b.setAttribute("role", "tab");
          b.className = "nw-tab" + (k === si ? " on" : "");
          b.textContent = label;
          b.addEventListener("click", () => select(gi, k, false));
          tabs.appendChild(b);
        };
        if (hasIntro) mk("Overview", -1);
        gr.subs.forEach((s, k) => mk(`${s.code} ${s.title}`, k));
      }
      if (si === -1) gr.intro.forEach((n) => body.appendChild(n));
      else {
        body.appendChild(gr.subs[si].h2);
        gr.subs[si].nodes.forEach((n) => body.appendChild(n));
      }
      body.scrollTop = 0;
      segs.forEach((s) => {
        const on = s.gi === gi && (s.outer ? (si === -1 ? s.si === -1 : s.si === si) : true);
        const grp = s.gi === gi;
        s.path.classList.toggle("on", s.outer ? on : grp);
        s.path.classList.toggle("dim", !grp);
        s.path.setAttribute("aria-pressed", String(s.outer ? on : grp));
        if (s.lab) s.lab.classList.toggle("on", s.outer ? on : grp);
      });
      c1.textContent = gr.roman;
      c2.textContent = si >= 0 ? gr.subs[si].code : "overview";
      const idx = flat.findIndex((f) => f[0] === gi && f[1] === si);
      const prev = flat[idx - 1], next = flat[idx + 1];
      const lab = (f) => (f ? (f[1] >= 0 ? `${groups[f[0]].subs[f[1]].code} ${groups[f[0]].subs[f[1]].title}` : `${groups[f[0]].roman}. ${groups[f[0]].title}`) : "");
      const pb = nw.querySelector(".nw-prev"), nb = nw.querySelector(".nw-next");
      pb.textContent = prev ? "← " + lab(prev) : "";
      nb.textContent = next ? lab(next) + " →" : "";
      pb.style.visibility = prev ? "" : "hidden";
      nb.style.visibility = next ? "" : "hidden";
      pb.onclick = () => prev && select(prev[0], prev[1], true);
      nb.onclick = () => next && select(next[0], next[1], true);
      if (scroll) {
        const r = nw.querySelector(".nw-read").getBoundingClientRect();
        if (r.top < 70 || r.top > innerHeight * 0.6) scrollTo({ top: scrollY + r.top - 110, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      }
    }

    // open at a #hash target if there is one, else the first part
    let start = [0, flat[0] ? flat[0][1] : -1];
    const id = decodeURIComponent((location.hash || "").slice(1));
    if (id) {
      groups.forEach((gr, gi) => {
        if (gr.h1.id === id) start = [gi, -1];
        gr.subs.forEach((s, si) => {
          if (s.h2.id === id) start = [gi, si];
        });
      });
    }
    select(start[0], start[1], false);
  });
})();
