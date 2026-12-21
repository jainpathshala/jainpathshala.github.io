/* Phase 0a shell behaviour. textContent only; no inline handlers; localStorage keys namespaced jp:. */
(function () {
  var d = document, h = d.documentElement;
  h.classList.add('js');
  function get(k, dflt) { try { return localStorage.getItem('jp:' + k) || dflt; } catch (e) { return dflt; } }
  function set(k, v) { try { localStorage.setItem('jp:' + k, v); } catch (e) {} }
  var view = get('view', 'digambar'), ui = get('ui', 'en');
  function apply() {
    h.setAttribute('data-view', view); h.setAttribute('data-ui', ui); h.lang = ui === 'hi' ? 'hi' : 'en';
    [].forEach.call(d.querySelectorAll('.seg button'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === view)); });
    [].forEach.call(d.querySelectorAll('[data-showing]'), function (el) { el.hidden = el.dataset.showing !== view; });
    [].forEach.call(d.querySelectorAll('.panels'), function (p) { p.classList.toggle('both', view === 'both'); });
  }
  d.addEventListener('click', function (ev) {
    var t = ev.target.closest('button,a'); if (!t) return;
    if (t.dataset.view) { view = t.dataset.view; set('view', view); apply(); }
    else if (t.classList.contains('ui-lang')) { ui = ui === 'hi' ? 'en' : 'hi'; set('ui', ui); apply(); }
    else if (t.dataset.open) { var dlg = d.getElementById(t.dataset.open); if (dlg && dlg.showModal) dlg.showModal(); }
    else if (t.classList.contains('close')) { var p = t.closest('dialog'); if (p) p.close(); }
  });
  [].forEach.call(d.querySelectorAll('dialog'), function (dlg) {
    dlg.addEventListener('click', function (ev) { if (ev.target === dlg) dlg.close(); });
  });
  function done() { try { return JSON.parse(get('done', '[]')); } catch (e) { return []; } }
  function marks() {
    var dn = done(), last = get('last', '');
    [].forEach.call(d.querySelectorAll('[data-done]'), function (b) { b.setAttribute('aria-pressed', String(dn.indexOf(b.dataset.done) > -1)); });
    var ls = d.querySelectorAll('[data-lesson]'), n = 0;
    [].forEach.call(ls, function (a) { var k = dn.indexOf(a.dataset.lesson) > -1; if (k) n++; var t = a.querySelector('.tick'); if (t) t.textContent = k ? '\u2713' : ''; });
    var pr = d.querySelector('[data-progress]'); if (pr && ls.length) pr.textContent = n + ' / ' + ls.length;
    var c = d.querySelector('[data-continue]'); if (c && last) { c.href = last + '.html'; c.hidden = false; }
  }
  d.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-done]');
    if (b) { var dn = done(), i = dn.indexOf(b.dataset.done); if (i > -1) dn.splice(i, 1); else dn.push(b.dataset.done); set('done', JSON.stringify(dn)); marks(); return; }
    var o = ev.target.closest('.quiz .opt');
    if (o) { var q = o.closest('.quiz'), ok = String(o.dataset.i) === q.dataset.answer;
      q.querySelector('.ok').hidden = !ok; q.querySelector('.no').hidden = ok; }
  });
  var m = location.pathname.match(/\/(l-[^/]+|n-\d+)\.html$/); if (m) set('last', m[1]);
  marks();
  apply();
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register(new URL("sw.js", document.currentScript ? document.currentScript.src.replace(/assets\/[^/]*$/, "") : location.href)).catch(function () {});
})();
