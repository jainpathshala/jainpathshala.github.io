/* Phase 0a shell behaviour. textContent only; no inline handlers; localStorage keys namespaced jp:. */
(function () {
  var d = document, h = d.documentElement;
  h.classList.add('js');
  function get(k, dflt) { try { return localStorage.getItem('jp:' + k) || dflt; } catch (e) { return dflt; } }
  function set(k, v) { try { localStorage.setItem('jp:' + k, v); } catch (e) {} }
  var view = get('view', 'digambar'); if (view !== 'shvetambar') view = 'digambar';
  var ui = get('ui', 'en');
  function apply() {
    h.setAttribute('data-view', view); h.setAttribute('data-ui', ui); h.lang = ui === 'hi' ? 'hi' : 'en';
    [].forEach.call(d.querySelectorAll('.seg button'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === view)); });
    [].forEach.call(d.querySelectorAll('[data-showing]'), function (el) { el.hidden = el.dataset.showing !== view; });
  }
  d.addEventListener('click', function (ev) {
    [].forEach.call(d.querySelectorAll('.tip.open'), function (o) { if (!o.contains(ev.target)) o.classList.remove('open'); });
    var t = ev.target.closest('button,a'); if (!t) return;
    if (t.classList.contains('info')) { t.parentNode.classList.toggle('open'); return; }
    if (t.dataset.yt) {
      var f = d.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(t.dataset.yt) + '?autoplay=1&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&cc_load_policy=0';
      f.title = t.textContent.trim(); f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true;
      f.referrerPolicy = 'strict-origin-when-cross-origin'; f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
      var box = t.parentNode; box.replaceChild(f, t); f.focus(); return;
    }
    if (t.dataset.view) { view = t.dataset.view; set('view', view); apply(); }
    else if (t.classList.contains('ui-lang')) { ui = ui === 'hi' ? 'en' : 'hi'; set('ui', ui); apply(); }
    else if (t.dataset.open) { var dlg = d.getElementById(t.dataset.open); if (dlg && dlg.showModal) dlg.showModal(); }
    else if (t.classList.contains('close')) { var p = t.closest('dialog'); if (p) p.close(); }
  });
  d.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') [].forEach.call(d.querySelectorAll('.tip'), function (o) { o.classList.remove('open'); o.classList.add('dismissed'); }); });
  d.addEventListener('focusout', function (ev) { var t = ev.target.closest && ev.target.closest('.tip'); if (t) t.classList.remove('dismissed'); });
  d.addEventListener('mouseout', function (ev) { var t = ev.target.closest && ev.target.closest('.tip'); if (t && !t.contains(ev.relatedTarget)) t.classList.remove('dismissed'); });
  [].forEach.call(d.querySelectorAll('dialog'), function (dlg) {
    dlg.addEventListener('click', function (ev) { if (ev.target === dlg) dlg.close(); });
  });
  function done() { try { return JSON.parse(get('done', '[]')); } catch (e) { return []; } }
  function marks() {
    var dn = done(), last = get('last', '');
    [].forEach.call(d.querySelectorAll('[data-done]'), function (b) { b.setAttribute('aria-pressed', String(dn.indexOf(b.dataset.done) > -1)); });
    var ls = d.querySelectorAll('[data-lesson]'), n = 0;
    [].forEach.call(ls, function (a) { var k = dn.indexOf(a.dataset.lesson) > -1; if (k) n++; var t = a.querySelector('.tick'); if (t) t.textContent = k ? '\u2713' : ''; });
    var pr = d.querySelector('[data-progress]'); if (pr && ls.length) { pr.textContent = n + ' / ' + ls.length; pr.hidden = !n; }
    var pt = d.querySelectorAll('.lp .pt'); if (pt.length && ls.length) { var on = Math.floor(pt.length * n / ls.length); [].forEach.call(pt, function (x, i) { x.classList.toggle('on', i < on); }); }
    var td = d.querySelector('[data-today]'); if (td && !td.dataset.set) { var li = td.children; if (li.length) { td.dataset.set = '1'; var pick = -1; [].forEach.call(li, function (x, i) { if (pick < 0 && dn.indexOf(x.firstChild.getAttribute('href').replace('.html', '')) < 0) pick = i; }); if (pick < 0) pick = Math.floor(Date.now() / 86400000) % li.length; li[pick].hidden = false; td.parentNode.hidden = false; } }
    var c = d.querySelector('[data-continue]'); if (c && last) { c.href = last + '.html'; var rs = d.querySelector('[data-resume]'); if (rs) rs.hidden = false; var nh = d.querySelector('[data-newhere]'); if (nh) nh.hidden = true; }
  }
  d.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-done]');
    if (b) { var dn = done(), i = dn.indexOf(b.dataset.done); if (i > -1) dn.splice(i, 1); else dn.push(b.dataset.done); set('done', JSON.stringify(dn)); marks(); return; }
    var o = ev.target.closest('.quiz .opt');
    if (o) { var q = o.closest('.quiz'), ok = String(o.dataset.i) === q.dataset.answer;
      q.querySelector('.ok').hidden = !ok; q.querySelector('.no').hidden = ok; }
  });
  // reading-progress line on long pages
  var bar = d.createElement('div'); bar.className = 'read-progress'; bar.setAttribute('aria-hidden', 'true');
  function prog() {
    var max = h.scrollHeight - window.innerHeight;
    if (max < window.innerHeight) { bar.hidden = true; return; }
    bar.hidden = false; bar.style.transform = 'scaleX(' + Math.min(1, Math.max(0, window.scrollY / max)) + ')';
  }
  d.body.appendChild(bar); prog();
  window.addEventListener('scroll', prog, { passive: true }); window.addEventListener('resize', prog);
  // line figures lean slightly toward the pointer (fine pointers only, never with reduced motion)
  var figs = d.querySelectorAll('.hl');
  if (figs.length && window.matchMedia && matchMedia('(pointer:fine)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    var raf = 0, lx = 0, ly = 0;
    d.addEventListener('pointermove', function (ev) {
      lx = ev.clientX; ly = ev.clientY; if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        var px = Math.max(-1, Math.min(1, (lx / window.innerWidth) * 2 - 1)), py = Math.max(-1, Math.min(1, (ly / window.innerHeight) * 2 - 1));
        [].forEach.call(figs, function (f) { f.style.setProperty('--px', px.toFixed(2)); f.style.setProperty('--py', py.toFixed(2)); });
      });
    }, { passive: true });
  }
  // Ctrl/Cmd+K opens search
  d.addEventListener('keydown', function (ev) {
    if ((ev.metaKey || ev.ctrlKey) && !ev.altKey && !ev.shiftKey && ev.key.toLowerCase() === 'k') {
      var q = d.getElementById('q'), a = d.querySelector('a.srch');
      if (q) { ev.preventDefault(); q.focus(); q.select(); } else if (a) { ev.preventDefault(); location.href = a.href; }
    }
  });
  var m = location.pathname.match(/\/(l-[^/]+|n-\d+)\.html$/); if (m) set('last', m[1]);
  marks();
  apply();
  if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register(new URL("sw.js", document.currentScript ? document.currentScript.src.replace(/assets\/[^/]*$/, "") : location.href)).catch(function () {});

  // tirths map: area buttons, round move dial and zoom buttons (the page works without this; the numbered list below is the fallback)
  (function () {
    var fig = d.querySelector('[data-map]'); if (!fig) return;
    var svg = fig.querySelector('svg'), ctl = fig.querySelector('.mapctl'), W = +fig.dataset.w, H = +fig.dataset.h;
    if (!ctl) return;
    var btns = ctl.querySelectorAll('button'), pad = fig.querySelector('.pad'), zm = fig.querySelector('.zm'), zin = zm.querySelector('[data-z=in]'), zout = zm.querySelector('[data-z=out]');
    var mk = fig.querySelectorAll('.mk'), cx = W / 2, cy = H / 2, z = 1, tm = null;
    function clamp() { z = Math.min(Math.max(z, 1), 8); cx = Math.min(Math.max(cx, W / z / 2), W - W / z / 2); cy = Math.min(Math.max(cy, H / z / 2), H - H / z / 2); }
    function draw() {
      clamp();
      var w = W / z, h = H / z, x0 = cx - w / 2, y0 = cy - h / 2;
      svg.setAttribute('viewBox', x0.toFixed(1) + ' ' + y0.toFixed(1) + ' ' + w.toFixed(1) + ' ' + h.toFixed(1));
      var t = Math.min(Math.max((z - 2) / 2, 0), 1);
      [].forEach.call(mk, function (a) {
        var x = +a.dataset.x, y = +a.dataset.y, bx = +(a.dataset.bx || 0) * t, by = +(a.dataset.by || 0) * t, east = a.dataset.bx !== undefined;
        a.setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + (1 / z).toFixed(3) + ')');
        a.querySelector('.bd').setAttribute('transform', 'translate(' + bx.toFixed(1) + ' ' + by.toFixed(1) + ')');
        var l = a.querySelector('.lead'); l.setAttribute('x2', bx.toFixed(1)); l.setAttribute('y2', by.toFixed(1));
        if (east) a.querySelector('.nm').classList.toggle('off', t < 0.5);
      });
      pad.hidden = z <= 1.05; zout.disabled = z <= 1.05; zin.disabled = z >= 7.95;
    }
    function unpress() { [].forEach.call(btns, function (o) { o.setAttribute('aria-pressed', 'false'); }); }
    [].forEach.call(btns, function (b) {
      b.addEventListener('click', function () { cx = +b.dataset.cx; cy = +b.dataset.cy; z = +b.dataset.z; unpress(); b.setAttribute('aria-pressed', 'true'); draw(); });
    });
    function move(dr) {
      var k = 0.2 * W / z;
      if (dr === 'l') cx -= k; else if (dr === 'r') cx += k; else if (dr === 'u') cy -= k; else cy += k;
      unpress(); draw();
    }
    function zoom(dr) { z = dr === 'in' ? z * 1.2 : z / 1.2; unpress(); draw(); }
    function stop() { if (tm) { clearInterval(tm); tm = null; } }
    function hold(b, fn, arg) {
      b.addEventListener('pointerdown', function (ev) { ev.preventDefault(); stop(); fn(arg); tm = setInterval(function () { fn(arg); }, 120); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { b.addEventListener(n, stop); });
      b.addEventListener('click', function (ev) { if (ev.detail === 0) fn(arg); });
    }
    [].forEach.call(pad.querySelectorAll('button'), function (b) { hold(b, move, b.dataset.d); });
    [].forEach.call(zm.querySelectorAll('button'), function (b) { hold(b, zoom, b.dataset.z); });
    ctl.hidden = false; zm.hidden = false; draw();
  })();
})();
