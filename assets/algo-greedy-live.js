/* Greedy-algorithm playgrounds: algo-intervals, algo-huffman, algo-knapsack, algo-coins (extends algo-live.js) */
(function () {
  "use strict";
  var A = window.AlgoLive; if (!A) return;
  var W = A.widgets, TEAL = "#0d9488", ORANGE = "#f97316", GREY = "rgba(128,128,128,.35)";
  function el(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; }
  function btn(box, label, fn) { var b = el("button", "md-button ml-live-btn", label); b.onclick = fn; box.appendChild(b); return b; }
  function sel(box, label, opts) { var s = el("select"); opts.forEach(function (o) { s.add(new Option(o[0], o[1])); }); box.append(el("span", "", label), s); return s; }
  function ink() { return getComputedStyle(document.body).color; }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function stat(info, pairs) { info.innerHTML = pairs.map(function (p) { return "<span><b>" + p[0] + "</b>" + p[1] + "</span>"; }).join(""); }
  function panel(box, w, h) { var ctl = el("div", "ml-live-controls"), cv = el("canvas", "ml-live-canvas"), info = el("div", "ml-live-info"); cv.width = w; cv.height = h; box.append(ctl, cv, info); return { ctl: ctl, cv: cv, info: info, g: cv.getContext("2d") }; }

  /* ---------- interval scheduling ---------- */
  W["algo-intervals"] = function (box) {
    var P = panel(box, 680, 300), g = P.g, ctl = P.ctl, iv = [], msg = "";
    var rule = sel(ctl, "rule ", [["earliest finish time", "ef"], ["earliest start time", "es"], ["shortest interval", "sh"], ["fewest conflicts", "fc"]]);
    function conflicts(x) { return iv.filter(function (y) { return y !== x && x[0] < y[1] && y[0] < x[1]; }).length; }
    function order(r) {
      var k = { ef: function (a, b) { return a[1] - b[1] || a[0] - b[0]; }, es: function (a, b) { return a[0] - b[0] || a[1] - b[1]; },
        sh: function (a, b) { return (a[1] - a[0]) - (b[1] - b[0]) || a[0] - b[0]; }, fc: function (a, b) { return conflicts(a) - conflicts(b) || a[1] - b[1]; } }[r];
      return iv.slice().sort(k);
    }
    function run(r) { var ord = order(r), ch = []; ord.forEach(function (x) { if (ch.every(function (y) { return x[1] <= y[0] || x[0] >= y[1]; })) ch.push(x); }); return { ord: ord, ch: ch }; }
    function draw() {
      g.clearRect(0, 0, 680, 300); var res = run(rule.value), opt = run("ef").ch.length, rows = iv.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }), T = 0;
      iv.forEach(function (x) { T = Math.max(T, x[1]); }); var sx = 640 / Math.max(T, 1), rh = Math.min(24, 270 / Math.max(rows.length, 1));
      g.strokeStyle = "rgba(128,128,128,.4)"; for (var t = 0; t <= T; t += 5) { g.beginPath(); g.moveTo(20 + t * sx, 4); g.lineTo(20 + t * sx, 290); g.stroke(); g.fillStyle = ink(); g.font = "9px sans-serif"; g.textAlign = "center"; g.fillText(t, 20 + t * sx, 298); }
      rows.forEach(function (x, i) { var on = res.ch.indexOf(x) >= 0, rank = res.ord.indexOf(x) + 1, y = 8 + i * rh;
        g.fillStyle = on ? TEAL : GREY; g.fillRect(20 + x[0] * sx, y, (x[1] - x[0]) * sx, rh - 4); g.fillStyle = on ? "#fff" : ink(); g.font = "10px sans-serif"; g.textAlign = "left";
        g.fillText("#" + rank + (on ? " ✓ [" : " ✗ [") + x[0] + "," + x[1] + ")", 24 + x[0] * sx, y + rh - 8); });
      stat(P.info, [["intervals", iv.length], ["chosen by this rule", res.ch.length], ["optimum (earliest finish)", opt], ["this rule is", res.ch.length === opt ? "optimal here" : "NOT optimal here (" + res.ch.length + " < " + opt + ")"], ["note", msg]]);
    }
    function load(a, m) { iv = a; msg = m; draw(); }
    btn(ctl, "new random instance", function () { var a = []; for (var i = 0; i < 10; i++) { var s = rnd(0, 40); a.push([s, s + rnd(3, 14)]); } load(a, "random instance"); });
    btn(ctl, "textbook instance", function () { load([[1, 4], [3, 5], [0, 6], [5, 7], [8, 9], [5, 9]], "the chapter's Example 6.1"); });
    btn(ctl, "earliest start fails", function () { load([[0, 20], [1, 3], [4, 6], [7, 9], [10, 12]], "one long interval blocks four short ones"); });
    btn(ctl, "shortest fails", function () { load([[0, 10], [9, 12], [11, 20]], "the short middle interval conflicts with both others"); });
    rule.onchange = draw; load([[1, 4], [3, 5], [0, 6], [5, 7], [8, 9], [5, 9]], "the chapter's Example 6.1");
  };

  /* ---------- Huffman coding ---------- */
  W["algo-huffman"] = function (box) {
    var P = panel(box, 680, 250), g = P.g, ctl = P.ctl, forest, uid, log, freq, text = el("input"), done;
    text.value = "abracadabra"; text.style.width = "230px"; ctl.append(el("span", "", "text "), text);
    function init() { freq = {}; text.value.split("").forEach(function (c) { freq[c] = (freq[c] || 0) + 1; }); forest = []; uid = 0; log = []; done = false;
      Object.keys(freq).sort().forEach(function (c) { forest.push({ w: freq[c], s: c, id: uid++ }); }); if (forest.length === 1) done = true; draw(); }
    function step() { if (forest.length < 2) { done = true; return; } forest.sort(function (a, b) { return a.w - b.w || a.id - b.id; });
      var a = forest.shift(), b = forest.shift(), n = { w: a.w + b.w, l: a, r: b, id: uid++ }; forest.push(n); log.push(lab(a) + " + " + lab(b) + " → " + n.w); if (forest.length === 1) done = true; draw(); }
    function lab(n) { return n.s !== undefined ? "“" + (n.s === " " ? "␣" : n.s) + "”:" + n.w : String(n.w); }
    function codes(n, pre, out) { if (n.s !== undefined) out[n.s] = pre || "0"; else { codes(n.l, pre + "0", out); codes(n.r, pre + "1", out); } return out; }
    function draw() {
      g.clearRect(0, 0, 680, 250); var leaf = 0, pos = {}, md = 0;
      function lay(n, d) { md = Math.max(md, d); if (n.s !== undefined) { pos[n.id] = { x: leaf++, d: d }; return; } lay(n.l, d + 1); lay(n.r, d + 1); pos[n.id] = { x: (pos[n.l.id].x + pos[n.r.id].x) / 2, d: d }; }
      forest.forEach(function (t) { lay(t, 0); leaf += 0.8; });
      var sx = Math.min(54, 620 / Math.max(leaf, 1)), sy = Math.min(46, 200 / Math.max(md, 1));
      function edges(n) { if (n.s !== undefined) return; [n.l, n.r].forEach(function (c, i) { g.strokeStyle = "rgba(128,128,128,.7)"; g.beginPath(); g.moveTo(30 + pos[n.id].x * sx, 22 + pos[n.id].d * sy); g.lineTo(30 + pos[c.id].x * sx, 22 + pos[c.id].d * sy); g.stroke();
        if (done) { g.fillStyle = ORANGE; g.font = "bold 10px sans-serif"; g.textAlign = "center"; g.fillText(i, (30 + pos[n.id].x * sx + 30 + pos[c.id].x * sx) / 2 + (i ? 7 : -7), (22 + pos[n.id].d * sy + 22 + pos[c.id].d * sy) / 2); } edges(c); }); }
      function nodes(n) { var q = pos[n.id], leafN = n.s !== undefined; g.beginPath(); g.arc(30 + q.x * sx, 22 + q.d * sy, leafN ? 15 : 12, 0, 7); g.fillStyle = leafN ? TEAL : "#64748b"; g.fill();
        g.fillStyle = "#fff"; g.font = "bold 10px sans-serif"; g.textAlign = "center"; g.fillText(leafN ? (n.s === " " ? "␣" : n.s) + ":" + n.w : n.w, 30 + q.x * sx, 26 + q.d * sy); if (!leafN) { nodes(n.l); nodes(n.r); } }
      forest.forEach(function (t) { edges(t); }); forest.forEach(function (t) { nodes(t); });
      var html = "<span><b>trees left</b>" + forest.length + "</span><span><b>last merge</b>" + (log.length ? log[log.length - 1] : "–") + "</span>";
      if (done) { var cd = codes(forest[0], "", {}), tot = 0, n = text.value.length, syms = Object.keys(freq).length, H = 0;
        Object.keys(freq).forEach(function (c) { tot += freq[c] * cd[c].length; H += freq[c] * Math.log2(n / freq[c]); });
        html += "<span><b>codes</b>" + Object.keys(cd).sort().map(function (c) { return (c === " " ? "␣" : c) + "=" + cd[c]; }).join("  ") + "</span><span><b>Huffman bits</b>" + tot + "</span><span><b>fixed-length bits</b>" + n * Math.max(1, Math.ceil(Math.log2(syms))) + "</span><span><b>entropy bound</b>" + H.toFixed(1) + "</span>"; }
      P.info.innerHTML = html;
    }
    btn(ctl, "merge two smallest", step); btn(ctl, "finish", function () { while (!done) step(); draw(); });
    btn(ctl, "rebuild from text", init);
    btn(ctl, "textbook frequencies", function () { var f = { a: 45, b: 13, c: 12, d: 16, e: 9, f: 5 }, s = ""; Object.keys(f).forEach(function (c) { s += new Array(f[c] + 1).join(c); }); text.value = s; init(); });
    init();
  };

  /* ---------- knapsack: fractional vs 0/1 greedy vs optimum ---------- */
  W["algo-knapsack"] = function (box) {
    var ctl = el("div", "ml-live-controls"), out = el("div", "ml-live-info"), tbl = el("div"); box.append(ctl, tbl, out);
    var items = [], cap = 50, msg = "";
    function dp() { var n = items.length, best = []; for (var i = 0; i <= n; i++) { best.push(new Array(cap + 1).fill(0)); }
      for (i = 1; i <= n; i++) for (var c = 0; c <= cap; c++) { best[i][c] = best[i - 1][c]; if (items[i - 1][1] <= c) best[i][c] = Math.max(best[i][c], best[i - 1][c - items[i - 1][1]] + items[i - 1][0]); }
      var take = [], c2 = cap; for (i = n; i >= 1; i--) if (best[i][c2] !== best[i - 1][c2]) { take.push(i - 1); c2 -= items[i - 1][1]; } return { v: best[n][cap], take: take }; }
    function draw() {
      var order = items.map(function (_, i) { return i; }).sort(function (a, b) { return items[b][0] / items[b][1] - items[a][0] / items[a][1]; });
      var room = cap, frac = 0, gv = 0, gt = [], ft = []; order.forEach(function (i) { var v = items[i][0], w = items[i][1], t = Math.min(w, room); frac += v * t / w; if (t > 0) ft.push(i + ":" + (t === w ? "all" : (t + "/" + w))); room -= t; });
      room = cap; order.forEach(function (i) { if (items[i][1] <= room) { gv += items[i][0]; room -= items[i][1]; gt.push(i); } });
      var best = dp(), single = Math.max.apply(null, items.map(function (x) { return x[1] <= cap ? x[0] : 0; }));
      tbl.innerHTML = "<table><thead><tr><th>item</th><th>value</th><th>weight</th><th>value/weight</th></tr></thead><tbody>" + items.map(function (x, i) { return "<tr><td>" + i + "</td><td>" + x[0] + "</td><td>" + x[1] + "</td><td>" + (x[0] / x[1]).toFixed(2) + "</td></tr>"; }).join("") + "</tbody></table>";
      stat(out, [["capacity", cap], ["fractional greedy", frac.toFixed(1) + "  (items " + ft.join(", ") + ")"], ["0/1 ratio-greedy", gv + "  (items " + gt.join(", ") + ")"], ["0/1 optimum (DP)", best.v + "  (items " + best.take.reverse().join(", ") + ")"],
        ["greedy / optimum", best.v ? (gv / best.v).toFixed(3) : "–"], ["max(greedy, best single item)", Math.max(gv, single) + (best.v ? "  → " + (Math.max(gv, single) / best.v).toFixed(2) + " of optimum" : "")], ["note", msg]]);
    }
    function load(it, c, m) { items = it; cap = c; msg = m; draw(); }
    btn(ctl, "new random instance", function () { var a = []; for (var i = 0; i < 6; i++) a.push([rnd(5, 60), rnd(3, 25)]); load(a, rnd(20, 50), "random instance"); });
    btn(ctl, "textbook instance", function () { load([[60, 10], [100, 20], [120, 30]], 50, "fractional 240, ratio-greedy 160, optimum 220"); });
    btn(ctl, "ratio-greedy trap", function () { load([[2, 1], [100, 100]], 100, "the best ratio is a worthless tiny item that blocks the big one"); });
    load([[60, 10], [100, 20], [120, 30]], 50, "fractional 240, ratio-greedy 160, optimum 220");
  };

  /* ---------- coin change ---------- */
  W["algo-coins"] = function (box) {
    var ctl = el("div", "ml-live-controls"), out = el("div", "ml-live-info"); box.append(ctl, out);
    var pre = sel(ctl, "coin system ", [["{1, 3, 4}", "1,3,4"], ["US {1, 5, 10, 25}", "1,5,10,25"], ["{1, 5, 10, 20, 25}", "1,5,10,20,25"], ["{1, 4, 6}", "1,4,6"], ["Euro {1, 2, 5, 10, 20, 50, 100, 200}", "1,2,5,10,20,50,100,200"]]);
    var amt = el("input"); amt.type = "number"; amt.value = 6; amt.min = 1; amt.max = 999; amt.style.width = "80px"; ctl.append(el("span", "", " amount "), amt);
    function greedy(cs, a) { var r = []; cs.slice().sort(function (x, y) { return y - x; }).forEach(function (c) { while (a >= c) { r.push(c); a -= c; } }); return r; }
    function opt(cs, a) { var b = [0], from = [0]; for (var x = 1; x <= a; x++) { b[x] = 1e9; cs.forEach(function (c) { if (c <= x && b[x - c] + 1 < b[x]) { b[x] = b[x - c] + 1; from[x] = c; } }); }
      var r = [], y = a; while (y > 0 && from[y]) { r.push(from[y]); y -= from[y]; } return r.sort(function (p, q) { return q - p; }); }
    function draw() {
      var cs = pre.value.split(",").map(Number).sort(function (a, b) { return a - b; }), a = Math.max(1, Math.floor(+amt.value || 1)), g = greedy(cs, a), o = opt(cs, a), bad = null, lim = cs.length > 1 ? cs[cs.length - 2] + cs[cs.length - 1] : 1;
      for (var x = 1; x < lim && bad === null; x++) if (greedy(cs, x).length !== opt(cs, x).length) bad = x;
      stat(out, [["greedy", g.length + " coins: " + g.join(" + ")], ["optimal (DP)", o.length + " coins: " + o.join(" + ")], ["greedy optimal here?", g.length === o.length ? "yes" : "NO"],
        ["system is canonical?", bad === null ? "yes: greedy is optimal for every amount (checked below " + lim + ")" : "NO: greedy first fails at " + bad + " (" + greedy(cs, bad).length + " coins vs " + opt(cs, bad).length + ")"]]);
    }
    pre.onchange = function () { amt.value = { "1,3,4": 6, "1,5,10,25": 63, "1,5,10,20,25": 40, "1,4,6": 8, "1,2,5,10,20,50,100,200": 387 }[pre.value]; draw(); }; amt.oninput = draw; draw();
  };

  A.init();
})();
