/* Graph playgrounds: algo-gpaths (BFS/DFS/Dijkstra), algo-gmst (Kruskal/Prim), algo-gflow (max flow, min cut), algo-gmatch (bipartite matching) */
(function () {
  "use strict";
  var A = window.AlgoLive; if (!A) return;
  var W = A.widgets, TEAL = "#0d9488", ORANGE = "#f97316", RED = "#dc2626", GREY = "#94a3b8", INK = function () { return getComputedStyle(document.body).color; };
  function el(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; }
  function btn(box, label, fn) { var b = el("button", "md-button ml-live-btn", label); b.onclick = fn; box.appendChild(b); return b; }
  function sel(box, label, opts) { var s = el("select"); opts.forEach(function (o) { s.add(new Option(o[0], o[1])); }); box.append(el("span", "", label), s); return s; }
  function stat(info, pairs) { info.innerHTML = pairs.map(function (p) { return "<span><b>" + p[0] + "</b>" + p[1] + "</span>"; }).join(""); }
  function panel(box, w, h) { var ctl = el("div", "ml-live-controls"), cv = el("canvas", "ml-live-canvas"), info = el("div", "ml-live-info"); cv.width = w; cv.height = h; box.append(ctl, cv, info); return { ctl: ctl, cv: cv, info: info, g: cv.getContext("2d") }; }
  function scrub(box, before) { var s = el("input"); s.type = "range"; s.min = 0; s.value = 0; s.style.width = "100%"; box.insertBefore(s, before); return s; }
  function node(g, x, y, label, fill, r) { g.beginPath(); g.arc(x, y, r || 17, 0, 7); g.fillStyle = fill; g.fill(); g.fillStyle = "#fff"; g.font = "bold 12px sans-serif"; g.textAlign = "center"; g.fillText(label, x, y + 4); }
  function line(g, a, b, col, wd, dash) { g.strokeStyle = col; g.lineWidth = wd; g.setLineDash(dash || []); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.setLineDash([]); }
  function arrow(g, a, b, col, wd, r) { var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, ex = b[0] - ux * (r || 18), ey = b[1] - uy * (r || 18); line(g, [a[0] + ux * (r || 18), a[1] + uy * (r || 18)], [ex, ey], col, wd);
    g.fillStyle = col; g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex - ux * 9 - uy * 4.5, ey - uy * 9 + ux * 4.5); g.lineTo(ex - ux * 9 + uy * 4.5, ey - uy * 9 - ux * 4.5); g.fill(); }
  function mid(a, b, t) { t = t === undefined ? 0.5 : t; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }

  var POS = { A: [70, 150], B: [210, 55], C: [400, 50], D: [210, 250], E: [390, 165], F: [480, 260], G: [610, 150] };
  var EDGES = [["A", "B", 7], ["A", "D", 5], ["B", "C", 8], ["B", "D", 9], ["B", "E", 7], ["C", "E", 5], ["D", "E", 15], ["D", "F", 6], ["E", "F", 8], ["E", "G", 9], ["F", "G", 11]];
  function adjacency() { var a = {}; Object.keys(POS).forEach(function (k) { a[k] = []; }); EDGES.forEach(function (e) { a[e[0]].push([e[1], e[2]]); a[e[1]].push([e[0], e[2]]); }); Object.keys(a).forEach(function (k) { a[k].sort(); }); return a; }
  function drawWeighted(g, edgeStyle, nodeStyle, extra) {
    EDGES.forEach(function (e) { var s = edgeStyle(e) || {}, a = POS[e[0]], b = POS[e[1]]; line(g, a, b, s.col || "rgba(128,128,128,.55)", s.w || 1.5, s.dash); var m = mid(a, b); g.fillStyle = INK(); g.font = "11px sans-serif"; g.textAlign = "center"; g.fillText(e[2], m[0] + 8, m[1] - 5); });
    Object.keys(POS).forEach(function (k) { var s = nodeStyle(k) || {}; node(g, POS[k][0], POS[k][1], k, s.fill || GREY); if (s.sub !== undefined) { g.fillStyle = INK(); g.font = "bold 11px sans-serif"; g.textAlign = "center"; g.fillText(s.sub, POS[k][0], POS[k][1] - 24); } });
  }

  /* ---------- BFS / DFS / Dijkstra ---------- */
  W["algo-gpaths"] = function (box) {
    var P = panel(box, 680, 300), g = P.g, ctl = P.ctl, F = [], sl = scrub(box, P.info), adj = adjacency();
    var alg = sel(ctl, "algorithm ", [["breadth-first search", "bfs"], ["depth-first search", "dfs"], ["Dijkstra (weights)", "dij"]]), src = sel(ctl, " source ", Object.keys(POS).map(function (k) { return [k, k]; }));
    function run() {
      var s = src.value, st = {}, dist = {}, tree = [], order = [], fr = [], text = "";
      Object.keys(POS).forEach(function (k) { st[k] = "u"; dist[k] = Infinity; });
      function snap(t) { F.push({ st: Object.assign({}, st), dist: Object.assign({}, dist), tree: tree.slice(), order: order.slice(), text: t }); }
      F = []; snap("start: nothing visited");
      if (alg.value === "bfs") { var q = [s]; st[s] = "f"; dist[s] = 0; snap("queue = [" + s + "]");
        while (q.length) { var u = q.shift(); st[u] = "d"; order.push(u); adj[u].forEach(function (e) { if (st[e[0]] === "u") { st[e[0]] = "f"; dist[e[0]] = dist[u] + 1; tree.push([u, e[0]]); q.push(e[0]); } }); snap("remove " + u + " from the queue; queue = [" + q.join(", ") + "]"); } }
      else if (alg.value === "dfs") { var stack = []; (function go(u) { st[u] = "f"; stack.push(u); dist[u] = stack.length - 1; snap("enter " + u + "; recursion stack = " + stack.join(" > ")); adj[u].forEach(function (e) { if (st[e[0]] === "u") { tree.push([u, e[0]]); go(e[0]); } }); st[u] = "d"; order.push(u); stack.pop(); snap("finish " + u); })(s); }
      else { dist[s] = 0; st[s] = "f"; var pq = [[0, s]], done = {}; snap("priority queue = [(0, " + s + ")]");
        while (pq.length) { pq.sort(function (a, b) { return a[0] - b[0] || (a[1] < b[1] ? -1 : 1); }); var it = pq.shift(), u2 = it[1]; if (done[u2]) continue; done[u2] = 1; st[u2] = "d"; order.push(u2);
          adj[u2].forEach(function (e) { var nd = it[0] + e[1]; if (nd < dist[e[0]]) { if (dist[e[0]] === Infinity) st[e[0]] = "f"; dist[e[0]] = nd; pq.push([nd, e[0]]); tree = tree.filter(function (t) { return t[1] !== e[0]; }); tree.push([u2, e[0]]); } });
          snap("settle " + u2 + " (distance " + it[0] + ")"); } }
      sl.max = F.length - 1; sl.value = 0; draw();
    }
    function draw() {
      var f = F[+sl.value]; g.clearRect(0, 0, 680, 300);
      drawWeighted(g, function (e) { var on = f.tree.some(function (t) { return (t[0] === e[0] && t[1] === e[1]) || (t[0] === e[1] && t[1] === e[0]); }); return on ? { col: TEAL, w: 4 } : null; },
        function (k) { return { fill: f.st[k] === "d" ? TEAL : f.st[k] === "f" ? ORANGE : GREY, sub: f.dist[k] === Infinity ? "" : (alg.value === "dij" ? "d=" : alg.value === "bfs" ? "lvl " : "depth ") + f.dist[k] }; });
      stat(P.info, [["step", sl.value + " / " + (F.length - 1)], ["what happened", f.text], [alg.value === "dfs" ? "finished in order" : "settled in order", f.order.join(" ") || "–"], ["legend", "grey: unseen, orange: waiting, teal: finished"]]);
    }
    sl.oninput = draw; alg.onchange = src.onchange = run; run();
  };

  /* ---------- Kruskal / Prim ---------- */
  W["algo-gmst"] = function (box) {
    var P = panel(box, 680, 300), g = P.g, ctl = P.ctl, F = [], sl = scrub(box, P.info);
    var alg = sel(ctl, "algorithm ", [["Kruskal (sort edges)", "k"], ["Prim (grow from A)", "p"]]);
    function key(a, b) { return a < b ? a + b : b + a; }
    function run() {
      F = []; var acc = {}, rej = {}, tot = 0, cur = null;
      function snap(t) { F.push({ acc: Object.assign({}, acc), rej: Object.assign({}, rej), tot: tot, cur: cur, text: t }); }
      snap("start");
      if (alg.value === "k") { var par = {}; Object.keys(POS).forEach(function (k) { par[k] = k; }); function f(x) { while (par[x] !== x) x = par[x]; return x; }
        EDGES.slice().sort(function (a, b) { return a[2] - b[2] || (a[0] + a[1] < b[0] + b[1] ? -1 : 1); }).forEach(function (e) { cur = key(e[0], e[1]); var x = f(e[0]), y = f(e[1]);
          if (x !== y) { par[x] = y; acc[cur] = 1; tot += e[2]; snap("add " + e[0] + e[1] + " (weight " + e[2] + ")"); } else { rej[cur] = 1; snap("skip " + e[0] + e[1] + " (weight " + e[2] + "): it would close a cycle"); } }); }
      else { var seen = { A: 1 }; for (var n = 1; n < 7; n++) { var best = null; EDGES.forEach(function (e) { if (!!seen[e[0]] !== !!seen[e[1]] && (!best || e[2] < best[2])) best = e; });
          cur = key(best[0], best[1]); acc[cur] = 1; tot += best[2]; seen[best[0]] = seen[best[1]] = 1; snap("cheapest edge leaving the tree: " + best[0] + best[1] + " (weight " + best[2] + ")"); } }
      cur = null; snap("done"); sl.max = F.length - 1; sl.value = 0; draw();
    }
    function draw() {
      var f = F[+sl.value]; g.clearRect(0, 0, 680, 300);
      drawWeighted(g, function (e) { var k = key(e[0], e[1]); return f.acc[k] ? { col: TEAL, w: 5 } : f.rej[k] ? { col: RED, w: 2, dash: [5, 4] } : f.cur === k ? { col: ORANGE, w: 4 } : null; }, function () { return { fill: "#475569" }; });
      stat(P.info, [["step", sl.value + " / " + (F.length - 1)], ["what happened", f.text], ["tree weight so far", f.tot], ["edges in tree", Object.keys(f.acc).length + " of 6"], ["legend", "teal: in the tree, red dashed: rejected"]]);
    }
    sl.oninput = draw; alg.onchange = run; run();
  };

  /* ---------- max flow and min cut ---------- */
  var NETS = {
    clrs: { pos: { s: [50, 150], a: [210, 60], c: [210, 240], b: [400, 60], d: [400, 240], t: [600, 150] }, cap: [["s", "a", 16], ["s", "c", 13], ["a", "b", 12], ["c", "a", 4], ["b", "c", 9], ["c", "d", 14], ["d", "b", 7], ["b", "t", 20], ["d", "t", 4]], prefer: null },
    bad: { pos: { s: [60, 150], a: [300, 50], b: [300, 250], t: [600, 150] }, cap: [["s", "a", 5], ["s", "b", 5], ["a", "b", 1], ["a", "t", 5], ["b", "t", 5]], prefer: [["s", "a", "b", "t"], ["s", "b", "a", "t"]] }
  };
  W["algo-gflow"] = function (box) {
    var P = panel(box, 680, 300), g = P.g, ctl = P.ctl, F = [], sl = scrub(box, P.info);
    var net = sel(ctl, "network ", [["textbook network (max flow 23)", "clrs"], ["bad case: one thin middle edge, C = 5", "bad"]]), rule = sel(ctl, " augmenting path rule ", [["shortest path (Edmonds-Karp)", "bfs"], ["adversarial (uses the thin edge)", "adv"]]);
    function run() {
      var N = NETS[net.value], R = {}, flow = 0; F = [];
      Object.keys(N.pos).forEach(function (k) { R[k] = {}; }); N.cap.forEach(function (e) { R[e[0]][e[1]] = (R[e[0]][e[1]] || 0) + e[2]; if (R[e[1]][e[0]] === undefined) R[e[1]][e[0]] = 0; });
      function snap(path, b, text, S) { F.push({ R: JSON.parse(JSON.stringify(R)), path: path, b: b, flow: flow, text: text, S: S }); }
      snap(null, 0, "no flow yet");
      for (;;) { var par = null; if (rule.value === "adv" && N.prefer) N.prefer.some(function (p) { if (p.slice(0, -1).every(function (u, i) { return R[u][p[i + 1]] > 0; })) { par = { s: null }; p.forEach(function (u, i) { if (i) par[u] = p[i - 1]; }); return true; } });
        if (!par) { par = { s: null }; var q = ["s"]; while (q.length && !par.t) { var u = q.shift(); Object.keys(R[u]).forEach(function (v) { if (R[u][v] > 0 && !(v in par)) { par[v] = u; q.push(v); } }); } if (!par.t) break; }
        var path = ["t"]; while (par[path[0]] !== null) path.unshift(par[path[0]]); var b = Infinity; for (var i = 0; i < path.length - 1; i++) b = Math.min(b, R[path[i]][path[i + 1]]);
        for (i = 0; i < path.length - 1; i++) { R[path[i]][path[i + 1]] -= b; R[path[i + 1]][path[i]] += b; } flow += b; snap(path, b, "augment along " + path.join(" → ") + " by " + b); }
      var S = { s: 1 }, q2 = ["s"]; while (q2.length) { var u2 = q2.shift(); Object.keys(R[u2]).forEach(function (v) { if (R[u2][v] > 0 && !S[v]) { S[v] = 1; q2.push(v); } }); }
      snap(null, 0, "no augmenting path remains: the nodes still reachable from s (teal) define a minimum cut", S); sl.max = F.length - 1; sl.value = 0; draw();
    }
    function draw() {
      var N = NETS[net.value], f = F[+sl.value]; g.clearRect(0, 0, 680, 300);
      N.cap.forEach(function (e) { var a = N.pos[e[0]], b = N.pos[e[1]], fl = e[2] - f.R[e[0]][e[1]]; if (f.R[e[1]] && N.cap.some(function (x) { return x[0] === e[1] && x[1] === e[0]; })) fl = Math.max(fl, 0);
        var onp = f.path && f.path.some(function (u, i) { return u === e[0] && f.path[i + 1] === e[1]; }), cut = f.S && f.S[e[0]] && !f.S[e[1]];
        arrow(g, a, b, cut ? RED : onp ? ORANGE : fl > 0 ? TEAL : "rgba(128,128,128,.7)", cut || onp ? 4 : fl > 0 ? 3 : 1.5); var m = mid(a, b, 0.5); g.fillStyle = INK(); g.font = "bold 11px sans-serif"; g.textAlign = "center"; g.fillText(Math.max(fl, 0) + "/" + e[2], m[0] + 9, m[1] - 6); });
      Object.keys(N.pos).forEach(function (k) { node(g, N.pos[k][0], N.pos[k][1], k, f.S ? (f.S[k] ? TEAL : "#475569") : "#475569"); });
      stat(P.info, [["step", sl.value + " / " + (F.length - 1)], ["flow value", f.flow], ["what happened", f.text], ["augmentations so far", f.path || sl.value > 0 ? Math.min(+sl.value, F.length - 2) : 0], ["label", "flow/capacity; orange = current path; red = edges of the minimum cut"]]);
    }
    sl.oninput = draw; net.onchange = rule.onchange = run; run();
  };

  /* ---------- bipartite matching by augmenting paths ---------- */
  var BP = { work: { L: ["w1", "w2", "w3", "w4"], R: ["t1", "t2", "t3"], E: { w1: ["t1", "t2"], w2: ["t1"], w3: ["t2", "t3"], w4: ["t3"] } }, perfect: { L: ["w1", "w2", "w3", "w4"], R: ["t1", "t2", "t3", "t4"], E: { w1: ["t1", "t2"], w2: ["t1"], w3: ["t2", "t3"], w4: ["t3", "t4"] } } };
  W["algo-gmatch"] = function (box) {
    var P = panel(box, 680, 290), g = P.g, ctl = P.ctl, F = [], sl = scrub(box, P.info), G = BP.work;
    function run() {
      var match = {}, rmatch = {}; F = [];
      function snap(u, path, t) { F.push({ m: Object.assign({}, match), u: u, path: path, text: t }); }
      snap(null, null, "empty matching");
      G.L.forEach(function (u0) {
        var path = null;
        var seen = {}, found = (function go(u, p) { for (var i = 0; i < G.E[u].length; i++) { var v = G.E[u][i]; if (seen[v]) continue; seen[v] = 1; if (!(v in rmatch)) { path = p.concat([[u, v]]); return true; } if (go(rmatch[v], p.concat([[u, v], [rmatch[v], v, "m"]]))) return true; } return false; })(u0, []);
        if (found) { var steps = path.filter(function (e) { return e[2] !== "m"; }); steps.forEach(function (e) { match[e[0]] = e[1]; rmatch[e[1]] = e[0]; }); snap(u0, path, (steps.length > 1 ? "augmenting path found for " + u0 + " (length " + (2 * steps.length - 1) + "): re-matched along it" : u0 + " takes the free task " + steps[0][1])); }
        else snap(u0, null, "no augmenting path from " + u0 + ": it stays unmatched");
      });
      sl.max = F.length - 1; sl.value = 0; draw();
    }
    function draw() {
      var f = F[+sl.value]; g.clearRect(0, 0, 680, 290); var Lp = {}, Rp = {};
      G.L.forEach(function (u, i) { Lp[u] = [150, 30 + i * 70]; }); G.R.forEach(function (v, i) { Rp[v] = [530, 30 + i * (G.L.length - 1) * 70 / Math.max(G.R.length - 1, 1)]; });
      G.L.forEach(function (u) { G.E[u].forEach(function (v) { var inM = f.m[u] === v, onP = f.path && f.path.some(function (e) { return (e[0] === u && e[1] === v); }); line(g, Lp[u], Rp[v], inM ? TEAL : onP ? ORANGE : "rgba(128,128,128,.5)", inM ? 5 : onP ? 3 : 1.5, onP && !inM ? [5, 4] : null); }); });
      G.L.forEach(function (u) { node(g, Lp[u][0], Lp[u][1], u, f.m[u] ? TEAL : (f.u === u ? ORANGE : "#475569"), 18); }); var used = {}; Object.keys(f.m).forEach(function (u) { used[f.m[u]] = 1; });
      G.R.forEach(function (v) { node(g, Rp[v][0], Rp[v][1], v, used[v] ? TEAL : "#475569", 18); });
      var size = Object.keys(f.m).length, perfect = size === G.L.length;
      stat(P.info, [["step", sl.value + " / " + (F.length - 1)], ["what happened", f.text], ["matching size", size], ["left side", G.L.length], ["perfect?", +sl.value === F.length - 1 ? (perfect ? "yes" : "no: Hall's condition fails for some set of workers") : "…"]]);
    }
    sl.oninput = draw; btn(ctl, "workers/tasks: no perfect matching", function () { G = BP.work; run(); }); btn(ctl, "workers/tasks: perfect matching exists", function () { G = BP.perfect; run(); });
    btn(ctl, "random 5×5 graph", function () { var L = ["w1", "w2", "w3", "w4", "w5"], R = ["t1", "t2", "t3", "t4", "t5"], E = {}; L.forEach(function (u) { E[u] = R.filter(function () { return Math.random() < 0.4; }); if (!E[u].length) E[u] = [R[Math.floor(Math.random() * 5)]]; }); G = { L: L, R: R, E: E }; run(); });
    run();
  };

  A.init();
})();
