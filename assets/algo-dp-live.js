/* Dynamic-programming playgrounds: algo-dp-edit, algo-dp-knap, algo-dp-chain, algo-dp-fib (extends algo-live.js) */
(function () {
  "use strict";
  var A = window.AlgoLive; if (!A) return;
  var W = A.widgets, TEAL = "#0d9488", ORANGE = "#f97316";
  function el(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; }
  function btn(box, label, fn) { var b = el("button", "md-button ml-live-btn", label); b.onclick = fn; box.appendChild(b); return b; }
  function sel(box, label, opts) { var s = el("select"); opts.forEach(function (o) { s.add(new Option(o[0], o[1])); }); box.append(el("span", "", label), s); return s; }
  function txt(box, label, v, w) { var i = el("input"); i.value = v; i.style.width = w || "120px"; box.append(el("span", "", label), i); return i; }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function stat(info, pairs) { info.innerHTML = pairs.map(function (p) { return "<span><b>" + p[0] + "</b>" + p[1] + "</span>"; }).join(""); }
  function grid(rows, rowLab, colLab, hot, filled, corner) {            // HTML table with highlighted cells
    var h = "<div style='overflow-x:auto'><table style='border-collapse:collapse;font-size:.7rem;margin:.4rem 0;width:auto;display:table;table-layout:auto'><thead><tr><th style='padding:2px 5px;min-width:0'>" + (corner || "") + "</th>" + colLab.map(function (c) { return "<th style='padding:2px 5px;min-width:0'>" + c + "</th>"; }).join("") + "</tr></thead><tbody>";
    rows.forEach(function (r, i) { h += "<tr><th style='padding:2px 6px;text-align:right'>" + rowLab[i] + "</th>" + r.map(function (v, j) {
      var on = hot && hot[i + "," + j], show = !filled || filled(i, j);
      return "<td style='padding:2px 5px;min-width:0;width:1%;text-align:center;border:1px solid rgba(128,128,128,.35);background:" + (on ? "rgba(249,115,22,.45)" : show ? "rgba(13,148,136,.12)" : "transparent") + ";font-weight:" + (on ? 700 : 400) + "'>" + (show ? v : "") + "</td>"; }).join("") + "</tr>"; });
    return h + "</tbody></table></div>";
  }

  /* ---------- edit distance and LCS ---------- */
  W["algo-dp-edit"] = function (box) {
    var ctl = el("div", "ml-live-controls"), tbl = el("div"), info = el("div", "ml-live-info"); box.append(ctl, tbl, info);
    var a = txt(ctl, "x ", "kitten", "110px"), b = txt(ctl, " y ", "sitting", "110px"), mode = sel(ctl, " problem ", [["edit distance", "ed"], ["longest common subsequence", "lcs"]]);
    var sl = el("input"); sl.type = "range"; sl.min = 0; sl.value = 0; sl.style.width = "100%"; var lab = el("span", "", " cells filled: ");
    box.insertBefore(el("div", "", ""), tbl); box.insertBefore(lab, tbl); box.insertBefore(sl, tbl);
    function compute() {
      var x = a.value.slice(0, 12), y = b.value.slice(0, 12), n = x.length, m = y.length, T = [], i, j;
      for (i = 0; i <= n; i++) { T.push(new Array(m + 1).fill(0)); }
      if (mode.value === "ed") { for (i = 0; i <= n; i++) T[i][0] = i; for (j = 0; j <= m; j++) T[0][j] = j;
        for (i = 1; i <= n; i++) for (j = 1; j <= m; j++) T[i][j] = Math.min(T[i - 1][j] + 1, T[i][j - 1] + 1, T[i - 1][j - 1] + (x[i - 1] !== y[j - 1] ? 1 : 0)); }
      else for (i = 1; i <= n; i++) for (j = 1; j <= m; j++) T[i][j] = x[i - 1] === y[j - 1] ? T[i - 1][j - 1] + 1 : Math.max(T[i - 1][j], T[i][j - 1]);
      var hot = { "0,0": 0 }, ops = [], common = ""; hot = {}; i = n; j = m; hot[i + "," + j] = 1;
      while (i > 0 || j > 0) {
        if (mode.value === "ed") {
          if (i && j && T[i][j] === T[i - 1][j - 1] + (x[i - 1] !== y[j - 1] ? 1 : 0)) { if (x[i - 1] !== y[j - 1]) ops.unshift("substitute " + x[i - 1] + "→" + y[j - 1]); i--; j--; }
          else if (i && T[i][j] === T[i - 1][j] + 1) { ops.unshift("delete " + x[i - 1]); i--; } else { ops.unshift("insert " + y[j - 1]); j--; }
        } else { if (!i || !j) break; if (x[i - 1] === y[j - 1]) { common = x[i - 1] + common; i--; j--; } else if (T[i - 1][j] >= T[i][j - 1]) i--; else j--; }
        hot[i + "," + j] = 1;
      }
      return { x: x, y: y, T: T, hot: hot, ops: ops, common: common, cells: (n + 1) * (m + 1) };
    }
    var R; function draw() {
      var full = +sl.value >= R.cells, m = R.y.length + 1;
      tbl.innerHTML = grid(R.T, ["·"].concat(R.x.split("")), ["·"].concat(R.y.split("")), full ? R.hot : null, function (i, j) { return i * m + j < +sl.value; }, "x \\ y");
      lab.textContent = " cells filled: " + Math.min(+sl.value, R.cells) + " / " + R.cells + (full ? "  (traceback highlighted in orange)" : "");
      var n = R.x.length, mm = R.y.length;
      stat(info, mode.value === "ed" ? [["edit distance", R.T[n][mm]], ["a cheapest edit script", full ? (R.ops.join(", ") || "none") : "fill the whole table first"], ["table cells", R.cells]]
        : [["LCS length", R.T[n][mm]], ["one LCS", full ? (R.common || "(empty)") : "fill the whole table first"], ["table cells", R.cells]]);
    }
    function recompute() { R = compute(); sl.max = R.cells; sl.value = R.cells; draw(); }
    sl.oninput = draw; a.oninput = b.oninput = recompute; mode.onchange = recompute;
    btn(ctl, "restart fill", function () { sl.value = 0; draw(); });
    btn(ctl, "CLRS strings", function () { a.value = "ABCBDAB"; b.value = "BDCABA"; mode.value = "lcs"; recompute(); });
    recompute();
  };

  /* ---------- knapsack table ---------- */
  W["algo-dp-knap"] = function (box) {
    var ctl = el("div", "ml-live-controls"), tbl = el("div"), info = el("div", "ml-live-info"); box.append(ctl, tbl, info);
    var items = [[6, 1], [10, 2], [12, 3]], cap = 5, kind = sel(ctl, "variant ", [["0/1 (each item once)", "01"], ["unbounded (unlimited copies)", "un"]]);
    function draw() {
      var n = items.length, K = [], i, c; for (i = 0; i <= n; i++) K.push(new Array(cap + 1).fill(0)); var un = kind.value === "un";
      for (i = 1; i <= n; i++) for (c = 0; c <= cap; c++) { K[i][c] = K[i - 1][c]; var v = items[i - 1][0], w = items[i - 1][1]; if (w <= c) K[i][c] = Math.max(K[i][c], (un ? K[i][c - w] : K[i - 1][c - w]) + v); }
      var hot = {}, take = [], r = n, cc = cap; hot[r + "," + cc] = 1;
      while (r > 0 && cc >= 0) { if (K[r][cc] !== K[r - 1][cc]) { take.push(r); cc -= items[r - 1][1]; if (!un) r--; } else r--; hot[r + "," + cc] = 1; if (cc < 0) break; }
      var rows = ["no items"].concat(items.map(function (x, k) { return "item " + (k + 1) + " (v=" + x[0] + ", w=" + x[1] + ")"; })), cols = []; for (c = 0; c <= cap; c++) cols.push(c);
      tbl.innerHTML = grid(K, rows, cols, hot, null, "capacity →");
      stat(info, [["best value", K[n][cap]], ["items taken", take.length ? take.sort().map(function (t) { return "item " + t; }).join(", ") : "none"], ["table size", (n + 1) + " × " + (cap + 1) + " = " + (n + 1) * (cap + 1) + " cells"], ["time", "O(n·W) = " + n + " × " + cap]]);
    }
    btn(ctl, "textbook instance", function () { items = [[6, 1], [10, 2], [12, 3]]; cap = 5; draw(); });
    btn(ctl, "random instance", function () { items = []; for (var i = 0; i < 4; i++) items.push([rnd(3, 20), rnd(1, 6)]); cap = rnd(8, 14); draw(); });
    btn(ctl, "greedy-trap instance", function () { items = [[3, 1], [10, 5]]; cap = 5; draw(); });
    kind.onchange = draw; draw();
  };

  /* ---------- matrix-chain multiplication ---------- */
  W["algo-dp-chain"] = function (box) {
    var ctl = el("div", "ml-live-controls"), tbl = el("div"), info = el("div", "ml-live-info"); box.append(ctl, tbl, info);
    var inp = txt(ctl, "dimensions p₀, p₁, … ", "10,30,5,60", "190px");
    function draw() {
      var p = inp.value.split(",").map(Number).filter(function (x) { return x > 0; }); if (p.length < 3 || p.length > 9) { info.textContent = "enter 3 to 9 positive numbers (2 to 8 matrices)"; tbl.innerHTML = ""; return; }
      var n = p.length - 1, m = [], s = [], i, j, k, L; for (i = 0; i <= n; i++) { m.push(new Array(n + 1).fill(0)); s.push(new Array(n + 1).fill(0)); }
      for (L = 2; L <= n; L++) for (i = 1; i <= n - L + 1; i++) { j = i + L - 1; m[i][j] = Infinity; for (k = i; k < j; k++) { var q = m[i][k] + m[k + 1][j] + p[i - 1] * p[k] * p[j]; if (q < m[i][j]) { m[i][j] = q; s[i][j] = k; } } }
      function par(a, b) { return a === b ? "A" + a : "(" + par(a, s[a][b]) + par(s[a][b] + 1, b) + ")"; }
      var ltr = 0; for (i = 2; i <= n; i++) ltr += p[0] * p[i - 1] * p[i];
      var rows = [], lab = []; for (i = 1; i <= n; i++) { rows.push(m[i].slice(1).map(function (v, jj) { return jj + 1 >= i ? v : ""; })); lab.push("A" + i + " (" + p[i - 1] + "×" + p[i] + ")"); }
      var cols = []; for (j = 1; j <= n; j++) cols.push("A" + j);
      var cat = 1; for (i = 0; i < n - 1; i++) cat = cat * (2 * (n - 1) - i) / (i + 2); 
      tbl.innerHTML = grid(rows, lab, cols, (function () { var h = {}; h["0," + (n - 1)] = 1; return h; })(), null, "m[i][j] →");
      stat(info, [["optimal cost", m[1][n]], ["best order", par(1, n)], ["left-to-right cost", ltr], ["orderings (Catalan)", Math.round(cat)], ["table", "O(n³) time = " + n + "³ steps"]]);
    }
    inp.oninput = draw;
    btn(ctl, "textbook (10,30,5,60)", function () { inp.value = "10,30,5,60"; draw(); });
    btn(ctl, "CLRS (6 matrices)", function () { inp.value = "30,35,15,5,10,20,25"; draw(); });
    draw();
  };

  /* ---------- Fibonacci: overlapping subproblems ---------- */
  W["algo-dp-fib"] = function (box) {
    var ctl = el("div", "ml-live-controls"), cv = el("canvas", "ml-live-canvas"), info = el("div", "ml-live-info"); cv.width = 680; cv.height = 230; box.append(ctl, cv, info);
    var sl = el("input"); sl.type = "range"; sl.min = 2; sl.max = 40; sl.value = 6; var out = el("output"); out.textContent = 6; ctl.append(el("span", "", "n = "), out, sl);
    function F(n) { var a = 0, b = 1; for (var i = 0; i < n; i++) { var t = a + b; a = b; b = t; } return a; }
    function draw() {
      var n = +sl.value, g = cv.getContext("2d"); out.textContent = n; g.clearRect(0, 0, 680, 230);
      if (n <= 7) {
        var nodes = [], c = 0, md = 0; (function build(k, d) { var nd = { k: k, d: d }; md = Math.max(md, d); if (k >= 2) { nd.l = build(k - 1, d + 1); nd.r = build(k - 2, d + 1); } nd.x = nd.l ? (nd.l.x + nd.r.x) / 2 : c++; nodes.push(nd); return nd; })(n, 0);
        var sx = Math.min(40, 640 / Math.max(c, 1)), sy = Math.min(40, 190 / Math.max(md, 1)), ox = (680 - (c - 1) * sx) / 2;
        g.strokeStyle = "rgba(128,128,128,.6)"; nodes.forEach(function (nd) { [nd.l, nd.r].forEach(function (ch) { if (ch) { g.beginPath(); g.moveTo(ox + nd.x * sx, 20 + nd.d * sy); g.lineTo(ox + ch.x * sx, 20 + ch.d * sy); g.stroke(); } }); });
        nodes.forEach(function (nd) { g.beginPath(); g.arc(ox + nd.x * sx, 20 + nd.d * sy, 12, 0, 7); g.fillStyle = "hsl(" + (nd.k * 47) % 360 + ",60%,42%)"; g.fill(); g.fillStyle = "#fff"; g.font = "bold 10px sans-serif"; g.textAlign = "center"; g.fillText("F" + nd.k, ox + nd.x * sx, 24 + nd.d * sy); });
        g.fillStyle = getComputedStyle(document.body).color; g.font = "11px sans-serif"; g.textAlign = "left"; g.fillText("same colour = same subproblem solved again", 10, 222);
      } else { g.fillStyle = getComputedStyle(document.body).color; g.font = "13px sans-serif"; g.textAlign = "center"; g.fillText("the call tree is too large to draw for n > 7: move the slider down to see it", 340, 115); }
      var naive = 2 * F(n + 1) - 1;
      stat(info, [["F(n)", F(n)], ["plain recursion calls", naive.toLocaleString()], ["memoised calls", (2 * n - 1).toLocaleString()], ["table additions", n - 1], ["distinct subproblems", n + 1], ["wasted work", (naive / (2 * n - 1)).toFixed(1) + "×"]]);
    }
    sl.oninput = draw; draw();
  };

  A.init();
})();
