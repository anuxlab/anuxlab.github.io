/* Backtracking and branch-and-bound playgrounds: algo-queens, algo-sudoku, algo-bb (extends algo-live.js) */
(function () {
  "use strict";
  var A = window.AlgoLive; if (!A) return;
  var W = A.widgets, TEAL = "#0d9488", ORANGE = "#f97316", RED = "#dc2626", GREY = "#94a3b8";
  function el(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; }
  function btn(box, label, fn) { var b = el("button", "md-button ml-live-btn", label); b.onclick = fn; box.appendChild(b); return b; }
  function sel(box, label, opts) { var s = el("select"); opts.forEach(function (o) { s.add(new Option(o[0], o[1])); }); box.append(el("span", "", label), s); return s; }
  function ink() { return getComputedStyle(document.body).color; }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function stat(info, pairs) { info.innerHTML = pairs.map(function (p) { return "<span><b>" + p[0] + "</b>" + p[1] + "</span>"; }).join(""); }
  function panel(box, w, h) { var ctl = el("div", "ml-live-controls"), cv = el("canvas", "ml-live-canvas"), info = el("div", "ml-live-info"); cv.width = w; cv.height = h; box.append(ctl, cv, info); return { ctl: ctl, cv: cv, info: info, g: cv.getContext("2d") }; }
  function scrub(box, before) { var s = el("input"); s.type = "range"; s.min = 0; s.value = 0; s.style.width = "100%"; box.insertBefore(s, before); return s; }
  function fmt(n) { return n.toLocaleString("en-US"); }

  /* ---------- N-Queens ---------- */
  W["algo-queens"] = function (box) {
    var P = panel(box, 680, 330), g = P.g, ctl = P.ctl, F = [], res = null, sl = scrub(box, P.info);
    var nSel = sel(ctl, "board size n ", [["4", 4], ["5", 5], ["6", 6], ["7", 7], ["8", 8], ["9", 9], ["10", 10]]); nSel.value = 6;
    var mode = sel(ctl, " search ", [["backtracking: check every placement", "bt"], ["permutations: check diagonals only at the end", "perm"]]);
    function run() {
      var n = +nSel.value, cols = [], cap = 60000, stop = false; F = [];
      function conflict(r, c, diag) { for (var i = 0; i < r; i++) { if (cols[i] === c) return true; if (diag && Math.abs(cols[i] - c) === r - i) return true; } return false; }
      function go(r) {
        if (F.length > cap) { stop = true; return true; }
        if (r === n) { if (mode.value === "bt") { F.push({ q: cols.slice(), t: null, bad: false, done: true }); return true; }
          var ok = true; for (var i = 0; i < n && ok; i++) for (var j = i + 1; j < n; j++) if (Math.abs(cols[i] - cols[j]) === j - i) { ok = false; break; }
          F.push({ q: cols.slice(), t: null, bad: !ok, done: ok, leaf: true }); return ok; }
        for (var c = 0; c < n; c++) { var bad = conflict(r, c, mode.value === "bt"); F.push({ q: cols.slice(0, r), t: [r, c], bad: bad }); if (bad) continue; cols[r] = c; if (go(r + 1)) return true; cols.length = r; }
        return false;
      }
      go(0);
      var sols = 0, nodes = 0, cc = [];
      (function all(r) { nodes++; if (r === n) { sols++; return; } for (var c = 0; c < n; c++) { var ok = true; for (var i = 0; i < r; i++) if (cc[i] === c || Math.abs(cc[i] - c) === r - i) { ok = false; break; } if (ok) { cc[r] = c; all(r + 1); } } })(0);
      var perm = 0, f = 1; for (var k = 0; k <= n; k++) { perm += f; f *= (n - k); }
      res = { n: n, sols: sols, nodes: nodes, perm: perm, stopped: stop }; sl.max = Math.max(0, F.length - 1); sl.value = Math.max(0, F.length - 1); draw();
    }
    function draw() {
      var f = F[+sl.value] || { q: [], t: null }, n = res.n, cs = Math.min(36, 300 / n), ox = 20, oy = 14; g.clearRect(0, 0, 680, 330);
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) { g.fillStyle = (r + c) % 2 ? "rgba(13,148,136,.28)" : "rgba(13,148,136,.10)"; g.fillRect(ox + c * cs, oy + r * cs, cs, cs); }
      g.font = Math.floor(cs * 0.7) + "px sans-serif"; g.textAlign = "center";
      f.q.forEach(function (c, r) { g.fillStyle = ink(); g.fillText("♛", ox + c * cs + cs / 2, oy + r * cs + cs * 0.75); });
      if (f.t) { g.fillStyle = f.bad ? "rgba(220,38,38,.55)" : "rgba(249,115,22,.55)"; g.fillRect(ox + f.t[1] * cs, oy + f.t[0] * cs, cs, cs); g.fillStyle = "#fff"; g.fillText(f.bad ? "✗" : "♛", ox + f.t[1] * cs + cs / 2, oy + f.t[0] * cs + cs * 0.75); }
      g.textAlign = "left"; g.font = "13px sans-serif"; g.fillStyle = ink();
      var x0 = 360, lines = ["Search for the FIRST solution:", "   step " + sl.value + " of " + (F.length - 1) + (res.stopped ? " (stopped at the frame limit)" : ""), "   " + (f.done ? "solution found ✓" : f.leaf && f.bad ? "complete board has a diagonal clash ✗" : f.t ? (f.bad ? "trying (row " + (f.t[0] + 1) + ", col " + (f.t[1] + 1) + "): rejected" : "trying (row " + (f.t[0] + 1) + ", col " + (f.t[1] + 1) + "): accepted") : ""),
        "", "Search for ALL solutions, n = " + n + ":", "   solutions: " + res.sols, "   backtracking nodes: " + fmt(res.nodes), "   permutation-tree nodes: " + fmt(res.perm), "   ratio: " + (res.perm / res.nodes).toFixed(1) + "×"];
      lines.forEach(function (l, i) { g.fillText(l, x0, 30 + i * 22); });
      stat(P.info, [["frames recorded", F.length], ["mode", mode.value === "bt" ? "prune at every placement" : "prune columns only; diagonals at the leaves"]]);
    }
    sl.oninput = draw; nSel.onchange = mode.onchange = run; btn(ctl, "restart", function () { sl.value = 0; draw(); }); run();
  };

  /* ---------- Sudoku ---------- */
  W["algo-sudoku"] = function (box) {
    var P = panel(box, 680, 330), g = P.g, ctl = P.ctl, snaps = [], given = [], stats = null, sl = scrub(box, P.info);
    var puz = sel(ctl, "puzzle ", [["easy (Wikipedia)", "530070000600195000098000060800060003400803001700020006060000280000419005000080079"], ["hard (built against brute force)", "000000010400000000020000000000050407008000300001090000300400200050100000000806000"]]);
    var heur = sel(ctl, " choose next cell ", [["first empty cell", "first"], ["most constrained cell", "mrv"]]);
    var CAP = 300000, MAXF = 4000;
    function run() {
      var s = puz.value, b = new Int8Array(81), rows = new Int16Array(9), cols = new Int16Array(9), boxes = new Int16Array(9), i;
      for (i = 0; i < 81; i++) { b[i] = +s[i]; if (b[i]) { var bit = 1 << (b[i] - 1); rows[(i / 9) | 0] |= bit; cols[i % 9] |= bit; boxes[3 * ((i / 27) | 0) + (((i % 9) / 3) | 0)] |= bit; } }
      given = Array.prototype.map.call(b, function (v) { return v > 0; }); snaps = [Array.prototype.slice.call(b)]; var nodes = 0, back = 0, solved = false, gaveUp = false;
      function cand(i) { return (~(rows[(i / 9) | 0] | cols[i % 9] | boxes[3 * ((i / 27) | 0) + (((i % 9) / 3) | 0)])) & 511; }
      function pc(x) { var c = 0; while (x) { x &= x - 1; c++; } return c; }
      function snap() { if (snaps.length < MAXF) snaps.push(Array.prototype.slice.call(b)); }
      function solve() {
        var cell = -1, best = 99, k;
        for (k = 0; k < 81; k++) if (!b[k]) { if (heur.value === "first") { cell = k; break; } var n = pc(cand(k)); if (n < best) { best = n; cell = k; if (n === 0) break; } }
        if (cell < 0) return true;
        var r = (cell / 9) | 0, c = cell % 9, bx = 3 * ((cell / 27) | 0) + ((c / 3) | 0), cm = cand(cell);
        for (var v = 1; v <= 9; v++) { if (!(cm & (1 << (v - 1)))) continue; nodes++; if (nodes > CAP) { gaveUp = true; return false; }
          var bit = 1 << (v - 1); b[cell] = v; rows[r] |= bit; cols[c] |= bit; boxes[bx] |= bit; snap();
          if (solve()) return true; if (gaveUp) return false;
          b[cell] = 0; rows[r] &= ~bit; cols[c] &= ~bit; boxes[bx] &= ~bit; back++; snap(); }
        return false;
      }
      solved = solve(); if (solved) snaps.push(Array.prototype.slice.call(b));
      stats = { nodes: nodes, back: back, solved: solved, gaveUp: gaveUp }; sl.max = snaps.length - 1; sl.value = 0; draw();
    }
    function draw() {
      var d = snaps[+sl.value], cs = 34, ox = 14, oy = 12; g.clearRect(0, 0, 680, 330);
      for (var i = 0; i < 81; i++) { var r = (i / 9) | 0, c = i % 9; g.fillStyle = given[i] ? "rgba(100,116,139,.25)" : d[i] ? "rgba(13,148,136,.18)" : "transparent"; g.fillRect(ox + c * cs, oy + r * cs, cs, cs);
        g.strokeStyle = "rgba(128,128,128,.5)"; g.lineWidth = 1; g.strokeRect(ox + c * cs, oy + r * cs, cs, cs);
        if (d[i]) { g.fillStyle = given[i] ? ink() : TEAL; g.font = (given[i] ? "bold " : "") + "17px sans-serif"; g.textAlign = "center"; g.fillText(d[i], ox + c * cs + cs / 2, oy + r * cs + 23); } }
      g.lineWidth = 2.5; g.strokeStyle = ink(); for (var k = 0; k <= 3; k++) { g.beginPath(); g.moveTo(ox + k * 3 * cs, oy); g.lineTo(ox + k * 3 * cs, oy + 9 * cs); g.stroke(); g.beginPath(); g.moveTo(ox, oy + k * 3 * cs); g.lineTo(ox + 9 * cs, oy + k * 3 * cs); g.stroke(); }
      g.textAlign = "left"; g.font = "13px sans-serif"; g.fillStyle = ink();
      var lines = ["Whole search (heuristic: " + (heur.value === "first" ? "first empty cell" : "most constrained") + "):", "   values tried (nodes): " + fmt(stats.nodes), "   backtracks: " + fmt(stats.back), "   " + (stats.solved ? "solved ✓" : "GAVE UP after " + fmt(CAP) + " nodes ✗"), "",
        (+sl.value === snaps.length - 1 && stats.solved) ? "Showing the FINAL solved grid." : "Showing step " + sl.value + " of " + (snaps.length - 1), (snaps.length >= MAXF ? "(only the first " + fmt(MAXF) + " steps are recorded, then the final grid)" : "Grey = given, teal = placed by the search."), "Grey = given, teal = placed by the search."];
      lines.forEach(function (l, i) { g.fillText(l, 340, 36 + i * 24); });
      stat(P.info, [["nodes", fmt(stats.nodes)], ["backtracks", fmt(stats.back)], ["result", stats.solved ? "solved" : "gave up"]]);
    }
    sl.oninput = draw; puz.onchange = heur.onchange = run; run();
  };

  /* ---------- branch and bound for knapsack ---------- */
  W["algo-bb"] = function (box) {
    var P = panel(box, 680, 330), g = P.g, ctl = P.ctl, items = [[60, 10], [100, 20], [120, 30]], cap = 50, R = null;
    var order = sel(ctl, "search order ", [["depth-first", "dfs"], ["best-first (largest bound)", "best"]]), bnd = sel(ctl, " bound ", [["fractional relaxation", "frac"], ["sum of remaining values", "sum"], ["none (only capacity)", "none"]]);
    function solve() {
      var it = items.map(function (x, i) { return { v: x[0], w: x[1], i: i }; }).sort(function (a, b) { return b.v / b.w - a.v / a.w; }), n = it.length, best = 0, nodes = [], visited = 0;
      function ub(i, val, room) { if (bnd.value === "none") return Infinity; if (bnd.value === "sum") { var s = val; for (var k = i; k < n; k++) s += it[k].v; return s; }
        for (var k2 = i; k2 < n; k2++) { if (it[k2].w > room) return val + it[k2].v * room / it[k2].w; val += it[k2].v; room -= it[k2].w; } return val; }
      function visit(path, i, val, room, b) { var nd = { path: path, i: i, val: val, b: b, order: ++visited, status: "" }; nodes.push(nd); if (val > best) { best = val; nd.inc = true; } if (i === n) nd.status = "leaf"; else if (b <= best) nd.status = "pruned"; else nd.status = "expanded"; return nd; }
      if (order.value === "dfs") { (function go(path, i, val, room) { var nd = visit(path, i, val, room, ub(i, val, room)); if (nd.status !== "expanded") return;
          if (it[i].w <= room) go(path + "1", i + 1, val + it[i].v, room - it[i].w); else nodes.push({ path: path + "1", i: i + 1, val: val, b: 0, order: 0, status: "nofit" }); go(path + "0", i + 1, val, room); })("", 0, 0, cap); }
      else { var heap = [{ b: ub(0, 0, cap), path: "", i: 0, val: 0, room: cap }];
        while (heap.length) { heap.sort(function (a, b) { return b.b - a.b; }); var h = heap.shift(), nd = visit(h.path, h.i, h.val, h.room, h.b); if (nd.status !== "expanded") continue;
          if (it[h.i].w <= h.room) heap.push({ b: ub(h.i + 1, h.val + it[h.i].v, h.room - it[h.i].w), path: h.path + "1", i: h.i + 1, val: h.val + it[h.i].v, room: h.room - it[h.i].w }); else nodes.push({ path: h.path + "1", i: h.i + 1, val: h.val, b: 0, order: 0, status: "nofit" });
          heap.push({ b: ub(h.i + 1, h.val, h.room), path: h.path + "0", i: h.i + 1, val: h.val, room: h.room }); } }
      R = { nodes: nodes, best: best, n: n, items: it }; draw();
    }
    function draw() {
      g.clearRect(0, 0, 680, 330); var n = R.n, pos = {}, i, md = n, sy = Math.min(58, 270 / Math.max(md, 1));
      function xy(path) { var idx = 0; for (var k = 0; k < path.length; k++) idx = idx * 2 + (path[k] === "1" ? 0 : 1); return [(idx + 0.5) / Math.pow(2, path.length) * 660 + 10, 22 + path.length * sy]; }
      R.nodes.forEach(function (nd) { pos[nd.path] = xy(nd.path); });
      g.strokeStyle = "rgba(128,128,128,.6)"; R.nodes.forEach(function (nd) { if (nd.path.length) { var p = pos[nd.path.slice(0, -1)], c = pos[nd.path]; if (p) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(c[0], c[1]); g.stroke(); } } });
      var r = Math.max(6, Math.min(15, 330 / Math.pow(2, n)));
      R.nodes.forEach(function (nd) { var p = pos[nd.path]; g.beginPath(); g.arc(p[0], p[1], r, 0, 7);
        g.fillStyle = nd.status === "pruned" ? RED : nd.status === "nofit" ? GREY : nd.status === "leaf" ? (nd.inc ? ORANGE : "#64748b") : TEAL; if (nd.inc && nd.status !== "leaf") g.fillStyle = ORANGE; g.fill();
        if (r >= 9 && nd.status !== "nofit") { g.fillStyle = "#fff"; g.font = "bold 8px sans-serif"; g.textAlign = "center"; g.fillText(nd.b === Infinity ? "∞" : Math.round(nd.b), p[0], p[1] + 3); }
        if (nd.order && r >= 9) { g.fillStyle = ink(); g.font = "8px sans-serif"; g.fillText("#" + nd.order, p[0], p[1] + r + 9); } });
      g.fillStyle = ink(); g.font = "10px sans-serif"; g.textAlign = "left"; g.fillText("left child = take the item, right child = skip it.  Number inside a node = its upper bound.", 10, 308); g.fillText("teal: expanded   red: pruned by the bound   grey: item does not fit   orange: new best   dark grey: complete solution", 10, 322);
      var pr = R.nodes.filter(function (x) { return x.status === "pruned"; }).length, vis = R.nodes.filter(function (x) { return x.order; }).length;
      stat(P.info, [["items (value, weight) by ratio", R.items.map(function (x) { return "(" + x.v + "," + x.w + ")"; }).join(" ")], ["capacity", cap], ["best value", R.best], ["nodes visited", vis], ["pruned by bound", pr], ["full tree", fmt(Math.pow(2, n + 1) - 1)]]);
    }
    order.onchange = bnd.onchange = solve;
    btn(ctl, "textbook instance", function () { items = [[60, 10], [100, 20], [120, 30]]; cap = 50; solve(); });
    btn(ctl, "random 5 items", function () { items = []; for (var i = 0; i < 5; i++) items.push([rnd(10, 99), rnd(5, 40)]); cap = Math.floor(items.reduce(function (s, x) { return s + x[1]; }, 0) / 2); solve(); });
    btn(ctl, "random 6 items", function () { items = []; for (var i = 0; i < 6; i++) items.push([rnd(10, 99), rnd(5, 40)]); cap = Math.floor(items.reduce(function (s, x) { return s + x[1]; }, 0) / 2); solve(); });
    solve();
  };

  A.init();
})();
