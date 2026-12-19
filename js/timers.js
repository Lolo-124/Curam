/* ===========================================================================
   CURAM · timers.js — loaded by p/04-workout-routine.html (the Timers tab)
   Needs site.js loaded first (it fires the "tab" event this file listens for).
   =========================================================================== */
(function () {
  const VAC =
    "Exhale fully → hollow belly button to spine → hold and breathe shallow";
  const DEAD =
    "Back flat to bed, lower one arm + opposite leg slowly, return. Alternate.";
  const HOLLOW =
    "Arms overhead, legs low, lower back pressed into bed. Just hold.";
  function ex(name, duration, cue, pulse) {
    return {
      name: name,
      duration: duration,
      cue: cue,
      isRest: false,
      isPulse: !!pulse,
    };
  }
  function rest(duration, cue) {
    return {
      name: "Rest",
      duration: duration,
      cue: cue || "Breathe",
      isRest: true,
      isPulse: false,
    };
  }

  const EXERCISES = [
    ex("Stomach Vacuum", 60, VAC, true),
    ex("Dead Bug", 60, DEAD),
    rest(20),
    ex("Hollow Body Hold", 30, HOLLOW),
    rest(15),
    ex("Hollow Body Hold", 30, HOLLOW),
    rest(20),
    ex(
      "Bird Dog — Right",
      30,
      "On all fours (or flat). Extend right arm + left leg. Hold each reach 2–3s.",
    ),
    ex(
      "Bird Dog — Left",
      30,
      "Extend left arm + right leg. Hold each reach 2–3s.",
    ),
    rest(20),
    ex(
      "Forearm Plank",
      45,
      "On elbows and toes (or knees). Draw belly in. Don't hold breath.",
    ),
    rest(20),
    ex(
      "Side Plank — Right",
      30,
      "Right elbow down, stack hips, keep waist lifted. Modify: knees bent.",
    ),
    rest(10, "Switch sides"),
    ex(
      "Side Plank — Left",
      30,
      "Left elbow down, stack hips, keep waist lifted. Modify: knees bent.",
    ),
    rest(20),
    ex("Dead Bug", 60, DEAD),
    ex(
      "Stomach Vacuum",
      60,
      "Finish where you started. Exhale → hollow → breathe shallow. Let the tension go.",
      true,
    ),
  ];
  const TOTAL = EXERCISES.reduce(function (s, e) {
    return s + e.duration;
  }, 0);
  const CIRC = 2 * Math.PI * 72;

  let idx = 0,
    timeLeft = EXERCISES[0].duration,
    running = false,
    done = false,
    timer = null;
  const $ = function (id) {
    return document.getElementById(id);
  };
  const el = {
    overall: $("overall"),
    done: $("done"),
    main: $("main"),
    card: $("card"),
    kind: $("kind"),
    name: $("name"),
    pulse: $("pulse"),
    bar: $("bar"),
    time: $("time"),
    cue: $("cue"),
    play: $("play"),
    next: $("next"),
    dots: $("dots"),
  };
  el.bar.setAttribute("stroke-dasharray", CIRC);

  EXERCISES.forEach(function () {
    el.dots.appendChild(document.createElement("i"));
  });

  function render() {
    const e = EXERCISES[idx];
    el.done.hidden = !done;
    el.main.hidden = done;
    const elapsed =
      EXERCISES.slice(0, idx).reduce(function (s, x) {
        return s + x.duration;
      }, 0) +
      (e.duration - timeLeft);
    el.overall.style.width = (done ? 100 : (elapsed / TOTAL) * 100) + "%";
    if (done) return;

    el.card.classList.toggle("is-rest", e.isRest);
    el.kind.className = "kind" + (e.isRest ? " rest" : "");
    el.kind.textContent = e.isRest ? "— rest —" : "exercise";
    el.name.hidden = e.isRest;
    el.name.textContent = e.name;
    el.pulse.classList.toggle("on", e.isPulse && running);
    el.bar.setAttribute(
      "stroke-dashoffset",
      CIRC * (1 - (1 - timeLeft / e.duration)),
    );
    const m = Math.floor(timeLeft / 60),
      s = timeLeft % 60;
    el.time.textContent = m + ":" + (s < 10 ? "0" : "") + s;
    el.cue.textContent = e.cue;
    el.play.className = "play" + (running ? " running" : "");
    el.play.textContent = running ? "II" : "▶";
    el.play.setAttribute("aria-label", running ? "Pause" : "Start");
    const n = EXERCISES[idx + 1];
    el.next.textContent = n
      ? "up next · " + n.name + " · " + n.duration + "s"
      : "";
    Array.prototype.forEach.call(el.dots.children, function (d, i) {
      d.className =
        i < idx
          ? "past"
          : i === idx
            ? "now"
            : EXERCISES[i].isRest
              ? "rest"
              : "";
    });
  }

  function stop() {
    clearInterval(timer);
    timer = null;
  }
  function advance() {
    if (idx + 1 >= EXERCISES.length) {
      done = true;
      running = false;
      stop();
    } else {
      idx++;
      timeLeft = EXERCISES[idx].duration;
    }
    render();
  }
  function tick() {
    if (timeLeft <= 1) {
      timeLeft = 0;
      advance();
    } else {
      timeLeft--;
      render();
    }
  }
  function setRunning(r) {
    running = r;
    stop();
    if (running && !done) timer = setInterval(tick, 1000);
    render();
  }
  function reset() {
    stop();
    idx = 0;
    timeLeft = EXERCISES[0].duration;
    running = false;
    done = false;
    render();
  }

  $("play").onclick = function () {
    setRunning(!running);
  };
  $("skip").onclick = function () {
    advance();
  };
  $("reset").onclick = reset;
  $("again").onclick = reset;
  render();
})();

/* Home session timers: tempo pacer for reps, countdown for holds, rest between sets. */
(function () {
  const $ = function (id) {
    return document.getElementById(id);
  };
  function mk(tag, cls, txt) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function fmt(s) {
    s = Math.max(0, Math.round(s));
    const m = Math.floor(s / 60),
      r = s % 60;
    return m + ":" + (r < 10 ? "0" : "") + r;
  }
  function secTxt(s) {
    return s >= 60 ? fmt(s) : String(s);
  }
  const CIRC = 2 * Math.PI * 72;
  const ARROW = {
    up: "↑",
    down: "↓",
    hold: "●",
    reset: "↻",
    switch: "⇄",
    rest: "",
    ready: "",
  };

  /* ---------- exercise data ---------- */
  function ph(kind, label, sec, o) {
    o = o || {};
    return {
      kind: kind,
      label: label,
      sec: sec,
      step: o.step || 1,
      min: o.min != null ? o.min : kind === "hold" ? 0 : 1,
      cue: o.cue || "",
    };
  }
  const RL = ["Right side", "Left side"];
  function ex(id, name, o) {
    const e = {
      id: id,
      name: name,
      cue: o.cue || "",
      tag: o.tag || "",
      phases: o.phases,
      single: o.single || null,
      hold: !!o.hold,
      repWord: o.repWord || "Rep",
      groupWord: o.groupWord || "side",
      def: {
        sets: o.sets,
        reps: o.hold ? 1 : o.reps,
        rest: o.rest == null ? 60 : o.rest,
        secs: o.phases.map(function (p) {
          return p.sec;
        }),
        single: false,
        groups: o.groups || null,
      },
    };
    e.cfg = JSON.parse(JSON.stringify(e.def));
    try {
      const s = JSON.parse(localStorage.getItem("tm." + id) || "null");
      if (s && s.secs && s.secs.length === e.def.secs.length) {
        ["sets", "reps", "rest"].forEach(function (k) {
          if (typeof s[k] === "number") e.cfg[k] = s[k];
        });
        e.cfg.secs = s.secs.map(function (v, i) {
          return typeof v === "number" ? v : e.def.secs[i];
        });
        e.cfg.single = !!(s.single && e.single);
      }
    } catch (x) {}
    return e;
  }
  function save(e) {
    try {
      localStorage.setItem("tm." + e.id, JSON.stringify(e.cfg));
    } catch (x) {}
  }
  function holdEx(id, name, secs, o) {
    o = o || {};
    return ex(id, name, {
      hold: true,
      sets: o.sets || 1,
      rest: o.rest,
      groups: o.groups,
      cue: o.cue || "",
      tag: o.tag || "",
      phases: [ph("hold", "Hold", secs, { step: 5, min: 5 })],
    });
  }
  const TH_SUG = "Tempo suggested, adjust to taste.";

  const PANELS = {
    h1: {
      eyebrow: "Home 1 · Tue AM",
      title: "Hip Thrust + Back",
      blocks: [
        {
          label: "Main",
          items: [
            ex("h1a", "A · Hip thrust, loop above the knees", {
              sets: 4,
              reps: 12,
              rest: 90,
              cue: "Shoulders on the sofa, dumbbell across the hips. Press the knees out into the loop every rep. Ribs down, chin tucked, no lower-back arch.",
              tag: "2 s squeeze and 3 s lower from your plan. 1 s lift suggested.",
              single: { groups: RL, reps: 10 },
              phases: [
                ph("up", "Lift", 1, { cue: "Drive through the heels" }),
                ph("hold", "Squeeze", 2, {
                  cue: "Squeeze the glutes, knees out",
                }),
                ph("down", "Lower", 3, { cue: "Slow, ribs down" }),
              ],
            }),
            ex("h1b", "B · Push-up", {
              sets: 3,
              reps: 8,
              rest: 90,
              cue: "Hands on a raised surface if you can't do 8 clean. Body in one line.",
              tag: TH_SUG,
              phases: [ph("down", "Lower", 2), ph("up", "Press", 1)],
            }),
            ex("h1c", "C · Goblet squat, loop above the knees", {
              sets: 3,
              reps: 12,
              rest: 90,
              cue: "Light dumbbell at the chest, knees pressing slightly out into the loop. Full depth, soft knee at the top.",
              tag: "3 s lower and 1 s pause from your plan. Drive suggested.",
              phases: [
                ph("down", "Lower", 3, { cue: "Full depth" }),
                ph("hold", "Pause", 1, { cue: "Hold the bottom" }),
                ph("up", "Drive", 1, { cue: "Through the whole foot" }),
              ],
            }),
            ex("h1d", "D · Chair-assisted pull-up", {
              sets: 3,
              reps: 6,
              rest: 120,
              cue: "Both feet on the chair, push off as little as possible.",
              tag: TH_SUG,
              phases: [ph("up", "Pull", 2), ph("down", "Lower", 3)],
            }),
            ex("h1d2", "D · Pull-up negatives", {
              sets: 2,
              reps: 3,
              rest: 120,
              cue: "Jump or step to the top, then lower as slowly as the clock says.",
              tag: "5 s lower from your plan. Step-up time suggested.",
              phases: [
                ph("reset", "Step up", 3, { cue: "Get to the top" }),
                ph("down", "Lower", 5, { cue: "Slow all the way" }),
              ],
            }),
            ex("h1e", "E · Single-arm dumbbell row", {
              sets: 3,
              reps: 12,
              rest: 60,
              groups: RL,
              cue: "One hand and knee on a chair or sofa. Shoulder blade first, then the elbow.",
              tag: "3 s lower and a beat of squeeze from your plan.",
              phases: [
                ph("up", "Pull", 1),
                ph("hold", "Squeeze", 1),
                ph("down", "Lower", 3),
              ],
            }),
            ex("h1f", "F · Dead bug with a light dumbbell", {
              sets: 3,
              reps: 8,
              rest: 60,
              groups: ["Right arm + left leg", "Left arm + right leg"],
              cue: "Dumbbell over the chest. Lower back stays into the floor. Slow exhale on the extension.",
              tag: TH_SUG,
              phases: [
                ph("down", "Extend", 3, { cue: "Slow exhale" }),
                ph("up", "Return", 2),
              ],
            }),
            ex("h1g", "G · Prone reverse hyper, bed edge", {
              sets: 2,
              reps: 15,
              rest: 60,
              cue: "Hips at the bed edge, hold the bed. Lift both legs to just above hip height. Stop before the lower back takes over.",
              tag: "2 s squeeze from your plan. Lift and lower suggested.",
              phases: [
                ph("up", "Lift", 1),
                ph("hold", "Squeeze", 2),
                ph("down", "Lower", 3),
              ],
            }),
          ],
        },
        {
          label: "Cool-down",
          items: [
            holdEx("h1p", "Pigeon", 60, { groups: RL }),
            holdEx("h1q", "Figure-4", 60, { groups: RL }),
            holdEx("h1r", "Doorway pec stretch", 45, { groups: RL }),
          ],
        },
      ],
    },
    h2: {
      eyebrow: "Home 2 · Thu AM",
      title: "Hinge + Glutes + Abs",
      blocks: [
        {
          label: "Main",
          items: [
            ex("h2a", "A · Dumbbell Romanian deadlift", {
              sets: 4,
              reps: 12,
              rest: 90,
              cue: "Soft knee, never locked. Hinge from the hip with the dumbbells close to the legs. Stop when the hamstrings stop lengthening.",
              tag: "4 s lower and 2 s pause from your plan. Lift suggested.",
              single: { groups: RL, reps: 10 },
              phases: [
                ph("down", "Lower", 4, { cue: "Hips back, soft knee" }),
                ph("up", "Lift", 1),
                ph("hold", "Pause", 2, { cue: "Squeeze the glutes" }),
              ],
            }),
            ex("h2b", "B · Wide goblet squat to a chair", {
              sets: 3,
              reps: 12,
              rest: 90,
              cue: "Feet wide, toes turned out. Lightly touch the chair, don't sit. Hips stay low.",
              tag: "3 s lower from your plan. Drive suggested.",
              phases: [ph("down", "Lower", 3), ph("up", "Drive", 1)],
            }),
            ex("h2c", "C · Prone reverse hyper, bed edge", {
              sets: 3,
              reps: 12,
              rest: 60,
              cue: "Add a light dumbbell between the feet once 15 is easy.",
              tag: "2 s squeeze from your plan. Lift and lower suggested.",
              phases: [
                ph("up", "Lift", 1),
                ph("hold", "Squeeze", 2),
                ph("down", "Lower", 3),
              ],
            }),
            ex("h2d", "D · Stomach vacuum", {
              sets: 3,
              reps: 3,
              rest: 60,
              repWord: "Breath",
              cue: "On all fours or standing with hands on the thighs. Breathe out fully, draw the navel up and in under the ribs, hold while breathing shallowly. Ribs down.",
              tag: "10–15 s hold from your plan. Breath timing suggested.",
              phases: [
                ph("down", "Breathe out", 4),
                ph("hold", "Hold in", 12, {
                  min: 5,
                  cue: "Navel up and in, breathe shallow",
                }),
                ph("reset", "Relax", 3),
              ],
            }),
            holdEx("h2e", "E · Hollow body hold", 25, {
              sets: 3,
              rest: 60,
              cue: "Lower back pressed to the floor. If it lifts, tuck the knees.",
              tag: "20–30 s from your plan.",
            }),
            ex("h2f", "F · B-stance hip thrust", {
              sets: 2,
              reps: 10,
              rest: 45,
              groups: RL,
              cue: "Shoulders on the sofa, dumbbell across the hips. The working leg does the lift, the other toe is a kickstand.",
              tag: TH_SUG + " Rest suggested.",
              phases: [
                ph("up", "Lift", 1),
                ph("hold", "Squeeze", 2),
                ph("down", "Lower", 3),
              ],
            }),
          ],
        },
        {
          label: "Cool-down",
          items: [
            holdEx("h2p", "Couch stretch", 45, { groups: RL }),
            holdEx("h2q", "Child's pose", 120),
          ],
        },
      ],
    },
    h3: {
      eyebrow: "Home 3 · Sat AM",
      title: "Single-Leg + Glute Isolation",
      blocks: [
        {
          label: "Main",
          items: [
            ex("h3a", "A · Elevated reverse lunge", {
              sets: 3,
              reps: 8,
              rest: 90,
              groups: RL,
              cue: "Front foot on a 5–10 cm book or step. Torso slightly forward, drive through the front heel. Soft knee on the way up.",
              tag: "3 s lower from your plan. Drive suggested.",
              phases: [ph("down", "Lower", 3), ph("up", "Drive", 1)],
            }),
            ex("h3b", "B · Prone Y-T-W raise", {
              sets: 3,
              reps: 8,
              rest: 60,
              groups: ["Y position", "T position", "W position"],
              groupWord: "position",
              cue: "Face down. Shoulder blades down and back. No grip load.",
              tag: TH_SUG,
              phases: [
                ph("up", "Lift", 1),
                ph("hold", "Hold", 1),
                ph("down", "Lower", 2),
              ],
            }),
            ex("h3c", "C · Donkey kick, loop above the knees", {
              sets: 3,
              reps: 10,
              rest: 60,
              groups: RL,
              cue: "On all fours, knees hip-width. Hip extension only, ribs down, no lower-back arch.",
              tag: "2 s squeeze and slow return from your plan. Kick suggested.",
              phases: [
                ph("up", "Kick", 1),
                ph("hold", "Squeeze", 2),
                ph("down", "Return", 3, { cue: "Resist the return" }),
              ],
            }),
            ex("h3d", "D · Floor reverse crunch", {
              sets: 3,
              reps: 10,
              rest: 60,
              cue: "Curl the pelvis up and off the floor. Don't swing the knees.",
              tag: TH_SUG,
              phases: [
                ph("up", "Curl", 2),
                ph("hold", "Hold", 1),
                ph("down", "Lower", 2),
              ],
            }),
            ex("h3e", "E · Loop abduction", {
              sets: 2,
              reps: 20,
              rest: 45,
              cue: "Seated on a bed edge pressing the knees apart, or side-lying. Lean slightly forward if seated.",
              tag: "Slow return from your plan. Rest suggested.",
              phases: [
                ph("up", "Open", 1),
                ph("hold", "Squeeze", 1),
                ph("down", "Return", 2),
              ],
            }),
          ],
        },
        {
          label: "Cool-down",
          items: [
            holdEx("h3p", "Figure-4", 60, { groups: RL }),
            holdEx("h3q", "Couch stretch", 45, { groups: RL }),
            holdEx("h3r", "Child's pose", 120),
          ],
        },
      ],
    },
  };

  /* ---------- steps ---------- */
  function groupsOf(e) {
    return e.cfg.single ? e.single.groups : e.cfg.groups;
  }
  function build(e) {
    const c = e.cfg,
      st = [],
      g = groupsOf(e) || [null];
    function base(o) {
      o.sets = c.sets;
      o.reps = c.reps;
      return o;
    }
    st.push(
      base({
        kind: "ready",
        label: "Get ready",
        sec: 5,
        set: 1,
        rep: 0,
        g: g[0],
        cue: "Get into position",
      }),
    );
    for (let s = 1; s <= c.sets; s++) {
      for (let gi = 0; gi < g.length; gi++) {
        if (gi > 0)
          st.push(
            base({
              kind: "switch",
              label: "Switch",
              sec: 5,
              set: s,
              rep: 0,
              g: g[gi],
              cue: "Switch to " + String(g[gi]).toLowerCase(),
            }),
          );
        for (let r = 1; r <= c.reps; r++) {
          for (let pi = 0; pi < e.phases.length; pi++) {
            const sec = c.secs[pi];
            if (sec > 0)
              st.push(
                base({
                  kind: e.phases[pi].kind,
                  label: e.phases[pi].label,
                  sec: sec,
                  set: s,
                  rep: r,
                  g: g[gi],
                  cue: e.phases[pi].cue,
                }),
              );
          }
        }
      }
      if (s < c.sets && c.rest > 0)
        st.push(
          base({
            kind: "rest",
            label: "Rest",
            sec: c.rest,
            set: s + 1,
            rep: 0,
            g: g[0],
            cue: "Breathe. Next set is coming.",
          }),
        );
    }
    return st;
  }
  function totalOf(st) {
    return st.reduce(function (a, s) {
      return a + s.sec;
    }, 0);
  }

  /* ---------- sound, vibration, wake lock ---------- */
  let soundOn = true,
    actx = null,
    wl = null;
  function beep(freq, dur, vol) {
    if (!soundOn) return;
    try {
      if (!actx)
        actx = new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      const o = actx.createOscillator(),
        g = actx.createGain(),
        t = actx.currentTime;
      o.type = "sine";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.25, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(actx.destination);
      o.start(t);
      o.stop(t + dur + 0.03);
    } catch (x) {}
  }
  function buzz(ms) {
    try {
      if (soundOn && navigator.vibrate) navigator.vibrate(ms);
    } catch (x) {}
  }
  function lock() {
    try {
      if (navigator.wakeLock)
        navigator.wakeLock
          .request("screen")
          .then(function (l) {
            wl = l;
          })
          .catch(function () {});
    } catch (x) {}
  }
  function unlock() {
    try {
      if (wl) wl.release();
    } catch (x) {}
    wl = null;
  }
  const TONE = {
    up: 700,
    hold: 540,
    down: 420,
    reset: 320,
    switch: 520,
    rest: 330,
  };
  function cueStep(s) {
    const f = TONE[s.kind];
    if (!f) return;
    beep(f, s.kind === "rest" ? 0.35 : 0.12, 0.25);
    if (s.kind === "switch")
      setTimeout(function () {
        beep(f, 0.12, 0.25);
      }, 170);
    buzz(s.kind === "rest" ? 90 : 25);
  }

  /* ---------- runner ---------- */
  const R = {
    e: null,
    st: [],
    cum: [],
    total: 0,
    i: 0,
    t0: 0,
    el0: 0,
    running: false,
    started: false,
    done: false,
    iv: null,
    lastTick: -1,
    chipKey: "",
  };
  const D = {};

  function setEx(e) {
    stopLoop();
    unlock();
    R.e = e;
    R.st = build(e);
    R.total = totalOf(R.st);
    let a = 0;
    R.cum = R.st.map(function (s) {
      const c = a;
      a += s.sec;
      return c;
    });
    R.i = 0;
    R.el0 = 0;
    R.running = false;
    R.started = false;
    R.done = false;
    R.chipKey = "";
    R.lastTick = -1;
    draw();
  }
  function stopLoop() {
    if (R.iv) {
      clearInterval(R.iv);
      R.iv = null;
    }
  }
  function play() {
    if (!R.e) return;
    if (R.done) setEx(R.e);
    if (R.running) {
      R.el0 = (performance.now() - R.t0) / 1000;
      R.running = false;
      stopLoop();
      unlock();
      draw();
      return;
    }
    R.running = true;
    if (!R.started) {
      R.started = true;
      R.chipKey = "";
    }
    R.t0 = performance.now() - R.el0 * 1000;
    R.iv = setInterval(tick, 50);
    lock();
    tick();
  }
  function tick() {
    let el = (performance.now() - R.t0) / 1000,
      s = R.st[R.i],
      changed = false;
    while (el >= s.sec) {
      el -= s.sec;
      R.t0 += s.sec * 1000;
      R.i++;
      changed = true;
      if (R.i >= R.st.length) {
        finish();
        return;
      }
      s = R.st[R.i];
    }
    if (changed) {
      R.lastTick = -1;
      cueStep(s);
    }
    const rem = Math.ceil(s.sec - el - 1e-6);
    if (
      s.sec >= 5 &&
      rem >= 1 &&
      rem <= 3 &&
      rem !== R.lastTick &&
      s.kind !== "up" &&
      s.kind !== "down"
    ) {
      R.lastTick = rem;
      beep(880, 0.06, 0.18);
    }
    draw(el);
  }
  function finish() {
    stopLoop();
    R.running = false;
    R.done = true;
    unlock();
    beep(660, 0.2, 0.25);
    setTimeout(function () {
      beep(880, 0.3, 0.25);
    }, 170);
    buzz(200);
    draw();
  }
  function skip() {
    if (!R.e || R.done) return;
    if (!R.started) {
      R.started = true;
      R.i = 0;
    }
    R.i++;
    if (R.i >= R.st.length) {
      finish();
      return;
    }
    R.el0 = 0;
    R.t0 = performance.now();
    R.lastTick = -1;
    R.chipKey = "";
    cueStep(R.st[R.i]);
    draw(0);
  }
  function resetRun() {
    if (R.e) setEx(R.e);
  }

  /* ---------- drawing ---------- */
  function draw(el) {
    const e = R.e;
    if (!e || !D.ring) return;
    let s = R.st[R.i],
      k = "ready",
      arrow = "",
      big = "",
      lab = "",
      prog = 0,
      cue = "",
      nxt = "",
      ovr = 0,
      chips = [];
    if (R.done) {
      arrow = "✦";
      big = "done";
      prog = 1;
      nxt = "Nice work.";
      ovr = 1;
    } else if (!R.started) {
      big = fmt(R.total);
      lab = "total time";
      nxt = "Tap play to begin";
    } else {
      if (el == null)
        el = R.running ? (performance.now() - R.t0) / 1000 : R.el0;
      const rem = Math.max(0, Math.ceil(s.sec - el - 1e-6));
      k = s.kind;
      arrow = ARROW[s.kind] || "";
      big = secTxt(rem);
      lab = s.label;
      prog = Math.min(1, el / s.sec);
      cue = s.cue || "";
      const n = R.st[R.i + 1];
      nxt = n
        ? "up next · " +
          n.label +
          " · " +
          (n.sec >= 60 ? fmt(n.sec) : n.sec + "s")
        : "last one";
      ovr = (R.cum[R.i] + el) / R.total;
      const key = R.i + ":" + R.started;
      if (key !== R.chipKey) {
        R.chipKey = key;
        if (s.sets > 1)
          chips.push(
            (s.kind === "rest" ? "Next · Set " : "Set ") + s.set + "/" + s.sets,
          );
        if (s.rep > 0 && s.reps > 1)
          chips.push(e.repWord + " " + s.rep + "/" + s.reps);
        if (s.g) chips.push(s.g);
        D.chips.textContent = "";
        chips.forEach(function (c) {
          D.chips.appendChild(mk("span", "x-chip", c));
        });
      }
    }
    if (!R.started || R.done) {
      D.chips.textContent = "";
      R.chipKey = "";
    }
    D.ring.className = "x-ring k-" + k;
    D.bar.setAttribute("stroke-dashoffset", CIRC * (1 - prog));
    D.arrow.textContent = arrow;
    D.sec.textContent = big;
    D.phase.textContent = lab;
    D.pcue.textContent = cue;
    D.next.textContent = nxt;
    D.prog.style.width = Math.min(100, ovr * 100) + "%";
    D.play.className = "play" + (R.running ? " running" : "");
    D.play.textContent = R.running ? "II" : "▶";
    D.play.setAttribute("aria-label", R.running ? "Pause" : "Start");
  }

  /* ---------- player and adjust DOM (one instance, moved into the open row) ---------- */
  function buildPlayer() {
    const p = mk("div", "x-player");
    D.chips = mk("div", "x-chips");
    D.ring = mk("div", "x-ring k-ready");
    D.ring.innerHTML =
      '<svg width="180" height="180" aria-hidden="true"><circle class="x-track" cx="90" cy="90" r="72"></circle><circle class="x-bar" cx="90" cy="90" r="72"></circle></svg>';
    D.bar = D.ring.querySelector(".x-bar");
    D.bar.setAttribute("stroke-dasharray", CIRC);
    D.bar.setAttribute("stroke-dashoffset", CIRC);
    const mid = mk("div", "x-mid");
    D.arrow = mk("div", "x-arrow");
    D.sec = mk("div", "x-sec2");
    D.phase = mk("div", "x-phase");
    D.sec.setAttribute("role", "timer");
    D.sec.setAttribute("aria-live", "off");
    mid.appendChild(D.arrow);
    mid.appendChild(D.sec);
    mid.appendChild(D.phase);
    D.ring.appendChild(mid);
    D.pcue = mk("div", "x-pcue");
    D.next = mk("div", "x-next");
    const ctl = mk("div", "x-controls");
    const sk = mk("button", "small", "›");
    sk.setAttribute("aria-label", "Skip to next step");
    sk.onclick = skip;
    D.play = mk("button", "play", "▶");
    D.play.onclick = play;
    const rs = mk("button", "small", "↺");
    rs.setAttribute("aria-label", "Reset");
    rs.style.fontSize = "14px";
    rs.onclick = resetRun;
    ctl.appendChild(sk);
    ctl.appendChild(D.play);
    ctl.appendChild(rs);
    const pg = mk("div", "x-prog");
    D.prog = mk("div");
    pg.appendChild(D.prog);
    p.appendChild(D.chips);
    p.appendChild(D.ring);
    p.appendChild(D.pcue);
    p.appendChild(D.next);
    p.appendChild(ctl);
    p.appendChild(pg);
    return p;
  }

  function stepper(label, val, min, max, step, unit, onChange) {
    const row = mk("div", "x-step");
    row.appendChild(mk("span", "x-slabel", label));
    const ctl = mk("span", "x-sctl");
    const minus = mk("button", "x-sbtn", "−"),
      plus = mk("button", "x-sbtn", "+"),
      v = mk("span", "x-sval", val + unit);
    minus.setAttribute("aria-label", "Decrease " + label);
    plus.setAttribute("aria-label", "Increase " + label);
    function set(n) {
      n = Math.max(min, Math.min(max, n));
      val = n;
      v.textContent = n + unit;
      onChange(n);
    }
    minus.onclick = function () {
      set(val - step);
    };
    plus.onclick = function () {
      set(val + step);
    };
    ctl.appendChild(minus);
    ctl.appendChild(v);
    ctl.appendChild(plus);
    row.appendChild(ctl);
    return row;
  }

  function adjusted(e) {
    save(e);
    resetRun();
    updMeta(e);
  }
  function renderAdjust(e, focusToggle) {
    const box = D.adjBox;
    box.textContent = "";
    const c = e.cfg;
    box.appendChild(
      stepper("Sets", c.sets, 1, 8, 1, "", function (n) {
        c.sets = n;
        adjusted(e);
        renderRest();
      }),
    );
    if (!e.hold)
      box.appendChild(
        stepper(e.repWord + "s", c.reps, 1, 40, 1, "", function (n) {
          c.reps = n;
          adjusted(e);
        }),
      );
    const restHost = mk("div");
    box.appendChild(restHost);
    function renderRest() {
      restHost.textContent = "";
      if (c.sets > 1)
        restHost.appendChild(
          stepper("Rest between sets", c.rest, 0, 240, 5, " s", function (n) {
            c.rest = n;
            adjusted(e);
          }),
        );
    }
    renderRest();
    e.phases.forEach(function (p, i) {
      box.appendChild(
        stepper(
          p.label + (e.hold ? " time" : ""),
          c.secs[i],
          p.min,
          120,
          p.step,
          " s",
          function (n) {
            c.secs[i] = n;
            adjusted(e);
          },
        ),
      );
    });
    if (e.single) {
      const tg = mk("button", "x-toggle", "Single-leg, each side");
      tg.setAttribute("aria-pressed", c.single ? "true" : "false");
      tg.onclick = function () {
        c.single = !c.single;
        c.reps = c.single ? e.single.reps : e.def.reps;
        adjusted(e);
        renderAdjust(e, true);
      };
      box.appendChild(tg);
      if (focusToggle) tg.focus();
    }
    const df = mk("button", "x-defaults", "Reset to plan defaults");
    df.onclick = function () {
      e.cfg = JSON.parse(JSON.stringify(e.def));
      adjusted(e);
      renderAdjust(e);
    };
    box.appendChild(df);
  }

  /* ---------- rows ---------- */
  function summary(e) {
    let c = e.cfg,
      g = groupsOf(e),
      a;
    if (e.hold) a = (c.sets > 1 ? c.sets + " × " : "") + c.secs[0] + " s";
    else a = c.sets + " × " + c.reps;
    if (g && g.length > 1)
      a += " each " + (e.cfg.single ? "side" : e.groupWord);
    if (!e.hold)
      a +=
        " · " +
        c.secs
          .filter(function (v) {
            return v > 0;
          })
          .join("-") +
        " s tempo";
    if (c.sets > 1 && c.rest > 0) a += " · rest " + c.rest + " s";
    a += " · ~" + Math.max(1, Math.round(totalOf(build(e)) / 60)) + " min";
    return a;
  }
  function updMeta(e) {
    if (e.el) e.el.meta.textContent = summary(e);
  }

  let all = [],
    openEx = null;
  function closeAll() {
    stopLoop();
    unlock();
    R.running = false;
    all.forEach(function (e) {
      e.el.row.classList.remove("open");
      e.el.h.setAttribute("aria-expanded", "false");
    });
    openEx = null;
  }
  function toggle(e) {
    const was = openEx === e;
    closeAll();
    if (was) return;
    openEx = e;
    e.el.row.classList.add("open");
    e.el.h.setAttribute("aria-expanded", "true");
    D.cue.textContent = e.cue;
    D.tag.textContent = e.tag;
    const b = e.el.body;
    b.textContent = "";
    b.appendChild(D.cue);
    b.appendChild(D.tag);
    b.appendChild(D.player);
    b.appendChild(D.adjust);
    renderAdjust(e);
    setEx(e);
    const rm =
      window.matchMedia &&
      matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      e.el.row.scrollIntoView({
        block: "nearest",
        behavior: rm ? "auto" : "smooth",
      });
    } catch (x) {}
  }
  function rowFor(e) {
    const row = mk("div", "x-row");
    const h = mk("button", "x-rowhead");
    h.setAttribute("aria-expanded", "false");
    const t = mk("span", "x-rowtxt");
    t.appendChild(mk("div", "x-rowname", e.name));
    const meta = mk("div", "x-rowmeta");
    t.appendChild(meta);
    h.appendChild(t);
    h.appendChild(mk("span", "x-chev", "▾"));
    const body = mk("div", "x-body");
    row.appendChild(h);
    row.appendChild(body);
    e.el = { row: row, h: h, meta: meta, body: body };
    h.onclick = function () {
      toggle(e);
    };
    updMeta(e);
    return row;
  }

  /* ---------- panels ---------- */
  const sndBtns = [];
  function buildPanel(id) {
    const p = PANELS[id],
      root = $("panel-" + id),
      w = mk("div", "x-wrap"),
      head = mk("div", "x-head");
    head.appendChild(mk("div", "eyebrow", p.eyebrow));
    head.appendChild(mk("div", "x-title", p.title));
    head.appendChild(
      mk(
        "p",
        "x-lead",
        "Tap an exercise to open its timer. Warm-up moves are not timed.",
      ),
    );
    const sb = mk("button", "x-sound", "Sound on");
    sb.setAttribute("aria-pressed", "true");
    sb.onclick = function () {
      soundOn = !soundOn;
      sndBtns.forEach(function (b) {
        b.textContent = soundOn ? "Sound on" : "Sound off";
        b.setAttribute("aria-pressed", soundOn ? "true" : "false");
      });
      if (soundOn) beep(600, 0.08, 0.2);
    };
    sndBtns.push(sb);
    head.appendChild(sb);
    w.appendChild(head);
    p.blocks.forEach(function (bl) {
      w.appendChild(mk("div", "x-sec", bl.label));
      bl.items.forEach(function (e) {
        all.push(e);
        w.appendChild(rowFor(e));
      });
    });
    root.appendChild(w);
  }

  D.cue = mk("p", "x-cue");
  D.tag = mk("p", "x-tag");
  D.player = buildPlayer();
  D.adjust = mk("details", "x-adjust");
  D.adjust.appendChild(mk("summary", null, "Adjust sets, reps and tempo"));
  D.adjBox = mk("div");
  D.adjust.appendChild(D.adjBox);
  ["h1", "h2", "h3"].forEach(buildPanel);

  /* ---------- tabs: sub-tabs (Core / Home 1-3) are handled by site.js; here we
     just stop any running timer when the tab or sub-tab changes ---------- */
  document.addEventListener("tab", function () {
    closeAll();
  });
  document.addEventListener("click", function (e) {
    if (e.target.closest("#t-timers .subtabs")) closeAll();
  });
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && R.running) {
      lock();
    }
  });
})();
