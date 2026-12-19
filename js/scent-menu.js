/* ===========================================================================
   CURAM · scent-menu.js — page 02, "Collection by Job" tab only

   1. MENU   The .zone blocks become a drag-to-browse menu of diamond tiles.
             Click the centred tile to open that collection.
   2. REEL   An opened collection shows its scents as a horizontal reel that
             scrolls past (wheel, drag, swipe, ← →). A ↓ button slides to a
             second reel of the pairings (blends) that use those scents.
   "All collections" (or Esc) returns to the menu.
   The scents and blends stay exactly as written in the page HTML — this file
   only rearranges them.
   =========================================================================== */
(() => {
  "use strict";
  const root = document.getElementById("t-jobs");
  if (!root) return;
  const zones = [...root.querySelectorAll(":scope > .zone")];
  if (!zones.length) return;

  const pad = (n) => String(n).padStart(2, "0");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const items = zones.map((el, i) => ({
    el,
    no: pad(i + 1),
    full: el.querySelector(".zone-title").textContent.trim(),
    title: el.querySelector(".zone-title").textContent.split(/\s[—–-]\s/)[0].trim(),
    tag: el.querySelector(".zone-desc").textContent.replace(/\s+/g, " ").trim(),
    count: el.querySelectorAll(".scent-card").length,
    blends: el.querySelectorAll(".layer-card").length,
  }));
  const N = items.length;
  items.forEach((c) => c.el.setAttribute("data-no", c.no));
  items.forEach((c) => c.el.querySelector(".zone-header").setAttribute("data-no", c.no));
  let active = 0;

  /* ======================= 1 · MENU ======================= */
  const hub = document.createElement("div");
  hub.className = "sm-hub";
  hub.innerHTML = `
    <div class="sm-stage" aria-roledescription="carousel">
      ${items
        .map(
          (c, i) => `<button type="button" class="sm-tile" data-i="${i}" aria-label="${c.title} — ${c.count} scents, ${c.blends} blends">
            <span><b class="sm-no">${c.no}</b></span></button>`,
        )
        .join("")}
    </div>
    <div class="sm-caption" aria-live="polite">
      <div class="sm-meta"></div>
      <h2 class="sm-title"></h2>
      <p class="sm-tag"></p>
      <button type="button" class="sm-open">Open collection <span aria-hidden="true">→</span></button>
    </div>
    <div class="sm-foot">
      <button type="button" class="sm-step" data-d="-1" aria-label="Previous collection">←</button>
      <div class="sm-ticks">${items.map((c, i) => `<button type="button" data-i="${i}" aria-label="${c.title}"></button>`).join("")}</div>
      <button type="button" class="sm-step" data-d="1" aria-label="Next collection">→</button>
    </div>
    <p class="sm-hint">Drag, swipe or use ← → · click the centred tile to open</p>`;

  const bar = document.createElement("div");
  bar.className = "sm-bar";
  bar.innerHTML = `
    <button type="button" class="sm-back">← All collections</button>
    <span class="sm-pos"></span>
    <span class="sm-pn">
      <button type="button" data-d="-1" aria-label="Previous collection">‹</button>
      <button type="button" data-d="1" aria-label="Next collection">›</button>
    </span>`;

  root.insertBefore(hub, root.firstChild);
  root.insertBefore(bar, zones[0]);
  root.dataset.view = "menu";

  const $ = (s, r = hub) => r.querySelector(s);
  const stage = $(".sm-stage");
  const tiles = [...hub.querySelectorAll(".sm-tile")];
  const ticks = [...hub.querySelectorAll(".sm-ticks button")];
  const wrap = (i) => (i + N) % N;

  function layout() {
    const W = stage.clientWidth;
    if (!W) return;
    const small = W < 560;
    const sx = small ? 92 : 176;
    const sy = small ? 46 : 68;
    const S = small ? 80 : 128;
    stage.style.setProperty("--s", S + "px");
    stage.style.setProperty("--ang", -Math.atan2(sy, sx) + "rad");
    stage.style.setProperty("--off", S * 1.32 + "px");
    tiles.forEach((t, i) => {
      const d = i - active;
      const a = Math.abs(d);
      t.style.setProperty("--x", d * sx + "px");
      t.style.setProperty("--y", -d * sy + "px");
      t.style.setProperty("--k", d === 0 ? 1.42 : 1);
      t.style.setProperty("--o", a > 3 ? 0 : d === 0 ? 1 : Math.max(0.6, 1 - a * 0.13));
      t.style.zIndex = 10 - a;
      t.classList.toggle("on", d === 0);
      t.tabIndex = a > 3 ? -1 : 0;
      t.style.pointerEvents = a > 3 ? "none" : "";
    });
  }

  function paint(animate = true) {
    const c = items[active];
    ticks.forEach((t, i) => t.classList.toggle("on", i === active));
    const cap = $(".sm-caption");
    const set = () => {
      $(".sm-meta").textContent = `${c.no} / ${pad(N)} · ${c.count} scents · ${c.blends} blends`;
      $(".sm-title").textContent = c.title;
      $(".sm-tag").textContent = c.tag;
      cap.classList.remove("swap");
    };
    if (animate && !reduce) {
      cap.classList.add("swap");
      setTimeout(set, 160);
    } else set();
    layout();
  }

  function go(i, animate = true) {
    active = Math.max(0, Math.min(N - 1, i));
    paint(animate);
  }

  /* ======================= 2 · REELS ======================= */
  // Each collection gets two reels built from its existing cards:
  //   scents  (the .scent-card blocks)  and  pairs  (the .layer-card blends).
  function makeDeck(kind, label, cards, z) {
    const deck = document.createElement("section");
    deck.className = "sm-deck " + kind;
    deck.innerHTML = `
      <header class="sm-dh"><span class="sm-dl">${label}</span><span class="sm-dc"></span></header>
      <div class="sm-trackwrap">
        <button type="button" class="sm-arr prev" aria-label="Previous">←</button>
        <div class="sm-track" tabindex="0"></div>
        <button type="button" class="sm-arr next" aria-label="Next">→</button>
      </div>
      <div class="sm-prog"><i></i></div>
      ${
        kind === "scents"
          ? `<button type="button" class="sm-down">Pairings · ${cards.length > 0 ? z.querySelectorAll(".layer-card").length : 0} <span aria-hidden="true">↓</span></button>`
          : `<button type="button" class="sm-up"><span aria-hidden="true">↑</span> Back to scents</button>`
      }
      <p class="sm-reelhint">Hover either side to spin · drag or use ← →</p>`;
    const track = deck.querySelector(".sm-track");
    cards.forEach((c) => {
      c.removeAttribute("data-x"); // reel cards are always open
      ["tabindex", "role", "aria-expanded"].forEach((a) => c.removeAttribute(a)); // set by site.js for toggles
      c.classList.remove("expanded");
      track.appendChild(c);
    });
    return { kind, el: deck, track, cards, idx: 0 };
  }

  function updateDeck(d) {
    const { track, cards } = d;
    const W = track.clientWidth;
    if (!W || !cards.length) return;
    const mid = track.scrollLeft + W / 2;
    let best = 0;
    let bestDist = Infinity;
    cards.forEach((c, i) => {
      const dist = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
      const k = Math.min(1, dist / (c.offsetWidth * 0.9));
      c.style.setProperty("--op", (1 - 0.55 * k).toFixed(3));
      c.style.setProperty("--sc", (1 - 0.06 * k).toFixed(3));
    });
    d.idx = best;
    d.el.querySelector(".sm-dc").textContent = `${pad(best + 1)} / ${pad(cards.length)}`;
    d.el.querySelector(".sm-prog i").style.width = ((best + 1) / cards.length) * 100 + "%";
    d.el.querySelector(".prev").disabled = best === 0;
    d.el.querySelector(".next").disabled = best === cards.length - 1;
  }

  function toCard(d, i, smooth = true) {
    i = Math.max(0, Math.min(d.cards.length - 1, i));
    const c = d.cards[i];
    d.track.scrollTo({
      left: c.offsetLeft - (d.track.clientWidth - c.offsetWidth) / 2,
      behavior: smooth && !reduce ? "smooth" : "auto",
    });
  }

  zones.forEach((z, zi) => {
    const grid = z.querySelector(".scent-grid");
    const blendBox = z.querySelector(".zone-blends");
    const scentCards = grid ? [...grid.children] : [];
    const blendCards = blendBox ? [...blendBox.children].filter((c) => c.classList.contains("layer-card")) : [];
    const decks = {};
    decks.scents = makeDeck("scents", "Scents", scentCards, z);
    z.appendChild(decks.scents.el);
    if (blendCards.length) {
      decks.pairs = makeDeck("pairs", "Pairings", blendCards, z);
      z.appendChild(decks.pairs.el);
    } else decks.scents.el.querySelector(".sm-down")?.remove();
    z.classList.add("has-decks");
    z.dataset.deck = "scents";
    items[zi].decks = decks;

    Object.values(decks).forEach((d) => {
      let raf = 0;
      d.track.addEventListener("scroll", () => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => updateDeck(d));
      });
      d.el.querySelector(".prev").addEventListener("click", () => toCard(d, d.idx - 1));
      d.el.querySelector(".next").addEventListener("click", () => toCard(d, d.idx + 1));
      // vertical wheel → sideways, but let the page scroll once the reel hits an end
      d.track.addEventListener(
        "wheel",
        (e) => {
          if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
          const max = d.track.scrollWidth - d.track.clientWidth;
          const down = e.deltaY > 0;
          if ((down && d.track.scrollLeft >= max - 2) || (!down && d.track.scrollLeft <= 2)) return;
          e.preventDefault();
          d.track.scrollLeft += e.deltaY;
        },
        { passive: false },
      );
      // hover either side of the reel → it spins on its own (mouse only)
      const wrapEl = d.track.parentElement;
      let spin = 0;
      let raf2 = 0;
      const tick = () => {
        if (!spin) return (raf2 = 0);
        d.track.scrollLeft += spin;
        raf2 = requestAnimationFrame(tick);
      };
      const stopSpin = () => {
        if (!spin && !d.track.classList.contains("spin")) return;
        spin = 0;
        d.track.classList.remove("spin");
        toCard(d, d.idx);
      };
      wrapEl.addEventListener("pointermove", (e) => {
        if (e.pointerType !== "mouse" || d.track.classList.contains("drag") || reduce) return;
        if (e.target.closest(".sm-arr")) return stopSpin();
        const r = wrapEl.getBoundingClientRect();
        const f = (e.clientX - r.left) / r.width;
        const edge = 0.3;
        let s = 0;
        if (f < edge) s = -((edge - f) / edge);
        else if (f > 1 - edge) s = (f - (1 - edge)) / edge;
        if (!s) return stopSpin();
        spin = Math.sign(s) * (2 + Math.abs(s) * 11);
        d.track.classList.add("spin");
        if (!raf2) raf2 = requestAnimationFrame(tick);
      });
      wrapEl.addEventListener("pointerleave", stopSpin);
      // mouse drag (touch scrolls natively)
      let x0 = null;
      let s0 = 0;
      let dragged = false;
      d.track.addEventListener("pointerdown", (e) => {
        if (e.pointerType !== "mouse") return;
        x0 = e.clientX;
        s0 = d.track.scrollLeft;
        dragged = false;
      });
      d.track.addEventListener("pointermove", (e) => {
        if (x0 === null) return;
        const dx = e.clientX - x0;
        if (!dragged && Math.abs(dx) < 6) return;
        if (!dragged) {
          dragged = true;
          d.track.classList.add("drag");
          d.track.setPointerCapture(e.pointerId);
        }
        d.track.scrollLeft = s0 - dx;
      });
      const stop = () => {
        if (x0 === null) return;
        x0 = null;
        if (dragged) {
          d.track.classList.remove("drag");
          toCard(d, d.idx);
        }
      };
      d.track.addEventListener("pointerup", stop);
      d.track.addEventListener("pointercancel", stop);
    });
    decks.scents.el.querySelector(".sm-down")?.addEventListener("click", () => setDeck("pairs"));
    decks.pairs?.el.querySelector(".sm-up").addEventListener("click", () => setDeck("scents"));
  });

  const openIdx = () => zones.findIndex((z) => z.classList.contains("is-open"));
  const curDeck = () => {
    const i = openIdx();
    return i < 0 ? null : items[i].decks[zones[i].dataset.deck];
  };

  function setDeck(kind) {
    const i = openIdx();
    if (i < 0 || !items[i].decks[kind]) return;
    const z = zones[i];
    const d = items[i].decks[kind];
    z.dataset.deck = kind;
    d.el.classList.remove("in-down", "in-up");
    void d.el.offsetWidth;
    if (!reduce) d.el.classList.add(kind === "pairs" ? "in-down" : "in-up");
    requestAnimationFrame(() => {
      updateDeck(d);
      toCard(d, d.idx, false);
    });
    const top = z.querySelector(".zone-header").getBoundingClientRect().top + scrollY - 110;
    scrollTo({ top: Math.max(0, top), behavior: reduce ? "auto" : "smooth" });
  }

  /* ======================= open / close ======================= */
  function openZone(i) {
    active = i;
    paint(false);
    zones.forEach((z, k) => z.classList.toggle("is-open", k === i));
    const z = zones[i];
    z.dataset.deck = "scents";
    bar.querySelector(".sm-pos").textContent = `${items[i].no} / ${pad(N)} · ${items[i].title}`;
    root.dataset.view = "zone";
    Object.values(items[i].decks).forEach((d) =>
      requestAnimationFrame(() => {
        d.track.scrollLeft = 0;
        updateDeck(d);
      }),
    );
    const top = root.getBoundingClientRect().top + scrollY - 100;
    scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }
  function closeZone() {
    root.dataset.view = "menu";
    zones.forEach((z) => z.classList.remove("is-open"));
    requestAnimationFrame(layout);
    const top = root.getBoundingClientRect().top + scrollY - 100;
    scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }

  /* ======================= events ======================= */
  let moved = false;
  hub.addEventListener("click", (e) => {
    if (moved) return (moved = false);
    const tile = e.target.closest(".sm-tile");
    const tick = e.target.closest(".sm-ticks button");
    const step = e.target.closest(".sm-step");
    if (tile) {
      const i = +tile.dataset.i;
      return i === active ? openZone(i) : go(i);
    }
    if (tick) return go(+tick.dataset.i);
    if (step) return go(active + +step.dataset.d);
    if (e.target.closest(".sm-open")) openZone(active);
  });
  bar.addEventListener("click", (e) => {
    if (e.target.closest(".sm-back")) return closeZone();
    const b = e.target.closest("[data-d]");
    if (b) openZone(wrap(active + +b.dataset.d));
  });

  // drag / swipe the menu
  let x0 = null;
  stage.addEventListener("pointerdown", (e) => {
    x0 = e.clientX;
    moved = false;
  });
  stage.addEventListener("pointermove", (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0;
    if (Math.abs(dx) > 60) {
      go(active + (dx < 0 ? 1 : -1));
      x0 = e.clientX;
      moved = true;
    }
  });
  const end = () => {
    x0 = null;
    setTimeout(() => (moved = false), 0);
  };
  addEventListener("pointerup", end);
  addEventListener("pointercancel", end);

  // keyboard (only while this tab is showing)
  addEventListener(
    "keydown",
    (e) => {
      if (!root.classList.contains("active")) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (root.dataset.view === "zone") {
        const i = openIdx();
        const kind = i < 0 ? "scents" : zones[i].dataset.deck;
        const d = curDeck();
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation(); // keep site.js from jumping to the index
          closeZone();
        } else if (d && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
          e.preventDefault();
          toCard(d, d.idx + (e.key === "ArrowRight" ? 1 : -1));
        } else if (e.key === "ArrowDown" && kind === "scents" && items[i].decks.pairs) {
          e.preventDefault();
          setDeck("pairs");
        } else if (e.key === "ArrowUp" && kind === "pairs") {
          e.preventDefault();
          setDeck("scents");
        }
        return;
      }
      if (e.key === "ArrowRight") go(active + 1);
      else if (e.key === "ArrowLeft") go(active - 1);
    },
    true,
  );

  new ResizeObserver(() => {
    layout();
    const d = curDeck();
    if (d) updateDeck(d);
  }).observe(stage);
  addEventListener("resize", () => {
    const d = curDeck();
    if (d) updateDeck(d);
  });
  paint(false);
})();
