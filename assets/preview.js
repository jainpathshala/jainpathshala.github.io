// Preview shell: text size and language on every page, Start/Continue on home. Stored on this device only.
(function () {
  var root = document.documentElement;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  function el(tag, text) { var n = document.createElement(tag); if (text) n.textContent = text; return n; }
  function sizes(box) {
    [['100', 'A'], ['115', 'A+'], ['130', 'A++']].forEach(function (s) {
      var b = el('button', s[1]); b.type = 'button'; b.setAttribute('data-size', s[0]);
      b.setAttribute('aria-label', 'Text size ' + s[0] + ' percent');
      b.addEventListener('click', function () { put('jainlearn:text', s[0]); size(); });
      box.appendChild(b);
    });
  }
  function toggle(button, panel, onChange) {
    var set = function (open) { panel.hidden = !open; button.setAttribute('aria-expanded', String(open)); if (onChange) onChange(open); };
    button.addEventListener('click', function () { set(panel.hidden); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { set(false); button.focus(); } });
    set(false);
  }
  // Menu: the header links, reading settings and footer links behind one button. Without JavaScript the links stay visible.
  var top = document.querySelector('.top'), nav = top && top.querySelector('nav');
  if (nav) {
    var brand = top.querySelector('.brand'), up = brand.getAttribute('href').replace('index.html', '');
    var menu = el('div'); menu.className = 'menu'; menu.id = 'menu';
    var link = function (href, text) { var a = el('a', text); a.href = up + href; return a; };
    if (!nav.querySelector('a[href="' + up + 'index.html"]')) {
      nav.insertBefore(link('index.html', 'Home'), nav.firstChild);
      nav.insertBefore(link('bhaktamar-lessons.html', 'Bhaktamar lessons'), nav.children[2] || null);
    }
    if (/\/(index\.html)?$/.test(location.pathname)) {
      var home = nav.querySelector('a[href="' + up + 'index.html"]');
      if (home && home.pathname.replace(/index\.html$/, '') === location.pathname.replace(/index\.html$/, '')) home.setAttribute('aria-current', 'page');
    }
    menu.appendChild(nav);
    var set = el('div'); set.className = 'prefs'; set.setAttribute('role', 'group'); set.setAttribute('aria-label', 'Reading settings');
    sizes(set);
    if (document.querySelector('.unit section[data-k]')) {
      var sel = el('select'); sel.setAttribute('aria-label', 'Lesson language');
      [['both', 'English + हिन्दी'], ['en', 'English'], ['hi', 'हिन्दी']].forEach(function (o) { var x = el('option', o[1]); x.value = o[0]; sel.appendChild(x); });
      sel.value = get('jainpath:lang') || 'both';
      sel.addEventListener('change', function () { put('jainpath:lang', sel.value); lang(); });
      set.appendChild(sel);
    }
    var theme = top.querySelector('.themebtn');
    if (theme) set.appendChild(theme);
    menu.appendChild(set);
    var foot = el('p'); foot.className = 'menufoot';
    [['about.html', 'About'], ['sources.html', 'Sources'], ['legal.html', 'Copyright']].forEach(function (f) { foot.appendChild(link(f[0], f[1])); });
    menu.appendChild(foot);
    var button = el('button', '☰ Menu'); button.type = 'button'; button.className = 'menubtn'; button.setAttribute('aria-controls', 'menu');
    top.appendChild(button); top.appendChild(menu);
    toggle(button, menu, function (open) { button.textContent = open ? '✕ Close' : '☰ Menu'; document.body.classList.toggle('menuopen', open); });
  }
  var bar = document.querySelector('body > .prefs'), strip = document.querySelector('.strip');
  if (bar && strip) {
    sizes(bar); bar.id = 'prefs';
    var aa = el('button', 'Aa'); aa.type = 'button'; aa.className = 'aabtn'; aa.setAttribute('aria-label', 'Reading settings'); aa.setAttribute('aria-controls', 'prefs');
    strip.insertBefore(aa, strip.firstChild); strip.appendChild(bar); toggle(aa, bar);
  } else if (bar) bar.hidden = true;
  function size() {
    var v = get('jainlearn:text') || '100'; root.style.fontSize = v === '100' ? '' : v + '%';
    Array.prototype.forEach.call(document.querySelectorAll('[data-size]'), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-size') === v)); });
  }
  // Hide one language only where the same section also has the other; original texts are never hidden.
  function lang() {
    var want = get('jainpath:lang') || 'both';
    Array.prototype.forEach.call(document.querySelectorAll('.unit section[data-k]'), function (s) {
      var has = want !== 'both' && s.getAttribute('data-k') !== 'text' && s.querySelector('[lang="' + want + '"]');
      Array.prototype.forEach.call(s.querySelectorAll('[lang="en"],[lang="hi"]'), function (n) { n.hidden = !!has && n.lang !== want; });
    });
  }
  size(); lang();
  var unit = document.querySelector('.unit[data-unit]');
  if (unit) put('jainpath:unit', unit.getAttribute('data-unit'));
  var start = document.getElementById('start'), last = get('jainpath:unit');
  var cur = start && ((last && document.querySelector('a[data-unit="' + last.replace(/[^a-z0-9-]/g, '') + '"]')) || document.querySelector('a[data-unit]'));
  if (cur) cur.closest('details').open = true;
  // Loose spelling match for Roman queries: bhavana = bhawna, aarti = arti, shanti = santi
  function fold(s) {
    return s.toLowerCase().replace(/w/g, 'v').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/ph/g, 'f').replace(/chh/g, 'ch').replace(/sh/g, 's')
      .replace(/(.)\1+/g, '$1').replace(/\Ba/g, '');
  }
  var q = document.getElementById('sq'), hits = document.getElementById('hits');
  // search-index.js may run after this file, so read window.SEARCH at typing time
  if (q) q.addEventListener('input', function () {
    var t = q.value.trim().toLowerCase(); hits.textContent = '';
    if (!t) return;
    var words = /^[a-z0-9 -]+$/.test(t) ? fold(t).split(/[ -]+/).filter(Boolean) : [];
    var found = (window.SEARCH || []).filter(function (r) {
      if (r[0].toLowerCase().indexOf(t) >= 0) return true;
      var key = fold(r[3] || '').replace(/[ -]+/g, '');
      return words.length > 0 && words.every(function (w) { return key.indexOf(w) >= 0; });
    }).slice(0, 40);
    found.forEach(function (r) { var li = el('li'), a = el('a', r[0]); a.href = r[1]; li.appendChild(a); li.appendChild(el('small', r[2])); hits.appendChild(li); });
    if (!found.length) hits.appendChild(el('li', 'No title matches.'));
  });
  if (start && last) {
    var a = document.querySelector('a[data-unit="' + last.replace(/[^a-z0-9-]/g, '') + '"]');
    if (a) { start.href = a.getAttribute('href'); start.textContent = 'Continue: ' + a.getAttribute('data-title'); }
  }
})();
