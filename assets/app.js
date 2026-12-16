// Reader tools: language ticks, theme, reading mode, verse grid, text size, memorise, find.
// DOM built with createElement/textContent only; no innerHTML, no network, no eval.
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  function el(tag, text, attrs) {
    var n = doc.createElement(tag);
    if (text) n.textContent = text;
    if (attrs) Object.keys(attrs).forEach(function (a) { n.setAttribute(a, attrs[a]); });
    return n;
  }
  function all(sel, from) { return Array.prototype.slice.call((from || doc).querySelectorAll(sel)); }

  // ---- theme (all pages)
  // Same origin as the Learn app: its choice ('jainlearn:theme' = system|light|dark) wins, so the theme does not flip when moving between the two
  var lt = get('jainlearn:theme'), theme = (lt === 'dark' || lt === 'light') ? lt : (lt === 'system' ? null : get('jainism.theme'));
  if (theme === 'dark' || theme === 'light') root.setAttribute('data-theme', theme);
  var nav = doc.querySelector('.top nav');
  all('.top nav a').forEach(function (a) { var p = a.pathname, here = location.pathname; if (p === here || (p.slice(-11) === '/index.html' && p !== '/index.html' && here.indexOf(p.slice(0, -10)) === 0)) a.setAttribute('aria-current', 'page'); });
  if (nav) {
    var tb = el('button', '\u25D0', { type: 'button', 'aria-label': 'Switch light and dark theme', 'class': 'themebtn' });
    var lb = el('span', ' Theme', { 'class': 'lbl' }); tb.appendChild(lb);
    tb.addEventListener('click', function () {
      var dark = root.getAttribute('data-theme') === 'dark' ||
        (!root.getAttribute('data-theme') && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
      var next = dark ? 'light' : 'dark';
      root.setAttribute('data-theme', next); put('jainism.theme', next); put('jainlearn:theme', next);
    });
    var mq = window.matchMedia && matchMedia('(prefers-color-scheme: dark)');
    var name = function () {
      var t = root.getAttribute('data-theme') || (mq && mq.matches ? 'dark' : 'light'), s = t === 'dark' ? 'Dark' : 'Light';
      lb.textContent = ' Theme: ' + s; tb.setAttribute('aria-label', 'Theme: ' + s + '. Switch light and dark');
    };
    tb.addEventListener('click', name);
    if (mq && mq.addEventListener) mq.addEventListener('change', name);
    name();
    (doc.querySelector('.top') || nav).appendChild(tb);
  }


  // ---- Bhaktamar page: language layers (Sanskrit / Hindi; at least one stays on; choice kept on this device) and the OCR draft note
  var lay = doc.getElementById('layers');
  if (lay) {
    var apply = function () { ['sa', 'hi'].forEach(function (l) { var on = get('jainlearn:layer-' + l) !== 'off'; root.classList.toggle('hide-' + l, !on); var b = lay.querySelector('[data-l=' + l + ']'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); };
    apply();
    lay.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-l]'); if (!b) return;
      var l = b.getAttribute('data-l'), other = l === 'sa' ? 'hi' : 'sa';
      if (get('jainlearn:layer-' + l) !== 'off' && get('jainlearn:layer-' + other) === 'off') return;
      put('jainlearn:layer-' + l, get('jainlearn:layer-' + l) === 'off' ? 'on' : 'off'); apply();
    });
    var dc = doc.querySelector('.st1 .chip'), why = doc.getElementById('why');
    if (dc && why) dc.addEventListener('click', function () { why.hidden = !why.hidden; dc.setAttribute('aria-expanded', !why.hidden); });
  }

  // ---- book lines: tap or press Enter on a line to report a correction for it (opens the Learn report form)
  var sec = doc.querySelector('.lines[data-item]');
  if (sec) {
    var bar = el('p', '', { 'class': 'linebar', role: 'status', hidden: '' });
    var lab = el('span'), rep = el('a', 'Report a correction on this line');
    bar.appendChild(lab); bar.appendChild(rep); doc.body.appendChild(bar);
    var pick = function (p) {
      all('.lines p.sel').forEach(function (x) { x.classList.remove('sel'); });
      p.classList.add('sel'); var n = p.id.slice(1);
      lab.textContent = 'Line ' + n + ' selected. ';
      rep.href = '../index.html#r=report/' + sec.getAttribute('data-item') + '/' + n + '/' + encodeURIComponent(sec.getAttribute('data-title'));
      bar.hidden = false;
    };
  }

  // ---- book page reading mode and position marker (this device only; keys 'jainism.rm', 'jainism.last', 'jainism.pos.<item>')
  if (sec) {
    var item = sec.getAttribute('data-item'), strip = doc.querySelector('.strip');
    var setRM = function (on) { root.classList.toggle('rm', on); put('jainism.rm', on ? 'on' : 'off'); if (rmb) { rmb.textContent = on ? 'Show menu' : 'Reading mode'; } };
    var rmb = el('button', 'Reading mode', { type: 'button', 'class': 'rmbtn' });
    if (strip) strip.appendChild(rmb);
    rmb.addEventListener('click', function () { setRM(!root.classList.contains('rm')); });
    setRM(get('jainism.rm') === 'on');
    put('jainism.last', JSON.stringify({ id: item, t: sec.getAttribute('data-title') }));
    var saved = parseInt(get('jainism.pos.' + item), 10), lines = all('.lines p[id^="l"]'), mark = el('p', '', { 'class': 'posmark', role: 'status', hidden: '' });
    doc.body.appendChild(mark);
    if (saved > 1 && !location.hash) {
      var tgt = doc.getElementById('l' + saved);
      if (tgt) { tgt.scrollIntoView({ block: 'start' }); mark.textContent = 'Resumed where you stopped (line ' + saved + ').'; mark.hidden = false; setTimeout(function () { mark.hidden = true; }, 4000); }
    }
    var tmr = null;
    window.addEventListener('scroll', function () {
      if (tmr) return;
      tmr = setTimeout(function () {
        tmr = null; var top = 0;
        for (var i = 0; i < lines.length; i++) { if (lines[i].getBoundingClientRect().top >= 60) { top = parseInt(lines[i].id.slice(1), 10); break; } }
        if (top) put('jainism.pos.' + item, String(top));
      }, 400);
    }, { passive: true });
  }
  // book index: link back to the last item read
  if (doc.getElementById('sections-h')) {
    var last = null; try { last = JSON.parse(get('jainism.last') || 'null'); } catch (e2) { last = null; }
    if (last && /^[0-9a-z-]+$/i.test(last.id || '')) {
      var cp = el('p', '', { 'class': 'continue' }), ca = el('a', 'Continue reading: ' + String(last.t || last.id), { href: last.id + '.html' });
      cp.appendChild(ca); var h = doc.getElementById('sections-h'); h.parentNode.insertBefore(cp, h);
    }
  }

  // ---- text size (shared with Learn: 'jainlearn:text' = 100|115|130, applied as the page font size)
  var ts = get('jainlearn:text'); if (ts === '115' || ts === '130') root.style.fontSize = ts + '%';
  var szb = all('.sizes button');
  function paintSizes() { var cur = root.style.fontSize ? root.style.fontSize.replace('%', '') : '100'; szb.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-ts') === cur)); }); }
  szb.forEach(function (b) { b.addEventListener('click', function () { var v = b.getAttribute('data-ts'); root.style.fontSize = v === '100' ? '' : v + '%'; put('jainlearn:text', v); paintSizes(); }); });
  paintSizes();
  // jump menu closes after choosing
  all('.jump a').forEach(function (a) { a.addEventListener('click', function () { var d = a.closest('details'); if (d) d.removeAttribute('open'); }); });

  // ---- language ticks
  var KEY = 'jainism.langs4';
  var boxes = all('[data-lang-toggle]');
  var allLangs = boxes.map(function (b) { return b.getAttribute('data-lang-toggle'); });
  function ok(list) { return list.filter(function (c) { return allLangs.indexOf(c) >= 0; }); }
  function fromUrl() { var m = /[?&]lang=([a-z,\-]*)/.exec(location.search); return m ? ok(m[1].split(',')) : null; }
  function fromStore() { var v = get(KEY); return v === null ? null : ok(v.split(',')); }
  function applyLangs(list) {
    boxes.forEach(function (b) { b.checked = list.indexOf(b.getAttribute('data-lang-toggle')) >= 0; });
    all('[data-lang]').forEach(function (n) { n.hidden = list.indexOf(n.getAttribute('data-lang')) < 0; });
  }
  if (boxes.length) {
    applyLangs(fromUrl() || fromStore() || allLangs.filter(function (c) { return c !== 'hindi-word-meaning'; }));
    boxes.forEach(function (b) {
      b.addEventListener('change', function () {
        var list = boxes.filter(function (x) { return x.checked; }).map(function (x) { return x.getAttribute('data-lang-toggle'); });
        put(KEY, list.join(',')); applyLangs(list);
        if (history.replaceState) history.replaceState(null, '', '?lang=' + list.join(',') + location.hash);
      });
    });
  }

  // ---- reader tools (work pages only)
  var ol = doc.querySelector('ol.units');
  if (!ol) return;
  var items = all('li', ol), n = items.length, cur = 0, one = false, memo = false, scale = 1;
  var picker = doc.querySelector('.picker');
  var tools = el('div', null, { 'class': 'tools', role: 'toolbar', 'aria-label': 'Reading tools' });
  function btn(label, fn, aria) {
    var b = el('button', label, { type: 'button' });
    if (aria) b.setAttribute('aria-label', aria);
    b.addEventListener('click', fn); return b;
  }
  var bRead = btn('Reading mode', function () { setOne(!one); });
  bRead.setAttribute('aria-pressed', 'false');
  var bMemo = btn('Memorise', function () { setMemo(!memo); });
  bMemo.setAttribute('aria-pressed', 'false');
  var bWords = btn('Words', function () {
    var on = bWords.getAttribute('aria-pressed') !== 'true';
    bWords.setAttribute('aria-pressed', String(on));
    all('.wordmap').forEach(function (t) { t.hidden = !on; });
  });
  bWords.setAttribute('aria-pressed', 'false');
  var bPrev = btn('‹ Previous', function () { go(cur - 1); });
  var bNext = btn('Next ›', function () { go(cur + 1); });
  var navBox = el('span', null, { 'class': 'nav' });
  navBox.appendChild(bPrev); navBox.appendChild(bNext);
  var bGrid = btn('Verses', function () { grid.hidden = !grid.hidden; bGrid.setAttribute('aria-expanded', String(!grid.hidden)); });
  bGrid.setAttribute('aria-expanded', 'false');
  var bMinus = btn('A−', function () { setScale(scale - 0.1); }, 'Smaller text');
  var bPlus = btn('A+', function () { setScale(scale + 0.1); }, 'Larger text');
  var find = el('input', null, { type: 'search', placeholder: 'Find in text', 'aria-label': 'Find in text' });
  var count = el('span', '', { 'class': 'count', 'aria-live': 'polite' });
  [bRead, navBox, bGrid, bMemo].concat(doc.querySelector('.wordmap') ? [bWords] : [], [bMinus, bPlus, find, count]).forEach(function (x) { tools.appendChild(x); });
  var grid = el('div', null, { 'class': 'grid', hidden: '' });
  items.forEach(function (li, i) {
    var id = (li.querySelector('.uid') || {}).textContent || String(i + 1);
    var t = li.querySelector('.vtitle');
    var b = el('button', id, { type: 'button', title: t ? t.textContent : 'Verse ' + id });
    b.addEventListener('click', function () { go(i); if (!one) li.scrollIntoView(); });
    grid.appendChild(b);
  });
  (picker || ol).parentNode.insertBefore(tools, picker ? picker.nextSibling : ol);
  tools.parentNode.insertBefore(grid, tools.nextSibling);

  function label(i) { return (items[i].querySelector('.uid') || {}).textContent || String(i + 1); }
  function show() {
    items.forEach(function (li, i) { li.hidden = one ? i !== cur : li.getAttribute('data-nomatch') === '1'; });
    all('button', grid).forEach(function (b, i) { if (i === cur) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    bPrev.disabled = cur <= 0; bNext.disabled = cur >= n - 1;
    count.textContent = one ? 'Verse ' + label(cur) + ' of ' + n : '';
  }
  function go(i) {
    cur = Math.max(0, Math.min(n - 1, i)); show();
    if (history.replaceState) history.replaceState(null, '', location.search + '#u-' + label(cur));
    if (memo) veil(items[cur]);
  }
  function setOne(v) {
    one = v; bRead.setAttribute('aria-pressed', String(v));
    doc.body.classList.toggle('one', v); find.hidden = v; show();
    if (v) window.scrollTo(0, 0);
  }
  function veil(li) { all('.pada', li).forEach(function (p) { p.classList.remove('shown'); }); }
  function setMemo(v) {
    memo = v; bMemo.setAttribute('aria-pressed', String(v));
    doc.body.classList.toggle('memorise', v); all('.pada').forEach(function (p) { p.classList.remove('shown'); });
  }
  all('.pada').forEach(function (p) {
    p.addEventListener('click', function () { if (memo) p.classList.toggle('shown'); });
  });
  function setScale(s) {
    scale = Math.max(0.8, Math.min(2, Math.round(s * 10) / 10));
    root.style.setProperty('--orig-size', (1.45 * scale) + 'rem'); put('jainism.scale', String(scale));
  }
  var sv = parseFloat(get('jainism.scale')); if (sv) setScale(sv);

  find.addEventListener('input', function () {
    var q = find.value.trim().toLowerCase(), shown = 0;
    items.forEach(function (li) {
      var hit = !q || li.textContent.toLowerCase().indexOf(q) >= 0;
      li.setAttribute('data-nomatch', hit ? '0' : '1'); if (hit) shown++;
    });
    show(); count.textContent = q ? shown + ' of ' + n + ' verses' : '';
  });

  doc.addEventListener('keydown', function (ev) {
    if (!one || ev.target === find || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') { ev.preventDefault(); go(cur + 1); }
    else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') { ev.preventDefault(); go(cur - 1); }
    else if (ev.key === 'Escape') setOne(false);
  });

  // ---- word meaning popup (hover, focus or tap on a word of the original); off while memorising
  var tip = el('div', null, { 'class': 'wtip', role: 'tooltip', hidden: '' });
  doc.body.appendChild(tip);
  function showTip(w) {
    if (memo) return;
    tip.textContent = w.getAttribute('data-g');
    tip.hidden = false;
    var r = w.getBoundingClientRect(), tw = tip.offsetWidth;
    var x = Math.max(8, Math.min(r.left + r.width / 2 - tw / 2, window.innerWidth - tw - 8));
    var y = r.top - tip.offsetHeight - 8;
    tip.style.left = (x + window.scrollX) + 'px';
    tip.style.top = ((y < 8 ? r.bottom + 8 : y) + window.scrollY) + 'px';
  }
  function hideTip() { tip.hidden = true; }
  ol.addEventListener('mouseover', function (ev) { var w = ev.target.closest && ev.target.closest('.w'); if (w) showTip(w); });
  ol.addEventListener('mouseout', function (ev) { if (ev.target.closest && ev.target.closest('.w')) hideTip(); });
  ol.addEventListener('focusin', function (ev) { var w = ev.target.closest && ev.target.closest('.w'); if (w) showTip(w); });
  ol.addEventListener('focusout', hideTip);
  ol.addEventListener('click', function (ev) { var w = ev.target.closest && ev.target.closest('.w'); if (w) showTip(w); });
  doc.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') hideTip(); });

  var m = /^#u-(.+)$/.exec(location.hash);
  if (m) { var idx = items.findIndex(function (li) { return li.id === 'u-' + m[1]; }); if (idx >= 0) { cur = idx; setOne(true); } }
  show();
})();
