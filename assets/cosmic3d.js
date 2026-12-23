(function () {
  "use strict";
  var N = window.COSMIC, cv = document.getElementById("c3d"), cx = cv.getContext("2d");
  var $ = function (id) { return document.getElementById(id); };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cur = 4, rot = 0, rotT = 0, spin = 0, W = 0, H = 0, dpr = 1, last = 0, userTouched = false;
  var TILT = 24 * Math.PI / 180, SEG = 30;
  // globe pre-computation (one small disc, scaled up)
  var D = 200, gc = document.createElement("canvas"); gc.width = gc.height = D; var gx = gc.getContext("2d"), img = gx.createImageData(D, D);
  var pre = [], r0 = D / 2;
  for (var y = 0; y < D; y++) for (var x = 0; x < D; x++) {
    var nx = (x + .5 - r0) / r0, ny = (y + .5 - r0) / r0, d2 = nx * nx + ny * ny;
    if (d2 > 1) { pre.push(null); continue; }
    var nz = Math.sqrt(1 - d2), ct = Math.cos(.41), st = Math.sin(.41);       // axial tilt 23.5 degrees
    var tx = nx * ct - ny * st, ty = nx * st + ny * ct;
    pre.push({ lon: Math.atan2(tx, nz), lat: Math.asin(-ty), lit: Math.max(.28, .75 * (-nx * .45 - ny * .55 + nz * .7) + .25), nz: nz });
  }
  function land(lon, lat) {
    var f = Math.sin(2 * lon + 1.3) * Math.cos(3 * lat) + .6 * Math.sin(3 * lon + 2 * lat) + .4 * Math.sin(5 * lon - 2) * Math.sin(2 * lat) + .3 * Math.cos(lon * 1.5 + lat);
    return f > .55;
  }
  function globe() {
    var d = img.data, i = 0, k;
    for (k = 0; k < pre.length; k++, i += 4) {
      var p = pre[k]; if (!p) { d[i + 3] = 0; continue; }
      var L = land(p.lon + spin, p.lat), rim = p.nz < .22 ? 1.12 : 1;
      d[i] = (L ? 76 : 44) * p.lit * rim; d[i + 1] = (L ? 154 : 111) * p.lit * rim; d[i + 2] = (L ? 85 : 176) * p.lit * rim; d[i + 3] = 255;
    }
    gx.putImageData(img, 0, 0);
  }
  var stars = [], s = 7; for (var q = 0; q < 70; q++) { s = (s * 16807) % 2147483647; var a = s / 2147483647; s = (s * 16807) % 2147483647; stars.push([a, s / 2147483647, 1 + (q % 3) * .4]); }
  function size() {
    dpr = Math.min(2, window.devicePixelRatio || 1); var b = cv.getBoundingClientRect(); W = b.width; H = b.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); draw();
  }
  function P(R, th, cxp, cyp) {  // point on the tilted ring plane
    var z0 = R * Math.sin(th), x = R * Math.cos(th), y = z0 * Math.sin(TILT), z = z0 * Math.cos(TILT), sc = 1 / (1 - z / (5 * R));
    return [cxp + x * sc, cyp + y * sc, z, sc];
  }
  function seg(i, Ri, Ro, cxp, cyp) {
    var a0 = (rot + i * SEG) * Math.PI / 180, a1 = a0 + SEG * Math.PI / 180, n = 9, k, pts = [], t;
    for (k = 0; k <= n; k++) { t = a0 + (a1 - a0) * k / n; pts.push(P(Ro, t, cxp, cyp)); }
    for (k = n; k >= 0; k--) { t = a0 + (a1 - a0) * k / n; pts.push(P(Ri, t, cxp, cyp)); }
    return { pts: pts, mid: P((Ri + Ro) / 2, (a0 + a1) / 2, cxp, cyp) };
  }
  function drawSeg(i, g, front) {
    var nd = N[i], on = i === cur; cx.beginPath();
    g.pts.forEach(function (p, k) { k ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1]); }); cx.closePath();
    cx.globalAlpha = front ? 1 : .5; cx.fillStyle = nd.fill; cx.fill();
    cx.lineWidth = on ? 3 : 1; cx.strokeStyle = on ? "#F2EBD8" : "#05070D"; cx.stroke();
    cx.fillStyle = nd.ink; cx.font = "700 " + Math.round(13 * g.mid[3] + 3) + "px system-ui,sans-serif"; cx.textAlign = "center"; cx.textBaseline = "middle";
    cx.fillText(String(nd.n), g.mid[0], g.mid[1]); cx.globalAlpha = 1;
  }
  function draw() {
    if (!W) return; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.fillStyle = "#05070D"; cx.fillRect(0, 0, W, H);
    cx.fillStyle = "#EDEFF4"; stars.forEach(function (t) { cx.globalAlpha = .25 + t[2] * .2; cx.fillRect(t[0] * W, t[1] * H, t[2], t[2]); }); cx.globalAlpha = 1;
    var cxp = W / 2, cyp = H / 2, Rg = Math.min(W * .21, H * .36), Ro = Math.min(W * .47, Rg * 2.7), Ri = Ro * .8, back = [], front = [];
    for (var i = 0; i < 12; i++) { var g = seg(i, Ri, Ro, cxp, cyp); (g.mid[2] < 0 ? back : front).push([i, g]); }
    back.forEach(function (b) { drawSeg(b[0], b[1], false); });
    globe(); cx.imageSmoothingEnabled = true; cx.drawImage(gc, cxp - Rg, cyp - Rg, Rg * 2, Rg * 2);
    cx.beginPath(); cx.arc(cxp, cyp, Rg, 0, 6.2832); cx.lineWidth = 2; cx.strokeStyle = "rgba(156,198,240,.55)"; cx.stroke();
    front.forEach(function (f) { drawSeg(f[0], f[1], true); });
  }
  function target() { var t = 90 - (cur + .5) * SEG; while (t - rot > 180) t -= 360; while (t - rot < -180) t += 360; return t; }
  function frame(ts) {
    var dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
    var moving = Math.abs(rotT - rot) > .05; rot += (rotT - rot) * Math.min(1, dt * 7);
    if (!reduce) spin += dt * (moving ? 1.6 : .22);
    draw(); window.requestAnimationFrame(frame);
  }
  function hi() { return document.documentElement.getAttribute("data-ui") === "hi"; }
  function nm(n) { return n.n + ". " + (hi() ? n.hi : n.name); }
  function show() {
    var o = N[cur], n = hi() && o.h ? o.h : o; $("ptag").textContent = n.tag; $("ptitle").textContent = hi() ? nm(o) : nm(o) + " (" + o.hi + ")"; $("plen").textContent = (hi() ? "अवधि: " : "Length: ") + n.length;
    $("panel").lang = hi() ? "hi" : "en";
    var ul = $("pfacts"); ul.textContent = ""; n.facts.forEach(function (f) { var li = document.createElement("li"); li.textContent = f; ul.appendChild(li); });
    $("ptext").textContent = n.text; $("lab").textContent = nm(o) + (cur === 4 ? "  \u00B7  " + (hi() ? "अभी" : "now") : "");
    [].forEach.call(document.querySelectorAll(".tcard"), function (b, k) { b.setAttribute("aria-pressed", k === cur ? "true" : "false"); });
    var on = document.querySelector('.tcard[aria-pressed="true"]'); if (on && on.scrollIntoView) on.scrollIntoView({ inline: "center", block: "nearest", behavior: reduce ? "auto" : "smooth" });
  }
  function go(i, byUser) {
    if (byUser) userTouched = true; cur = ((i % 12) + 12) % 12; rotT = target(); if (reduce) { rot = rotT; draw(); } show();
  }
  var strip = $("strip3d");
  function cards() { strip.textContent = ""; N.forEach(function (n, i) {
    var b = document.createElement("button"); b.type = "button"; b.className = "tcard"; b.style.borderTopColor = n.fill;
    var a = document.createElement("b"); a.textContent = nm(n); var c = document.createElement("span"); c.textContent = (hi() && n.h ? n.h : n).length;
    b.appendChild(a); b.appendChild(c); b.addEventListener("click", function () { go(i, true); }); strip.appendChild(b);
  }); }
  cards();
  $("prev").addEventListener("click", function () { go(cur - 1, true); }); $("next").addEventListener("click", function () { go(cur + 1, true); });
  document.addEventListener("keydown", function (e) {
    if (e.target.closest && e.target.closest("dialog")) return;
    if (e.key === "ArrowLeft") go(cur - 1, true); else if (e.key === "ArrowRight") go(cur + 1, true);
  });
  var dx = null; cv.addEventListener("pointerdown", function (e) { dx = e.clientX; userTouched = true; });
  cv.addEventListener("pointermove", function (e) { if (dx === null) return; var d = e.clientX - dx; if (Math.abs(d) > 36) { go(cur + (d < 0 ? 1 : -1), true); dx = e.clientX; } });
  ["pointerup", "pointercancel", "pointerleave"].forEach(function (t) { cv.addEventListener(t, function () { dx = null; }); });
  function lbl() { var h = $("plain").hidden; $("listbtn").textContent = hi() ? (h ? "सादी सूची दिखाएँ" : "सादी सूची छिपाएँ") : h ? "Show as a plain list" : "Hide the plain list"; }
  $("listbtn").addEventListener("click", function () { var p = $("plain"); p.hidden = !p.hidden; lbl(); });
  new MutationObserver(function () { cards(); show(); lbl(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-ui"] });
  window.addEventListener("resize", size);
  rotT = rot = 90 - (0 + .5) * SEG; cur = 0; show(); lbl(); size();
  if (reduce) { cur = 4; rotT = rot = target(); show(); draw(); return; }
  // opening run: the twelve periods sweep past, then settle on the present one
  var step = 0, iv = window.setInterval(function () {
    if (userTouched) { window.clearInterval(iv); return; }
    step++; go(step, false); if (step >= 4) window.clearInterval(iv);
  }, 420);
  window.requestAnimationFrame(frame);
})();
