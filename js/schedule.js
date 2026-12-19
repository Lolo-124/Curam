/* ===========================================================================
   CURAM · schedule.js — loaded only by p/07-life-os.html
   Click (or Enter on) a block in the weekly grid → a "slip" with the details.
   =========================================================================== */
(function () {
  "use strict";
  const dlg = document.getElementById("slip");
  if (!dlg || typeof dlg.showModal !== "function") return;
  const f = (k) => dlg.querySelector('[data-f="' + k + '"]');
  const row = (k) => dlg.querySelector('[data-row="' + k + '"]');
  let last = null;

  document.addEventListener("click", (e) => {
    const b = e.target.closest(".blk[data-ref]");
    if (b) {
      last = b;
      const d = b.dataset;
      f("kind").textContent = d.kind;
      f("label").textContent = d.label;
      ["day", "time", "len", "place", "note"].forEach((k) => {
        f(k).textContent = d[k] || "";
        row(k).hidden = !d[k];
      });
      dlg.style.setProperty("--k", getComputedStyle(b).getPropertyValue("--k"));
      dlg.showModal();
      return;
    }
    /* backdrop click, or the close button */
    if (e.target === dlg || e.target.closest("#slip [data-close]")) dlg.close();
  });
  /* site.js sends Esc to the index page; while the slip is open, Esc only closes it */
  addEventListener(
    "keydown",
    (e) => {
      if (e.key !== "Escape" || !dlg.open) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      dlg.close();
    },
    true,
  );
  dlg.addEventListener("close", () => {
    if (last) last.focus();
  });
})();
