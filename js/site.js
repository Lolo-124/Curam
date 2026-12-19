/* ===========================================================================
   CURAM · site.js — shared behaviour, loaded on every page
     swipe helper · mirrored sections · blur-in · Esc key · theme toggle · tabs ·
     step check-off · sub-tabs · accordions/toggles · scroll-spy · dock
   Page-only scripts sit beside it in js/ and are listed per page in src/pages.json.

   Markup contracts (nothing here is tied to a page):
     .pnav[data-tabs] button[data-t="x"]   ↔  #t-x            top tabs
     .subtabs button[data-s="y"]           ↔  #s-y            sub-tabs (sibling panels)
     .coll > button                        opens the next div
     [data-x="open .card"]                 toggles .open on the closest .card
     .progress + .plabel + .steps          checkable steps with progress
   =========================================================================== */
(() => {
  "use strict";

  /* ---------- 0 · helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- 1 · shared behaviour ---------- */

  // sideways swipe → page scroll, for the scroll-driven wheels (wheel.js, swatch-wheel.js);
  // ratio() = page pixels per swiped pixel
  window.swipeScroll = (el, ratio) => {
    let x0 = null, y0 = 0, s0 = 0, side = false;
    el.addEventListener("touchstart", (e) => {
      [x0, y0, s0, side] = [e.touches[0].clientX, e.touches[0].clientY, scrollY, false];
    }, { passive: true });
    el.addEventListener("touchmove", (e) => {
      if (x0 === null) return;
      const dx = e.touches[0].clientX - x0;
      if (!side && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.touches[0].clientY - y0)) side = true;
      if (side) scrollTo(0, s0 - dx * ratio());
    }, { passive: true });
    el.addEventListener("touchend", () => (x0 = null), { passive: true });
  };

  // mirrored sections: an h2.flip puts its heading on the right and its content on the left,
  // up to the next divider (the .flip class is passed on to the blocks that follow it)
  $$(".doc > .panel > h2.flip").forEach((h) => {
    for (let n = h.nextElementSibling; n && n.tagName !== "HR" && !n.classList.contains("panel"); n = n.nextElementSibling)
      n.classList.add("flip");
  });

  // blur-in as blocks scroll into view (skipped for reduced motion; print shows everything)
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -6% 0px", threshold: 0.01 },
    );
    const blocks = $$(".doc > *, .doc > .panel > *").filter((x) => !x.classList.contains("panel"));
    document.documentElement.classList.add("rv-on");
    blocks.forEach((b) => {
      b.classList.add("rv");
      io.observe(b);
    });
  }

  // Esc → back to the index (not while typing)
  addEventListener("keydown", (e) => {
    const home = $("[data-home]");
    if (
      e.key === "Escape" &&
      home &&
      !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)
    )
      location.href = home.href;
  });

  // theme toggle — each page's <head> script has already set <html data-theme>
  $$(".theme-toggle").forEach((b) =>
    b.addEventListener("click", () => {
      const next =
        document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem("theme", next);
      } catch {}
      const m = $('meta[name="theme-color"]');
      if (m) m.content = next === "dark" ? "#151515" : "#f2f2f2";
    }),
  );

  // top tabs — the hash keeps the tab on reload; other modules listen for the "tab" event
  const tabs = $$(".pnav[data-tabs] button");
  const showTab = (b) => {
    tabs.forEach((x) => x.classList.toggle("active", x === b));
    const p = document.getElementById("t-" + b.dataset.t);
    if (p)
      $$(":scope > .panel", p.parentElement).forEach((x) =>
        x.classList.toggle("active", x === p),
      );
    scrollTo({ top: 0, behavior: "smooth" });
    history.replaceState(null, "", "#" + b.dataset.t);
    document.dispatchEvent(new CustomEvent("tab", { detail: b.dataset.t }));
  };
  tabs.forEach((b) => b.addEventListener("click", () => showTab(b)));
  // in-text links to another tab: <a href="#tab" data-tab>
  $$("a[data-tab]").forEach((a) =>
    a.addEventListener("click", (e) => {
      const b = tabs.find((x) => x.dataset.t === a.getAttribute("href").slice(1));
      if (b) { e.preventDefault(); showTab(b); }
    }),
  );
  const fromHash = tabs.find((b) => b.dataset.t === location.hash.slice(1));
  if (fromHash) showTab(fromHash);
  else if (location.hash.length > 1) {
    const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const pn = el && el.closest(".panel");
    const b = pn && tabs.find((x) => "t-" + x.dataset.t === pn.id);
    if (b) {
      showTab(b);
      history.replaceState(null, "", "#" + el.id);
      setTimeout(() => el.scrollIntoView(), 60);
    }
  }

  // check-off steps with a progress bar: .progress + .plabel + .steps
  // Ticks are remembered for the rest of the day (localStorage "sc.steps"), then start fresh.
  const saved = (() => {
    const day = new Date().toLocaleDateString("en-CA");
    let d;
    try {
      d = JSON.parse(localStorage.getItem("sc.steps"));
    } catch {}
    if (!d || d.day !== day) d = { day, done: {} };
    return {
      get: (k) => d.done[k] || [],
      set(k, v) {
        d.done[k] = v;
        try {
          localStorage.setItem("sc.steps", JSON.stringify(d));
        } catch {}
      },
    };
  })();
  const stepLists = $$(".steps");
  const steps = (g) => {
    const label = g.previousElementSibling;
    if (!label || !label.classList.contains("plabel")) return;
    const fill = $("i", label.previousElementSibling);
    const all = $$(".step", g);
    const key = `${location.pathname.split("/").pop()}#${stepLists.indexOf(g)}`;
    g.update = () => {
      const n = $$(".step.done", g).length;
      fill.style.width = (n / all.length) * 100 + "%";
      label.textContent = `${n} / ${all.length} steps done`;
      saved.set(
        key,
        all.flatMap((s, i) => (s.classList.contains("done") ? [i] : [])),
      );
    };
    saved.get(key).forEach((i) => all[i] && all[i].classList.add("done"));
    g.update();
    all.forEach((s) =>
      s.addEventListener(
        "click",
        () => (s.classList.toggle("done"), g.update()),
      ),
    );
  };
  stepLists.forEach(steps);

  // sub-tabs — a bar with [data-reset] clears step progress in the panels it hides
  $$(".subtabs").forEach((bar) => {
    bar.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      $$("button", bar).forEach((x) => x.classList.toggle("active", x === b));
      $$(":scope > .panel", bar.parentElement).forEach((p) => {
        const on = p.id === "s-" + b.dataset.s;
        p.classList.toggle("active", on);
        if (!on && "reset" in bar.dataset)
          $$(".steps", p).forEach(
            (g) => (
              g
                .querySelectorAll(".done")
                .forEach((s) => s.classList.remove("done")),
              g.update && g.update()
            ),
          );
      });
    });
  });

  // accordions and generic toggles
  document.addEventListener("click", (e) => {
    const acc = e.target.closest(".coll > button");
    if (acc) return acc.parentElement.classList.toggle("open");
    const t = e.target.closest("[data-x]");
    if (!t) return;
    const [cls, ...sel] = t.dataset.x.split(" ");
    const el = sel.length ? t.closest(sel.join(" ")) : t;
    const on = el.classList.toggle(cls);
    if (t.hasAttribute("aria-expanded")) t.setAttribute("aria-expanded", on);
  });

  // make click-only toggles (cards etc.) reachable by keyboard: focusable, announced as buttons, Enter/Space
  $$("[data-x]:not(button):not(a)").forEach((t) => {
    const [cls, ...sel] = t.dataset.x.split(" ");
    const el = sel.length ? t.closest(sel.join(" ")) : t;
    t.tabIndex = 0;
    t.setAttribute("role", "button");
    t.setAttribute("aria-expanded", !!(el && el.classList.contains(cls)));
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const t = e.target.closest("[data-x]");
    if (!t || t !== e.target || t.matches("button, a")) return;
    e.preventDefault();
    t.click();
  });

  // scroll-spy for in-page anchor navs (.pnav without data-tabs)
  const links = $$(".pnav:not([data-tabs]) a");
  if (links.length && "IntersectionObserver" in window) {
    const byId = Object.fromEntries(
      links.map((l) => [l.getAttribute("href").slice(1), l]),
    );
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          const l = e.isIntersecting && byId[e.target.id];
          if (!l) return;
          $$("a", l.closest(".pnav")).forEach((x) =>
            x.classList.toggle("active", x === l),
          );
          const nav = l.closest(".pnav");
          if (
            l.offsetLeft < nav.scrollLeft ||
            l.offsetLeft > nav.scrollLeft + nav.clientWidth - 80
          )
            nav.scrollTo({
              left: Math.max(0, l.offsetLeft - 40),
              behavior: "smooth",
            });
        }),
      { rootMargin: "-12% 0px -75% 0px" },
    );
    $$(".doc h1[id]").forEach((h) => io.observe(h));
  }

  // dock — back · pill that mirrors the page's tabs · prev/next arrows
  const dockSel = [".pnav[data-tabs] button", "#tabs button", ".pnav a"].find(
    (s) => $(s),
  );
  if (dockSel) {
    const query = () => $$(dockSel);
    let items = query();
    const home = $("[data-home]");
    const dock = document.createElement("div");
    dock.className = "dock";
    dock.innerHTML = `<a class="dock-home" href="${home ? home.getAttribute("href") : "../index.html"}" aria-label="Back to index">&larr;</a>
      <div class="dock-pill"><div class="dock-row"><span class="dock-prev"></span><span class="dock-cur"></span><span class="dock-next"></span></div><div class="dock-dashes"></div></div>
      <div class="dock-arrows"><button class="dock-up" aria-label="Previous section">&uarr;</button><button class="dock-down" aria-label="Next section">&darr;</button></div>`;
    document.body.append(dock);
    const [prev, cur, next, dashes, up, down] = [
      ".dock-prev",
      ".dock-cur",
      ".dock-next",
      ".dock-dashes",
      ".dock-up",
      ".dock-down",
    ].map((s) => $(s, dock));
    const label = (el) =>
      [...el.childNodes]
        .filter((n) => n.nodeType === 3 || n.tagName === "SPAN")
        .map((n) => n.textContent)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim() || el.textContent.trim();
    const at = () => Math.max(0, items.findIndex((el) => el.classList.contains("active")));
    const go = (i) => items[i] && items[i].click();
    const render = () => {
      if (!items.length) return;
      const c = at();
      prev.textContent = c > 0 ? label(items[c - 1]) : "";
      cur.textContent = label(items[c]);
      next.textContent = c < items.length - 1 ? label(items[c + 1]) : "";
      if (dashes.children.length !== items.length) {
        dashes.replaceChildren(
          ...items.map((_, i) =>
            Object.assign(document.createElement("i"), {
              onclick: () => go(i),
            }),
          ),
        );
      }
      [...dashes.children].forEach((d, i) => d.classList.toggle("on", i === c));
      up.disabled = c === 0;
      down.disabled = c === items.length - 1;
    };
    up.onclick = prev.onclick = () => go(at() - 1);
    down.onclick = next.onclick = () => go(at() + 1);
    // swipe the pill sideways to change tab
    let sx = null;
    const pill = $(".dock-pill", dock);
    pill.addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true });
    pill.addEventListener("touchend", (e) => {
      const dx = sx === null ? 0 : e.changedTouches[0].clientX - sx;
      sx = null;
      if (Math.abs(dx) > 40) go(at() + (dx < 0 ? 1 : -1));
    });
    new MutationObserver(() => ((items = query()), render())).observe($(".pnav") || document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class"],
    });
    render();
  }
})();
