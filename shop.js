/* QOYL — shelf search and the MTG box browser.
   Card data lives in cards.js as window.QOYL_CARDS. Prices are refreshed
   from Scryfall at build time by tools/refresh_cards.py. */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var money = function (n) { return "$" + n.toFixed(2); };

  /* ---- shelf search ------------------------------------------------ */
  var shopQ = $("shop-q");
  var shopCount = $("shop-count");
  var goods = [].slice.call(document.querySelectorAll("#goods .good"));

  function filterShelf() {
    var q = (shopQ.value || "").trim().toLowerCase();
    var shown = 0;
    goods.forEach(function (el) {
      var hay = (el.getAttribute("data-tags") || "") + " " + el.textContent.toLowerCase();
      var hit = !q || hay.indexOf(q) !== -1;
      el.hidden = !hit;
      if (hit) shown++;
    });
    if (!q) {
      shopCount.textContent = goods.length + " items on the shelf";
    } else if (shown === 0) {
      shopCount.textContent = "Nothing matches \u201C" + shopQ.value.trim() + "\u201D \u2014 email and ask.";
    } else {
      shopCount.textContent = shown + (shown === 1 ? " item" : " items") + " matching";
    }
  }

  if (shopQ) {
    shopQ.addEventListener("input", filterShelf);
    filterShelf();
  }

  /* ---- mtg browser -------------------------------------------------- */
  var CARDS = window.QOYL_CARDS || [];
  var grid = $("mtg-grid");
  if (!grid || !CARDS.length) return;

  var qEl = $("mtg-q"), setEl = $("mtg-set"), rarEl = $("mtg-rarity"),
      sortEl = $("mtg-sort"), statEl = $("mtg-stat"), moreEl = $("mtg-more"),
      totalEl = $("mtg-total");

  var PAGE = 60;
  var shownCount = PAGE;
  var view = CARDS;

  /* set filter options, by how many cards are in each */
  var setCounts = {};
  CARDS.forEach(function (c) { setCounts[c.set] = (setCounts[c.set] || 0) + c.q; });
  Object.keys(setCounts).sort(function (a, b) { return setCounts[b] - setCounts[a]; })
    .forEach(function (s) {
      var o = document.createElement("option");
      o.value = s; o.textContent = s + " (" + setCounts[s] + ")";
      setEl.appendChild(o);
    });

  var grandTotal = CARDS.reduce(function (s, c) { return s + c.p * c.q; }, 0);
  if (totalEl) totalEl.textContent = money(grandTotal);

  var SORTS = {
    price: function (a, b) { return b.p - a.p || a.n.localeCompare(b.n); },
    name:  function (a, b) { return a.n.localeCompare(b.n); },
    set:   function (a, b) { return a.set.localeCompare(b.set) || a.n.localeCompare(b.n); },
    qty:   function (a, b) { return b.q - a.q || a.n.localeCompare(b.n); }
  };

  function compute() {
    var q = (qEl.value || "").trim().toLowerCase();
    var set = setEl.value, rar = rarEl.value;
    view = CARDS.filter(function (c) {
      if (set && c.set !== set) return false;
      if (rar && c.r !== rar) return false;
      if (!q) return true;
      return (c.n + " " + c.set + " " + c.sc + " " + c.tl + " " + c.mc).toLowerCase().indexOf(q) !== -1;
    });
    view = view.slice().sort(SORTS[sortEl.value] || SORTS.price);
    shownCount = PAGE;
  }

  function render() {
    var slice = view.slice(0, shownCount);
    grid.textContent = "";

    if (!slice.length) {
      var li = document.createElement("li");
      li.className = "mtg-none";
      li.textContent = "No card in the box matches that.";
      grid.appendChild(li);
    }

    var frag = document.createDocumentFragment();
    slice.forEach(function (c) {
      var li = document.createElement("li");
      li.className = "card";

      var box = document.createElement("div");
      box.className = "card-img";
      if (c.sm) {
        var img = document.createElement("img");
        img.src = c.sm;
        img.alt = c.n + " \u2014 " + c.set;
        img.loading = "lazy";
        img.decoding = "async";
        img.width = 146; img.height = 204;
        box.appendChild(img);
      }
      if (c.q > 1) {
        var qty = document.createElement("span");
        qty.className = "card-qty";
        qty.textContent = "\u00D7" + c.q;
        box.appendChild(qty);
      }
      li.appendChild(box);

      var meta = document.createElement("div");
      meta.className = "card-meta";

      var nm = document.createElement("div");
      nm.className = "card-name";
      nm.textContent = c.n;
      meta.appendChild(nm);

      var st = document.createElement("div");
      st.className = "card-set";
      st.textContent = c.sc + " \u00B7 " + c.r;
      if (c.r === "mythic" || c.r === "rare") st.className += " r-" + c.r;
      meta.appendChild(st);

      var pr = document.createElement("div");
      pr.className = "card-price";
      var b = document.createElement("b");
      b.textContent = c.p ? money(c.p) : "\u2014";
      pr.appendChild(b);
      if (c.q > 1 && c.p) pr.appendChild(document.createTextNode(" ea \u00B7 " + money(c.p * c.q)));
      meta.appendChild(pr);

      li.appendChild(meta);
      frag.appendChild(li);
    });
    grid.appendChild(frag);

    var physical = view.reduce(function (s, c) { return s + c.q; }, 0);
    var value = view.reduce(function (s, c) { return s + c.p * c.q; }, 0);
    statEl.textContent = physical + (physical === 1 ? " card" : " cards") +
      " \u00B7 " + view.length + " distinct \u00B7 " + money(value) + " at current prices" +
      (shownCount < view.length ? " \u00B7 showing " + shownCount : "");

    moreEl.hidden = shownCount >= view.length;
  }

  function update() { compute(); render(); }

  [qEl, setEl, rarEl, sortEl].forEach(function (el) {
    el.addEventListener("input", update);
    el.addEventListener("change", update);
  });
  moreEl.addEventListener("click", function () { shownCount += PAGE * 2; render(); });

  update();
})();
