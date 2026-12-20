/* Curam · wheel.js — front-page carousel.
   Vertical scroll (or a sideways swipe) turns a wheel of cards right to left. The stage is pinned
   (position: sticky) while .wheel-scroll scrolls past; hover is pure CSS. */
(function () {
  const box = document.getElementById("wheel");
  if (!box) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduce.matches) return; /* keep the plain grid */
  const cards = [].slice.call(box.querySelectorAll(".stamp"));
  const N = cards.length;
  if (N < 2) return;
  const capT = box.querySelector("[data-cap-t]");
  const capG = box.querySelector("[data-cap-g]");
  let pos = 0, target = 0, raf = 0, shown = -1;

  box.classList.add("on");

  /* one screen: on wide, tall viewports the page header lives inside the
     pinned stage; otherwise it stays above the wheel as in the source */
  const head = document.querySelector(".home > .top");
  const stage = box.querySelector(".wheel-stage");
  function fitMode() {
    const fit = window.innerWidth > 900 && window.innerHeight >= 640;
    if (!head) return;
    if (fit && head.parentNode !== stage) stage.insertBefore(head, stage.firstChild);
    else if (!fit && head.parentNode === stage) box.parentNode.insertBefore(head, box);
    box.classList.toggle("fit", fit);
  }
  fitMode();

  /* The track is LAPS laps long. On the one-screen layout the scroll position
     is kept inside the middle lap and silently jumped a lap whenever it
     leaves it (a lap is one full turn, so the jump is invisible): the wheel
     never reaches an end, however long you keep scrolling. */
  const LAPS = 3;
  function lap() {
    return Math.max(1, (box.offsetHeight - window.innerHeight) / LAPS);
  }
  function boxY() {
    return window.pageYOffset + box.getBoundingClientRect().top;
  }
  function jump(dir) {
    window.scrollTo({ top: window.pageYOffset + dir * lap(), left: 0, behavior: "instant" });
    pos += dir * N;
    target += dir * N;
  }
  function readTarget() {
    const L = lap();
    let rel = -box.getBoundingClientRect().top;
    if (box.classList.contains("fit")) {
      while (rel < L - 1) { jump(1); rel += L; }
      while (rel >= 2 * L) { jump(-1); rel -= L; }
    }
    target = (Math.max(0, rel) / L) * N;
  }
  function caption(i) {
    if (i === shown) return;
    shown = i;
    const c = cards[i];
    const t = c.querySelector(".t");
    capT.textContent = t ? t.childNodes[0].textContent.trim() : "";
    if (capG) capG.textContent = (c.getAttribute("data-group") || "").split("—")[0].trim();
  }
  function layout() {
    const vw = window.innerWidth;
    const cw = cards[0].offsetWidth;
    const R = Math.max(vw * 0.8, 620);
    const step = (cw * 1.12) / R;
    for (let i = 0; i < N; i++) {
      let o = i - pos; /* + is right of centre; grows leftward as you scroll */
      o -= N * Math.round(o / N); /* wrap, so the first card follows the last */
      const a = o * step;
      const ao = Math.abs(o);
      const x = R * Math.sin(a);
      const y = R * (1 - Math.cos(a)) * 0.42;
      const s = 1 - Math.min(ao, 3) * 0.055;
      const op = Math.max(0, Math.min(1, 1 - (ao - 3) * 0.7));
      const c = cards[i];
      c.style.transform =
        "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) rotate(" +
        ((a * 180) / Math.PI * 0.6).toFixed(2) + "deg) scale(" + s.toFixed(3) + ")";
      c.style.opacity = op.toFixed(2);
      c.style.zIndex = String(100 - Math.round(ao * 10));
      c.style.pointerEvents = op < 0.15 ? "none" : "";
      c.style.visibility = op <= 0 ? "hidden" : "";
    }
    caption((((Math.round(pos) % N) + N) % N));
  }
  function tick() {
    raf = 0;
    pos += (target - pos) * 0.14;
    if (Math.abs(target - pos) < 0.001) pos = target;
    layout();
    if (pos !== target) raf = requestAnimationFrame(tick);
  }
  /* remember which card the wheel is on (this tab only), so coming back to the
     front page from another page puts the wheel where you left it */
  const KEY = "wheel-card";
  function save() {
    try {
      sessionStorage.setItem(KEY, String(((Math.round(target) % N) + N) % N));
    } catch (e) {}
  }
  /* settle: when scrolling stops, ease to the nearest card so the wheel
     always rests on one card, every step the same size */
  let settleT = 0;
  function settle() {
    save();
    const r = box.getBoundingClientRect();
    if (r.top > 0 || r.bottom < window.innerHeight) return;
    const near = Math.round(target);
    if (Math.abs(target - near) < 0.02) return;
    window.scrollTo({ top: boxY() + (near / N) * lap(), behavior: "smooth" });
  }
  function kick() {
    clearTimeout(settleT);
    settleT = setTimeout(settle, 160);
    readTarget();
    if (!raf) raf = requestAnimationFrame(tick);
  }
  window.addEventListener("scroll", kick, { passive: true });
  window.addEventListener("resize", function () {
    fitMode();
    kick();
  });
  /* keyboard: tabbing to a card turns the wheel to it */
  box.addEventListener("focusin", function (e) {
    const c = e.target.closest && e.target.closest(".stamp");
    const i = cards.indexOf(c);
    if (i < 0) return;
    let d = i - pos;
    d -= N * Math.round(d / N);
    if (Math.abs(d) < 0.5) return;
    window.scrollTo({ top: boxY() + ((target + d) / N) * lap(), behavior: "smooth" });
  });
  /* touch: a sideways swipe turns the wheel one card per card-width swiped */
  if (window.swipeScroll) swipeScroll(stage, function () { return lap() / N / (cards[0].offsetWidth * 1.12); });
  let saved = 0;
  try {
    const v = parseInt(sessionStorage.getItem(KEY), 10);
    if (v > 0 && v < N) saved = v;
  } catch (e) {}
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  const fitNow = box.classList.contains("fit");
  if (fitNow || saved) {
    window.scrollTo({
      top: boxY() + (fitNow ? lap() : 0) + (saved / N) * lap(),
      left: 0,
      behavior: "instant",
    });
  }
  window.addEventListener("pagehide", save);
  readTarget();
  pos = target;
  layout();
})();
