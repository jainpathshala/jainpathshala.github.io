// Book search: matches a title or any words in a text. DOM built with createElement/textContent only; no network, no eval.
(function () {
  'use strict';
  var D = window.BOOK_INDEX, q = document.getElementById('q'), out = document.getElementById('results'), secs = document.getElementById('sections');
  if (!D || !q || !out) return;
  var form = q.form; if (form) form.addEventListener('submit', function (e) { e.preventDefault(); });
  var norm = function (s) { return s.toLowerCase().replace(/[\s‌‍।॥|.,;:!?\-–—()\[\]"'“”‘’]+/g, ''); };
  var T = D.items.map(function (it) { return { it: it, t: norm(it.t), l: it.l.map(norm) }; });
  var secName = {}; D.sections.forEach(function (s) { secName[s.s] = s.t; });
  function el(tag, text, attrs) { var n = document.createElement(tag); if (text) n.textContent = text; if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); }); return n; }
  function run() {
    var v = norm(q.value); out.textContent = '';
    if (secs) secs.hidden = v.length > 0; var h = document.getElementById('sections-h'); if (h) h.hidden = v.length > 0;
    if (v.length < 2) return;
    var hits = [];
    T.forEach(function (x) {
      var inTitle = x.t.indexOf(v) >= 0, ln = -1;
      for (var i = 0; i < x.l.length; i++) if (x.l[i].indexOf(v) >= 0) { ln = i; break; }
      if (inTitle || ln >= 0) hits.push({ it: x.it, ln: ln, title: inTitle });
    });
    hits.sort(function (a, b) { return (b.title ? 1 : 0) - (a.title ? 1 : 0); });
    out.appendChild(el('p', hits.length ? hits.length + (hits.length === 1 ? ' result' : ' results') : 'No results. Try fewer or different words.', { lang: 'en', 'class': 'note' }));
    var ul = el('ul', '', { 'class': 'works' });
    hits.slice(0, 60).forEach(function (h) {
      var li = el('li'), a = el('a', h.it.t, { href: h.it.id + '.html' + (h.ln >= 0 && !h.title ? '#l' + (h.ln + 1) : ''), lang: 'hi' });
      li.appendChild(a); li.appendChild(el('br'));
      li.appendChild(el('small', (h.ln >= 0 ? h.it.l[h.ln].slice(0, 80) + ' · ' : '') + (secName[h.it.s] || ''), { lang: 'hi' }));
      ul.appendChild(li);
    });
    out.appendChild(ul);
  }
  q.addEventListener('input', run);
})();
