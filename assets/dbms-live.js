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
  window.MLLive.init();
})();
