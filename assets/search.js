/* Client-side search over assets/search-index.js. textContent only. */
(function () {
  "use strict";
  var IDX = window.JP_INDEX || [], q = document.getElementById("q"), out = document.getElementById("results"), cnt = document.getElementById("qcount");
  if (!q || !out) return;
  var SEC = { learn: ["Learn", "सीखें"], explore: ["Explore", "खोजें"], pray: ["Pray", "पूजा"], more: ["More", "और"] };
  // Folding for matching only: Latin diacritics, common spelling variants; Devanagari nukta, chandrabindu, joiners.
  function fold(s) {
    s = String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    s = s.replace(/[\u093c\u200c\u200d]/g, "").replace(/\u0901/g, "\u0902").normalize("NFC");
    return s.replace(/sh/g, "s").replace(/ch/g, "c").replace(/aa/g, "a").replace(/ee|ii/g, "i").replace(/oo|uu/g, "u").replace(/w/g, "v").replace(/[^a-z0-9\u0900-\u097f ]+/g, " ").replace(/\s+/g, " ").trim();
  }
  IDX.forEach(function (d) { d.ft = fold(d.t.join(" ")); d.fa = fold(d.a.join(" ")); d.fx = fold(d.x); });
  function words(s) { return s ? s.split(" ") : []; }
  function score(d, toks) {
    var total = 0;
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i], sc = 0;
      var tw = words(d.ft), aw = words(d.fa), k;
      for (k = 0; k < tw.length; k++) { if (tw[k] === t) sc = Math.max(sc, k === 0 ? 24 : 20); else if (tw[k].indexOf(t) === 0) sc = Math.max(sc, 11); }
      for (k = 0; k < aw.length; k++) { if (aw[k] === t) sc = Math.max(sc, 12); else if (aw[k].indexOf(t) === 0) sc = Math.max(sc, 10); }
      if (!sc && d.ft.indexOf(t) > -1) sc = 6;
      if (!sc && d.fa.indexOf(t) > -1) sc = 5;
      if (!sc && d.fx.indexOf(t) > -1) sc = 1;
      if (!sc) return 0;
      total += sc;
    }
    return total;
  }
  function snippet(d, toks) {
    var raw = d.x, f = fold(raw);
    if (f.length !== raw.length) { var at = f.indexOf(toks[0]); return at < 0 ? raw.slice(0, 110) : raw.slice(0, 110); }
    var p = f.indexOf(toks[0]); if (p < 0) return raw.slice(0, 110);
    return (p > 40 ? "\u2026" : "") + raw.slice(Math.max(0, p - 40), p + 90);
  }
  function lang() { return document.documentElement.getAttribute("data-ui") === "hi" ? 1 : 0; }
  function run() {
    var toks = words(fold(q.value)); out.textContent = ""; cnt.textContent = "";
    if (!toks.length) return;
    var hits = [];
    IDX.forEach(function (d) { var s = score(d, toks); if (s) hits.push([s, d]); });
    hits.sort(function (a, b) { return b[0] - a[0]; });
    var L = lang();
    if (!hits.length) { var li0 = document.createElement("li"); li0.className = "none"; li0.appendChild(document.createTextNode(L ? "\u0915\u0941\u091b \u0928\u0939\u0940\u0902 \u092e\u093f\u0932\u093e\u0964 \u091b\u094b\u091f\u093e \u0936\u092c\u094d\u0926 \u0906\u091c\u093c\u092e\u093e\u090f\u0901, \u092f\u093e \u092a\u0922\u093c\u0947\u0902: " : "Nothing found. Try a shorter word, or go to "));
      [["start.html", "Start here", "\u092f\u0939\u093e\u0901 \u0938\u0947 \u0936\u0941\u0930\u0942 \u0915\u0930\u0947\u0902"], ["learn.html", "Learn", "\u0938\u0940\u0916\u0947\u0902"], ["explore.html", "Explore", "\u0916\u094b\u091c\u0947\u0902"]].forEach(function (x, k) {
        if (k) li0.appendChild(document.createTextNode(L ? ", " : k === 2 ? ", or " : ", "));
        var a0 = document.createElement("a"); a0.href = x[0]; a0.textContent = L ? x[2] : x[1]; li0.appendChild(a0); });
      li0.appendChild(document.createTextNode(".")); out.appendChild(li0); return; }
    cnt.textContent = hits.length + (L ? " \u092a\u0930\u093f\u0923\u093e\u092e" : " results");
    hits.slice(0, 30).forEach(function (h) {
      var d = h[1], li = document.createElement("li"), a = document.createElement("a"), t = document.createElement("span"), m = document.createElement("small");
      a.className = "row-link res"; a.href = d.u;
      t.textContent = (L && d.t[1]) ? d.t[1] : d.t[0];
      m.textContent = (SEC[d.s] || SEC.explore)[L] + " \u00b7 " + snippet(d, toks);
      var box = document.createElement("span"); box.appendChild(t); box.appendChild(document.createElement("br")); box.appendChild(m);
      a.appendChild(box); li.appendChild(a); out.appendChild(li);
    });
  }
  q.addEventListener("input", run);
  var pre = (location.search.match(/[?&]q=([^&]*)/) || [])[1]; if (pre) { try { q.value = decodeURIComponent(pre.replace(/\+/g, " ")); } catch (e) {} run(); }
  q.focus();
})();
