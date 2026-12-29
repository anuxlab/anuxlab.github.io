/* Live playgrounds for the Database Management Systems track. Vanilla JS, no libraries.
   Usage in a page: <div class="ml-live" data-widget="ra"></div>  (reuses the ml-live look and the MLLive registry) */
(function () {
  "use strict";
  if (!window.MLLive) return;
  var W = window.MLLive.widgets;
  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }
  function cell(v) { return v === null ? '<i style="opacity:.55">NULL</i>' : esc(v); }
  function table(title, cols, rows, note) {
    var h = '<div style="margin:.3rem 1rem .3rem 0;min-width:8rem"><b style="font-size:.72rem">' + esc(title) + "</b>" + (note ? ' <span style="font-size:.65rem;opacity:.7">' + esc(note) + "</span>" : "") +
      '<table style="font-size:.7rem;margin:.2rem 0;display:table"><thead><tr>' + cols.map(function (c) { return "<th>" + esc(c) + "</th>"; }).join("") + "</tr></thead><tbody>";
    rows.forEach(function (r) { h += "<tr>" + r.map(function (v) { return "<td>" + cell(v) + "</td>"; }).join("") + "</tr>"; });
    return h + "</tbody></table></div>";
  }
  var STUDENT = [[1, "Asha", "CS"], [2, "Bilal", "EE"], [3, "Chen", "CS"], [4, "Dia", "ME"], [5, "Eli", "CS"], [6, "Farah", "EE"]];
  var ENROLL = [[1, "C1", "A"], [1, "C2", "B"], [2, "C3", "A"], [3, "C1", "B"], [3, "C2", "A"], [5, "C1", "A"], [5, "C3", null]];

  /* ---- Relational algebra playground: selection, join flavours, row counts ---- */
  W.ra = function (root) {
    root.classList.add("ml-live-ready"); root.innerHTML = "";
    var bar = document.createElement("div"); bar.className = "ml-live-controls"; root.appendChild(bar);
    var out = document.createElement("div"); root.appendChild(out);
    var info = document.createElement("div"); info.className = "ml-live-info"; root.appendChild(info);
    function sel(label, opts, val) {
      var l = document.createElement("label"); l.className = "ml-live-ctl"; var s = document.createElement("span"); s.textContent = label; l.appendChild(s);
      var x = document.createElement("select"); opts.forEach(function (o) { var e = document.createElement("option"); e.value = o; e.textContent = o; x.appendChild(e); }); x.value = val;
      x.addEventListener("change", draw); l.appendChild(x); bar.appendChild(l); return x;
    }
    var op = sel("Operator", ["cross product", "inner join", "left outer join", "semi-join", "anti-join"], "inner join");
    var gf = sel("Selection on Enroll.grade (applied first)", ["any", "A", "B", "NULL"], "any");
    var df = sel("Selection on Student.dept (applied first)", ["any", "CS", "EE", "ME"], "any");
    function draw() {
      var S = STUDENT.filter(function (r) { return df.value === "any" || r[2] === df.value; });
      var E = ENROLL.filter(function (r) { return gf.value === "any" || (gf.value === "NULL" ? r[2] === null : r[2] === gf.value); });
      var cols, rows = [], o = op.value, ruleTxt;
      var m = function (s, e) { return s[0] === e[0]; };
      if (o === "cross product") { cols = ["sid", "name", "dept", "Enroll.sid", "cid", "grade"]; S.forEach(function (s) { E.forEach(function (e) { rows.push(s.concat(e)); }); }); ruleTxt = "|S x E| = |S| * |E| = " + S.length + " * " + E.length; }
      else if (o === "inner join") { cols = ["sid", "name", "dept", "cid", "grade"]; S.forEach(function (s) { E.forEach(function (e) { if (m(s, e)) rows.push(s.concat([e[1], e[2]])); }); }); ruleTxt = "sid is a key of Student, so |S join E| <= |E| = " + E.length; }
      else if (o === "left outer join") { cols = ["sid", "name", "dept", "cid", "grade"]; S.forEach(function (s) { var hit = false; E.forEach(function (e) { if (m(s, e)) { hit = true; rows.push(s.concat([e[1], e[2]])); } }); if (!hit) rows.push(s.concat([null, null])); }); ruleTxt = "every Student row survives, so the result has at least |S| = " + S.length + " rows"; }
      else if (o === "semi-join") { cols = ["sid", "name", "dept"]; S.forEach(function (s) { if (E.some(function (e) { return m(s, e); })) rows.push(s); }); ruleTxt = "keeps each matching Student once, so the result has at most |S| = " + S.length + " rows"; }
      else { cols = ["sid", "name", "dept"]; S.forEach(function (s) { if (!E.some(function (e) { return m(s, e); })) rows.push(s); }); ruleTxt = "semi-join and anti-join partition Student: " + S.length + " = matched + unmatched"; }
      out.innerHTML = '<div style="display:flex;flex-wrap:wrap">' + table("Student", ["sid", "name", "dept"], S, S.length + " rows") + table("Enroll", ["sid", "cid", "grade"], E, E.length + " rows") + table("Result: " + o, cols, rows, rows.length + " rows") + "</div>";
      info.innerHTML = "<span><b>result rows</b>" + rows.length + "</span><span><b>rule</b>" + esc(ruleTxt) + "</span>";
    }
    draw();
  };

  /* ---------- shared small helpers ---------- */
  function slider(bar, label, min, max, step, val, fm, cb) {
    var l = document.createElement("label"); l.className = "ml-live-ctl"; var n = document.createElement("span"); n.textContent = label; l.appendChild(n);
    var i = document.createElement("input"); i.type = "range"; i.min = min; i.max = max; i.step = step; i.value = val;
    var o = document.createElement("output"); var show = function () { o.textContent = fm(+i.value); };
    i.addEventListener("input", function () { show(); cb(); }); show(); l.appendChild(i); l.appendChild(o); bar.appendChild(l); return i;
  }
  function select(bar, label, opts, val, cb) {
    var l = document.createElement("label"); l.className = "ml-live-ctl"; var s = document.createElement("span"); s.textContent = label; l.appendChild(s);
    var x = document.createElement("select"); opts.forEach(function (o) { var e = document.createElement("option"); e.value = o; e.textContent = o; x.appendChild(e); }); x.value = val;
    x.addEventListener("change", cb); l.appendChild(x); bar.appendChild(l); return x;
  }
  function shell(root) {
    root.classList.add("ml-live-ready"); root.innerHTML = "";
    var bar = document.createElement("div"); bar.className = "ml-live-controls"; root.appendChild(bar);
    var out = document.createElement("div"); root.appendChild(out);
    var info = document.createElement("div"); info.className = "ml-live-info"; root.appendChild(info);
    return { bar: bar, out: out, info: info };
  }
  function bars(rows, max) {
    return rows.map(function (r) {
      var w = Math.max(0.4, 100 * r[1] / max);
      return '<div style="display:flex;align-items:center;margin:.2rem 0;font-size:.7rem"><span style="width:15rem;flex:none">' + esc(r[0]) + '</span><div style="flex:1;background:rgba(128,128,128,.15);border-radius:.2rem"><div style="width:' + w + '%;background:' + r[2] + ';height:1rem;border-radius:.2rem"></div></div><b style="width:5.5rem;text-align:right;flex:none">' + commas(r[1]) + "</b></div>";
    }).join("");
  }
  function commas(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function logmap(v) { return Math.round(Math.pow(10, v)); }

  /* ---- Push-down explorer: join-then-filter versus filter-then-join (Chapter 2) ---- */
  W.pushdown = function (root) {
    var u = shell(root), st = {};
    st.e = slider(u.bar, "Employees |Emp| (log scale)", 2, 6, 0.1, 3.7, function (v) { return commas(logmap(v)); }, draw);
    st.d = slider(u.bar, "Departments |Dept| (log scale)", 1, 4, 0.1, 1.7, function (v) { return commas(logmap(v)); }, draw);
    st.s = slider(u.bar, "Fraction of departments kept by the filter", 1, 100, 1, 10, function (v) { return v + "%"; }, draw);
    function draw() {
      var E = logmap(+st.e.value), D = Math.min(logmap(+st.d.value), E), s = +st.s.value / 100;
      var kept = Math.max(1, Math.round(D * s)), final = E * kept / D;
      var a1 = E, a2 = final, b1 = kept, b2 = final, ta = a1 + a2, tb = b1 + b2, mx = Math.max(a1, 1);
      u.out.innerHTML = '<p style="margin:.4rem 0 .2rem;font-size:.72rem"><b>Plan A</b>: join Emp with Dept, then filter on Dept</p>' + bars([["join result", a1, "#dd6b20"], ["after filter (answer)", a2, "#dd6b20"]], mx) +
        '<p style="margin:.6rem 0 .2rem;font-size:.72rem"><b>Plan B</b>: filter Dept first, then join</p>' + bars([["filtered Dept", b1, "#2b6cb0"], ["join result (answer)", b2, "#2b6cb0"]], mx);
      u.info.innerHTML = "<span><b>intermediate rows, plan A</b>" + commas(ta) + "</span><span><b>plan B</b>" + commas(tb) + "</span><span><b>plan B does</b>" + (100 * (1 - tb / ta)).toFixed(1) + "% less</span><span><b>same answer</b>" + commas(final) + " rows</span>";
    }
    draw();
  };

  /* ---- Fixed-point explorer: transitive closure round by round (Chapter 2) ---- */
  var GR = {
    "chapter example": { n: 6, e: [[1, 2], [2, 3], [3, 4], [5, 3], [4, 6]] },
    "chain of 7": { n: 7, e: [[1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7]] },
    "cycle of 5": { n: 5, e: [[1, 2], [2, 3], [3, 4], [4, 5], [5, 1]] },
    "binary tree": { n: 7, e: [[1, 2], [1, 3], [2, 4], [2, 5], [3, 6], [3, 7]] }
  };
  function closureRounds(g) {
    var key = function (a, b) { return a + "," + b; }, T = {}, rounds = [], delta = [], i;
    g.e.forEach(function (p) { T[key(p[0], p[1])] = 1; delta.push(p); });
    rounds.push({ all: delta.slice(), fresh: delta.slice(), nT: delta.length, naive: 0, semi: 0 });
    var nv = 0, sn = 0;
    for (var guard = 0; guard < 40; guard++) {
      var tAll = Object.keys(T).map(function (k) { return k.split(",").map(Number); }), fresh = [];
      nv += tAll.length * g.e.length; sn += delta.length * g.e.length;
      tAll.forEach(function (t) { g.e.forEach(function (e) { if (t[1] === e[0] && !T[key(t[0], e[1])]) { T[key(t[0], e[1])] = 1; fresh.push([t[0], e[1]]); } }); });
      // naive and semi-naive find the same new pairs; only the work differs
      if (!fresh.length) { rounds.push({ fresh: [], nT: tAll.length, naive: nv, semi: sn, done: true }); break; }
      delta = fresh; rounds.push({ fresh: fresh, nT: tAll.length + fresh.length, naive: nv, semi: sn });
    }
    return rounds;
  }
  W.fixpoint = function (root) {
    var u = shell(root), st = {}, cv = document.createElement("canvas"); cv.className = "ml-live-canvas"; cv.width = 640; cv.height = 320; cv.style.width = "100%"; cv.style.maxWidth = "640px";
    st.g = select(u.bar, "Graph", Object.keys(GR), "chapter example", function () { st.r.value = 0; draw(); });
    st.r = slider(u.bar, "Round k", 0, 8, 1, 0, function (v) { return v; }, draw);
    u.out.appendChild(cv);
    function draw() {
      var g = GR[st.g.value], R = closureRounds(g), k = Math.min(+st.r.value, R.length - 1), c = cv.getContext("2d"), pts = [], i, j;
      st.r.max = R.length - 1; if (+st.r.value > R.length - 1) st.r.value = R.length - 1; k = +st.r.value; st.r.nextSibling.textContent = k;
      var fg = getComputedStyle(root).color || "#333"; c.clearRect(0, 0, 640, 320);
      for (i = 0; i < g.n; i++) { var a = 2 * Math.PI * i / g.n - Math.PI / 2; pts.push([320 + 120 * Math.cos(a), 160 + 125 * Math.sin(a)]); }
      var seen = {}; for (j = 0; j <= k; j++) R[j].fresh.forEach(function (p) { seen[p[0] + "," + p[1]] = j; });
      function arrow(p, q, col, w, bend) {
        var a = pts[p - 1], b = pts[q - 1], mx = (a[0] + b[0]) / 2 + bend * (b[1] - a[1]), my = (a[1] + b[1]) / 2 - bend * (b[0] - a[0]);
        c.strokeStyle = col; c.fillStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(mx, my, b[0], b[1]); c.stroke();
        var ang = Math.atan2(b[1] - my, b[0] - mx), tx = b[0] - 15 * Math.cos(ang), ty = b[1] - 15 * Math.sin(ang);
        c.beginPath(); c.moveTo(tx + 5 * Math.cos(ang), ty + 5 * Math.sin(ang)); c.lineTo(tx - 4 * Math.sin(ang), ty + 4 * Math.cos(ang)); c.lineTo(tx + 4 * Math.sin(ang), ty - 4 * Math.cos(ang)); c.fill();
      }
      Object.keys(seen).forEach(function (key) { var p = key.split(",").map(Number), r = seen[key];
        if (r === 0) return; arrow(p[0], p[1], r === k ? "#dd6b20" : "rgba(120,130,150,.45)", r === k ? 2 : 1, 0.28); });
      g.e.forEach(function (p) { arrow(p[0], p[1], "#2b6cb0", 2.4, 0); });
      pts.forEach(function (p, idx) { c.fillStyle = "#fff"; c.strokeStyle = "#2b6cb0"; c.lineWidth = 2; c.beginPath(); c.arc(p[0], p[1], 14, 0, 6.3); c.fill(); c.stroke(); c.fillStyle = "#1a202c"; c.font = "bold 12px sans-serif"; c.textAlign = "center"; c.fillText(idx + 1, p[0], p[1] + 4); });
      c.fillStyle = fg; c.font = "11px sans-serif"; c.textAlign = "left"; c.fillText("blue = edges, orange = pairs found in this round, grey = found earlier", 8, 14);
      var last = R[R.length - 1], fresh = R[k].fresh.map(function (p) { return "(" + p[0] + "," + p[1] + ")"; }).join(" ");
      u.info.innerHTML = "<span><b>round " + k + "</b>|T| = " + R[k].nT + "</span><span><b>new pairs</b>" + (k === 0 ? "the edges themselves" : (fresh || "none: fixed point")) + "</span><span><b>rounds until nothing new</b>" + (R.length - 1) + "</span><span><b>comparisons, naive vs semi-naive</b>" + commas(last.naive) + " vs " + commas(last.semi) + "</span>";
    }
    draw();
  };

  /* ---- Window-function explorer (Chapter 3) ---- */
  var SALES = [[1, "North", 1, 100], [2, "North", 2, 150], [3, "North", 3, 150], [4, "North", 4, 200], [5, "South", 1, 120], [6, "South", 2, 90], [7, "South", 3, 300], [8, "South", 4, 90]];
  function winCalc(o) {
    var rows = SALES.map(function (r) { return { id: r[0], region: r[1], day: r[2], amount: r[3] }; });
    var parts = {}; rows.forEach(function (r) { var k = o.part === "region" ? r.region : "all"; (parts[k] = parts[k] || []).push(r); });
    var key = function (r) { return o.order === "day" ? r.day : r.amount; }, dir = o.order === "amount DESC" ? -1 : 1, out = [];
    Object.keys(parts).sort().forEach(function (k) {
      var P = parts[k].slice().sort(function (a, b) { return dir * (key(a) - key(b)) || a.id - b.id; }), n = P.length;
      P.forEach(function (r, i) {
        var lo = 0, hi = n - 1, f = o.frame, last = i; while (last + 1 < n && key(P[last + 1]) === key(r)) last++;
        var first = i; while (first - 1 >= 0 && key(P[first - 1]) === key(r)) first--;
        if (f === "ROWS unbounded preceding to current") { lo = 0; hi = i; }
        else if (f === "ROWS 1 preceding to 1 following") { lo = Math.max(0, i - 1); hi = Math.min(n - 1, i + 1); }
        else if (f === "RANGE unbounded preceding to current (default)") { lo = 0; hi = last; }
        var vals = P.slice(lo, hi + 1).map(function (x) { return x.amount; }), v;
        var sum = vals.reduce(function (a, b) { return a + b; }, 0);
        if (o.fn === "SUM") v = sum; else if (o.fn === "AVG") v = Math.round(100 * sum / vals.length) / 100; else if (o.fn === "COUNT") v = vals.length;
        else if (o.fn === "ROW_NUMBER") v = i + 1; else if (o.fn === "RANK") v = first + 1;
        else if (o.fn === "DENSE_RANK") { var d = 1; for (var j = 1; j <= i; j++) if (key(P[j]) !== key(P[j - 1])) d++; v = d; }
        else if (o.fn === "LAG") v = i === 0 ? null : P[i - 1].amount;
        else { var s1 = Math.floor(n / 2) + (n % 2 ? 1 : 0); v = i < s1 ? 1 : 2; }
        out.push({ id: r.id, region: r.region, day: r.day, amount: r.amount, v: v, lo: lo, hi: hi, part: k, idx: i, frameIds: P.slice(lo, hi + 1).map(function (x) { return x.id; }) });
      });
    });
    return out;
  }
  W.windows = function (root) {
    var u = shell(root), st = {};
    st.fn = select(u.bar, "Function over amount", ["SUM", "AVG", "COUNT", "ROW_NUMBER", "RANK", "DENSE_RANK", "LAG", "NTILE(2)"], "SUM", draw);
    st.part = select(u.bar, "PARTITION BY", ["region", "none"], "region", draw);
    st.order = select(u.bar, "ORDER BY", ["day", "amount", "amount DESC"], "day", draw);
    st.frame = select(u.bar, "Frame (SUM, AVG, COUNT only)", ["ROWS unbounded preceding to current", "ROWS 1 preceding to 1 following", "RANGE unbounded preceding to current (default)", "whole partition"], "ROWS unbounded preceding to current", draw);
    st.row = slider(u.bar, "Inspect output row", 1, 8, 1, 4, function (v) { return v; }, draw);
    function draw() {
      var fn = st.fn.value === "NTILE(2)" ? "NTILE" : st.fn.value, res = winCalc({ fn: fn, part: st.part.value === "none" ? "none" : "region", order: st.order.value, frame: st.frame.value });
      var pick = res[+st.row.value - 1], uses = ["SUM", "AVG", "COUNT"].indexOf(fn) >= 0;
      var h = '<table style="font-size:.7rem;display:table"><thead><tr><th>id</th><th>region</th><th>day</th><th>amount</th><th>' + esc(st.fn.value) + "</th></tr></thead><tbody>";
      res.forEach(function (r) {
        var inFrame = uses && pick.part === r.part && pick.frameIds.indexOf(r.id) >= 0, isPick = r === pick;
        h += '<tr style="' + (isPick ? "outline:2px solid #dd6b20;" : "") + (inFrame ? "background:rgba(43,108,176,.18)" : "") + '"><td>' + r.id + "</td><td>" + r.region + "</td><td>" + r.day + "</td><td>" + r.amount + "</td><td><b>" + (r.v === null ? "<i>NULL</i>" : r.v) + "</b></td></tr>";
      });
      u.out.innerHTML = h + "</tbody></table>";
      u.info.innerHTML = "<span><b>inspecting</b>row id " + pick.id + " (orange outline)</span><span><b>frame</b>" + (uses ? "blue rows: " + pick.frameIds.join(", ") + " = " + pick.frameIds.length + " rows" : "ranking and offset functions ignore the frame") + "</span><span><b>note</b>ties are ordered by id here; in SQL their order is arbitrary</span>";
    }
    draw();
  };
  window.DBMSLive = { winCalc: winCalc };

  /* ---- Clause-flow stepper: row counts after each logical stage (Chapter 3) ---- */
  var FLOW = [["North", 100], ["North", 150], ["North", 150], ["North", 200], ["South", 120], ["South", 90], ["South", 300], ["South", 90], ["East", 60], ["East", 80], ["East", 500], ["East", 40], ["West", 250], ["West", 30], ["West", 70], ["West", 110]];
  function flowCalc(w, h, lim) {
    var rows = FLOW.filter(function (r) { return r[1] >= w; }), g = {};
    rows.forEach(function (r) { var x = g[r[0]] = g[r[0]] || { n: 0, total: 0 }; x.n++; x.total += r[1]; });
    var groups = Object.keys(g).map(function (k) { return { region: k, n: g[k].n, total: g[k].total }; }), kept = groups.filter(function (x) { return x.total > h; });
    kept.sort(function (a, b) { return b.total - a.total || (a.region < b.region ? -1 : 1); });
    return { from: FLOW.length, where: rows.length, group: groups.length, having: kept.length, limit: Math.min(lim, kept.length), result: kept.slice(0, lim) };
  }
  window.DBMSLive.flowCalc = flowCalc;
  W.clauseflow = function (root) {
    var u = shell(root), st = {};
    st.w = slider(u.bar, "WHERE amount >=", 0, 300, 10, 100, function (v) { return v; }, draw);
    st.h = slider(u.bar, "HAVING SUM(amount) >", 0, 800, 10, 450, function (v) { return v; }, draw);
    st.l = slider(u.bar, "LIMIT", 1, 4, 1, 2, function (v) { return v; }, draw);
    function draw() {
      var r = flowCalc(+st.w.value, +st.h.value, +st.l.value);
      var q = "SELECT region, COUNT(*) AS n, SUM(amount) AS total<br>FROM sales WHERE amount &gt;= " + st.w.value + "<br>GROUP BY region HAVING SUM(amount) &gt; " + st.h.value + "<br>ORDER BY total DESC LIMIT " + st.l.value;
      u.out.innerHTML = '<pre style="font-size:.7rem;margin:.3rem 0;padding:.4rem .6rem">' + q + "</pre>" +
        bars([["1. FROM: rows", r.from, "#718096"], ["2. WHERE: rows left", r.where, "#2b6cb0"], ["3. GROUP BY: groups", r.group, "#2f855a"], ["4. HAVING: groups left", r.having, "#805ad5"], ["7. LIMIT: rows returned", r.limit, "#dd6b20"]], 16) +
        '<table style="font-size:.7rem;display:table"><thead><tr><th>region</th><th>n</th><th>total</th></tr></thead><tbody>' + (r.result.length ? r.result.map(function (x) { return "<tr><td>" + x.region + "</td><td>" + x.n + "</td><td>" + x.total + "</td></tr>"; }).join("") : '<tr><td colspan="3"><i>empty result</i></td></tr>') + "</tbody></table>";
      u.info.innerHTML = "<span><b>rule</b>WHERE removes rows before grouping; HAVING removes whole groups after aggregation</span>";
    }
    draw();
  };

  /* ---- ER-to-schema mapper and relationship-state counter (Chapter 4) ---- */
  function C(n, k) { if (k < 0 || k > n) return 0; var r = 1; for (var i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); }
  function fact(n) { var r = 1; for (var i = 2; i <= n; i++) r *= i; return r; }
  function erStates(card, totA, totB, a, b) {
    var j, i, t = 0;
    if (card === "M:N") {
      if (!totA && !totB) return Math.pow(2, a * b);
      if (totA && !totB) return Math.pow(Math.pow(2, b) - 1, a);
      if (totB && !totA) return Math.pow(Math.pow(2, a) - 1, b);
      for (j = 0; j <= b; j++) t += (j % 2 ? -1 : 1) * C(b, j) * Math.pow(Math.pow(2, b - j) - 1, a); return t;
    }
    if (card === "1:N") {
      if (!totA && !totB) return Math.pow(a + 1, b);
      if (totB && !totA) return Math.pow(a, b);
      if (totA && !totB) { for (i = 0; i <= a; i++) t += (i % 2 ? -1 : 1) * C(a, i) * Math.pow(a - i + 1, b); return t; }
      for (i = 0; i <= a; i++) t += (i % 2 ? -1 : 1) * C(a, i) * Math.pow(a - i, b); return t;
    }
    if (!totA && !totB) { for (var k = 0; k <= Math.min(a, b); k++) t += C(a, k) * C(b, k) * fact(k); return t; }
    if (totA && !totB) return b >= a ? fact(b) / fact(b - a) : 0;
    if (totB && !totA) return a >= b ? fact(a) / fact(a - b) : 0;
    return a === b ? fact(a) : 0;
  }
  window.DBMSLive.erStates = erStates;
  W.ermap = function (root) {
    var u = shell(root), st = {};
    st.c = select(u.bar, "Relationship between A and B", ["1:N (one A, many B)", "1:1", "M:N"], "1:N (one A, many B)", draw);
    st.ta = select(u.bar, "A participates", ["partially", "totally"], "partially", draw);
    st.tb = select(u.bar, "B participates", ["partially", "totally"], "totally", draw);
    st.a = slider(u.bar, "|A| (entities)", 1, 5, 1, 3, function (v) { return v; }, draw);
    st.b = slider(u.bar, "|B| (entities)", 1, 5, 1, 2, function (v) { return v; }, draw);
    function draw() {
      var card = st.c.value.slice(0, 3).replace(" ", ""), ta = st.ta.value === "totally", tb = st.tb.value === "totally", a = +st.a.value, b = +st.b.value, ddl, note = "";
      if (card === "1:N") {
        ddl = "CREATE TABLE A (a_id INT PRIMARY KEY, ...);\nCREATE TABLE B (b_id INT PRIMARY KEY, ...,\n  a_id INT " + (tb ? "NOT NULL " : "") + "REFERENCES A);";
        note = "The many side (B) carries the foreign key because each B has at most one A." + (tb ? " NOT NULL enforces total participation of B." : " The key is nullable: B may have no A.") + (ta ? " 'Every A has at least one B' cannot be written as a plain constraint (needs a trigger, deferred check or application rule)." : "");
      } else if (card === "1:1") {
        var host = tb && !ta ? "B" : "A", other = host === "A" ? "B" : "A", t = host === "A" ? ta : tb;
        ddl = "CREATE TABLE " + other + " (" + other.toLowerCase() + "_id INT PRIMARY KEY, ...);\nCREATE TABLE " + host + " (" + host.toLowerCase() + "_id INT PRIMARY KEY, ...,\n  " + other.toLowerCase() + "_id INT " + (t ? "NOT NULL " : "") + "UNIQUE REFERENCES " + other + ");";
        note = "Put the foreign key on the " + (ta !== tb ? "side with total participation (" + host + ")" : "either side (" + host + " chosen)") + " and make it UNIQUE so each " + other + " is used at most once." + (ta && tb ? " With total participation on both sides, merging A and B into one table is often better." : "");
      } else {
        ddl = "CREATE TABLE A (a_id INT PRIMARY KEY, ...);\nCREATE TABLE B (b_id INT PRIMARY KEY, ...);\nCREATE TABLE AB (a_id INT REFERENCES A, b_id INT REFERENCES B,\n  PRIMARY KEY (a_id, b_id));   -- attributes of the relationship go here";
        note = "A many-to-many relationship is a set of pairs, which cannot be stored as a column, so it becomes its own table." + (ta || tb ? " Total participation ('every A appears in AB') again needs a trigger or application rule." : "");
      }
      var n = erStates(card, ta, tb, a, b), all = Math.pow(2, a * b);
      u.out.innerHTML = '<pre style="font-size:.7rem;margin:.3rem 0;padding:.5rem .7rem;white-space:pre-wrap">' + esc(ddl) + '</pre><p style="font-size:.72rem;margin:.2rem 0">' + esc(note) + "</p>";
      u.info.innerHTML = "<span><b>legal relationship states</b>" + commas(n) + "</span><span><b>all subsets of A x B</b>" + commas(all) + "</span><span><b>fraction allowed</b>" + (100 * n / all).toPrecision(3) + "%</span>";
    }
    draw();
  };

  /* ---- Functional-dependency solver (Chapter 5): closure, keys, normal forms, BCNF/3NF, lossless-join, preservation ---- */
  var FD = (function () {
    var U = function (s) { return Array.from(new Set(String(s).replace(/[^A-Z]/g, "").split(""))).sort().join(""); };
    var has = function (a, c) { return a.indexOf(c) >= 0; }, sub = function (a, b) { for (var i = 0; i < a.length; i++) if (!has(b, a[i])) return false; return true; };
    var uni = function (a, b) { return U(a + b); }, minus = function (a, b) { return a.split("").filter(function (c) { return !has(b, c); }).join(""); }, inter = function (a, b) { return a.split("").filter(function (c) { return has(b, c); }).join(""); };
    function parse(t) { return String(t).split(";").map(function (x) { return x.trim(); }).filter(Boolean).map(function (p) { var q = p.split("->"); return [U(q[0] || ""), U(q[1] || "")]; }).filter(function (f) { return f[0] && f[1]; }); }
    function subsets(R, lo) { var out = [], a = R.split(""); for (var k = lo || 0; k <= a.length; k++) (function rec(st, cur) { if (cur.length === k) { out.push(cur.join("")); return; } for (var i = st; i < a.length; i++) { cur.push(a[i]); rec(i + 1, cur); cur.pop(); } })(0, []); return out; }
    function closure(X, F) { var res = U(X), ch = true; while (ch) { ch = false; F.forEach(function (f) { if (sub(f[0], res) && !sub(f[1], res)) { res = uni(res, f[1]); ch = true; } }); } return res; }
    function trace(X, F) { var res = U(X), st = ["start: {" + res + "}"], ch = true; while (ch) { ch = false; F.forEach(function (f) { if (sub(f[0], res) && !sub(f[1], res)) { res = uni(res, f[1]); ch = true; st.push(f[0] + " -> " + f[1] + " fires: add " + f[1] + "  => {" + res + "}"); } }); } return { steps: st, closure: res }; }
    function keys(R, F) { var ks = []; subsets(R).forEach(function (X) { if (sub(R, closure(X, F)) && !ks.some(function (k) { return sub(k, X); })) ks.push(X); }); return ks; }
    function primes(R, F) { return U(keys(R, F).join("")); }
    function violations(R, F, form) { var P = primes(R, F), out = []; subsets(R, 1).forEach(function (X) { minus(inter(closure(X, F), R), X).split("").forEach(function (A) { if (!sub(R, closure(X, F)) && (form === "BCNF" || !has(P, A))) out.push([X, A]); }); }); return out; }
    function is2(R, F) { var P = primes(R, F); return !keys(R, F).some(function (K) { return subsets(K).some(function (Y) { return Y && Y.length < K.length && R.split("").some(function (A) { return !has(P, A) && has(closure(Y, F), A) && !has(Y, A); }); }); }); }
    function nf(R, F) { return !violations(R, F, "BCNF").length ? "BCNF" : !violations(R, F, "3NF").length ? "3NF" : is2(R, F) ? "2NF" : "1NF"; }
    function canon(F) {
      var G = [], seen = {}; F.forEach(function (f) { f[1].split("").forEach(function (a) { var k = f[0] + ">" + a; if (!seen[k]) { seen[k] = 1; G.push([f[0], a]); } }); });
      G.forEach(function (g) { var l = g[0]; l.split("").forEach(function (b) { if (l.length > 1 && has(closure(minus(l, b), G), g[1])) l = minus(l, b); }); g[0] = l; });
      var H = [], s2 = {}; G.forEach(function (g) { var k = g[0] + ">" + g[1]; if (!s2[k]) { s2[k] = 1; H.push(g); } }); G = H;
      H.slice().forEach(function (fd) { var rest = G.filter(function (g) { return g !== fd; }); if (has(closure(fd[0], rest), fd[1])) G = rest; });
      return G;
    }
    function bcnf(R, F) {
      var out = [R], again = true;
      while (again) { again = false;
        for (var i = 0; i < out.length && !again; i++) { var Ri = out[i], subs = subsets(Ri, 1);
          for (var j = 0; j < subs.length; j++) { var X = subs[j], cl = inter(closure(X, F), Ri), Y = minus(cl, X);
            if (Y && !sub(Ri, cl)) { out.splice(i, 1); out.push(uni(X, Y), minus(Ri, Y)); again = true; break; } } } }
      return out.sort();
    }
    function synth(R, F) {
      var G = canon(F), grp = {}, order = []; G.forEach(function (g) { if (!(g[0] in grp)) { grp[g[0]] = ""; order.push(g[0]); } grp[g[0]] += g[1]; });
      var rels = order.map(function (l) { return uni(l, grp[l]); });
      if (!rels.some(function (r) { return sub(R, closure(r, F)); })) rels.push(keys(R, F)[0]);
      return rels.filter(function (r) { return !rels.some(function (q) { return q !== r && sub(r, q) && r.length < q.length; }); }).sort();
    }
    function lossless(R, parts, F) {
      var cols = R.split(""), T = parts.map(function (Ri, i) { var t = {}; cols.forEach(function (a) { t[a] = has(Ri, a) ? "a" + a : "b" + i + a; }); return t; }), ch = true;
      while (ch) { ch = false; F.forEach(function (f) { for (var i = 0; i < T.length; i++) for (var j = i + 1; j < T.length; j++) {
        if (f[0].split("").every(function (a) { return T[i][a] === T[j][a]; })) f[1].split("").forEach(function (a) { if (T[i][a] !== T[j][a]) { var keep = T[i][a][0] === "a" ? T[i][a] : T[j][a], old = keep === T[i][a] ? T[j][a] : T[i][a]; T.forEach(function (t) { if (t[a] === old) t[a] = keep; }); ch = true; } }); } }); }
      return T.some(function (t) { return cols.every(function (a) { return t[a][0] === "a"; }); });
    }
    function preserves(R, parts, F) {
      return F.every(function (f) { var Z = f[0], grew = true; while (grew) { grew = false; parts.forEach(function (Ri) { var add = inter(closure(inter(Z, Ri), F), Ri); if (!sub(add, Z)) { Z = uni(Z, add); grew = true; } }); } return sub(f[1], Z); });
    }
    return { U: U, parse: parse, closure: closure, trace: trace, keys: keys, nf: nf, violations: violations, canon: canon, bcnf: bcnf, synth: synth, lossless: lossless, preserves: preserves };
  })();
  window.DBMSLive.fd = FD;
  var FDPRE = {
    "chapter example (Problem 1-3)": ["ABCDE", "A->B; BC->D; D->E; E->A", "BC", ""],
    "university relation (Problem 4)": ["SNDHCG", "S->ND; D->H; SC->G", "S", "DH; DNS; CGS"],
    "street / city / zip": ["SCZ", "SC->Z; Z->C", "Z", "CZ; SZ"],
    "chain A to D": ["ABCD", "A->B; B->C; C->D", "A", "AB; BC; CD"],
    "lossy split": ["ABC", "B->C", "B", "AB; AC"]
  };
  W.fdsolver = function (root) {
    var u = shell(root), st = {};
    function txt(label, val, w) { var l = document.createElement("label"); l.className = "ml-live-ctl"; var n = document.createElement("span"); n.textContent = label; l.appendChild(n); var i = document.createElement("input"); i.type = "text"; i.value = val; i.style.width = w; i.style.font = "inherit"; i.addEventListener("input", draw); l.appendChild(i); u.bar.appendChild(l); return i; }
    st.p = select(u.bar, "Example", Object.keys(FDPRE), "chapter example (Problem 1-3)", function () { var v = FDPRE[st.p.value]; st.R.value = v[0]; st.F.value = v[1]; st.X.value = v[2]; st.D.value = v[3]; draw(); });
    st.R = txt("Attributes R", "ABCDE", "7rem"); st.F = txt("Dependencies (X->Y; ...)", "A->B; BC->D; D->E; E->A", "16rem"); st.X = txt("Closure of X", "BC", "5rem"); st.D = txt("Test a decomposition (parts separated by ;)", "", "14rem");
    function draw() {
      var R = FD.U(st.R.value), F = FD.parse(st.F.value).filter(function (f) { return FD.U(f[0] + f[1]).split("").every(function (c) { return R.indexOf(c) >= 0; }); }), X = FD.U(st.X.value), o = [];
      if (!R) { u.out.innerHTML = "<p>Enter attributes as capital letters, for example ABCDE.</p>"; u.info.innerHTML = ""; return; }
      var t = FD.trace(X, F); o.push("Closure of {" + X + "}:"); t.steps.forEach(function (x) { o.push("  " + x); }); o.push("  " + X + "+ = " + t.closure + (t.closure === R ? "  (a superkey)" : ""));
      var ks = FD.keys(R, F); o.push("", "Candidate keys: " + ks.join(", ")); o.push("Highest normal form: " + FD.nf(R, F));
      var v = FD.violations(R, F, "BCNF").slice(0, 4); if (v.length) o.push("BCNF violations (examples): " + v.map(function (x) { return x[0] + " -> " + x[1]; }).join(", "));
      var cv = FD.canon(F); o.push("", "Canonical cover: " + (cv.map(function (g) { return g[0] + " -> " + g[1]; }).join("; ") || "(none)"));
      var b = FD.bcnf(R, F), s3 = FD.synth(R, F);
      o.push("BCNF decomposition: " + b.join(" | ") + "   lossless: " + FD.lossless(R, b, F) + ", preserves dependencies: " + FD.preserves(R, b, F));
      o.push("3NF synthesis:      " + s3.join(" | ") + "   lossless: " + FD.lossless(R, s3, F) + ", preserves dependencies: " + FD.preserves(R, s3, F));
      var D = st.D.value.split(";").map(FD.U).filter(Boolean);
      if (D.length) o.push("", "Your decomposition " + D.join(" | ") + ":  covers R: " + (FD.U(D.join("")) === R) + ", lossless: " + FD.lossless(R, D, F) + ", preserves dependencies: " + FD.preserves(R, D, F));
      u.out.innerHTML = '<pre style="font-size:.7rem;margin:.3rem 0;padding:.5rem .7rem;white-space:pre-wrap">' + esc(o.join("\n")) + "</pre>";
      u.info.innerHTML = "<span><b>candidate keys</b>" + ks.length + "</span><span><b>highest normal form</b>" + FD.nf(R, F) + "</span><span><b>BCNF parts</b>" + b.length + "</span>";
    }
    draw();
  };

  /* ======================= Chapter 6: buffer-pool simulator ======================= */
  function minstd(seed) { var x = seed; return function () { x = (x * 48271) % 2147483647; return x / 2147483647; }; }
  function bpPattern(name, n, seed) {
    n = n || 400; var r = minstd(seed || 7), out = [], i;
    if (name === "loop") { for (i = 0; i < n; i++) out.push(i % 12); return out; }
    if (name === "uniform") { for (i = 0; i < n; i++) out.push(Math.floor(r() * 30)); return out; }
    if (name === "zipf") {
      var U = 50, w = [], tot = 0, cdf = [], c = 0;
      for (i = 0; i < U; i++) w.push(1 / (i + 1));
      w.forEach(function (x) { tot += x; }); w.forEach(function (x) { c += x / tot; cdf.push(c); });
      for (i = 0; i < n; i++) { var u = r(), k = 0; while (cdf[k] < u) k++; out.push(k); }
      return out;
    }
    var scan = 100;                                   /* hot+scan */
    while (out.length < n) { for (i = 0; i < 50; i++) out.push(Math.floor(r() * 6)); for (i = 0; i < 30; i++) out.push(scan + i); scan += 30; }
    return out.slice(0, n);
  }
  function bpSim(policy, frames, refs) {
    var res = [], bit = {}, hand = 0, last = {}, h1 = {}, h2 = {}, hits = 0, trace = [];
    refs.forEach(function (p, t) {
      var hit = res.indexOf(p) >= 0, ev = null;
      if (hit) hits++;
      else if (res.length === frames) {
        if (policy === "FIFO") ev = res[0];
        else if (policy === "LRU") { ev = res.reduce(function (a, q) { return last[q] < last[a] ? q : a; }); }
        else if (policy === "MRU") { ev = res.reduce(function (a, q) { return last[q] > last[a] ? q : a; }); }
        else if (policy === "LRU-2") {
          ev = res.reduce(function (a, q) {
            var ka = h2[a] === undefined ? -1 : h2[a], kq = h2[q] === undefined ? -1 : h2[q];
            return (kq < ka || (kq === ka && h1[q] < h1[a])) ? q : a;
          });
        } else if (policy === "OPT") {
          var best = -1;
          res.forEach(function (q) { var nx = refs.length + 1; for (var u = t + 1; u < refs.length; u++) if (refs[u] === q) { nx = u; break; } if (nx > best) { best = nx; ev = q; } });
        } else if (policy === "CLOCK") {
          for (;;) { var q = res[hand]; if (bit[q]) { bit[q] = 0; hand = (hand + 1) % frames; } else { ev = q; break; } }
        }
        if (policy === "CLOCK") { var ix = res.indexOf(ev); res[ix] = p; hand = (ix + 1) % frames; }
        else { res.splice(res.indexOf(ev), 1); res.push(p); }
      } else { res.push(p); if (policy === "CLOCK") hand = res.length % frames; }
      if (policy === "CLOCK") bit[p] = 1;
      last[p] = t; h2[p] = h1[p]; h1[p] = t;
      if (ev !== null) { h1[ev] = undefined; h2[ev] = undefined; }
      trace.push({ p: p, hit: hit, ev: ev, res: res.slice() });
    });
    return { hits: hits, trace: trace };
  }
  var BP_POL = ["FIFO", "LRU", "MRU", "CLOCK", "LRU-2", "OPT"];
  W.bufferpool = function (root) {
    var u = shell(root), st = {};
    st.pat = select(u.bar, "Access pattern", ["loop over 12 pages", "uniform over 30 pages", "Zipf over 50 pages", "hot set + long scans"], "loop over 12 pages", draw);
    st.pol = select(u.bar, "Policy to inspect", BP_POL, "LRU", draw);
    st.f = slider(u.bar, "Buffer frames", 2, 24, 1, 8, function (v) { return v; }, draw);
    st.t = slider(u.bar, "Step to inspect", 1, 400, 1, 40, function (v) { return v; }, draw);
    var key = { "loop over 12 pages": "loop", "uniform over 30 pages": "uniform", "Zipf over 50 pages": "zipf", "hot set + long scans": "hot+scan" };
    function draw() {
      var refs = bpPattern(key[st.pat.value]), f = +st.f.value, pol = st.pol.value, all = {}, rows = [];
      BP_POL.forEach(function (p) { all[p] = bpSim(p, f, refs); rows.push([p + (p === pol ? "  (inspected)" : ""), 100 * all[p].hits / refs.length, p === pol ? "#dd6b20" : (p === "OPT" ? "#2f855a" : "#2b6cb0")]); });
      var tr = all[pol].trace, t = Math.min(+st.t.value, refs.length) - 1, cur = tr[t], strip = "";
      tr.forEach(function (x, i) { strip += '<span title="t=' + (i + 1) + ', page ' + x.p + '" style="display:inline-block;width:5px;height:12px;margin-right:1px;background:' + (x.hit ? "#2f855a" : "#c53030") + (i === t ? ";outline:2px solid #000" : "") + '"></span>'; });
      u.out.innerHTML = "<div style='font-size:.7rem;margin:.2rem 0'><b>Hit rate (%) of every policy on the same 400 references, " + f + " frames</b></div>" + bars(rows, 100) +
        "<div style='font-size:.7rem;margin:.5rem 0 .2rem'><b>" + esc(pol) + ": each reference is a hit (green) or a miss (red)</b></div><div style='line-height:0;word-break:break-all'>" + strip + "</div>" +
        "<pre style='font-size:.7rem;margin:.4rem 0;padding:.4rem .6rem;white-space:pre-wrap'>" + esc("step " + (t + 1) + ": reference page " + cur.p + " -> " + (cur.hit ? "HIT" : "MISS") + (cur.ev !== null ? ", evict page " + cur.ev : "") + "\nbuffer frames now: [" + cur.res.join(", ") + "]") + "</pre>";
      u.info.innerHTML = "<span><b>" + esc(pol) + " hit rate</b>" + (100 * all[pol].hits / refs.length).toFixed(1) + "%</span><span><b>OPT (offline best)</b>" + (100 * all.OPT.hits / refs.length).toFixed(1) + "%</span><span><b>misses</b>" + (refs.length - all[pol].hits) + "</span>";
    }
    draw();
  };

  /* ======================= Chapter 7: B+ tree ======================= */
  function BPT(m) { this.m = m; this.root = { leaf: true, keys: [], kids: [], next: null }; this.splits = 0; this.last = null; }
  BPT.prototype.bisectRight = function (a, k) { var i = 0; while (i < a.length && a[i] <= k) i++; return i; };
  BPT.prototype.insert = function (k) {
    var s0 = this.splits, up = this._ins(this.root, k);
    if (up) { this.root = { leaf: false, keys: [up[0]], kids: [this.root, up[1]], next: null }; }
    return this.splits - s0;
  };
  BPT.prototype._ins = function (n, k) {
    var m = this.m, i;
    if (n.leaf) {
      if (n.keys.indexOf(k) >= 0) return null;
      i = 0; while (i < n.keys.length && n.keys[i] < k) i++; n.keys.splice(i, 0, k);
      if (n.keys.length < m) return null;
      var cut = Math.ceil(m / 2), right = { leaf: true, keys: n.keys.slice(cut), kids: [], next: n.next };
      n.keys = n.keys.slice(0, cut); n.next = right; this.splits++;
      return [right.keys[0], right];
    }
    i = this.bisectRight(n.keys, k);
    var up = this._ins(n.kids[i], k);
    if (!up) return null;
    n.keys.splice(i, 0, up[0]); n.kids.splice(i + 1, 0, up[1]);
    if (n.keys.length < m) return null;
    var mid = Math.floor(m / 2), sep = n.keys[mid], r = { leaf: false, keys: n.keys.slice(mid + 1), kids: n.kids.slice(mid + 1), next: null };
    n.keys = n.keys.slice(0, mid); n.kids = n.kids.slice(0, mid + 1); this.splits++;
    return [sep, r];
  };
  BPT.prototype.shape = function () { var f = function (n) { return n.leaf ? ["L", n.keys.slice()] : ["I", n.keys.slice(), n.kids.map(f)]; }; return f(this.root); };
  BPT.prototype.levels = function () { var out = [], row = [this.root]; while (row.length) { out.push(row); row = row.reduce(function (a, n) { return n.leaf ? a : a.concat(n.kids); }, []); } return out; };
  BPT.prototype.path = function (k) { var n = this.root, p = []; while (!n.leaf) { p.push(n); n = n.kids[this.bisectRight(n.keys, k)]; } p.push(n); return p; };
  window.DBMSLive = window.DBMSLive || {};
  window.DBMSLive.bpt = function (m, keys) { var t = new BPT(m); keys.forEach(function (k) { t.insert(k); }); return t.shape(); };
  window.DBMSLive.bp = function (pol, f, refs) { return bpSim(pol, f, refs).hits; };
  window.DBMSLive.bpPattern = bpPattern;
  W.bplustree = function (root) {
    var u = shell(root), st = {};
    st.m = select(u.bar, "Order m (max children)", ["3", "4", "5", "6"], "4", draw);
    var l = document.createElement("label"); l.className = "ml-live-ctl"; var sp = document.createElement("span"); sp.textContent = "Keys to insert, in order"; l.appendChild(sp);
    st.k = document.createElement("input"); st.k.type = "text"; st.k.value = "10, 20, 5, 6, 12, 30, 7, 17, 3, 40, 25, 8"; st.k.style.width = "20rem"; st.k.style.font = "inherit"; st.k.addEventListener("input", function () { st.n.max = Math.max(1, parse().length); st.n.value = st.n.max; st.n.dispatchEvent(new Event("input")); }); l.appendChild(st.k); u.bar.appendChild(l);
    st.n = slider(u.bar, "Keys inserted so far", 0, 12, 1, 12, function (v) { return v; }, draw);
    var l2 = document.createElement("label"); l2.className = "ml-live-ctl"; var sp2 = document.createElement("span"); sp2.textContent = "Search for key"; l2.appendChild(sp2);
    st.s = document.createElement("input"); st.s.type = "text"; st.s.value = "17"; st.s.style.width = "4rem"; st.s.style.font = "inherit"; st.s.addEventListener("input", draw); l2.appendChild(st.s); u.bar.appendChild(l2);
    function parse() { return st.k.value.split(/[ ,;]+/).filter(Boolean).map(Number).filter(function (x) { return isFinite(x); }); }
    function box(n, hot) { return '<span style="display:inline-block;border:1px solid ' + (hot ? "#dd6b20" : "#2b6cb0") + ";background:" + (hot ? "rgba(221,107,32,.15)" : (n.leaf ? "rgba(47,133,90,.12)" : "rgba(43,108,176,.12)")) + ';border-radius:.25rem;padding:.1rem .35rem;margin:.15rem;font-size:.72rem;white-space:nowrap">' + (n.keys.join(" | ") || "&nbsp;") + "</span>"; }
    function draw() {
      var m = +st.m.value, ks = parse(), cnt = Math.min(+st.n.value, ks.length), t = new BPT(m), log = [], i;
      for (i = 0; i < cnt; i++) { var sp = t.insert(ks[i]); if (sp) log.push("insert " + ks[i] + ": " + sp + " split" + (sp > 1 ? "s" : "")); }
      var q = Number(st.s.value), pth = st.s.value.trim() === "" || !isFinite(q) ? [] : t.path(q), hot = new Set(pth), lv = t.levels(), h = "";
      lv.forEach(function (row, d) { h += '<div style="text-align:center;margin:.15rem 0"><span style="font-size:.6rem;opacity:.65;display:inline-block;width:3.2rem;text-align:left">' + (d === 0 ? "root" : (d === lv.length - 1 ? "leaves" : "level " + d)) + "</span>" + row.map(function (n) { return box(n, hot.has(n)); }).join("") + "</div>"; });
      var nodes = lv.reduce(function (a, r) { return a + r.length; }, 0), leaves = lv[lv.length - 1], fill = leaves.reduce(function (a, n) { return a + n.keys.length; }, 0) / (leaves.length * (m - 1));
      var found = pth.length && pth[pth.length - 1].keys.indexOf(q) >= 0;
      u.out.innerHTML = '<div style="overflow-x:auto">' + h + "</div><pre style='font-size:.7rem;margin:.4rem 0;padding:.4rem .6rem;white-space:pre-wrap'>" + esc((log.join("\n") || "no splits yet") + (pth.length ? "\nsearch " + q + ": visits " + pth.length + " node(s) (highlighted), " + (found ? "found" : "not found") : "")) + "</pre>";
      u.info.innerHTML = "<span><b>height</b>" + lv.length + "</span><span><b>nodes</b>" + nodes + "</span><span><b>splits</b>" + t.splits + "</span><span><b>leaf fill</b>" + (100 * fill).toFixed(0) + "%</span>";
    }
    draw();
  };

  /* ======================= Chapter 7: Bloom filter ======================= */
  function fmix(h) { h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0; }
  window.DBMSLive.bloomTheory = function (m, n, k) { return Math.pow(1 - Math.exp(-k * n / m), k); };
  W.bloom = function (root) {
    var u = shell(root), st = {};
    st.m = slider(u.bar, "Bit array size m", 32, 1024, 32, 256, function (v) { return v + " bits"; }, draw);
    st.n = slider(u.bar, "Items inserted n", 5, 200, 5, 40, function (v) { return v; }, draw);
    st.k = slider(u.bar, "Hash functions k", 1, 12, 1, 4, function (v) { return v; }, draw);
    function draw() {
      var m = +st.m.value, n = +st.n.value, k = +st.k.value, bits = new Uint8Array(m), i, j;
      function idx(x, j) { return fmix((fmix(x >>> 0) ^ Math.imul(j + 1, 0x9e3779b1)) >>> 0) % m; }
      for (i = 1; i <= n; i++) for (j = 0; j < k; j++) bits[idx(i, j)] = 1;
      var set = 0; for (i = 0; i < m; i++) set += bits[i];
      var probes = 20000, fp = 0; for (i = 0; i < probes; i++) { var x = 1000000 + i, hit = true; for (j = 0; j < k; j++) if (!bits[idx(x, j)]) { hit = false; break; } if (hit) fp++; }
      var th = window.DBMSLive.bloomTheory(m, n, k), kopt = (m / n) * Math.LN2, g = "";
      for (i = 0; i < m; i++) g += '<span style="display:inline-block;width:7px;height:7px;margin:0 1px 1px 0;background:' + (bits[i] ? "#2b6cb0" : "rgba(128,128,128,.25)") + '"></span>';
      u.out.innerHTML = "<div style='line-height:0;margin:.3rem 0;max-width:60rem'>" + g + "</div><pre style='font-size:.7rem;margin:.4rem 0;padding:.4rem .6rem;white-space:pre-wrap'>" + esc("bits set: " + set + " of " + m + " (" + (100 * set / m).toFixed(1) + "%)   theory fill 1 - e^(-kn/m) = " + (100 * (1 - Math.exp(-k * n / m))).toFixed(1) + "%\nfalse-positive rate: theory (1 - e^(-kn/m))^k = " + (100 * th).toFixed(2) + "%,  measured on 20,000 non-members = " + (100 * fp / probes).toFixed(2) + "%\nbest k for this m and n: (m/n) ln 2 = " + kopt.toFixed(1) + "    bits per key m/n = " + (m / n).toFixed(1) + "\nfalse negatives: none, ever (every inserted item sets all its k bits)") + "</pre>";
      u.info.innerHTML = "<span><b>theory FPR</b>" + (100 * th).toFixed(2) + "%</span><span><b>measured FPR</b>" + (100 * fp / probes).toFixed(2) + "%</span><span><b>best k</b>" + kopt.toFixed(1) + "</span>";
    }
    draw();
  };

  /* ======================= Chapter 8: join cost calculator and join-order explorer ======================= */
  function extSortCost(B, M) { var passes = 1, runs = Math.ceil(B / M); while (runs > 1) { runs = Math.ceil(runs / (M - 1)); passes++; } return 2 * B * passes; }
  function joinCosts(BR, BS, M) {
    var A = Math.min(BR, BS), G = Math.max(BR, BS), hash;
    if (A <= M - 2) hash = BR + BS; else { var p = 1; while (A / Math.pow(M - 1, p) > M - 2) p++; hash = (2 * p + 1) * (BR + BS); }
    return { page: A + A * G, block: A + Math.ceil(A / (M - 2)) * G, smj: extSortCost(BR, M) + extSortCost(BS, M) + BR + BS, hash: hash };
  }
  window.DBMSLive = window.DBMSLive || {};
  window.DBMSLive.joinCosts = joinCosts;
  W.joincost = function (root) {
    var u = shell(root), st = {}, fmt = function (v) { return commas(logmap(v)); };
    st.r = slider(u.bar, "Pages of R", 1, 5, "any", 3, fmt, draw);
    st.s = slider(u.bar, "Pages of S", 1, 5, "any", Math.log10(500), fmt, draw);
    st.m = slider(u.bar, "Buffer pages M", 3, 1000, 1, 52, function (v) { return v; }, draw);
    function draw() {
      var BR = logmap(+st.r.value), BS = logmap(+st.s.value), M = +st.m.value, c = joinCosts(BR, BS, M), A = Math.min(BR, BS);
      var rows = [["page nested loop", c.page, "#a0aec0"], ["block nested loop", c.block, "#2b6cb0"], ["sort-merge join", c.smj, "#dd6b20"], ["hash join (Grace if needed)", c.hash, "#2f855a"]];
      var best = rows.reduce(function (a, r) { return r[1] < a[1] ? r : a; }), top = Math.log10(Math.max(c.page, 10)) + .2, h = "";
      rows.forEach(function (r) { var w = Math.max(.5, 100 * Math.log10(Math.max(r[1], 1)) / top); h += '<div style="display:flex;align-items:center;margin:.2rem 0;font-size:.7rem"><span style="width:15rem;flex:none">' + esc(r[0]) + (r === best ? "  (cheapest)" : "") + '</span><div style="flex:1;background:rgba(128,128,128,.15);border-radius:.2rem"><div style="width:' + w + '%;background:' + (r === best ? "#2f855a" : r[2]) + ';height:1rem;border-radius:.2rem"></div></div><b style="width:6.5rem;text-align:right;flex:none">' + commas(r[1]) + "</b></div>"; });
      var feas = A <= M - 2 ? "the smaller input fits in memory: hash join reads each page once" : (A <= (M - 1) * (M - 2) ? "one partitioning pass is enough: Grace hash costs 3(B_R + B_S)" : "needs recursive partitioning");
      u.out.innerHTML = "<div style='font-size:.7rem;margin:.2rem 0'><b>Page I/Os (bar length is logarithmic)</b></div>" + h + "<div style='font-size:.7rem;margin-top:.4rem'>" + esc("R = " + commas(BR) + " pages, S = " + commas(BS) + " pages, M = " + M + ": " + feas + ". Hash join needs about sqrt(" + commas(A) + ") = " + Math.ceil(Math.sqrt(A)) + " buffer pages for one pass.") + "</div>";
      u.info.innerHTML = "<span><b>cheapest</b>" + esc(best[0]) + "</span><span><b>cost</b>" + commas(best[1]) + "</span><span><b>worst / best</b>" + (c.page / best[1]).toFixed(0) + "x</span>";
    }
    draw();
  };

  function joMake(card, edges) {
    var n = card.length;
    return { n: n, size: function (S) { var c = 1, i; for (i = 0; i < n; i++) if (S >> i & 1) c *= card[i]; edges.forEach(function (e) { if ((S >> e[0] & 1) && (S >> e[1] & 1)) c *= e[2]; }); return c; } };
  }
  function joSubsets(n, k) { var out = []; (function rec(start, cur) { if (cur.length === k) { out.push(cur.slice()); return; } for (var i = start; i < n; i++) { cur.push(i); rec(i + 1, cur); cur.pop(); } })(0, []); return out; }
  function joDP(card, edges, names, bushy) {
    var m = joMake(card, edges), best = {}, i, k;
    for (i = 0; i < m.n; i++) best[1 << i] = [0, names[i]];
    for (k = 2; k <= m.n; k++) joSubsets(m.n, k).forEach(function (comb) {
      var S = 0; comb.forEach(function (i) { S |= 1 << i; }); var out = m.size(S), cand = null;
      if (!bushy) comb.forEach(function (r) { var b = best[S ^ (1 << r)], c = b[0] + out; if (!cand || c < cand[0]) cand = [c, "(" + b[1] + " ⋈ " + names[r] + ")"]; });
      else { for (var sub = (S - 1) & S; sub; sub = (sub - 1) & S) { var other = S ^ sub; if (sub < other) { var c = best[sub][0] + best[other][0] + out; if (!cand || c < cand[0]) cand = [c, "(" + best[sub][1] + " ⋈ " + best[other][1] + ")"]; } } }
      best[S] = cand;
    });
    return { best: best, size: m.size };
  }
  function joExhaustive(card, edges) {
    var m = joMake(card, edges), idx = [], lo = Infinity, hi = -Infinity, loP = null, hiP = null, i;
    for (i = 0; i < m.n; i++) idx.push(i);
    (function perm(a, k) {
      if (k === a.length) { var S = 1 << a[0], cost = 0, j; for (j = 1; j < a.length; j++) { S |= 1 << a[j]; cost += m.size(S); } if (cost < lo) { lo = cost; loP = a.slice(); } if (cost > hi) { hi = cost; hiP = a.slice(); } return; }
      for (var j = k; j < a.length; j++) { var t = a[k]; a[k] = a[j]; a[j] = t; perm(a, k + 1); t = a[k]; a[k] = a[j]; a[j] = t; }
    })(idx.slice(), 0);
    return { lo: lo, hi: hi, loP: loP, hiP: hiP };
  }
  window.DBMSLive.joinOrder = function (card, edges) {
    var names = card.map(function (_, i) { return String(i); }), full = (1 << card.length) - 1, a = joDP(card, edges, names, false), b = joDP(card, edges, names, true), e = joExhaustive(card, edges);
    return { leftDeep: a.best[full][0], bushy: b.best[full][0], exLo: e.lo, exHi: e.hi };
  };
  W.joinorder = function (root) {
    var u = shell(root), st = {}, names = ["Customer", "Orders", "Lineitem", "Part"], fmt = function (v) { return commas(logmap(v)); }, sfmt = function (v) { return "1e" + (+v).toFixed(1); };
    st.shape = select(u.bar, "Join graph", ["chain C-O-L-P", "star around Customer"], "chain C-O-L-P", draw);
    st.c = [0, 1, 2, 3].map(function (i) { return slider(u.bar, "|" + names[i] + "|", 1, 6, "any", [4, 5, Math.log10(600000), Math.log10(20)][i], fmt, draw); });
    st.e = [0, 1, 2].map(function (i) { return slider(u.bar, "selectivity of edge " + (i + 1), -7, 0, "any", [-4, -5, -Math.log10(2000)][i], sfmt, draw); });
    function draw() {
      var card = st.c.map(function (s) { return logmap(+s.value); }), sel = st.e.map(function (s) { return Math.pow(10, +s.value); });
      var edges = st.shape.value.indexOf("chain") === 0 ? [[0, 1, sel[0]], [1, 2, sel[1]], [2, 3, sel[2]]] : [[0, 1, sel[0]], [0, 2, sel[1]], [0, 3, sel[2]]];
      var a = joDP(card, edges, names.map(function (n) { return n[0]; }), false), b = joDP(card, edges, names.map(function (n) { return n[0]; }), true), ex = joExhaustive(card, edges), full = 15, rows = "";
      [2, 3, 4].forEach(function (k) { joSubsets(4, k).forEach(function (comb) { var S = 0; comb.forEach(function (i) { S |= 1 << i; }); rows += "{" + comb.map(function (i) { return names[i][0]; }).join(",") + "}  rows " + commas(a.size(S)) + "   best cost " + commas(a.best[S][0]) + "   " + a.best[S][1] + "\n"; }); });
      u.out.innerHTML = "<pre style='font-size:.68rem;margin:.3rem 0;padding:.4rem .6rem;white-space:pre-wrap;overflow-x:auto'>" + esc("DP table (left-deep, cost = rows produced by all joins)\n" + rows + "\nbest left-deep: " + a.best[full][1] + " cost " + commas(a.best[full][0]) + "\nbest bushy:    " + b.best[full][1] + " cost " + commas(b.best[full][0]) + "\nexhaustive worst left-deep order: " + ex.hiP.map(function (i) { return names[i][0]; }).join(" ") + " cost " + commas(ex.hi)) + "</pre>";
      u.info.innerHTML = "<span><b>best left-deep</b>" + commas(a.best[full][0]) + "</span><span><b>worst left-deep</b>" + commas(ex.hi) + "</span><span><b>worst / best</b>" + commas(ex.hi / a.best[full][0]) + "x</span><span><b>best bushy</b>" + commas(b.best[full][0]) + "</span>";
    }
    draw();
  };

  /* ======================= Chapter 9: schedule checker ======================= */
  function schParse(str) {
    var ops = [], toks = str.trim().split(/\s+/).filter(Boolean), i, m;
    for (i = 0; i < toks.length; i++) {
      if ((m = /^([rw])(\d+)\((\w+)\)$/.exec(toks[i]))) ops.push([m[1], +m[2], m[3]]);
      else if ((m = /^([ca])(\d+)$/.exec(toks[i]))) ops.push([m[1], +m[2], null]);
      else throw new Error("cannot read '" + toks[i] + "'. Use r1(x) w2(y) c1 a2");
    }
    return ops;
  }
  function schConflicts(ops) {
    var out = [], i, j;
    for (i = 0; i < ops.length; i++) for (j = i + 1; j < ops.length; j++) { var a = ops[i], b = ops[j]; if ("rw".indexOf(a[0]) >= 0 && "rw".indexOf(b[0]) >= 0 && a[1] !== b[1] && a[2] === b[2] && (a[0] === "w" || b[0] === "w")) out.push([i, j]); }
    return out;
  }
  function schGraph(ops) {
    var ab = {}; ops.forEach(function (o) { if (o[0] === "a") ab[o[1]] = 1; });
    var seen = {}, e = [];
    schConflicts(ops).forEach(function (c) { var a = ops[c[0]][1], b = ops[c[1]][1]; if (!ab[a] && !ab[b] && !seen[a + "," + b]) { seen[a + "," + b] = 1; e.push([a, b]); } });
    return e.sort(function (p, q) { return p[0] - q[0] || p[1] - q[1]; });
  }
  function schTopo(nodes, edges) {
    var rest = nodes.slice().sort(function (a, b) { return a - b; }), order = [];
    while (rest.length) {
      var free = rest.filter(function (n) { return !edges.some(function (e) { return e[1] === n && rest.indexOf(e[0]) >= 0; }); });
      if (!free.length) return null;
      order.push(free[0]); rest.splice(rest.indexOf(free[0]), 1);
    }
    return order;
  }
  function schCycle(nodes, edges) {
    var color = {}, stack = [], res = null;
    function dfs(u) {
      color[u] = 1; stack.push(u);
      var nx = edges.filter(function (e) { return e[0] === u; }).map(function (e) { return e[1]; }).sort(function (a, b) { return a - b; });
      for (var k = 0; k < nx.length; k++) {
        var v = nx[k];
        if (color[v] === 1) { res = stack.slice(stack.indexOf(v)).concat([v]); return true; }
        if (color[v] === undefined && dfs(v)) return true;
      }
      stack.pop(); color[u] = 2; return false;
    }
    var ns = nodes.slice().sort(function (a, b) { return a - b; });
    for (var i = 0; i < ns.length; i++) if (color[ns[i]] === undefined && dfs(ns[i])) return res;
    return null;
  }
  function schRecov(ops) {
    var end = {}, i, rec = true, aca = true, strict = true;
    ops.forEach(function (o, i) { if (o[0] === "c" || o[0] === "a") end[o[1]] = [i, o[0]]; });
    ops.forEach(function (o, p) {
      if (o[0] !== "r" && o[0] !== "w") return;
      for (var q = p - 1; q >= 0; q--) {
        var w = ops[q];
        if (w[0] === "w" && w[2] === o[2] && w[1] !== o[1]) {
          if (end[w[1]] && end[w[1]][0] < p) break;
          strict = false;
          if (o[0] === "r") {
            aca = false;
            if (end[o[1]] && end[o[1]][1] === "c") { if (!(end[w[1]] && end[w[1]][1] === "c" && end[w[1]][0] < end[o[1]][0])) rec = false; }
          }
          break;
        }
      }
    });
    return [rec, aca && rec, strict && aca && rec];
  }
  window.DBMSLive = window.DBMSLive || {};
  window.DBMSLive.sched = function (str) {
    var ops = schParse(str), ab = {}, nodes = [];
    ops.forEach(function (o) { if (o[0] === "a") ab[o[1]] = 1; });
    ops.forEach(function (o) { if ((o[0] === "r" || o[0] === "w") && !ab[o[1]] && nodes.indexOf(o[1]) < 0) nodes.push(o[1]); });
    var e = schGraph(ops), order = schTopo(nodes, e), r = schRecov(ops);
    return { ser: order !== null, edges: e, order: order, cycle: order === null ? schCycle(nodes, e) : null, rec: r[0], aca: r[1], strict: r[2], nodes: nodes, ops: ops };
  };
  var SCH_PRESETS = {
    "lost update": "r1(x) r2(x) w1(x) w2(x) c1 c2",
    "serial T1 then T2": "r1(x) w1(x) c1 r2(x) w2(x) c2",
    "serialisable interleaving": "r1(x) w1(x) r2(x) r1(y) w1(y) c1 w2(x) c2",
    "x and y cross (not serialisable)": "r1(x) w2(x) w2(y) r1(y) c1 c2",
    "dirty read, then writer aborts": "w1(x) r2(x) c2 a1",
    "dirty read, writer commits first": "w1(x) r2(x) c1 c2",
    "strict": "w1(x) c1 r2(x) w2(x) c2",
    "blind writes (view- but not conflict-serialisable)": "r1(x) w2(x) w1(x) w3(x) c1 c2 c3",
    "three transactions, cycle": "r1(x) w2(x) r2(y) w3(y) r3(z) w1(z) c1 c2 c3"
  };
  W.schedule = function (root) {
    var u = shell(root), st = {};
    st.p = select(u.bar, "Example schedule", Object.keys(SCH_PRESETS), "lost update", function () { st.t.value = SCH_PRESETS[st.p.value]; draw(); });
    var l = document.createElement("label"); l.className = "ml-live-ctl"; var sp = document.createElement("span"); sp.textContent = "Schedule (r1(x) w2(y) c1 a2 ...)"; l.appendChild(sp);
    st.t = document.createElement("input"); st.t.type = "text"; st.t.value = SCH_PRESETS["lost update"]; st.t.style.width = "min(26rem,100%)"; st.t.style.boxSizing = "border-box"; st.t.style.font = "inherit"; st.t.addEventListener("input", draw); l.appendChild(st.t); u.bar.appendChild(l);
    function graph(r) {
      var n = r.nodes.slice().sort(function (a, b) { return a - b; }), W2 = 360, H = 150, cx = W2 / 2, cy = H / 2, R = n.length === 1 ? 0 : 52, pos = {}, i;
      n.forEach(function (t, k) { var ang = -Math.PI / 2 + 2 * Math.PI * k / n.length; pos[t] = [cx + R * Math.cos(ang), cy + R * Math.sin(ang)]; });
      var cyc = {}; if (r.cycle) for (i = 0; i + 1 < r.cycle.length; i++) cyc[r.cycle[i] + "," + r.cycle[i + 1]] = 1;
      var h = '<svg viewBox="0 0 ' + W2 + " " + H + '" style="max-width:24rem;width:100%"><defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker><marker id="ahr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#c53030"/></marker></defs>';
      r.edges.forEach(function (e) {
        var a = pos[e[0]], b = pos[e[1]]; if (!a || !b) return;
        var dx = b[0] - a[0], dy = b[1] - a[1], d = Math.sqrt(dx * dx + dy * dy) || 1, off = r.edges.some(function (f) { return f[0] === e[1] && f[1] === e[0]; }) ? 7 : 0, nx = -dy / d * off, ny = dx / d * off, x1 = a[0] + dx / d * 16 + nx, y1 = a[1] + dy / d * 16 + ny, x2 = b[0] - dx / d * 18 + nx, y2 = b[1] - dy / d * 18 + ny, red = cyc[e[0] + "," + e[1]];
        h += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (red ? "#c53030" : "currentColor") + '" stroke-width="1.6" marker-end="url(#' + (red ? "ahr" : "ah") + ')"/>';
      });
      n.forEach(function (t) { h += '<circle cx="' + pos[t][0] + '" cy="' + pos[t][1] + '" r="15" fill="rgba(43,108,176,.15)" stroke="#2b6cb0"/><text x="' + pos[t][0] + '" y="' + (pos[t][1] + 4) + '" text-anchor="middle" font-size="12" fill="currentColor">T' + t + "</text>"; });
      return h + "</svg>";
    }
    function draw() {
      var r;
      try { r = window.DBMSLive.sched(st.t.value); } catch (e) { u.out.innerHTML = "<pre style='font-size:.72rem;color:#c53030'>" + esc(e.message) + "</pre>"; u.info.innerHTML = ""; return; }
      var lines = schConflicts(r.ops).map(function (c) { var a = r.ops[c[0]], b = r.ops[c[1]]; return a[0] + a[1] + "(" + a[2] + ") before " + b[0] + b[1] + "(" + b[2] + ")  =>  T" + a[1] + " -> T" + b[1]; });
      var verdict = r.ser ? "CONFLICT-SERIALISABLE. Equivalent serial order: " + r.order.map(function (t) { return "T" + t; }).join(", ") : "NOT conflict-serialisable. Cycle: " + r.cycle.map(function (t) { return "T" + t; }).join(" -> ");
      u.out.innerHTML = graph(r) + "<pre style='font-size:.72rem;margin:.3rem 0;padding:.4rem .6rem;white-space:pre-wrap'>" + esc("conflicting pairs (different transactions, same item, at least one write):\n" + (lines.join("\n") || "  none") + "\n\nprecedence graph edges: " + (r.edges.map(function (e) { return "T" + e[0] + "->T" + e[1]; }).join(", ") || "none") + "\n" + verdict) + "</pre>";
      u.info.innerHTML = "<span><b>serialisable</b>" + (r.ser ? "yes" : "no") + "</span><span><b>recoverable</b>" + (r.rec ? "yes" : "no") + "</span><span><b>avoids cascading aborts</b>" + (r.aca ? "yes" : "no") + "</span><span><b>strict</b>" + (r.strict ? "yes" : "no") + "</span>";
    }
    draw();
  };

  /* ======================= Chapter 10: MVCC isolation lab ======================= */
  function MV(init, iso) {
    this.iso = iso; this.clock = 0; this.ver = {}; this.tx = {}; this.log = []; this.edges = [];
    for (var k in init) this.ver[k] = [[init[k], 0, 0]];
  }
  MV.prototype.T = function (t) {
    if (!this.tx[t]) { this.clock++; this.tx[t] = { start: this.clock, status: "active", vars: {}, reads: [], rkeys: {}, writes: {}, cts: null, pc: 0 }; }
    return this.tx[t];
  };
  MV.prototype.ids = function () { return Object.keys(this.tx).map(Number).sort(function (a, b) { return a - b; }); };
  MV.prototype.visible = function (x, T) {
    var vs = this.ver[x] || [], cand = this.iso === "RC" ? vs : vs.filter(function (v) { return v[1] <= T.start; }), best = null;
    cand.forEach(function (v) { if (best === null || v[1] > best[1]) best = v; });
    return best || [null, 0, 0];
  };
  MV.prototype.abort = function (t, why) { this.tx[t].status = "aborted"; this.log.push("T" + t + " ABORTS: " + why); };
  MV.prototype.pivot = function (p) {
    var self = this, live = function (q) { return self.tx[q].status !== "aborted"; };
    return this.edges.some(function (e) { return e[1] === p && live(e[0]); }) && this.edges.some(function (e) { return e[0] === p && live(e[1]); });
  };
  MV.prototype.edge = function (r, w, acting) {
    if (!this.edges.some(function (e) { return e[0] === r && e[1] === w; })) this.edges.push([r, w]);
    var ps = [r, w];
    for (var i = 0; i < 2; i++) {
      var p = ps[i];
      if (this.pivot(p)) {
        var victim = this.tx[p].status === "active" ? p : acting;
        if (this.tx[victim].status === "active") { this.abort(victim, "dangerous structure (pivot with rw edges in and out)"); return; }
      }
    }
  };
  MV.prototype.noteRead = function (t, x) {
    var T = this.tx[t];
    if (this.iso !== "SSI" || x in T.writes) return;
    var seen = this.visible(x, T)[1], vs = (this.ver[x] || []).slice(), i, ids = this.ids();
    for (i = 0; i < vs.length; i++) if (vs[i][1] > seen && vs[i][2] !== t && this.tx[t].status === "active") this.edge(t, vs[i][2], t);
    for (i = 0; i < ids.length; i++) { var u = ids[i], U = this.tx[u]; if (u !== t && U.status === "active" && x in U.writes && this.tx[t].status === "active") this.edge(t, u, t); }
  };
  MV.prototype.concurrent = function (r, w) { var R = this.tx[r], Wt = this.tx[w]; return R.status === "active" || (R.status === "committed" && R.cts > Wt.start); };
  MV.prototype.step = function (t, prog) {
    var T = this.T(t); if (T.status !== "active") return;
    var i = T.pc; if (i === prog.length) return this.commit(t);
    var op = prog[i]; T.pc = i + 1;
    if (op[0] === "r") {
      var x = op[1], val = x in T.writes ? T.writes[x] : this.visible(x, T)[0];
      T.vars[op[2]] = val; T.reads.push([x, val]); T.rkeys[x] = 1; this.log.push("T" + t + " r(" + x + ") = " + (val === null ? "None" : val)); this.noteRead(t, x);
    } else if (op[0] === "scan") {
      var keys = Object.keys(this.ver).sort(), n = 0, self = this;
      keys.forEach(function (k) { var v = k in T.writes ? T.writes[k] : self.visible(k, T)[0]; if (v === 1) n++; });
      T.vars[op[1]] = n; T.reads.push(["scan", n]); this.log.push("T" + t + " scan count(value=1) = " + n);
      keys.forEach(function (k) { T.rkeys[k] = 1; self.noteRead(t, k); });
    } else {
      var xw = op[1], spec = op[2], cond = op[3];
      if (cond) { var v = T.vars[cond[0]], ok = cond[1] === ">=" ? v >= cond[2] : cond[1] === "<=" ? v <= cond[2] : v === cond[2]; if (!ok) { this.log.push("T" + t + " skips w(" + xw + ") (condition " + cond[0] + " " + cond[1] + " " + cond[2] + " is false)"); return; } }
      var nv = typeof spec === "number" ? spec : T.vars[spec[0]] + spec[1];
      T.writes[xw] = nv; this.log.push("T" + t + " w(" + xw + ") = " + nv);
      if (this.iso === "SSI") { var ids = this.ids(); for (var k = 0; k < ids.length; k++) { var u = ids[k], U = this.tx[u]; if (u !== t && xw in U.rkeys && U.status !== "aborted" && this.concurrent(u, t) && this.tx[t].status === "active") this.edge(u, t, t); } }
    }
  };
  MV.prototype.commit = function (t) {
    var T = this.tx[t], x;
    if (this.iso === "SI" || this.iso === "SSI") for (x in T.writes) { if ((this.ver[x] || []).some(function (v) { return v[1] > T.start && v[2] !== t; })) return this.abort(t, "write-write conflict on " + x + " (first committer wins)"); }
    if (this.iso === "SSI" && this.pivot(t)) return this.abort(t, "dangerous structure at commit");
    this.clock++; T.cts = this.clock; T.status = "committed";
    for (x in T.writes) { (this.ver[x] = this.ver[x] || []).push([T.writes[x], this.clock, t]); }
    this.log.push("T" + t + " COMMITS");
  };
  MV.prototype.final = function () { var o = {}, self = this; Object.keys(this.ver).sort().forEach(function (k) { var b = null; self.ver[k].forEach(function (v) { if (b === null || v[1] > b[1]) b = v; }); o[k] = b[0]; }); return o; };
  function mvPerms(a) { if (a.length <= 1) return [a.slice()]; var out = []; a.forEach(function (x, i) { mvPerms(a.slice(0, i).concat(a.slice(i + 1))).forEach(function (p) { out.push([x].concat(p)); }); }); return out; }
  function mvRun(init, progs, order, iso) { var db = new MV(init, iso); order.forEach(function (t) { db.step(t, progs[t]); }); return db; }
  function mvSerializable(init, progs, db) {
    var C = db.ids().filter(function (t) { return db.tx[t].status === "committed"; }), fin = JSON.stringify(db.final()), perms = mvPerms(C), i, j;
    for (i = 0; i < perms.length; i++) {
      var s = new MV(init, "SI"), reads = {}, ok = true;
      perms[i].forEach(function (t) { for (var k = 0; k <= progs[t].length; k++) s.step(t, progs[t]); reads[t] = s.tx[t].reads; });
      for (j = 0; j < C.length && ok; j++) if (JSON.stringify(reads[C[j]]) !== JSON.stringify(db.tx[C[j]].reads)) ok = false;
      if (ok && JSON.stringify(s.final()) === fin) return [true, perms[i]];
    }
    return [false, null];
  }
  window.DBMSLive.mvcc = function (init, progs, order, iso) {
    var db = mvRun(init, progs, order, iso), sr = mvSerializable(init, progs, db), st = {};
    db.ids().forEach(function (t) { st[t] = db.tx[t].status; });
    return { final: db.final(), status: st, log: db.log, ser: sr[0], perm: sr[1] };
  };
  var MV_SC = {
    "non-repeatable read": { init: { x: 100 }, progs: { 1: [["r", "x", "a"], ["r", "x", "b"]], 2: [["w", "x", 200, null]] }, order: [1, 2, 2, 1, 1], note: "T1 reads x twice while T2 changes x in between." },
    "lost update": { init: { x: 100 }, progs: { 1: [["r", "x", "a"], ["w", "x", ["a", 10], null]], 2: [["r", "x", "a"], ["w", "x", ["a", 20], null]] }, order: [1, 2, 1, 2, 1, 2], note: "Both read 100, T1 adds 10, T2 adds 20. A serial run would end at 130." },
    "write skew": { init: { d1: 1, d2: 1 }, progs: { 1: [["scan", "c"], ["w", "d1", 0, ["c", ">=", 2]]], 2: [["scan", "c"], ["w", "d2", 0, ["c", ">=", 2]]] }, order: [1, 2, 1, 2, 1, 2], note: "Two doctors on call; each goes off call only if two are on call. At least one must stay." },
    "phantom": { init: { a: 1 }, progs: { 1: [["scan", "c"], ["scan", "d"]], 2: [["w", "b", 1, null]] }, order: [1, 2, 2, 1, 1], note: "T1 counts rows with value 1 twice while T2 inserts a new row." },
    "read-only anomaly": { init: { x: 0, y: 0 }, progs: { 1: [["r", "y", "b"], ["w", "y", ["b", 20], null]], 2: [["r", "x", "a"], ["r", "y", "b"], ["w", "x", -11, null]], 3: [["r", "x", "a"], ["r", "y", "b"]] }, order: [2, 2, 1, 1, 1, 3, 3, 3, 2, 2], note: "T3 only reads, yet its view cannot fit any serial order together with T1 and T2." }
  };
  W.mvcclab = function (root) {
    var u = shell(root), st = {};
    st.s = select(u.bar, "Scenario", Object.keys(MV_SC), "write skew", draw);
    st.i = select(u.bar, "Isolation level", ["RC", "SI", "SSI"], "SI", draw);
    function draw() {
      var sc = MV_SC[st.s.value], rows = "";
      ["RC", "SI", "SSI"].forEach(function (iso) {
        var r = window.DBMSLive.mvcc(sc.init, sc.progs, sc.order, iso), stt = Object.keys(r.status).map(function (t) { return "T" + t + " " + r.status[t]; }).join(", ");
        rows += "<tr" + (iso === st.i.value ? ' style="font-weight:600"' : "") + "><td>" + iso + "</td><td>" + esc(JSON.stringify(r.final)) + "</td><td>" + esc(stt) + "</td><td>" + (r.ser ? "yes" : "NO (anomaly)") + "</td></tr>";
      });
      var cur = window.DBMSLive.mvcc(sc.init, sc.progs, sc.order, st.i.value);
      u.out.innerHTML = "<div style='font-size:.72rem;margin:.2rem 0'>" + esc(sc.note + " Initial: " + JSON.stringify(sc.init)) + "</div><pre style='font-size:.7rem;margin:.3rem 0;padding:.4rem .6rem;white-space:pre-wrap'>" + esc(cur.log.join("\n")) + "</pre><table style='font-size:.72rem'><tr><th>level</th><th>final state</th><th>transactions</th><th>serialisable outcome?</th></tr>" + rows + "</table>";
      u.info.innerHTML = "<span><b>" + esc(st.i.value) + " final</b>" + esc(JSON.stringify(cur.final)) + "</span><span><b>serialisable</b>" + (cur.ser ? "yes" : "no") + "</span>";
    }
    draw();
  };

  /* ======================= Chapter 11: ARIES crash and replay ======================= */
  function AR(init) {
    this.disk = {}; for (var p in init) this.disk[p] = [init[p], 0];
    this.log = []; this.stable = 0; this.master = 0; this.resetV();
  }
  AR.prototype.resetV = function () { this.bp = {}; this.att = {}; this.dpt = {}; };
  AR.prototype.app = function (r) { r.lsn = this.log.length + 1; this.log.push(r); return r.lsn; };
  AR.prototype.pg = function (p) { if (!this.bp[p]) this.bp[p] = this.disk[p].slice(); return this.bp[p]; };
  AR.prototype.flushLog = function (upto) { this.stable = upto === undefined ? this.log.length : Math.max(this.stable, Math.min(upto, this.log.length)); };
  AR.prototype.ent = function (t) { if (!this.att[t]) this.att[t] = { status: "U", last: 0 }; return this.att[t]; };
  AR.prototype.update = function (t, p, nw) {
    var pg = this.pg(p), e = this.ent(t), lsn = this.app({ type: "update", txn: t, prev: e.last, page: p, before: pg[0], after: nw });
    pg[0] = nw; pg[1] = lsn; if (this.dpt[p] === undefined) this.dpt[p] = lsn; e.last = lsn;
  };
  AR.prototype.commit = function (t) {
    var e = this.ent(t), lsn = this.app({ type: "commit", txn: t, prev: e.last }); e.last = lsn; e.status = "C"; this.flushLog(lsn);
    this.app({ type: "end", txn: t, prev: lsn }); delete this.att[t];
  };
  AR.prototype.abort = function (t) {
    var e = this.ent(t), lsn = this.app({ type: "abort", txn: t, prev: e.last }); e.last = lsn;
    var cur = lsn;
    while (cur) {
      var r = this.log[cur - 1];
      if (r.type === "update") {
        var pg = this.pg(r.page), l2 = this.app({ type: "clr", txn: t, prev: e.last, page: r.page, after: r.before, undo_next: r.prev });
        pg[0] = r.before; pg[1] = l2; if (this.dpt[r.page] === undefined) this.dpt[r.page] = l2; e.last = l2; cur = r.prev;
      } else if (r.type === "clr") cur = r.undo_next; else cur = r.prev;
    }
    this.app({ type: "end", txn: t, prev: e.last }); delete this.att[t];
  };
  AR.prototype.flushPage = function (p) {
    if (this.bp[p] && this.dpt[p] !== undefined) { this.flushLog(this.bp[p][1]); this.disk[p] = this.bp[p].slice(); delete this.dpt[p]; }
  };
  AR.prototype.checkpoint = function () {
    var b = this.app({ type: "begin_chkpt" }), a = {}, d = {}, k;
    for (k in this.att) a[k] = { status: this.att[k].status, last: this.att[k].last };
    for (k in this.dpt) d[k] = this.dpt[k];
    this.app({ type: "end_chkpt", att: a, dpt: d }); this.flushLog(); this.master = b;
  };
  AR.prototype.crash = function () { this.log = this.log.slice(0, this.stable); if (this.master > this.log.length) this.master = 0; this.resetV(); };
  AR.prototype.recover = function () {
    var tr = { redo: [], undo: [] }, att = {}, dpt = {}, start = 1, k, i, r, self = this;
    if (this.master) {
      start = this.master;
      var end = null; for (i = this.master; i < this.log.length; i++) if (this.log[i].type === "end_chkpt") { end = this.log[i]; break; }
      for (k in end.att) att[k] = { status: end.att[k].status, last: end.att[k].last };
      for (k in end.dpt) dpt[k] = end.dpt[k];
    }
    for (i = start - 1; i < this.log.length; i++) {
      r = this.log[i]; if (r.type === "begin_chkpt" || r.type === "end_chkpt") continue;
      if (r.type === "end") { delete att[r.txn]; continue; }
      if (!att[r.txn]) att[r.txn] = { status: "U", last: 0 };
      att[r.txn].last = r.lsn; if (r.type === "commit") att[r.txn].status = "C";
      if ((r.type === "update" || r.type === "clr") && dpt[r.page] === undefined) dpt[r.page] = r.lsn;
    }
    this.att = att; this.dpt = dpt;
    Object.keys(att).map(Number).sort(function (a, b) { return a - b; }).forEach(function (t) { if (att[t].status === "C") { self.app({ type: "end", txn: t, prev: att[t].last }); delete att[t]; } });
    var al = {}; for (k in att) al[k] = att[k].last; var dd = {}; for (k in dpt) dd[k] = dpt[k];
    tr.analysis = { att: al, dpt: dd };
    var recs = Object.keys(dpt).map(function (p) { return dpt[p]; });
    if (recs.length) {
      var m = Math.min.apply(null, recs); tr.redoStart = m;
      for (i = m - 1; i < this.log.length; i++) {
        r = this.log[i]; if (r.type !== "update" && r.type !== "clr") continue;
        var p = r.page;
        if (dpt[p] === undefined || dpt[p] > r.lsn) { tr.redo.push([r.lsn, p, "skip: not dirty at crash"]); continue; }
        var pg = this.pg(p);
        if (pg[1] >= r.lsn) { tr.redo.push([r.lsn, p, "skip: pageLSN " + pg[1] + " >= LSN"]); continue; }
        pg[0] = r.after; pg[1] = r.lsn; tr.redo.push([r.lsn, p, "REDO"]);
      }
    }
    var toUndo = {}; for (k in att) toUndo[k] = att[k].last;
    while (Object.keys(toUndo).length) {
      var t = null; Object.keys(toUndo).forEach(function (x) { if (t === null || toUndo[x] > toUndo[t] || (toUndo[x] === toUndo[t] && +x < +t)) t = x; });
      var cur = toUndo[t]; t = +t;
      if (cur === 0) { this.app({ type: "end", txn: t, prev: att[t].last }); delete toUndo[t]; continue; }
      r = this.log[cur - 1];
      if (r.type === "update") {
        var pg2 = this.pg(r.page), lsn = this.app({ type: "clr", txn: t, prev: att[t].last, page: r.page, after: r.before, undo_next: r.prev });
        pg2[0] = r.before; pg2[1] = lsn; att[t].last = lsn; if (this.dpt[r.page] === undefined) this.dpt[r.page] = lsn;
        tr.undo.push([lsn, t, r.page, r.before, r.prev]); toUndo[t] = r.prev;
      } else if (r.type === "clr") toUndo[t] = r.undo_next; else toUndo[t] = r.prev;
    }
    return tr;
  };
  AR.prototype.state = function () { var s = {}, p; for (p in this.disk) s[p] = this.disk[p][0]; for (p in this.bp) s[p] = this.bp[p][0]; return s; };
  function arFmt(r) {
    var t = r.type, pad = function (n) { n = String(n); while (n.length < 3) n = " " + n; return n; };
    if (t === "update") return pad(r.lsn) + " update T" + r.txn + " page " + r.page + ": " + r.before + " -> " + r.after + "  prevLSN=" + r.prev;
    if (t === "clr") return pad(r.lsn) + " CLR    T" + r.txn + " page " + r.page + ": restore " + r.after + "  undoNext=" + r.undo_next;
    if (t === "commit" || t === "abort" || t === "end") { var nm = t; while (nm.length < 6) nm += " "; return pad(r.lsn) + " " + nm + " T" + r.txn + "  prevLSN=" + r.prev; }
    if (t === "begin_chkpt") return pad(r.lsn) + " begin_checkpoint";
    var pyd = function (o, q) { var ks = Object.keys(o).sort(); return "{" + ks.map(function (k) { return (q ? "'" + k + "'" : k) + ": " + (q ? o[k] : o[k].last); }).join(", ") + "}"; };
    return pad(r.lsn) + " end_checkpoint  ATT=" + pyd(r.att, false) + "  DPT=" + pyd(r.dpt, true);
  }
  function arOracle(log, init) {
    var won = {}, s = {}, k; log.forEach(function (r) { if (r.type === "commit") won[r.txn] = 1; });
    for (k in init) s[k] = init[k];
    log.forEach(function (r) { if (r.type === "update" && won[r.txn]) s[r.page] = r.after; });
    return s;
  }
  function arRun(init, script, upto) {
    var db = new AR(init), n = upto === undefined ? script.length : upto;
    for (var i = 0; i < n; i++) {
      var s = script[i], k = s[0];
      if (k === "u") db.update(s[1], s[2], s[3]); else if (k === "c") db.commit(s[1]); else if (k === "a") db.abort(s[1]);
      else if (k === "f") db.flushPage(s[1]); else if (k === "k") db.checkpoint(); else if (k === "l") db.flushLog();
    }
    var preLog = db.log.length; db.crash();
    var stableLog = db.log.map(arFmt), disk = JSON.parse(JSON.stringify(db.disk)), oracle = arOracle(db.log, init);
    var tr = db.recover();
    return { stableLog: stableLog, disk: disk, analysis: tr.analysis, redoStart: tr.redoStart, redo: tr.redo, undo: tr.undo, fullLog: db.log.map(arFmt), state: db.state(), oracle: oracle, lost: preLog - stableLog.length };
  }
  window.DBMSLive = window.DBMSLive || {};
  window.DBMSLive.aries = arRun;
  var AR_INIT = { A: 10, B: 20, C: 30, D: 40 };
  var AR_PRE = {
    "chapter example (steal, fuzzy checkpoint, loser T3)": [["u", 1, "A", 11], ["u", 2, "C", 31], ["f", "A"], ["k"], ["u", 1, "B", 21], ["c", 1], ["u", 3, "D", 41], ["u", 2, "C", 32], ["f", "C"], ["l"], ["u", 3, "A", 12]],
    "no-force: committed, pages never flushed": [["u", 1, "A", 11], ["u", 1, "B", 21], ["c", 1], ["u", 2, "C", 31], ["c", 2]],
    "rollback before the crash (CLRs are redone)": [["u", 1, "A", 11], ["u", 1, "B", 21], ["a", 1], ["u", 2, "C", 31], ["l"], ["u", 2, "D", 41]],
    "dirty pages flushed, nobody committed (all undone)": [["u", 1, "A", 11], ["u", 2, "B", 21], ["f", "A"], ["f", "B"], ["u", 1, "C", 31], ["l"]]
  };
  W.crashreplay = function (root) {
    var u = shell(root), st = {};
    st.p = select(u.bar, "Scenario", Object.keys(AR_PRE), Object.keys(AR_PRE)[0], function () { st.k.max = AR_PRE[st.p.value].length; st.k.value = st.k.max; st.k.dispatchEvent(new Event("input")); });
    st.k = slider(u.bar, "Crash after this many operations", 0, AR_PRE[st.p.value].length, 1, AR_PRE[st.p.value].length, function (v) { return v; }, draw);
    function draw() {
      var sc = AR_PRE[st.p.value], n = +st.k.value, r = arRun(AR_INIT, sc, n), ok = JSON.stringify(r.state) === JSON.stringify(r.oracle);
      var ops = sc.slice(0, n).map(function (s) { return s[0] === "u" ? "T" + s[1] + " writes " + s[2] + "=" + s[3] : s[0] === "c" ? "T" + s[1] + " commits" : s[0] === "a" ? "T" + s[1] + " aborts" : s[0] === "f" ? "flush page " + s[1] : s[0] === "k" ? "checkpoint" : "flush log"; });
      var redoTxt = r.redo.length ? r.redo.map(function (x) { return "LSN " + x[0] + " page " + x[1] + ": " + x[2]; }).join("\n") : "(dirty page table empty: nothing to redo)";
      var undoTxt = r.undo.length ? r.undo.map(function (x) { return "CLR " + x[0] + ": T" + x[1] + " restores page " + x[2] + " to " + x[3] + " (undoNext " + x[4] + ")"; }).join("\n") : "(no loser transactions)";
      var box = function (t, b) { return "<div style='flex:1;min-width:15rem;margin:.2rem .5rem .2rem 0'><b style='font-size:.72rem'>" + esc(t) + "</b><pre style='font-size:.66rem;margin:.15rem 0;padding:.35rem .5rem;white-space:pre-wrap'>" + esc(b) + "</pre></div>"; };
      u.out.innerHTML = "<div style='font-size:.72rem;margin:.2rem 0'>Operations before the crash: " + esc(ops.join("; ") || "none") + (r.lost ? ". <b>" + r.lost + " unflushed log record(s) are lost.</b>" : "") + "</div><div style='display:flex;flex-wrap:wrap'>" +
        box("Stable log at the crash", r.stableLog.join("\n") || "(empty)") + box("Disk at the crash [value, pageLSN]", JSON.stringify(r.disk)) +
        box("Analysis: txn table (txn: lastLSN) and dirty pages (page: recLSN)", JSON.stringify(r.analysis.att) + "\n" + JSON.stringify(r.analysis.dpt)) + box("Redo pass" + (r.redoStart ? " (from LSN " + r.redoStart + ")" : ""), redoTxt) + box("Undo pass", undoTxt) + "</div>";
      u.info.innerHTML = "<span><b>state after recovery</b>" + esc(JSON.stringify(r.state)) + "</span><span><b>committed work only</b>" + esc(JSON.stringify(r.oracle)) + "</span><span><b>match</b>" + (ok ? "yes" : "NO") + "</span>";
    }
    draw();
  };

  /* ======================= Chapter 12: hash ring and quorums ======================= */
  function dFmix(h) {
    h = h >>> 0; h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0; h ^= h >>> 16; return h >>> 0;
  }
  function dRing(n, vn) {
    var pts = [], i, v;
    for (i = 0; i < n; i++) for (v = 0; v < vn; v++) pts.push([dFmix((dFmix((Math.imul(i, 7919) + 13) >>> 0) ^ Math.imul(v + 1, 0x9e3779b1)) >>> 0), i]);
    pts.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); return pts;
  }
  function dOwner(pts, key) {
    var h = dFmix(((Math.imul(key, 2654435761 | 0) + 17) >>> 0)), lo = 0, hi = pts.length;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (pts[mid][0] >= h) hi = mid; else lo = mid + 1; }
    return lo === pts.length ? pts[0][1] : pts[lo][1];
  }
  function dStats(n, vn, keys) {
    var pts = dRing(n, vn), load = [], i, k; for (i = 0; i < n; i++) load.push(0);
    for (k = 0; k < keys; k++) load[dOwner(pts, k)]++;
    var avg = keys / n; return { load: load, max: Math.max.apply(null, load) / avg, min: Math.min.apply(null, load) / avg };
  }
  function dMoved(n, vn, keys) {
    var a = dRing(n, vn), b = dRing(n + 1, vn), c = 0, k; for (k = 0; k < keys; k++) if (dOwner(a, k) !== dOwner(b, k)) c++; return c / keys;
  }
  function dAvail(N, k, p) {
    var s = 0, i, c = function (n, r) { var x = 1, j; for (j = 1; j <= r; j++) x = x * (n - r + j) / j; return Math.round(x); };
    for (i = k; i <= N; i++) s += c(N, i) * Math.pow(p, i) * Math.pow(1 - p, N - i); return s;
  }
  window.DBMSLive.ring = function (n, vn, keys) { var s = dStats(n, vn, keys); return { load: s.load, max: s.max, min: s.min, moved: dMoved(n, vn, keys) }; };
  window.DBMSLive.avail = dAvail;
  W.ringquorum = function (root) {
    var u = shell(root), st = {}, KEYS = 20000;
    st.n = slider(u.bar, "Servers n", 2, 20, 1, 10, function (v) { return v; }, draw);
    st.v = slider(u.bar, "Virtual nodes per server", 0, 8, 1, 4, function (v) { return Math.pow(2, v); }, draw);
    st.N = slider(u.bar, "Replicas N", 1, 9, 1, 5, function (v) { return v; }, draw);
    st.R = slider(u.bar, "Read quorum R", 1, 9, 1, 3, function (v) { return v; }, draw);
    st.W = slider(u.bar, "Write quorum W", 1, 9, 1, 3, function (v) { return v; }, draw);
    st.p = slider(u.bar, "Replica uptime p", 0.5, 0.999, 0.001, 0.99, function (v) { return v.toFixed(3); }, draw);
    function draw() {
      var n = +st.n.value, vn = Math.pow(2, +st.v.value), s = dStats(n, vn, KEYS), mv = dMoved(n, vn, KEYS);
      var N = +st.N.value, R = Math.min(+st.R.value, N), Wq = Math.min(+st.W.value, N), p = +st.p.value;
      var rows = s.load.map(function (x, i) { return ["server " + i, x, "#2b6cb0"]; });
      var ar = dAvail(N, R, p), aw = dAvail(N, Wq, p);
      u.out.innerHTML = "<p style='margin:.3rem 0 .1rem;font-size:.72rem'><b>Keys per server</b> (" + commas(KEYS) + " keys, consistent hashing)</p>" + bars(rows, Math.max.apply(null, s.load)) +
        "<p style='margin:.5rem 0 .1rem;font-size:.72rem'><b>Quorums</b>: N=" + N + ", R=" + R + ", W=" + Wq + " (values above N are clipped to N)</p><pre style='font-size:.7rem;margin:.2rem 0;padding:.4rem .6rem;white-space:pre-wrap'>" +
        esc("R + W = " + (R + Wq) + (R + Wq > N ? " > " : " <= ") + N + ": every read quorum " + (R + Wq > N ? "MUST" : "need NOT") + " overlap every write quorum\nread quorum available with probability " + ar.toFixed(6) + "\nwrite quorum available with probability " + aw.toFixed(6)) + "</pre>";
      u.info.innerHTML = "<span><b>busiest / average</b>" + s.max.toFixed(3) + "</span><span><b>lightest / average</b>" + s.min.toFixed(3) + "</span><span><b>keys moved if one server joins</b>" + (100 * mv).toFixed(2) + "% (ideal " + (100 / (n + 1)).toFixed(2) + "%)</span><span><b>hash mod n would move</b>" + (100 * n / (n + 1)).toFixed(2) + "%</span>";
    }
    draw();
  };


  /* ======================= Chapter 13: CRDT lab ======================= */
  function mulberry(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= (t + Math.imul(t ^ (t >>> 7), t | 61)) >>> 0; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  var CR = {
    g: {
      mk: function () { return { c: [0, 0, 0] }; },
      inc: function (s, i, k) { s.c[i] += k; },
      merge: function (a, b) { return { c: a.c.map(function (x, i) { return Math.max(x, b.c[i]); }) }; },
      value: function (s) { return s.c[0] + s.c[1] + s.c[2]; }, key: function (s) { return JSON.stringify(s.c); }
    },
    lww: {
      mk: function () { return { t: [0, -1, null] }; },
      better: function (x, y) { if (x[0] !== y[0]) return x[0] > y[0] ? x : y; if (x[1] !== y[1]) return x[1] > y[1] ? x : y; return String(x[2]) >= String(y[2]) ? x : y; },
      set: function (s, ts, rid, v) { s.t = CR.lww.better(s.t, [ts, rid, v]); },
      merge: function (a, b) { return { t: CR.lww.better(a.t, b.t) }; },
      value: function (s) { return s.t[2]; }, key: function (s) { return JSON.stringify(s.t); }
    },
    or: {
      mk: function () { return { adds: {}, tomb: {} }; },
      add: function (s, x, tag) { s.adds[x + "|" + tag] = 1; },
      remove: function (s, x) { Object.keys(s.adds).forEach(function (k) { if (k.split("|")[0] === x) s.tomb[k] = 1; }); },
      merge: function (a, b) { var r = CR.or.mk(), k; for (k in a.adds) r.adds[k] = 1; for (k in b.adds) r.adds[k] = 1; for (k in a.tomb) r.tomb[k] = 1; for (k in b.tomb) r.tomb[k] = 1; return r; },
      value: function (s) { var o = {}; Object.keys(s.adds).forEach(function (k) { if (!s.tomb[k]) o[k.split("|")[0]] = 1; }); return Object.keys(o).sort(); },
      key: function (s) { return JSON.stringify([Object.keys(s.adds).sort(), Object.keys(s.tomb).sort()]); }
    },
    nv: {
      mk: function () { return { s: {} }; },
      add: function (s, x) { s.s[x] = 1; }, remove: function (s, x) { delete s.s[x]; },
      merge: function (a, b) { var r = { s: {} }, k; for (k in a.s) r.s[k] = 1; for (k in b.s) r.s[k] = 1; return r; },
      value: function (s) { return Object.keys(s.s).sort(); }, key: function (s) { return JSON.stringify(Object.keys(s.s).sort()); }
    }
  };
  var CR_KINDS = ["g-counter: page views", "OR-set: concurrent add and remove", "OR-set: remove while others are stale", "naive set: remove while others are stale", "LWW register: skewed clocks"];
  function crStart(kind) {
    var T, r, i;
    if (kind === CR_KINDS[0]) { T = CR.g; r = [T.mk(), T.mk(), T.mk()]; T.inc(r[0], 0, 5); T.inc(r[1], 1, 3); T.inc(r[2], 2, 4); T.inc(r[0], 0, 2); return [T, r]; }
    if (kind === CR_KINDS[4]) { T = CR.lww; r = [T.mk(), T.mk(), T.mk()]; T.set(r[0], 100, 0, "A"); T.set(r[1], 99, 1, "B (really later)"); T.set(r[2], 90, 2, "C"); return [T, r]; }
    if (kind.indexOf("OR-set") === 0) {
      T = CR.or; r = [T.mk(), T.mk(), T.mk()]; T.add(r[0], "milk", "t0"); r[1] = T.merge(r[1], r[0]); r[2] = T.merge(r[2], r[0]);
      if (kind === CR_KINDS[1]) { T.remove(r[0], "milk"); T.add(r[1], "milk", "t1"); T.add(r[2], "eggs", "t2"); } else { T.remove(r[0], "milk"); T.add(r[2], "eggs", "t2"); }
      return [T, r];
    }
    T = CR.nv; r = [T.mk(), T.mk(), T.mk()]; T.add(r[0], "milk"); r[1] = T.merge(r[1], r[0]); r[2] = T.merge(r[2], r[0]); T.remove(r[0], "milk"); T.add(r[2], "eggs"); return [T, r];
  }
  function crLab(kind, seed, steps) {
    var sr = crStart(kind), T = sr[0], reps = sr[1], rnd = mulberry(seed), log = [], k, i, j;
    var initial = reps.map(function (s) { return T.value(s); });
    for (k = 0; k < steps; k++) { i = Math.floor(rnd() * 3); j = (i + 1 + Math.floor(rnd() * 2)) % 3; reps[i] = T.merge(reps[i], reps[j]); log.push([i, j]); }
    var keys = {}; reps.forEach(function (s) { keys[T.key(s)] = 1; });
    var fin = reps[0]; fin = T.merge(fin, reps[1]); fin = T.merge(fin, reps[2]);
    return { initial: initial, log: log, now: reps.map(function (s) { return T.value(s); }), equal: Object.keys(keys).length === 1, final: T.value(fin) };
  }
  window.DBMSLive = window.DBMSLive || {};
  window.DBMSLive.crdt = crLab;
  W.crdtlab = function (root) {
    var u = shell(root), st = {};
    st.k = select(u.bar, "Data type and scenario", CR_KINDS, CR_KINDS[1], draw);
    st.seed = slider(u.bar, "Message order (random seed)", 0, 99, 1, 3, function (v) { return v; }, draw);
    st.n = slider(u.bar, "Merge steps so far", 0, 12, 1, 3, function (v) { return v; }, draw);
    function draw() {
      var r = crLab(st.k.value, +st.seed.value, +st.n.value), show = function (v) { return JSON.stringify(v); };
      var rows = [0, 1, 2].map(function (i) { return "replica " + i + ":  start " + show(r.initial[i]) + "   now " + show(r.now[i]); }).join("\n");
      var lg = r.log.length ? r.log.map(function (p, k) { return (k + 1) + ". replica " + p[0] + " merges the state of replica " + p[1]; }).join("\n") : "(no merges yet: each replica only knows its own updates)";
      u.out.innerHTML = "<pre style='font-size:.7rem;margin:.3rem 0;padding:.4rem .6rem;white-space:pre-wrap'>" + esc(rows) + "</pre><pre style='font-size:.66rem;margin:.3rem 0;padding:.4rem .6rem;white-space:pre-wrap'>" + esc(lg) + "</pre>";
      u.info.innerHTML = "<span><b>replicas identical now</b>" + (r.equal ? "yes" : "not yet") + "</span><span><b>after everyone exchanges everything</b>" + esc(show(r.final)) + "</span>";
    }
    draw();
  };

  /* ======================= Chapter 14: compression and scan-cost explorer ======================= */
  function cBits(d) { var b = 0; while (Math.pow(2, b) < d) b++; return Math.max(1, b); }
  function cSizes(n, d, order, L) {
    var runs = order === "random" ? 1 + (n - 1) * (1 - 1 / d) : order === "sorted" ? d : Math.ceil(n / L);
    return { raw: 4 * n, dictionary: Math.ceil(n * cBits(d) / 8) + 4 * d, rle: 8 * runs, runs: runs };
  }
  function cZone(n, B, s, order) {
    var nb = Math.ceil(n / B);
    if (order === "sorted") return Math.min(nb, Math.ceil(s * nb) + (s > 0 ? 1 : 0));
    return nb * (1 - Math.pow(1 - s, B));
  }
  window.DBMSLive.colsizes = cSizes; window.DBMSLive.zone = cZone;
  W.columnar = function (root) {
    var u = shell(root), st = {};
    st.n = slider(u.bar, "Rows n (log scale)", 3, 10, 0.1, 7, function (v) { return commas(logmap(v)); }, draw);
    st.d = slider(u.bar, "Distinct values d (log scale)", 0.3, 7, 0.1, 1.2, function (v) { return commas(Math.max(2, logmap(v))); }, draw);
    st.o = select(u.bar, "Row order in the file", ["random", "sorted", "clustered"], "random", draw);
    st.L = slider(u.bar, "Run length if clustered (log)", 0, 4, 0.1, 1.7, function (v) { return commas(logmap(v)); }, draw);
    st.m = slider(u.bar, "Table has m columns", 2, 100, 1, 20, function (v) { return v; }, draw);
    st.k = slider(u.bar, "Query reads k columns", 1, 20, 1, 3, function (v) { return v; }, draw);
    st.s = slider(u.bar, "Fraction of rows matching a range filter (log)", -5, 0, 0.1, -2, function (v) { return (100 * Math.pow(10, v)).toPrecision(2) + "%"; }, draw);
    st.b = select(u.bar, "Rows per zone-map block", ["100", "1000", "10000"], "1000", draw);
    function draw() {
      var n = logmap(+st.n.value), d = Math.min(Math.max(2, logmap(+st.d.value)), n), o = st.o.value, L = Math.min(logmap(+st.L.value), n), m = +st.m.value, k = Math.min(+st.k.value, m), s = Math.pow(10, +st.s.value), B = +st.b.value;
      var z = cSizes(n, d, o, L), mx = Math.max(z.raw, z.dictionary, z.rle);
      var best = [["raw", z.raw], ["dictionary", z.dictionary], ["run-length", z.rle]].sort(function (a, b) { return a[1] - b[1]; })[0];
      var nb = Math.ceil(n / B), zs = cZone(n, B, s, "sorted"), zr = cZone(n, B, s, "random");
      var rowBytes = 8 * m * n, colBytes = 8 * k * n;
      u.out.innerHTML = "<p style='margin:.3rem 0 .1rem;font-size:.72rem'><b>One column of " + commas(n) + " integers</b> (" + commas(d) + " distinct, " + o + ", about " + commas(z.runs) + " runs), bytes</p>" +
        bars([["raw (4 bytes per value)", z.raw, "#718096"], ["dictionary + bit-packing", z.dictionary, "#2b6cb0"], ["run-length (8 bytes per run)", z.rle, "#2f855a"]], mx) +
        "<p style='margin:.5rem 0 .1rem;font-size:.72rem'><b>Bytes read by a query</b> that needs " + k + " of " + m + " eight-byte columns</p>" +
        bars([["row store (reads whole rows)", rowBytes, "#dd6b20"], ["column store, uncompressed", colBytes, "#2b6cb0"], ["column store, if every column compresses like the one above", colBytes * best[1] / z.raw, "#2f855a"]], rowBytes);
      u.info.innerHTML = "<span><b>best encoding</b>" + best[0] + " (" + (z.raw / best[1]).toFixed(1) + "x smaller)</span><span><b>column store reads</b>" + (rowBytes / colBytes).toFixed(1) + "x less than a row store</span><span><b>zone map, sorted data</b>" + zs.toFixed(0) + " of " + commas(nb) + " blocks</span><span><b>zone map, random data</b>" + zr.toFixed(1) + " of " + commas(nb) + " blocks</span>";
    }
    draw();
  };

  /* ======================= Chapter 15: IVF search in 2-D ======================= */
  var AN = { N: 1500, NC: 12, NQ: 50 }, anCache = {};
  function anMake(spread) {
    var r = mulberry(7), C = [], P = [], Q = [], i, c, p;
    for (i = 0; i < AN.NC; i++) { var cx = r() * 100; C.push([cx, r() * 100]); }
    for (i = 0; i < AN.N; i++) { c = C[Math.floor(r() * AN.NC)]; var a = c[0] + (r() + r() + r() - 1.5) * spread; P.push([a, c[1] + (r() + r() + r() - 1.5) * spread]); }
    for (i = 0; i < AN.NQ; i++) { p = P[Math.floor(r() * AN.N)]; var b = p[0] + (r() - 0.5) * spread * 0.5; Q.push([b, p[1] + (r() - 0.5) * spread * 0.5]); }
    return { P: P, Q: Q };
  }
  function anD2(a, b) { return (a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]); }
  function anNear(c, p) { var b = 0, bd = anD2(c[0], p), j, dj; for (j = 1; j < c.length; j++) { dj = anD2(c[j], p); if (dj < bd) { b = j; bd = dj; } } return b; }
  function anKmeans(P, k) {
    var n = P.length, cen = [], j, it, i, sx, sy, cnt, lists = [];
    for (j = 0; j < k; j++) cen.push(P[j * Math.floor(n / k)]);
    for (it = 0; it < 10; it++) {
      sx = []; sy = []; cnt = [];
      for (j = 0; j < k; j++) { sx.push(0); sy.push(0); cnt.push(0); }
      for (i = 0; i < n; i++) { j = anNear(cen, P[i]); sx[j] += P[i][0]; sy[j] += P[i][1]; cnt[j]++; }
      cen = cen.map(function (c, j) { return cnt[j] ? [sx[j] / cnt[j], sy[j] / cnt[j]] : c; });
    }
    for (j = 0; j < k; j++) lists.push([]);
    for (i = 0; i < n; i++) lists[anNear(cen, P[i])].push(i);
    return { cen: cen, lists: lists };
  }
  function cmpD(P, q) { return function (a, b) { return (anD2(P[a], q) - anD2(P[b], q)) || (a - b); }; }
  function annRun(spread, nlist, nprobe, k, qi) {
    var key = spread + "/" + nlist, D = anCache.data && anCache.data.s === spread ? anCache.data : (anCache.data = { s: spread, v: anMake(spread) });
    var P = D.v.P, Q = D.v.Q, KM = anCache[key] && anCache[key].s === spread ? anCache[key] : (anCache[key] = { s: spread, v: anKmeans(P, nlist) });
    var cen = KM.v.cen, lists = KM.v.lists, all = [], i;
    for (i = 0; i < AN.N; i++) all.push(i);
    function one(q) {
      var ord = cen.map(function (c, j) { return j; }).sort(function (a, b) { return (anD2(cen[a], q) - anD2(cen[b], q)) || (a - b); }).slice(0, nprobe), cand = [];
      ord.forEach(function (j) { cand = cand.concat(lists[j]); });
      var got = cand.slice().sort(cmpD(P, q)).slice(0, k), exact = all.slice().sort(cmpD(P, q)).slice(0, k), hit = 0;
      got.forEach(function (g) { if (exact.indexOf(g) >= 0) hit++; });
      return { order: ord, got: got, exact: exact, comps: nlist + cand.length, recall: hit / k };
    }
    var o = one(Q[qi]), rs = 0, cs = 0, t;
    for (i = 0; i < AN.NQ; i++) { t = one(Q[i]); rs += t.recall; cs += t.comps; }
    return { probed: o.order, got: o.got, exact: o.exact, comps: o.comps, recall: o.recall, avgRecall: rs / AN.NQ, avgComps: cs / AN.NQ };
  }
  window.DBMSLive.ann = annRun;
  W.ann = function (root) {
    var u = shell(root), st = {};
    st.sp = slider(u.bar, "Cluster spread", 5, 40, 1, 25, function (v) { return v; }, draw);
    st.nl = slider(u.bar, "Lists nlist (k-means clusters)", 2, 64, 1, 16, function (v) { return v; }, draw);
    st.np = slider(u.bar, "Lists probed nprobe", 1, 64, 1, 1, function (v) { return v; }, draw);
    st.k = slider(u.bar, "Neighbours k", 1, 20, 1, 10, function (v) { return v; }, draw);
    st.q = slider(u.bar, "Query number", 0, 49, 1, 0, function (v) { return v; }, draw);
    function draw() {
      var sp = +st.sp.value, nl = +st.nl.value, np = Math.min(+st.np.value, nl), k = +st.k.value, qi = +st.q.value;
      var r = annRun(sp, nl, np, k, qi), D = anCache.data.v, KM = anCache[sp + "/" + nl].v, P = D.P, q = D.Q[qi], i, s = "", inP = {}, gotS = {}, exS = {};
      r.probed.forEach(function (j) { KM.lists[j].forEach(function (x) { inP[x] = 1; }); });
      r.got.forEach(function (x) { gotS[x] = 1; }); r.exact.forEach(function (x) { exS[x] = 1; });
      function X(v) { return (6 + v * 4.1).toFixed(1); }
      for (i = 0; i < P.length; i++) s += '<circle cx="' + X(P[i][0]) + '" cy="' + X(100 - P[i][1]) + '" r="1.4" fill="' + (inP[i] ? "#2b6cb0" : "#a0aec0") + '" opacity="' + (inP[i] ? 0.8 : 0.45) + '"/>';
      r.exact.forEach(function (x) { s += '<circle cx="' + X(P[x][0]) + '" cy="' + X(100 - P[x][1]) + '" r="4.5" fill="none" stroke="#2f855a" stroke-width="1.6"/>'; });
      r.got.forEach(function (x) { s += '<circle cx="' + X(P[x][0]) + '" cy="' + X(100 - P[x][1]) + '" r="2.4" fill="#dd6b20"/>'; });
      KM.cen.forEach(function (c, j) { s += '<rect x="' + (X(c[0]) - 2.5) + '" y="' + (X(100 - c[1]) - 2.5) + '" width="5" height="5" fill="' + (r.probed.indexOf(j) >= 0 ? "#2b6cb0" : "#4a5568") + '"/>'; });
      s += '<path d="M' + X(q[0]) + ' ' + (+X(100 - q[1]) - 7) + ' l2 5 5 .5 -4 3.5 1.2 5.5 -4.2 -3 -4.2 3 1.2 -5.5 -4 -3.5 5 -.5z" fill="#c53030"/>';
      u.out.innerHTML = '<svg viewBox="0 0 422 422" style="width:100%;max-width:30rem;background:rgba(128,128,128,.07);border-radius:.4rem" role="img" aria-label="Scatter plot of 1500 points with the query star, the probed lists in blue, the true neighbours ringed in green and the returned neighbours in orange">' + s + "</svg>" +
        '<p style="font-size:.7rem;margin:.2rem 0">Grey: points in lists that were not probed. Blue: probed lists. Small squares: list centroids. Green rings: the true k nearest neighbours. Orange dots: what the search returned. Red star: the query.</p>';
      u.info.innerHTML = "<span><b>this query: recall</b>" + (100 * r.recall).toFixed(0) + "% (" + Math.round(r.recall * k) + " of " + k + ")</span><span><b>this query: distance computations</b>" + r.comps + " of " + AN.N + " (" + (100 * r.comps / AN.N).toFixed(1) + "%)</span><span><b>average over 50 queries: recall</b>" + r.avgRecall.toFixed(3) + "</span><span><b>average computations</b>" + r.avgComps.toFixed(1) + " (" + (100 * r.avgComps / AN.N).toFixed(1) + "%)</span>";
    }
    draw();
  };

  /* ======================= Chapter 16: database chooser (rule-based) ======================= */
  var CH = {
    shapes: ["related records and transactions", "documents with a flexible shape", "key lookups and sessions", "analytic scans and reports", "similarity search over embeddings", "time-stamped events and metrics", "relationship traversals"],
    cons: ["strict (money, stock)", "read-your-writes is enough", "eventual is fine"],
    cands: ["single-node relational (PostgreSQL, MySQL)", "embedded (SQLite)", "distributed SQL (NewSQL)", "document store", "key-value store", "wide-column store", "columnar warehouse", "vector index or extension", "time-series database", "graph database"],
    base: [[5, 3, 4, 2, 1, 1, 1, 0, 0, 1], [3, 2, 2, 5, 3, 3, 1, 0, 0, 1], [2, 2, 2, 2, 5, 4, 0, 0, 1, 0], [2, 1, 1, 0, 0, 2, 5, 0, 2, 0], [2, 0, 0, 1, 1, 0, 1, 5, 0, 0], [2, 1, 1, 1, 1, 4, 3, 0, 5, 0], [2, 1, 0, 1, 0, 0, 0, 0, 0, 5]]
  };
  function chRecommend(shape, writes, gb, cons, regions) {
    var s = CH.base[shape].slice(), why = CH.cands.map(function () { return []; });
    function add(i, pts, reason) { s[i] += pts; why[i].push((pts > 0 ? "+" : "") + pts + " " + reason); }
    if (writes >= 20000) { [0, 1].forEach(function (i) { add(i, -2, "sustained writes of 20,000/s or more exceed one machine's comfortable range"); }); [2, 4, 5].forEach(function (i) { add(i, 2, "built to scale writes out"); }); }
    if (gb >= 10000) { [0, 1].forEach(function (i) { add(i, -2, "10 TB or more is beyond one node's comfort"); }); [2, 5, 6].forEach(function (i) { add(i, 1, "partitions data over many nodes"); }); }
    if (gb >= 1000) add(1, -3, "an embedded file database is the wrong tool at 1 TB or more");
    if (gb <= 10 && writes < 1000) { add(1, 2, "tiny and light: no server to run"); add(0, 1, "small enough that one node is plenty"); }
    if (cons === 0) { [2, 0].forEach(function (i) { add(i, 2, "strict consistency and transactions are native"); }); [3, 5].forEach(function (i) { add(i, -2, "strict multi-row consistency is limited or costly"); }); add(4, -1, "usually single-key atomicity only"); }
    if (cons === 2) [4, 5].forEach(function (i) { add(i, 1, "eventual consistency is acceptable, so availability can win"); });
    if (regions === 1) {
      if (cons === 0) { add(0, -2, "one primary region; cross-region writes pay the latency"); add(2, 2, "consensus replication across regions"); }
      else { add(5, 2, "multi-region, leaderless replication"); add(4, 1, "easy to replicate"); }
    }
    var order = CH.cands.map(function (c, i) { return i; }).sort(function (a, b) { return (s[b] - s[a]) || (a - b); });
    return order.map(function (i) { return [CH.cands[i], s[i], why[i]]; });
  }
  window.DBMSLive.chooser = chRecommend;
  W.chooser = function (root) {
    var u = shell(root), st = {};
    st.sh = select(u.bar, "Main workload", CH.shapes, CH.shapes[0], draw);
    st.w = slider(u.bar, "Writes per second (log scale)", 0, 6, 0.1, 2.3, function (v) { return commas(Math.round(Math.pow(10, v))); }, draw);
    st.g = slider(u.bar, "Data size in GB (log scale)", 0, 5, 0.1, 1.7, function (v) { return commas(Math.round(Math.pow(10, v))); }, draw);
    st.c = select(u.bar, "Consistency needed", CH.cons, CH.cons[0], draw);
    st.r = select(u.bar, "Users in several regions", ["no", "yes"], "no", draw);
    function draw() {
      var res = chRecommend(CH.shapes.indexOf(st.sh.value), Math.round(Math.pow(10, +st.w.value)), Math.round(Math.pow(10, +st.g.value)), CH.cons.indexOf(st.c.value), st.r.value === "yes" ? 1 : 0), top = res.slice(0, 5), mx = Math.max(top[0][1], 1), cols = ["#2f855a", "#2b6cb0", "#2b6cb0", "#718096", "#718096"];
      u.out.innerHTML = bars(top.map(function (r, i) { return [r[0], Math.max(r[1], 0), cols[i]]; }), mx) +
        "<p style='font-size:.72rem;margin:.4rem 0 .1rem'><b>Why " + esc(top[0][0]) + " leads</b> (starting points for the workload, then adjustments):</p><ul style='font-size:.72rem;margin:0 0 .3rem 1.2rem'>" +
        (top[0][2].length ? top[0][2].map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") : "<li>no adjustments apply: the workload shape alone decides</li>") + "</ul>";
      u.info.innerHTML = "<span><b>shortlist</b>" + esc(top[0][0].split(" (")[0]) + ", " + esc(top[1][0].split(" (")[0]) + ", " + esc(top[2][0].split(" (")[0]) + "</span><span><b>caution</b>a heuristic, not a benchmark: test the top two on your own data</span>";
    }
    draw();
  };

  /* ======================= Tools chapters: command table filter ======================= */
  function cmdFilter(rows, needle, cat) {
    var words = needle.toLowerCase().split(/\s+/).filter(Boolean), n = 0, flags = rows.map(function (r) {
      var ok = (!cat || r.cat === cat) && words.every(function (w) { return r.text.indexOf(w) >= 0; }); if (ok) n++; return ok;
    });
    return { flags: flags, count: n };
  }
  window.DBMSLive.cmdFilter = cmdFilter;
  W.cmdfilter = function (root) {
    var u = shell(root), tbl = null, el = root.nextElementSibling, rows = [], cats = {}, i;
    while (el && !tbl) { tbl = el.tagName === "TABLE" ? el : el.querySelector("table"); if (!tbl) el = el.nextElementSibling; }
    if (!tbl) { u.out.textContent = "(table not found)"; return; }
    var trs = [].slice.call(tbl.tBodies[0].rows), catCol = parseInt(root.getAttribute("data-cat-col") || "0", 10);
    trs.forEach(function (tr) { var c = tr.cells[catCol] ? tr.cells[catCol].textContent.trim() : ""; rows.push({ tr: tr, cat: c, text: tr.textContent.toLowerCase() }); cats[c] = 1; });
    var catNames = Object.keys(cats).sort(), box = document.createElement("input"), sel = document.createElement("select"), lab = document.createElement("label");
    box.type = "search"; box.placeholder = "search commands, e.g. index, wal, json"; box.setAttribute("aria-label", "Search commands"); box.style.cssText = "min-width:14rem;margin-right:.6rem";
    sel.setAttribute("aria-label", "Filter by category"); sel.innerHTML = '<option value="">all categories</option>' + catNames.map(function (c) { return "<option>" + esc(c) + "</option>"; }).join("");
    lab.textContent = "Command explorer "; lab.appendChild(box); lab.appendChild(sel); u.bar.appendChild(lab);
    function run() {
      var r = cmdFilter(rows, box.value, sel.value); rows.forEach(function (x, k) { x.tr.style.display = r.flags[k] ? "" : "none"; });
      u.info.innerHTML = "<span><b>showing</b>" + r.count + " of " + rows.length + " commands</span>";
    }
    box.addEventListener("input", run); sel.addEventListener("change", run); run();
  };

  window.MLLive.init();
})();
