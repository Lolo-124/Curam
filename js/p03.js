/* p03 · Hair & Skin Protocol — product thumbnails.
   Every routine step and every Reference row gets a small square tile. If a photo with the product's
   name exists in img/products/ (see img/products/README.txt) it shows over the tile; otherwise the tile
   shows the product's initials. Photos are picked up by `node build.mjs` (it writes js/p03-images.js). */
(function () {
  "use strict";
  var IMGS = window.P03_IMAGES || {};
  var BASE = "../img/products/";

  // product name (as written on the page) -> the file name to use, without extension
  var ALIASES = [
    [/urban skin rx.*(vitamin|moisturi|glowing)/i, "urban-skin-rx-vitc-e-moisturizer"],
    [/urban skin rx/i, "urban-skin-rx-cleanser"],
    [/mar[e\u00e8\u00e9]+/i, "maree-azelaic-15"],
    [/good molecules/i, "good-molecules-vit-c"],
    [/anua/i, "anua-niacinamide-txa"],
    [/reedle/i, "reedle-shot-100"],
    [/goldfaden/i, "goldfaden-eye-cream"],
    [/able.*(squalane|moisturi)/i, "able-squalane-moisturizer"],
    [/probio/i, "skin1004-probio-cica-ampoule"],
    [/skin1004/i, "skin1004-centella-capsule"],
    [/cosrx|snail/i, "cosrx-snail-mucin"],
    [/paula/i, "paulas-choice-bha"],
    [/medicube.*exosome/i, "medicube-exosome-shot"],
    [/medicube.*pdrn/i, "medicube-pdrn-mask"],
    [/cocokind.*polypeptide/i, "cocokind-polypeptide-cream"],
    [/dhc/i, "dhc-cleansing-oil"],
    [/jumiso/i, "jumiso-niacinamide-20"],
    [/e\.l\.f\..*(triple|acid)/i, "elf-triple-acid-serum"],
    [/(mac|e\.l\.f\.).*cleanse/i, "mac-cleanse-off-oil"],
    [/soon jung/i, "soon-jung-barrier-cream"],
    [/neutrogena.*(spf|clear)/i, "neutrogena-clear-face-spf-50"],
    [/curology.*micellar/i, "curology-micellar"],
    [/byoma/i, "byoma-jelly-cleanser"],
    [/micellar/i, "micellar-wipes"],
    [/hydrocolloid/i, "hydrocolloid-dots"],
    [/effaclar duo/i, "effaclar-duo"],
    [/effaclar.*adapalene|dappling/i, "effaclar-a-dappling"],
    [/clindamycin/i, "curology-clindamycin"],
    [/epais|lash/i, "epais-lash-serum"],
    [/alpyn|lip mask/i, "alpyn-lip-mask"],
    [/oil blend/i, "oil-blend"],
  ];

  function slug(s) {
    return s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }
  function key(name) {
    for (var i = 0; i < ALIASES.length; i++) if (ALIASES[i][0].test(name)) return ALIASES[i][1];
    return slug(name);
  }
  function initials(name) {
    var w = name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z0-9 ]/g, " ")
      .split(/\s+/)
      .filter(function (x) {
        return x && !/^(the|and|of)$/i.test(x) && !/^\d+$/.test(x);
      });
    return ((w[0] || "")[0] || "") + ((w[1] || "")[0] || "");
  }
  function tile(name, tag) {
    var t = document.createElement(tag || "span");
    t.className = "thumb";
    t.setAttribute("aria-hidden", "true");
    var i = document.createElement("i");
    i.textContent = initials(name).toUpperCase();
    t.appendChild(i);
    var file = IMGS[key(name)];
    if (file) {
      var img = new Image();
      img.alt = "";
      img.loading = "lazy";
      img.onload = function () {
        img.className = "ok";
      };
      img.onerror = function () {
        img.remove();
      };
      img.src = BASE + file;
      t.appendChild(img);
    }
    return t;
  }

  // routine steps
  document.querySelectorAll(".doc .step:not(.static)").forEach(function (step) {
    var b = step.querySelector("b");
    if (!b || step.querySelector(".thumb")) return;
    var c = b.cloneNode(true);
    c.querySelectorAll("em").forEach(function (e) {
      e.remove();
    });
    step.insertBefore(tile(c.textContent.trim()), step.firstChild);
  });

  // reference list -> cards
  document.querySelectorAll("#s-skin-reference tbody tr").forEach(function (tr) {
    var td = tr.children;
    if (td.length < 3 || tr.querySelector(".c-th")) return;
    var name = td[0].textContent.trim();
    td[0].classList.add("c-name");
    td[1].classList.add("c-role");
    td[2].classList.add("c-when");
    var cell = document.createElement("td");
    cell.className = "c-th";
    cell.appendChild(tile(name));
    tr.insertBefore(cell, tr.firstChild);
  });

  // hover tip: full product name + instructions for a step card
  var tip = document.createElement("div");
  tip.className = "p03-tip";
  tip.setAttribute("role", "tooltip");
  document.body.appendChild(tip);
  var cur = null;
  function showTip(step) {
    var b = step.querySelector("b"),
      s = step.querySelector("small");
    if (!b) return;
    cur = step;
    tip.innerHTML = "";
    var h = document.createElement("b");
    h.textContent = b.textContent.trim().replace(/\s+/g, " ");
    tip.appendChild(h);
    if (s) {
      var p = document.createElement("span");
      p.textContent = s.textContent.trim().replace(/\s+/g, " ");
      tip.appendChild(p);
    }
    var r = step.getBoundingClientRect(),
      sx = window.pageXOffset,
      sy = window.pageYOffset,
      w = tip.offsetWidth,
      hgt = tip.offsetHeight;
    var left = Math.min(Math.max(r.left + r.width / 2 - w / 2, 12), document.documentElement.clientWidth - w - 12);
    var top = r.bottom + 8;
    if (top + hgt > window.innerHeight - 8 && r.top - hgt - 8 > 8) top = r.top - hgt - 8;
    tip.style.left = left + sx + "px";
    tip.style.top = top + sy + "px";
    tip.classList.add("on");
  }
  function hideTip() {
    cur = null;
    tip.classList.remove("on");
  }
  document.addEventListener("mouseover", function (e) {
    var st = e.target.closest && e.target.closest(".doc .step:not(.static)");
    if (st) {
      if (st !== cur) showTip(st);
    } else if (cur) hideTip();
  });
  document.addEventListener("focusin", function (e) {
    var st = e.target.closest && e.target.closest(".doc .step:not(.static)");
    if (st) showTip(st);
  });
  document.addEventListener("focusout", hideTip);
  window.addEventListener("scroll", hideTip, { passive: true });
  document.querySelectorAll(".doc .step:not(.static)").forEach(function (st) {
    if (!st.hasAttribute("tabindex")) st.setAttribute("tabindex", "0");
  });
})();
