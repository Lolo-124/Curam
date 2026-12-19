/* ***************************************************************************
   TODO BEFORE HOSTING ON GITHUB: delete the "TEMPORARY starting data" block
   below (search for SEED_LOGS) and the two `hadSaved` lines, then run
   `npm run dist`. Otherwise your personal weigh-ins ship with the site.
   *************************************************************************** */
/* ===========================================================================
   CURAM · tracker.js — loaded only by p/06-weight-loss-tracker.html
   Needs site.js loaded first (it fires the "tab" event this file listens for).
   =========================================================================== */
(function () {
  "use strict";
  /* ---------- helpers ---------- */
  const $ = (s) => document.querySelector(s);
  const esc = (s) =>
    String(s == null ? "" : s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const pad = (n) => String(n).padStart(2, "0");
  const ymd = (d) =>
    d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const today = () => ymd(new Date());
  const parse = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  };
  const fmt = (s) =>
    parse(s).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  const addDays = (s, n) => {
    const d = parse(s);
    d.setDate(d.getDate() + n);
    return ymd(d);
  };
  const dayDiff = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
  const uid = () => Math.random().toString(36).slice(2, 9);
  const r1 = (n) => Math.round(n * 10) / 10;
  const MEAS = [
    ["waist", "Waist"],
    ["hips", "Hips"],
    ["chest", "Chest"],
    ["thigh", "Thigh"],
    ["arm", "Arm"],
    ["neck", "Neck"],
  ];

  /* ---------- state ---------- */
  const SUPP_DEFAULTS = [
    ["Vitamin D3", "1000–2000 IU, with a meal"],
    ["Magnesium glycinate", "200–400 mg, evening"],
    ["Omega-3 fish oil", "1–2 g EPA+DHA, with a meal"],
    ["Multivitamin", "1 daily, with food"],
    ["Electrolytes (sodium/potassium)", "Daily, especially if low-carb"],
    ["Fiber (psyllium husk)", "5 g daily, with plenty of water"],
    ["Protein powder", "1 scoop to hit protein goal"],
    ["Creatine monohydrate", "3–5 g daily"],
  ].map(([name, dose]) => ({ id: uid(), name, dose, have: false }));
  let S = {
    logs: [],
    goal: null,
    groceries: "",
    supps: SUPP_DEFAULTS,
    suppLog: {},
  };
  let tab = (location.hash || "#progress").slice(1);
  if (!["progress", "goal", "nutrition", "supplements"].includes(tab))
    tab = "progress";
  let onlyMakeable = false,
    sortBy = "value",
    maxCarb = 10;

  /* !!! TEMPORARY starting data — DELETE THIS BLOCK before hosting on GitHub !!!
     (also the `hadSaved` lines below, then run `npm run dist`).
     Used only when this browser has nothing saved yet. */
  const SEED_LOGS = [
    ["2024-12-27", 175], ["2025-01-27", 185], ["2025-02-27", 173], ["2025-03-27", 186],
    ["2025-04-27", 178], ["2025-05-27", 169], ["2025-06-27", 151], ["2025-07-27", 140],
    ["2025-08-27", 133], ["2025-09-27", 119], ["2025-10-27", 126], ["2025-11-27", 128],
    ["2025-12-27", 133], ["2026-01-27", 128], ["2026-02-27", 124], ["2026-03-27", 123],
    ["2026-04-27", 118], ["2026-05-27", 119], ["2026-06-27", 124], ["2026-07-27", 137],
    ["2026-08-27", 132], ["2026-09-27", 145], ["2026-10-27", 147], ["2026-11-27", 133],
  ].map(([date, weight]) => ({ date, weight }));
  let storageOK = true,
    lastSaved = 0,
    hadSaved = false;
  try {
    const raw = localStorage.getItem("wlt");
    if (raw) {
      S = Object.assign(S, JSON.parse(raw));
      hadSaved = true;
    }
    lastSaved = +localStorage.getItem("wlt-t") || 0;
  } catch (e) {}
  if (!hadSaved) S.logs = SEED_LOGS.map((l) => Object.assign({}, l));
  try {
    localStorage.setItem("wlt-probe", "1");
    localStorage.removeItem("wlt-probe");
  } catch (e) {
    storageOK = false;
  }
  /* ask the browser not to evict this page's saved data when it is short on space */
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  } catch (e) {}

  function save() {
    try {
      localStorage.setItem("wlt", JSON.stringify(S));
      lastSaved = Date.now();
      localStorage.setItem("wlt-t", String(lastSaved));
      storageOK = true;
    } catch (e) {
      storageOK = false;
    }
    updateSaveNote();
  }
  /* ---------- progress ---------- */
  const wlogs = () =>
    S.logs
      .filter((l) => l.weight != null)
      .sort((a, b) => (a.date < b.date ? -1 : 1));
  /* every drop and every rise between consecutive weigh-ins, added up separately */
  function totals() {
    const w = wlogs();
    let lost = 0,
      gained = 0;
    for (let i = 1; i < w.length; i++) {
      const d = w[i].weight - w[i - 1].weight;
      if (d < 0) lost -= d;
      else gained += d;
    }
    return { lost: r1(lost), gained: r1(gained) };
  }
  function prediction() {
    const w = wlogs();
    if (w.length < 2)
      return { err: "Log at least 2 weights to get a prediction." };
    const last = w.slice(-3);
    const days = dayDiff(last[0].date, last[last.length - 1].date);
    if (days <= 0)
      return {
        err: "Your last logs are on the same day — need a few days apart.",
      };
    const lost = last[0].weight - last[last.length - 1].weight;
    const perDay = lost / days;
    const cur = last[last.length - 1].weight;
    const target = S.goal ? S.goal.target : null;
    return {
      n: last.length,
      perDay,
      perWeek: perDay * 7,
      cur,
      target,
      from: last[0].date,
      to: last[last.length - 1].date,
    };
  }
  function chart() {
    const w = wlogs().slice(-30);
    if (w.length < 2) return "";
    const W = 320,
      H = 110,
      p = 8;
    const vals = w.map((l) => l.weight);
    if (S.goal) vals.push(S.goal.target);
    let lo = Math.min(...vals),
      hi = Math.max(...vals);
    if (hi - lo < 2) {
      hi += 1;
      lo -= 1;
    }
    const x = (i) => p + (i * (W - 2 * p)) / (w.length - 1),
      y = (v) => p + ((hi - v) * (H - 2 * p)) / (hi - lo);
    const pts = w.map((l, i) => x(i) + "," + y(l.weight)).join(" ");
    const tl = S.goal
      ? `<line x1="${p}" x2="${W - p}" y1="${y(S.goal.target)}" y2="${y(S.goal.target)}" stroke="var(--navy)" stroke-dasharray="4 3" stroke-width="1"/>`
      : "";
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="margin-top:10px">${tl}<polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"/>${w.map((l, i) => `<circle cx="${x(i)}" cy="${y(l.weight)}" r="3" fill="var(--accent)"/>`).join("")}</svg><div class="mute">Last ${w.length} weigh-ins${S.goal ? " · dashed line = goal" : ""}</div>`;
  }
  function viewProgress() {
    const w = wlogs();
    const latest = w[w.length - 1],
      first = w[0];
    const lastMeas = {};
    MEAS.forEach(([k]) => {
      const l = [...S.logs]
        .filter((x) => x[k] != null)
        .sort((a, b) => (a.date < b.date ? -1 : 1));
      lastMeas[k] = { first: l[0], last: l[l.length - 1] };
    });
    const logs = [...S.logs].sort((a, b) => (a.date < b.date ? 1 : -1));
    const tot = totals();
    return `
<div class="card">
  <h2>Log today</h2>
  <div class="row"><div><label>Date</label><input type="date" id="l-date" value="${today()}"></div>
  <div><label>Weight (lb)</label><input type="number" inputmode="decimal" step="0.1" id="l-weight" placeholder="${latest ? latest.weight : ""}"></div></div>
  <div class="row" style="margin-top:8px">${MEAS.map(([k, n]) => `<div><label>${n} (in)</label><input type="number" inputmode="decimal" step="0.1" id="l-${k}"></div>`).join("")}</div>
  <div style="margin-top:10px"><button class="primary" data-a="addlog">Save entry</button></div>
</div>
${
  latest
    ? `<div class="card">
  <div class="stats">
    <div><b>${latest.weight}</b><span class="mute">current lb</span></div>
    <div><b>${S.goal ? r1(latest.weight - S.goal.target) : "–"}</b><span class="mute">lb to goal</span></div>
    <div><b>${r1(first.weight - latest.weight)}</b><span class="mute">lb lost</span></div>
  </div>
  <div class="stats" style="grid-template-columns:repeat(2,1fr);margin-top:8px">
    <div><b>${tot.lost}</b><span class="mute">total lb lost</span></div>
    <div><b>${tot.gained}</b><span class="mute">total lb regained</span></div>
  </div>
  <div class="note">Totals add up every drop and every rise between weigh-ins, so weight you lose and later gain back counts in both.</div>
  <div style="margin-top:12px"><button class="primary" data-a="predict">How long to reach my goal?</button></div>
  <div id="pred"></div>
  ${chart()}
</div>`
    : ""
}
${
  MEAS.some(([k]) => lastMeas[k].last)
    ? `<div class="card"><h2>Measurements</h2>
  ${MEAS.filter(([k]) => lastMeas[k].last)
    .map(([k, n]) => {
      const f = lastMeas[k].first[k],
        l = lastMeas[k].last[k],
        d = r1(l - f);
      return `<div class="log"><span>${n}</span><span><b>${l} in</b> <span class="mute">${lastMeas[k].first === lastMeas[k].last ? "" : (d > 0 ? "+" : "") + d + " since start"}</span></span></div>`;
    })
    .join("")}</div>`
    : ""
}
${
  logs.length
    ? `<div class="card"><h2>Entries</h2>${logs
        .map(
          (l) =>
            `<div class="log"><span>${fmt(l.date)} · <b>${l.weight != null ? l.weight + " lb" : "–"}</b> <span class="mute">${MEAS.filter(
              ([k]) => l[k] != null,
            )
              .map(([k, n]) => n[0] + ":" + l[k])
              .join(
                " ",
              )}</span></span><button class="ghost" data-a="dellog" data-d="${l.date}">✕</button></div>`,
        )
        .join("")}</div>`
    : ""
}
${viewBackup()}`;
  }
  function saveNote() {
    if (!storageOK)
      return "⚠ This browser isn't letting the page save (a private window?). Download a backup to keep your entries.";
    return lastSaved
      ? "Saved on this device · " +
          new Date(lastSaved).toLocaleString(undefined, {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })
      : "Saves automatically on this device.";
  }
  function updateSaveNote() {
    const el = $("#savestat");
    if (el) el.textContent = saveNote();
  }
  function viewBackup() {
    return `<div class="card"><h2>Backup</h2>
  <div class="mute" id="savestat">${saveNote()}</div>
  <div style="margin-top:10px"><button data-a="export">Download backup</button></div>
  <div style="margin-top:10px"><label>Restore from a backup file</label><input type="file" id="imp" accept="application/json,.json"></div>
  <div class="note">Entries are saved in this browser on this device. If you open the site from a different address or browser, or clear site data, they won't be there — restore from a backup to bring them back.</div></div>`;
  }
  function runPredict() {
    const p = prediction(),
      el = $("#pred");
    if (p.err) {
      el.innerHTML = `<div class="pred bad">${p.err}</div>`;
      return;
    }
    let t = p.target;
    if (t == null) {
      el.innerHTML = `<div class="pred">Set a goal weight on the Goal tab first. Meanwhile: you're changing about <b>${r1(p.perWeek)} lb/week</b> (last ${p.n} logs).</div>`;
      return;
    }
    const remain = p.cur - t;
    if (remain <= 0) {
      el.innerHTML = `<div class="pred"><b>Goal reached.</b> You're at ${p.cur} lb, goal ${t}.</div>`;
      return;
    }
    if (p.perDay <= 0) {
      el.innerHTML = `<div class="pred bad">Over your last ${p.n} logs (${fmt(p.from)}–${fmt(p.to)}) weight is flat or up (${r1(p.perWeek)} lb/week), so there's no projection yet.</div>`;
      return;
    }
    const days = Math.ceil(remain / p.perDay),
      date = addDays(today(), days);
    el.innerHTML = `<div class="pred"><div class="big">${days} days</div><div>≈ ${r1(days / 7)} weeks · around <b>${parse(date).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}</b></div>
<div class="mute" style="margin-top:6px">Rate: ${r1(p.perWeek)} lb/week from your last ${p.n} logs · ${r1(remain)} lb to go</div></div>`;
  }

  /* ---------- goal ---------- */
  function viewGoal() {
    const w = wlogs(),
      latest = w[w.length - 1];
    const g = S.goal;
    let h = `<div class="card"><h2>${g ? "Edit goal" : "Set a goal"}</h2>
<div class="row"><div><label>Starting weight (lb)</label><input type="number" inputmode="decimal" step="0.1" id="g-start" value="${g ? g.start : latest ? latest.weight : ""}"></div>
<div><label>Goal weight (lb)</label><input type="number" inputmode="decimal" step="0.1" id="g-target" value="${g ? g.target : ""}"></div></div>
<div style="margin-top:10px"><button class="primary" data-a="setgoal">${g ? "Update goal" : "Create checklist"}</button>${g ? ` <button class="ghost" data-a="cleargoal">Clear</button>` : ""}</div></div>`;
    if (g) {
      const n = g.checks.length,
        done = g.checks.filter(Boolean).length;
      h += `<div class="card"><h2>${done} of ${n} lb</h2><div class="bar"><i style="width:${n ? (done / n) * 100 : 0}%"></i></div>
  <div class="mute" style="margin-bottom:10px">Tap a box when you lose a pound. Tap again to untick if it comes back.</div>
  <div class="boxes">${g.checks.map((c, i) => `<div class="box ${c ? "on" : ""}" data-a="tick" data-i="${i}"><b>${i + 1}</b><span>${r1(g.start - (i + 1))}</span></div>`).join("")}</div></div>`;
    }
    return h;
  }

  /* ---------- nutrition ---------- */
  // k = match keywords; s = pantry staple (not required)
  const R = [
    {
      n: "Spinach & cheese scramble",
      p: 22,
      c: 3,
      $: 1.2,
      i: [
        ["eggs", ["egg"]],
        ["spinach", ["spinach"]],
        ["cheese", ["cheese", "cheddar", "mozzarella"]],
        ["butter or oil", ["butter", "oil"], 1],
      ],
      st: [
        "Whisk 3 eggs. Wilt a handful of spinach in butter or oil.",
        "Add eggs, stir gently until soft-set.",
        "Top with cheese, salt and pepper.",
      ],
    },
    {
      n: "Ham & cheese omelet",
      p: 26,
      c: 2,
      $: 1.5,
      i: [
        ["eggs", ["egg"]],
        ["ham", ["ham"]],
        ["cheese", ["cheese", "cheddar", "mozzarella"]],
      ],
      st: [
        "Beat 3 eggs, pour into a hot oiled pan.",
        "Add diced ham and cheese to one half.",
        "Fold and cook 1–2 minutes.",
      ],
    },
    {
      n: "Cottage cheese egg bake",
      p: 24,
      c: 4,
      $: 1.1,
      i: [
        ["eggs", ["egg"]],
        ["cottage cheese", ["cottage"]],
        ["spinach", ["spinach"]],
      ],
      st: [
        "Mix 6 eggs, 1 cup cottage cheese, chopped spinach, salt.",
        "Pour into a greased dish.",
        "Bake 375°F for 25–30 minutes. Makes ~3 servings.",
      ],
    },
    {
      n: "Tuna lettuce wraps",
      p: 28,
      c: 3,
      $: 1.5,
      i: [
        ["canned tuna", ["tuna"]],
        ["mayo or Greek yogurt", ["mayo", "yogurt"]],
        ["celery", ["celery"]],
        ["lettuce", ["lettuce", "romaine"]],
      ],
      st: [
        "Mix drained tuna, mayo, chopped celery, salt and pepper.",
        "Spoon into lettuce leaves.",
      ],
    },
    {
      n: "Salmon patties",
      p: 27,
      c: 3,
      $: 1.6,
      i: [
        ["canned salmon", ["salmon"]],
        ["egg", ["egg"]],
        ["onion", ["onion"]],
        ["oil", ["oil", "butter"], 1],
      ],
      st: [
        "Mix drained salmon, 1 egg, minced onion, pepper.",
        "Form patties, pan-fry 3–4 minutes per side.",
      ],
    },
    {
      n: "Sheet-pan chicken thighs & broccoli",
      p: 35,
      c: 6,
      $: 2.0,
      i: [
        ["chicken thighs", ["thigh"]],
        ["broccoli", ["broccoli"]],
        ["olive oil", ["oil"], 1],
      ],
      st: [
        "Toss chicken and broccoli with oil, salt, pepper, garlic powder.",
        "Roast 425°F for 25–30 minutes until chicken hits 165°F.",
      ],
    },
    {
      n: "Turkey taco skillet",
      p: 32,
      c: 7,
      $: 2.2,
      i: [
        ["ground turkey", ["turkey"]],
        ["bell pepper", ["pepper"]],
        ["onion", ["onion"]],
        ["cheese", ["cheese", "cheddar"]],
        ["taco seasoning", ["taco", "chili powder", "cumin"], 1],
      ],
      st: [
        "Brown turkey with onion and pepper.",
        "Add taco seasoning and a splash of water, simmer 5 min.",
        "Top with cheese.",
      ],
    },
    {
      n: "Egg roll in a bowl",
      p: 26,
      c: 8,
      $: 1.8,
      i: [
        ["ground pork or turkey", ["pork", "turkey"]],
        ["cabbage", ["cabbage", "coleslaw"]],
        ["garlic", ["garlic"], 1],
        ["soy sauce", ["soy"], 1],
      ],
      st: [
        "Brown the meat with garlic.",
        "Add shredded cabbage and soy sauce, cook until tender, 6–8 min.",
      ],
    },
    {
      n: "Beef & cabbage skillet",
      p: 27,
      c: 7,
      $: 2.3,
      i: [
        ["ground beef", ["beef"]],
        ["cabbage", ["cabbage"]],
        ["onion", ["onion"]],
      ],
      st: [
        "Brown beef with onion; drain if needed.",
        "Add chopped cabbage, salt, pepper; cover and cook until soft.",
      ],
    },
    {
      n: "Sausage & peppers",
      p: 20,
      c: 8,
      $: 2.0,
      i: [
        ["sausage", ["sausage"]],
        ["bell pepper", ["pepper"]],
        ["onion", ["onion"]],
      ],
      st: [
        "Slice sausage, peppers, onion.",
        "Pan-fry or roast at 425°F for 20 min.",
      ],
    },
    {
      n: "Shrimp & zucchini noodles",
      p: 28,
      c: 6,
      $: 3.2,
      i: [
        ["shrimp", ["shrimp"]],
        ["zucchini", ["zucchini", "courgette"]],
        ["garlic", ["garlic"], 1],
        ["butter", ["butter", "oil"], 1],
      ],
      st: [
        "Sauté garlic in butter, add shrimp 2–3 min per side.",
        "Add spiralized zucchini 2 min. Season.",
      ],
    },
    {
      n: "Slow-cooker salsa chicken",
      p: 34,
      c: 5,
      $: 1.8,
      i: [
        ["chicken breast", ["chicken breast", "chicken"]],
        ["salsa", ["salsa"]],
      ],
      st: [
        "Put chicken and 1 cup salsa in slow cooker.",
        "Cook low 6–7 hours or high 3–4. Shred.",
      ],
    },
    {
      n: "Chicken salad (Greek yogurt)",
      p: 32,
      c: 4,
      $: 1.9,
      i: [
        ["cooked chicken", ["chicken"]],
        ["Greek yogurt", ["yogurt"]],
        ["celery", ["celery"]],
      ],
      st: [
        "Shred cooked chicken.",
        "Mix with yogurt, chopped celery, lemon or mustard, salt.",
      ],
    },
    {
      n: "Chicken Caesar-style salad",
      p: 36,
      c: 4,
      $: 2.4,
      i: [
        ["chicken breast", ["chicken"]],
        ["romaine/lettuce", ["lettuce", "romaine"]],
        ["parmesan", ["parmesan"]],
        [
          "Caesar or ranch dressing",
          ["caesar", "ranch", "dressing", "mayo"],
          1,
        ],
      ],
      st: [
        "Grill or pan-sear sliced chicken.",
        "Toss lettuce with dressing and parmesan; top with chicken.",
      ],
    },
    {
      n: "Cauliflower fried rice",
      p: 25,
      c: 9,
      $: 1.9,
      i: [
        ["riced cauliflower", ["cauliflower"]],
        ["eggs", ["egg"]],
        ["chicken", ["chicken"]],
        ["soy sauce", ["soy"], 1],
      ],
      st: [
        "Scramble eggs and set aside; cook diced chicken.",
        "Add cauliflower rice, soy sauce, 5 min; stir eggs back in.",
      ],
    },
    {
      n: "Egg drop soup with chicken",
      p: 22,
      c: 3,
      $: 1.4,
      i: [
        ["chicken broth", ["broth", "stock"]],
        ["eggs", ["egg"]],
        ["chicken", ["chicken"]],
        ["spinach", ["spinach"], 1],
      ],
      st: [
        "Simmer broth with shredded chicken.",
        "Stir in beaten eggs in a thin stream; add spinach.",
      ],
    },
    {
      n: "Turkey-stuffed bell peppers",
      p: 30,
      c: 9,
      $: 2.3,
      i: [
        ["ground turkey", ["turkey"]],
        ["bell peppers", ["pepper"]],
        ["cheese", ["cheese", "mozzarella"]],
        ["tomato sauce", ["tomato"]],
      ],
      st: [
        "Halve peppers; brown turkey with tomato sauce.",
        "Fill peppers, top with cheese, bake 375°F 25–30 min.",
      ],
    },
    {
      n: "Pork chops & green beans",
      p: 32,
      c: 5,
      $: 2.2,
      i: [
        ["pork chops", ["pork chop", "pork"]],
        ["green beans", ["green bean"]],
        ["garlic", ["garlic"], 1],
      ],
      st: [
        "Sear seasoned chops 4–5 min per side.",
        "Sauté green beans with garlic in same pan.",
      ],
    },
    {
      n: "No-bean beef chili",
      p: 27,
      c: 9,
      $: 2.1,
      i: [
        ["ground beef", ["beef"]],
        ["canned tomatoes", ["tomato"]],
        ["onion", ["onion"]],
        ["chili powder", ["chili"], 1],
      ],
      st: [
        "Brown beef and onion.",
        "Add tomatoes and chili powder; simmer 20–30 min.",
      ],
    },
    {
      n: "Baked tofu & broccoli stir-fry",
      p: 20,
      c: 8,
      $: 1.7,
      i: [
        ["firm tofu", ["tofu"]],
        ["broccoli", ["broccoli"]],
        ["soy sauce", ["soy"], 1],
      ],
      st: [
        "Press and cube tofu; pan-fry until crisp.",
        "Add broccoli and soy sauce, cook 4–5 min.",
      ],
    },
    {
      n: "Lemon salmon & asparagus",
      p: 34,
      c: 4,
      $: 4.0,
      i: [
        ["salmon fillet", ["salmon"]],
        ["asparagus", ["asparagus"]],
        ["lemon", ["lemon"], 1],
      ],
      st: [
        "Place on a sheet pan with oil, salt, lemon.",
        "Bake 400°F for 12–15 minutes.",
      ],
    },
    {
      n: "Turkey zucchini boats",
      p: 29,
      c: 8,
      $: 2.3,
      i: [
        ["zucchini", ["zucchini"]],
        ["ground turkey", ["turkey"]],
        ["mozzarella", ["mozzarella", "cheese"]],
        ["tomato sauce", ["tomato"]],
      ],
      st: [
        "Halve and scoop zucchini.",
        "Fill with browned turkey and sauce, top with cheese.",
        "Bake 400°F, 20–25 minutes.",
      ],
    },
    {
      n: "Cottage cheese & egg snack plate",
      p: 24,
      c: 5,
      $: 1.0,
      i: [
        ["cottage cheese", ["cottage"]],
        ["eggs", ["egg"]],
        ["cucumber or tomato", ["cucumber", "tomato"], 1],
      ],
      st: ["Hard-boil eggs (10 min).", "Serve with cottage cheese and veg."],
    },
  ];
  function matchRecipes() {
    const txt = " " + S.groceries.toLowerCase().replace(/[\n;]/g, ",") + " ";
    const has = (ks) => ks.some((k) => txt.includes(k));
    return R.map((r) => {
      const core = r.i.filter((x) => !x[2]);
      const hit = core.filter((x) => has(x[1])),
        miss = core.filter((x) => !has(x[1]));
      const val = r.p / r.$; // protein grams per dollar
      return {
        r,
        hit,
        miss,
        frac: core.length ? hit.length / core.length : 0,
        val,
      };
    })
      .filter(
        (m) =>
          m.hit.length > 0 &&
          m.r.c <= maxCarb &&
          (!onlyMakeable || m.miss.length === 0),
      )
      .sort(
        (a, b) =>
          b.frac - a.frac ||
          (sortBy === "value"
            ? b.val - a.val
            : sortBy === "protein"
              ? b.r.p - a.r.p
              : a.r.$ - b.r.$),
      );
  }
  function viewNutrition() {
    const has = S.groceries.trim().length > 0;
    let h = `<div class="card"><h2>My groceries</h2>
<label>One per line or comma separated (e.g. eggs, chicken thighs, broccoli)</label>
<textarea id="groc" placeholder="eggs&#10;ground turkey&#10;cabbage&#10;cottage cheese">${esc(S.groceries)}</textarea>
<div class="row" style="margin-top:8px">
 <div><label>Max carbs / serving</label><select id="f-carb">${[5, 8, 10, 15].map((v) => `<option value="${v}" ${v === maxCarb ? "selected" : ""}>${v} g</option>`).join("")}</select></div>
 <div><label>Sort by</label><select id="f-sort"><option value="value" ${sortBy === "value" ? "selected" : ""}>Protein per $</option><option value="protein" ${sortBy === "protein" ? "selected" : ""}>Most protein</option><option value="cheap" ${sortBy === "cheap" ? "selected" : ""}>Cheapest</option></select></div></div>
<label style="margin-top:8px;display:flex;gap:8px;align-items:center;font-size:.9rem;color:var(--ink)"><input type="checkbox" id="f-make" style="width:auto" ${onlyMakeable ? "checked" : ""}> Only recipes I can fully make</label>
<div style="margin-top:10px"><button class="primary" data-a="recipes">Find recipes</button></div>
<div class="note">Salt, oil, spices and soy sauce are assumed on hand. Costs are rough US estimates per serving.</div></div>`;
    if (has) {
      const ms = matchRecipes();
      h += ms.length
        ? ms
            .map(
              ({ r, hit, miss }) => `<div class="card rec"><h3>${esc(r.n)}</h3>
    <div class="mute">${r.p} g protein · ${r.c} g carbs · ~$${r.$.toFixed(2)} / serving</div>
    <div class="chips">${hit.map((x) => `<span class="chip">✓ ${esc(x[0])}</span>`).join("")}${miss.map((x) => `<span class="chip miss">need ${esc(x[0])}</span>`).join("")}</div>
    <details><summary>Ingredients &amp; steps</summary><div class="mute" style="margin-top:6px">${r.i.map((x) => esc(x[0])).join(", ")}</div><ol>${r.st.map((s) => `<li>${esc(s)}</li>`).join("")}</ol></details></div>`,
            )
            .join("")
        : `<div class="card mute">No matches yet. Try adding staples like eggs, chicken, ground turkey, cabbage, or broccoli — or raise the carb limit.</div>`;
    }
    return h;
  }

  /* ---------- supplements ---------- */
  function viewSupps() {
    const days = [];
    for (let i = 6; i >= 0; i--) days.push(addDays(today(), -i));
    const have = S.supps.filter((s) => s.have),
      should = S.supps.filter((s) => !s.have);
    const dl = (d) =>
      parse(d).toLocaleDateString(undefined, { weekday: "narrow" });
    let h = `<div class="card"><h2>Taking</h2>`;
    h += have.length
      ? `<table class="sup"><tr><th></th>${days.map((d) => `<th class="${d === today() ? "today" : ""}">${dl(d)}<br>${parse(d).getDate()}</th>`).join("")}</tr>
 ${have.map((s) => `<tr><td><b>${esc(s.name)}</b><div class="mute">${esc(s.dose)}</div></td>${days.map((d) => `<td><input type="checkbox" data-a="stake" data-s="${s.id}" data-d="${d}" ${(S.suppLog[d] || []).includes(s.id) ? "checked" : ""}></td>`).join("")}</tr>`).join("")}</table>`
      : `<div class="mute">Nothing here yet — mark supplements you own below.</div>`;
    h += `</div><div class="card"><h2>Should be taking</h2><div class="mute" style="margin-bottom:6px">Common for weight loss and low-carb eating. Tap "I have it" to move it into your daily checklist.</div>`;
    h += should.length
      ? should
          .map(
            (s) =>
              `<div class="log"><span><b>${esc(s.name)}</b><div class="mute">${esc(s.dose)}</div></span><span><button class="sm" data-a="shave" data-s="${s.id}">I have it</button><button class="ghost" data-a="sdel" data-s="${s.id}">✕</button></span></div>`,
          )
          .join("")
      : `<div class="mute">All set.</div>`;
    h += `</div><div class="card"><h2>Add supplement</h2><div class="row"><div><label>Name</label><input id="s-name"></div><div><label>Dose / notes</label><input id="s-dose"></div></div>
<div class="row" style="margin-top:8px"><div><label>Status</label><select id="s-have"><option value="1">I have it</option><option value="0">Should take</option></select></div><div style="align-self:end"><button class="primary" data-a="sadd">Add</button></div></div>
${have.length ? `<div style="margin-top:10px">${have.map((s) => `<button class="ghost sm" data-a="sdel" data-s="${s.id}">Remove ${esc(s.name)}</button>`).join("")}</div>` : ""}</div>`;
    return h;
  }

  /* ---------- render & events ---------- */
  const TABS = [
    ["progress", "", "Progress"],
    ["goal", "", "Goal"],
    ["nutrition", "", "Nutrition"],
    ["supplements", "", "Supplements"],
  ];
  function render() {
    const y = window.scrollY;
    $("#app").innerHTML =
      `<h2 class="view-title">${TABS.find((t) => t[0] === tab)[2]}</h2>` +
      {
        progress: viewProgress,
        goal: viewGoal,
        nutrition: viewNutrition,
        supplements: viewSupps,
      }[tab]();
    $("#tabs").innerHTML =
      '<div class="in">' +
      TABS.map(
        ([k, , n]) =>
          `<button class="${k === tab ? "active" : ""}" data-tab="${k}">${n}</button>`,
      ).join("") +
      "</div>";
    window.scrollTo(0, y);
  }
  const num = (id) => {
    const v = parseFloat($("#" + id).value);
    return isNaN(v) ? null : v;
  };
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.id === "f-carb") {
      maxCarb = +t.value;
      render();
    } else if (t.id === "f-sort") {
      sortBy = t.value;
      render();
    } else if (t.id === "f-make") {
      onlyMakeable = t.checked;
      render();
    } else if (t.id === "imp" && t.files && t.files[0]) {
      const rd = new FileReader();
      rd.onload = () => {
        try {
          const d = JSON.parse(rd.result);
          if (!d || !Array.isArray(d.logs)) throw new Error("not a backup");
          if (S.logs.length && !confirm("Replace what's on this page with the backup?")) return;
          S = Object.assign({ logs: [], goal: null, groceries: "", supps: SUPP_DEFAULTS, suppLog: {} }, d);
          save();
          render();
        } catch (err) {
          alert("That file doesn't look like a weight tracker backup.");
        }
      };
      rd.readAsText(t.files[0]);
    } else if (t.dataset && t.dataset.a === "stake") {
      const d = t.dataset.d,
        id = t.dataset.s,
        a = S.suppLog[d] || (S.suppLog[d] = []);
      const i = a.indexOf(id);
      if (t.checked && i < 0) a.push(id);
      if (!t.checked && i >= 0) a.splice(i, 1);
      save();
    }
  });
  document.addEventListener("input", (e) => {
    if (e.target.id === "groc") {
      S.groceries = e.target.value;
      save();
    }
  });
  document.addEventListener("click", (e) => {
    const tb = e.target.closest("[data-tab]");
    if (tb) {
      tab = tb.dataset.tab;
      location.hash = tab;
      render();
      window.scrollTo(0, 0);
      return;
    }
    const el = e.target.closest("[data-a]");
    if (!el || el.tagName === "INPUT") return;
    const a = el.dataset.a;
    if (a === "addlog") {
      const date = $("#l-date").value || today(),
        entry = { date };
      const w = num("l-weight");
      if (w != null) entry.weight = w;
      MEAS.forEach(([k]) => {
        const v = num("l-" + k);
        if (v != null) entry[k] = v;
      });
      if (Object.keys(entry).length < 2) return;
      const ex = S.logs.find((l) => l.date === date);
      if (ex) Object.assign(ex, entry);
      else S.logs.push(entry);
      save();
      render();
    } else if (a === "dellog") {
      S.logs = S.logs.filter((l) => l.date !== el.dataset.d);
      save();
      render();
    } else if (a === "export") {
      const blob = new Blob([JSON.stringify(S, null, 2)], { type: "application/json" });
      const u = URL.createObjectURL(blob),
        l = document.createElement("a");
      l.href = u;
      l.download = "weight-tracker-backup-" + today() + ".json";
      document.body.appendChild(l);
      l.click();
      l.remove();
      setTimeout(() => URL.revokeObjectURL(u), 1000);
    } else if (a === "predict") runPredict();
    else if (a === "setgoal") {
      const st = num("g-start"),
        tg = num("g-target");
      if (st == null || tg == null || st <= tg) return;
      const n = Math.floor(st - tg + 1e-9) + ((st - tg) % 1 > 0.001 ? 1 : 0);
      const old = S.goal ? S.goal.checks : [];
      S.goal = {
        start: st,
        target: tg,
        checks: Array.from({ length: n }, (_, i) => !!old[i]),
      };
      save();
      render();
    } else if (a === "cleargoal") {
      if (S.goal) {
        S.goal = null;
        save();
        render();
      }
    } else if (a === "tick") {
      const i = +el.dataset.i;
      S.goal.checks[i] = !S.goal.checks[i];
      save();
      render();
    } else if (a === "recipes") render();
    else if (a === "shave") {
      const s = S.supps.find((x) => x.id === el.dataset.s);
      if (s) {
        s.have = true;
        save();
        render();
      }
    } else if (a === "sdel") {
      S.supps = S.supps.filter((x) => x.id !== el.dataset.s);
      save();
      render();
    } else if (a === "sadd") {
      const name = $("#s-name").value.trim();
      if (!name) return;
      S.supps.push({
        id: uid(),
        name,
        dose: $("#s-dose").value.trim(),
        have: $("#s-have").value === "1",
      });
      save();
      render();
    }
  });
  window.addEventListener("hashchange", () => {
    const t = location.hash.slice(1);
    if (TABS.some((x) => x[0] === t) && t !== tab) {
      tab = t;
      render();
    }
  });
  render();
})();
