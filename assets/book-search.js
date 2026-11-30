// Book search: matches a title or any words in a text. DOM built with createElement/textContent only; no network, no eval.
(function () {
  'use strict';
  var D = window.BOOK_INDEX, q = document.getElementById('q'), out = document.getElementById('results'), secs = document.getElementById('sections');
  if (!D || !q || !out) return;
  var form = q.form; if (form) form.addEventListener('submit', function (e) { e.preventDefault(); });
  var PUN = /[\s\u200c\u200d\u0964\u0965|.,;:!?\-\u2013\u2014()\[\]"'\u201c\u201d\u2018\u2019]+/g;
  // Devanagari spelling variants treated as equal: long/short ू/ु ई/इ ी/ि, nukta, chandrabindu = anusvara, nasal before a consonant = anusvara, श/ष = स, ण = न
  var NAS = '\u0919\u091e\u0923\u0928\u092e';
  var dev = function (s) {
    s = s.toLowerCase().replace(PUN, '').replace(/\u093c/g, '').replace(/\u0901/g, '\u0902').replace(/\u0942/g, '\u0941').replace(/\u0940/g, '\u093f').replace(/\u090a/g, '\u0909').replace(/\u0908/g, '\u0907')
      .replace(/[\u0936\u0937]/g, '\u0938').replace(/\u0923/g, '\u0928');
    return s.replace(new RegExp('[' + NAS + ']\\u094d(?=[\\u0915-\\u0939])', 'g'), '\u0902');
  };
  // Roman input: both sides reduced to a consonant skeleton (vowels dropped, aspirates, sh/s, v/w, ch/c merged; n/m before a consonant dropped)
  var DM = { '\u0915': 'k', '\u0916': 'k', '\u0917': 'g', '\u0918': 'g', '\u0919': 'n', '\u091a': 'c', '\u091b': 'c', '\u091c': 'j', '\u091d': 'j', '\u091e': 'n', '\u091f': 't', '\u0920': 't', '\u0921': 'd', '\u0922': 'd', '\u0923': 'n', '\u0924': 't', '\u0925': 't', '\u0926': 'd', '\u0927': 'd', '\u0928': 'n', '\u092a': 'p', '\u092b': 'p', '\u092c': 'b', '\u092d': 'b', '\u092e': 'm', '\u092f': 'y', '\u0930': 'r', '\u0932': 'l', '\u0933': 'l', '\u0935': 'v', '\u0936': 's', '\u0937': 's', '\u0938': 's', '\u0939': 'h', '\u090b': 'r', '\u0943': 'r' };
  var fin = function (k) { return k.replace(/(.)\1+/g, '$1').replace(/(.)[nm](?=[^nm ])/g, '$1'); };
  var skelDev = function (s) { var k = ''; for (var i = 0; i < s.length; i++) { var m = DM[s.charAt(i)]; if (m) k += m; } return fin(k); };
  var skelRom = function (s) {
    s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
    s = s.replace(/ch+/g, 'c').replace(/sh/g, 's').replace(/([kgjtdpb])h/g, '$1').replace(/[wf]/g, function (c) { return c === 'w' ? 'v' : 'p'; }).replace(/z/g, 'j').replace(/q/g, 'k').replace(/x/g, 'ks').replace(/[aeiou]/g, '');
    return fin(s);
  };
  var roman = function (s) { return /[a-z]/i.test(s) && !/[\u0900-\u097f]/.test(s); };
  var norm = dev;
  // skeleton per word, words kept apart, so a match cannot straddle two words
  var words = function (t) { return t.split(/\s+/).map(function (w) { return skelDev(dev(w)); }).filter(Boolean).join(' '); };
  var T = D.items.map(function (it) { return { it: it, t: dev(it.t), l: it.l.map(dev), ks: words(it.t), kl: it.l.map(words) }; });
  var secName = {}; D.sections.forEach(function (s) { secName[s.s] = s.t; });
  function el(tag, text, attrs) { var n = document.createElement(tag); if (text) n.textContent = text; if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); }); return n; }
  function run() {
    var rom = roman(q.value), v = rom ? q.value.trim().split(/\s+/).map(skelRom).filter(Boolean).join(' ') : dev(q.value); out.textContent = '';
    if (secs) secs.hidden = v.length > 0; var h = document.getElementById('sections-h'); if (h) h.hidden = v.length > 0;
    if (v.replace(/ /g, '').length < (rom ? 2 : 2)) return;
    var has = function (h, n) { return rom ? (n.length < 3 ? (' ' + h + ' ').indexOf(' ' + n + ' ') : (' ' + h).indexOf(' ' + n)) >= 0 : h.indexOf(n) >= 0; };
    var hits = [];
    T.forEach(function (x) {
      var inTitle = has(rom ? x.ks : x.t, v), ln = -1, L = rom ? x.kl : x.l;
      for (var i = 0; i < L.length; i++) if (has(L[i], v)) { ln = i; break; }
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
