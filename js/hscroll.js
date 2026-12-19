/* ===========================================================================
   Reading Order — lists of four or more books become a row of cards you
   drag (mouse), swipe (touch) or step with the ← → buttons / keys.
   =========================================================================== */
(() => {
  "use strict";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll(".p09 .doc > section.zz > :is(ul, ol)").forEach((ul) => {
    if (ul.children.length < 4) return;
    ul.classList.add("hs");
    ul.tabIndex = 0;
    ul.setAttribute("aria-label", "Books, scroll sideways");

    const bar = document.createElement("div");
    bar.className = "hs-bar";
    bar.innerHTML = `<span class="hs-hint">Drag or swipe →</span><span class="hs-btns"><button type="button" class="hs-prev" aria-label="Previous">←</button><button type="button" class="hs-next" aria-label="Next">→</button></span>`;
    ul.before(bar);
    const prev = bar.querySelector(".hs-prev");
    const next = bar.querySelector(".hs-next");

    const step = () => (ul.children[1] ? ul.children[1].offsetLeft - ul.children[0].offsetLeft : 260);
    const go = (dir) => ul.scrollBy({ left: dir * step(), behavior: reduce ? "auto" : "smooth" });
    prev.addEventListener("click", () => go(-1));
    next.addEventListener("click", () => go(1));
    const edge = () => {
      const max = ul.scrollWidth - ul.clientWidth;
      prev.disabled = ul.scrollLeft <= 2;
      next.disabled = ul.scrollLeft >= max - 2;
    };
    ul.addEventListener("scroll", edge, { passive: true });
    addEventListener("resize", edge);
    ul.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        go(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        go(-1);
      }
    });

    // mouse drag (touch scrolls natively)
    let x0 = null, s0 = 0, moved = false;
    ul.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      x0 = e.clientX;
      s0 = ul.scrollLeft;
      moved = false;
    });
    ul.addEventListener("pointermove", (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      if (!moved && Math.abs(dx) < 5) return;
      if (!moved) {
        moved = true;
        ul.classList.add("drag");
        ul.setPointerCapture(e.pointerId);
      }
      ul.scrollLeft = s0 - dx;
    });
    const end = () => {
      if (x0 === null) return;
      x0 = null;
      if (moved) {
        ul.classList.remove("drag");
        // settle on the nearest card
        const s = step();
        ul.scrollTo({ left: Math.round(ul.scrollLeft / s) * s, behavior: reduce ? "auto" : "smooth" });
      }
    };
    ul.addEventListener("pointerup", end);
    ul.addEventListener("pointercancel", end);
    // a drag that ends over a link/selection shouldn't also click it
    ul.addEventListener("click", (e) => { if (moved) { e.preventDefault(); moved = false; } }, true);
    ul.addEventListener("dragstart", (e) => e.preventDefault());
    edge();
  });
})();
