/* String playgrounds: algo-kmp, algo-rk, algo-trie (trie + Aho-Corasick), algo-sa (suffix array, LCP, BWT) */
(function () {
  "use strict";
  var A = window.AlgoLive; if (!A) return;
  var W = A.widgets, TEAL = "#0d9488", ORANGE = "#f97316", RED = "#dc2626", GREY = "#94a3b8";
  function el(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; }
  function btn(box, label, fn) { var b = el("button", "md-button ml-live-btn", label); b.onclick = fn; box.appendChild(b); return b; }
  function txt(box, label, v, w) { var i = el("input"); i.value = v; i.style.width = w || "150px"; box.append(el("span", "", label), i); return i; }
  function sel(box, label, opts) { var s = el("select"); opts.forEach(function (o) { s.add(new Option(o[0], o[1])); }); box.append(el("span", "", label), s); return s; }
  function ink() { return getComputedStyle(document.body).color; }
  function stat(info, pairs) { info.innerHTML = pairs.map(function (p) { return "<span><b>" + p[0] + "</b>" + p[1] + "</span>"; }).join(""); }
  function panel(box, w, h) { var ctl = el("div", "ml-live-controls"), cv = el("canvas", "ml-live-canvas"), info = el("div", "ml-live-info"); cv.width = w; cv.height = h; box.append(ctl, cv, info); return { ctl: ctl, cv: cv, info: info, g: cv.getContext("2d") }; }
  function scrub(box, before) { var s = el("input"); s.type = "range"; s.min = 0; s.value = 0; s.style.width = "100%"; box.insertBefore(s, before); return s; }
  function cell(g, x, y, w, h, ch, fill, tc) { g.fillStyle = fill; g.fillRect(x, y, w - 2, h); g.fillStyle = tc || ink(); g.font = "bold 13px monospace"; g.textAlign = "center"; g.fillText(ch, x + (w - 2) / 2, y + h / 2 + 5); }
  function pi(p) { var r = new Array(p.length).fill(0); for (var i = 1; i < p.length; i++) { var k = r[i - 1]; while (k && p[i] !== p[k]) k = r[k - 1]; r[i] = k + (p[i] === p[k] ? 1 : 0); } return r; }
  function naiveCount(t, p) { var c = 0; for (var s = 0; s + p.length <= t.length; s++) { for (var j = 0; j < p.length; j++) { c++; if (t[s + j] !== p[j]) break; } } return c; }

  /* ---------- KMP ---------- */
  W["algo-kmp"] = function (box) {
    var P = panel(box, 680, 170), g = P.g, ctl = P.ctl, F = [], sl = scrub(box, P.info), T, Pt, PI;
    var tIn = txt(ctl, "text ", "abababacaba", "190px"), pIn = txt(ctl, " pattern ", "ababaca", "120px");
    function run() {
      T = tIn.value.slice(0, 24); Pt = pIn.value.slice(0, 12); F = []; if (!Pt.length) { F = [{ i: 0, k: 0, eq: null, c: 0, m: [], note: "enter a pattern" }]; PI = []; sl.max = 0; draw(); return; }
      PI = pi(Pt); var k = 0, c = 0, m = [];
      for (var i = 0; i < T.length; i++) {
        for (;;) {
          if (k < Pt.length) { c++; var eq = T[i] === Pt[k]; F.push({ i: i, k: k, eq: eq, c: c, m: m.slice(), note: eq ? "match: advance both" : (k === 0 ? "mismatch with nothing matched: move to the next text character" : "mismatch: fall back to the longest border, k = " + PI[k - 1]) }); if (eq) { k++; break; } }
          if (k === 0) break; k = PI[k - 1];
        }
        if (k === Pt.length) { m.push(i - k + 1); F.push({ i: i, k: k - 1, eq: true, c: c, m: m.slice(), note: "full match ending at text position " + i + " (starts at " + (i - k + 1) + ")", full: true }); k = PI[k - 1]; }
      }
      F.push({ i: -1, k: 0, eq: null, c: c, m: m.slice(), note: "done", end: true }); sl.max = F.length - 1; sl.value = 0; draw();
    }
    function draw() {
      var f = F[+sl.value]; g.clearRect(0, 0, 680, 170); var cw = 27, n = T.length, ox = 10;
      for (var i = 0; i < n; i++) { var inM = f.m.some(function (s) { return i >= s && i < s + Pt.length; }); cell(g, ox + i * cw, 22, cw, 28, T[i], inM ? "rgba(13,148,136,.35)" : "rgba(128,128,128,.15)"); g.fillStyle = ink(); g.font = "9px sans-serif"; g.fillText(i, ox + i * cw + cw / 2, 16); }
      if (f.i >= 0) { var s = f.i - f.k, matched = f.eq ? f.k + 1 : f.k;
        for (var j = 0; j < Pt.length; j++) { var x = ox + (s + j) * cw; if (s + j < 0 || s + j >= n + 3) continue; var fill = j === f.k ? (f.eq ? TEAL : RED) : (j < matched ? "rgba(13,148,136,.35)" : "rgba(249,115,22,.18)"); cell(g, x, 66, cw, 28, Pt[j], fill, j === f.k ? "#fff" : null); }
        g.strokeStyle = f.eq ? TEAL : RED; g.lineWidth = 2; g.beginPath(); g.moveTo(ox + f.i * cw + cw / 2, 50); g.lineTo(ox + f.i * cw + cw / 2, 66); g.stroke(); }
      g.fillStyle = ink(); g.font = "12px sans-serif"; g.textAlign = "left"; g.fillText("prefix function π of the pattern:  " + Pt.split("").map(function (ch, j) { return ch + "=" + PI[j]; }).join("  "), 10, 128);
      g.fillText("naive search would use " + naiveCount(T, Pt) + " comparisons in total; KMP uses " + F[F.length - 1].c + ".", 10, 150);
      stat(P.info, [["step", sl.value + " / " + (F.length - 1)], ["KMP comparisons so far", f.c], ["what happened", f.note], ["matches at", f.m.length ? f.m.join(", ") : "none yet"]]);
    }
    sl.oninput = draw; tIn.oninput = pIn.oninput = run; btn(ctl, "worst case for naive", function () { tIn.value = "aaaaaaaaaaaaaaaaaaaaaaaa"; pIn.value = "aaaaab"; run(); });
    btn(ctl, "textbook", function () { tIn.value = "abababacaba"; pIn.value = "ababaca"; run(); }); run();
  };

  /* ---------- Rabin-Karp ---------- */
  W["algo-rk"] = function (box) {
    var P = panel(box, 680, 190), g = P.g, ctl = P.ctl;
    var tIn = txt(ctl, "text ", "2359023141526739921", "230px"), pIn = txt(ctl, " pattern ", "31415", "90px"), qSel = sel(ctl, " modulus q ", [["13 (tiny: many collisions)", 13], ["101", 101], ["1,000,003 (large)", 1000003]]);
    function val(c) { return /[0-9]/.test(c) ? +c : c.charCodeAt(0); }
    function draw() {
      var t = tIn.value.slice(0, 24), p = pIn.value.slice(0, 8), q = +qSel.value, m = p.length, n = t.length, base = 10; g.clearRect(0, 0, 680, 190);
      if (!m || m > n) { stat(P.info, [["note", "enter a pattern no longer than the text"]]); return; }
      function md(x) { return ((x % q) + q) % q; } var h = 1; for (var i = 0; i < m - 1; i++) h = md(h * base); var hp = 0, ht = 0; for (i = 0; i < m; i++) { hp = md(hp * base + val(p[i])); ht = md(ht * base + val(t[i])); }
      var cw = 27, ox = 10, spur = 0, tru = 0;
      for (i = 0; i < n; i++) { cell(g, ox + i * cw, 20, cw, 26, t[i], "rgba(128,128,128,.15)"); g.fillStyle = ink(); g.font = "9px sans-serif"; g.fillText(i, ox + i * cw + cw / 2, 15); }
      for (var s = 0; s + m <= n; s++) { var same = t.substr(s, m) === p, hit = ht === hp; if (hit && same) tru++; if (hit && !same) spur++;
        var col = hit ? (same ? TEAL : RED) : "rgba(128,128,128,.55)"; g.fillStyle = col; g.font = (hit ? "bold " : "") + "10px sans-serif"; g.textAlign = "center"; g.fillText(ht, ox + s * cw + cw / 2, 62 + (s % 2) * 14);
        if (hit) { g.strokeStyle = col; g.lineWidth = 2; g.strokeRect(ox + s * cw, 18, m * cw - 2, 30); }
        if (s + m < n) ht = md((ht - val(t[s]) * h) * base + val(t[s + m])); }
      g.fillStyle = ink(); g.font = "12px sans-serif"; g.textAlign = "left"; g.fillText("The number under each position is the hash of the window of length " + m + " that starts there.", 10, 120);
      g.fillText("Teal frame: hash equal and text equal (a match). Red frame: hash equal but text different (a spurious hit, which costs a character comparison).", 10, 140);
      stat(P.info, [["pattern hash", hp], ["windows", n - m + 1], ["true matches", tru], ["spurious hits", spur], ["modulus", q]]);
    }
    tIn.oninput = pIn.oninput = qSel.onchange = draw; draw();
  };

  /* ---------- trie and Aho-Corasick ---------- */
  W["algo-trie"] = function (box) {
    var P = panel(box, 680, 280), g = P.g, ctl = P.ctl;
    var wIn = txt(ctl, "words ", "he she his hers", "200px"), qIn = txt(ctl, " prefix query ", "he", "70px"), tIn = txt(ctl, " scan text ", "ushers", "110px");
    var nodes, fail;
    function build() {
      nodes = [{ ch: "root", kids: {}, end: [], par: -1, d: 0 }]; wIn.value.trim().split(/\s+/).filter(Boolean).forEach(function (w) { var u = 0; for (var i = 0; i < w.length; i++) { var c = w[i]; if (nodes[u].kids[c] === undefined) { nodes.push({ ch: c, kids: {}, end: [], par: u, d: nodes[u].d + 1 }); nodes[u].kids[c] = nodes.length - 1; } u = nodes[u].kids[c]; } nodes[u].end.push(w); });
      fail = new Array(nodes.length).fill(0); var q = Object.keys(nodes[0].kids).map(function (c) { return nodes[0].kids[c]; });
      while (q.length) { var u = q.shift(); Object.keys(nodes[u].kids).forEach(function (c) { var v = nodes[u].kids[c], f = fail[u]; while (f && nodes[f].kids[c] === undefined) f = fail[f]; fail[v] = nodes[f].kids[c] !== undefined && nodes[f].kids[c] !== v ? nodes[f].kids[c] : 0; nodes[v].end = nodes[v].end.concat(nodes[fail[v]].end); q.push(v); }); }
    }
    function draw() {
      build(); g.clearRect(0, 0, 680, 280); var pos = {}, leaf = 0, md = 0;
      (function lay(u) { md = Math.max(md, nodes[u].d); var ks = Object.keys(nodes[u].kids).sort(); if (!ks.length) { pos[u] = { x: leaf++, d: nodes[u].d }; return; } ks.forEach(function (c) { lay(nodes[u].kids[c]); }); pos[u] = { x: (pos[nodes[u].kids[ks[0]]].x + pos[nodes[u].kids[ks[ks.length - 1]]].x) / 2, d: nodes[u].d }; })(0);
      var sx = Math.min(60, 620 / Math.max(leaf, 1)), sy = Math.min(48, 200 / Math.max(md, 1)), X = function (u) { return 40 + pos[u].x * sx; }, Y = function (u) { return 24 + pos[u].d * sy; };
      var pre = qIn.value, hl = {}, cur = 0, ok = true; hl[0] = 1; for (var i = 0; i < pre.length && ok; i++) { var nx = nodes[cur].kids[pre[i]]; if (nx === undefined) ok = false; else { cur = nx; hl[cur] = 1; } }
      nodes.forEach(function (n, u) { if (n.par >= 0) { g.strokeStyle = hl[u] && hl[n.par] ? ORANGE : "rgba(128,128,128,.6)"; g.lineWidth = hl[u] && hl[n.par] ? 3 : 1.2; g.beginPath(); g.moveTo(X(n.par), Y(n.par)); g.lineTo(X(u), Y(u)); g.stroke(); } });
      g.setLineDash([4, 4]); g.strokeStyle = "rgba(220,38,38,.55)"; g.lineWidth = 1; nodes.forEach(function (n, u) { if (u && fail[u]) { g.beginPath(); g.moveTo(X(u), Y(u) + 11); g.quadraticCurveTo((X(u) + X(fail[u])) / 2, Math.max(Y(u), Y(fail[u])) + 38, X(fail[u]), Y(fail[u]) + 11); g.stroke(); } }); g.setLineDash([]);
      nodes.forEach(function (n, u) { g.beginPath(); g.arc(X(u), Y(u), 11, 0, 7); g.fillStyle = hl[u] ? ORANGE : (n.end.length ? TEAL : "#475569"); g.fill(); g.fillStyle = "#fff"; g.font = "bold 11px sans-serif"; g.textAlign = "center"; g.fillText(u ? n.ch : "∅", X(u), Y(u) + 4); });
      var comp = []; if (ok) (function walk(u, s) { if (nodes[u].kids && Object.keys(nodes[u].kids).length === 0 || nodes[u].end.length && nodes[u].end.indexOf(s) >= 0) { if (nodes[u].end.indexOf(s) >= 0) comp.push(s); } Object.keys(nodes[u].kids).sort().forEach(function (c) { walk(nodes[u].kids[c], s + c); }); })(cur, pre);
      var text = tIn.value, u2 = 0, found = []; for (i = 0; i < text.length; i++) { var c2 = text[i]; while (u2 && nodes[u2].kids[c2] === undefined) u2 = fail[u2]; u2 = nodes[u2].kids[c2] !== undefined ? nodes[u2].kids[c2] : 0; nodes[u2].end.forEach(function (w) { found.push(w + "@" + (i - w.length + 1)); }); }
      g.fillStyle = ink(); g.font = "11px sans-serif"; g.textAlign = "left"; g.fillText("teal ring = a word ends here; orange = the path of the prefix query; red dashed = failure link (Aho-Corasick)", 10, 270);
      stat(P.info, [["trie nodes", nodes.length], ["words starting with “" + pre + "”", ok ? (comp.sort().join(", ") || "(none are complete words)") : "none: the prefix is not in the trie"], ["Aho-Corasick scan of “" + text + "”", found.length ? found.join("  ") : "no matches"]]);
    }
    wIn.oninput = qIn.oninput = tIn.oninput = draw; btn(ctl, "autocomplete example", function () { wIn.value = "tea ten to inn in"; qIn.value = "te"; tIn.value = "tenting"; draw(); }); btn(ctl, "Aho-Corasick example", function () { wIn.value = "he she his hers"; qIn.value = "he"; tIn.value = "ushers"; draw(); }); draw();
  };

  /* ---------- suffix array, LCP, BWT ---------- */
  W["algo-sa"] = function (box) {
    var ctl = el("div", "ml-live-controls"), tbl = el("div"), info = el("div", "ml-live-info"); box.append(ctl, tbl, info);
    var sIn = txt(ctl, "string ", "banana", "140px"), pIn = txt(ctl, " search pattern ", "ana", "90px");
    function draw() {
      var s = sIn.value.slice(0, 16), n = s.length; if (!n) { tbl.innerHTML = ""; return; }
      var sa = []; for (var i = 0; i < n; i++) sa.push(i); sa.sort(function (a, b) { var x = s.slice(a), y = s.slice(b); return x < y ? -1 : x > y ? 1 : 0; });
      var lcp = [0]; for (i = 1; i < n; i++) { var a = s.slice(sa[i - 1]), b = s.slice(sa[i]), h = 0; while (h < a.length && h < b.length && a[h] === b[h]) h++; lcp.push(h); }
      var sum = lcp.reduce(function (x, y) { return x + y; }, 0), mx = Math.max.apply(null, lcp), longest = mx ? s.slice(sa[lcp.indexOf(mx)]).slice(0, mx) : "(none)";
      var p = pIn.value, lo = 0, hi = 0; if (p.length) { lo = 0; hi = n; while (lo < hi) { var mid = (lo + hi) >> 1; if (s.slice(sa[mid]).slice(0, p.length) < p) lo = mid + 1; else hi = mid; } var l2 = lo; hi = n; while (l2 < hi) { var m2 = (l2 + hi) >> 1; if (s.slice(sa[m2]).slice(0, p.length) <= p) l2 = m2 + 1; else hi = m2; } hi = l2; }
      var sb = s + "$", sa2 = []; for (i = 0; i <= n; i++) sa2.push(i); sa2.sort(function (a, b) { var x = sb.slice(a), y = sb.slice(b); return x < y ? -1 : x > y ? 1 : 0; }); var bwt = sa2.map(function (i) { return i === 0 ? "$" : sb[i - 1]; }).join("");
      var rows = sa.map(function (idx, r) { var inR = p.length && r >= lo && r < hi; return "<tr style='background:" + (inR ? "rgba(249,115,22,.35)" : "transparent") + "'><td style='padding:2px 8px'>" + r + "</td><td style='padding:2px 8px'>" + idx + "</td><td style='padding:2px 8px;font-family:monospace'>" + s.slice(idx) + "</td><td style='padding:2px 8px'>" + lcp[r] + "</td></tr>"; }).join("");
      tbl.innerHTML = "<table style='border-collapse:collapse;font-size:.75rem;width:auto;display:table'><thead><tr><th style='padding:2px 8px'>rank</th><th style='padding:2px 8px'>SA[rank]</th><th style='padding:2px 8px'>suffix</th><th style='padding:2px 8px'>LCP with previous</th></tr></thead><tbody>" + rows + "</tbody></table>";
      stat(info, [["length n", n], ["distinct substrings", n * (n + 1) / 2 - sum + "  (= n(n+1)/2 − ΣLCP)"], ["longest repeated substring", longest], ["BWT of " + s + "$", bwt], ["occurrences of “" + p + "”", p.length ? (hi - lo) + " at positions " + sa.slice(lo, hi).sort(function (x, y) { return x - y; }).join(", ") + "  (SA ranks " + lo + ".." + (hi - 1) + ")" : "–"]]);
    }
    sIn.oninput = pIn.oninput = draw; draw();
  };

  A.init();
})();
