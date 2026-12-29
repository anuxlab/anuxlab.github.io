/* Live playgrounds for the Algorithms track. Vanilla JS + canvas, no libraries.
   Usage: <div class="ml-live" data-widget="algo-growth"></div>   (reuses the .ml-live styles) */
(function () {
  "use strict";
  var W = {}, C = "#0d9488";
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
  function slider(box, label, min, max, step, val, cb) {
    var d = el("label", "ml-live-ctl"), o = el("output"), i = el("input");
    i.type = "range"; i.min = min; i.max = max; i.step = step; i.value = val;
    d.append(label + " = ", o, i); box.appendChild(d);
    function f() { o.textContent = (+i.value); cb(+i.value); }
    i.addEventListener("input", f); return { run: f, get: function () { return +i.value; } };
  }
  function bars(cv, vals, labels, ylab) {            // vals are log10 magnitudes
    var g = cv.getContext("2d"), w = cv.width, h = cv.height, m = Math.max.apply(null, vals.concat([1]));
    g.clearRect(0, 0, w, h); g.fillStyle = getComputedStyle(document.body).color; g.font = "11px sans-serif";
    var bw = (w - 50) / vals.length;
    vals.forEach(function (v, i) {
      var bh = Math.max(0, v / m) * (h - 40);
      g.fillStyle = C; g.fillRect(40 + i * bw + 4, h - 22 - bh, bw - 8, bh);
      g.fillStyle = getComputedStyle(document.body).color; g.fillText(labels[i], 40 + i * bw + 4, h - 8);
    });
    g.fillText(ylab, 2, 12);
  }
  function lg(x) { return Math.log(x) / Math.LN10; }
  function lgFact(n) { return n < 2 ? 0 : (n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n)) / Math.LN10; }
  function sci(l) { return l < 7 ? String(Math.round(Math.pow(10, l))) : "10^" + l.toFixed(1); }

  W["algo-growth"] = function (box) {
    var ctl = el("div", "ml-live-controls"), cv = el("canvas", "ml-live-canvas"), info = el("div", "ml-live-info");
    cv.width = 620; cv.height = 230; box.append(ctl, cv, info);
    var names = ["log n", "n", "n log n", "n²", "n³", "2ⁿ", "n!"];
    var s = slider(ctl, "log₁₀ n", 0.3, 3, 0.05, 1.3, function (e) {
      var n = Math.max(2, Math.round(Math.pow(10, e))), l2 = Math.log2(n);
      var v = [lg(Math.max(l2, 1.0001)), lg(n), lg(n * l2), 2 * lg(n), 3 * lg(n), n * Math.log10(2), lgFact(n)];
      bars(cv, v, names, "log₁₀(operations)");
      info.innerHTML = "<span><b>n =</b>" + Math.round(n) + "</span>" + v.map(function (x, i) { return "<span><b>" + names[i] + "</b>" + sci(x) + "</span>"; }).join("");
    }); s.run();
  };

  W["algo-master"] = function (box) {
    var ctl = el("div", "ml-live-controls"), cv = el("canvas", "ml-live-canvas"), info = el("div", "ml-live-info");
    cv.width = 620; cv.height = 230; box.append(ctl, cv, info);
    var st = { a: 2, b: 2, k: 1 };
    function draw() {
      var p = Math.log(st.a) / Math.log(st.b), L = 11, v = [], lab = [], i;
      for (i = 0; i < L; i++) { v.push(lg(Math.pow(st.a, i) * Math.pow(Math.pow(st.b, 10 - i), st.k) + 1)); lab.push(i); }
      bars(cv, v, lab, "log₁₀(cost of level i), n = b¹⁰");
      var eq = Math.abs(st.k - p) < 1e-9, res;
      if (eq) res = "Case 2: Θ(n<sup>" + st.k + "</sup> log n)";
      else if (st.k < p) res = "Case 1 (leaves dominate): Θ(n<sup>" + p.toFixed(3) + "</sup>)";
      else res = "Case 3 (root dominates; regularity a/b<sup>k</sup> = " + (st.a / Math.pow(st.b, st.k)).toFixed(3) + " &lt; 1): Θ(n<sup>" + st.k + "</sup>)";
      info.innerHTML = "<span><b>T(n) =</b>" + st.a + "T(n/" + st.b + ") + n<sup>" + st.k + "</sup></span><span><b>p = log<sub>b</sub>a =</b>" + p.toFixed(3) + "</span><span><b>result</b>" + res + "</span>";
    }
    [["a", 1, 8, 1, 2], ["b", 2, 6, 1, 2], ["k", 0, 3, 0.5, 1]].forEach(function (c) { slider(ctl, c[0], c[1], c[2], c[3], c[4], function (x) { st[c[0]] = x; draw(); }); });
    draw();
  };

  W["algo-dynarray"] = function (box) {
    var ctl = el("div", "ml-live-controls"), cv = el("canvas", "ml-live-canvas"), info = el("div", "ml-live-info");
    cv.width = 620; cv.height = 90; box.append(ctl, cv, info);
    var s, c, copies, cost;
    function reset() { s = 0; c = 1; copies = 0; cost = 0; draw(); }
    function add() { if (s === c) { copies += s; cost += s; c *= 2; } s++; cost++; }
    function draw() {
      var g = cv.getContext("2d"), cw = Math.min(36, (cv.width - 10) / c);
      g.clearRect(0, 0, cv.width, cv.height);
      for (var i = 0; i < c; i++) { g.fillStyle = i < s ? C : "rgba(128,128,128,.25)"; g.fillRect(5 + i * cw, 20, cw - 2, 40); }
      info.innerHTML = "<span><b>size</b>" + s + "</span><span><b>capacity</b>" + c + "</span><span><b>elements copied</b>" + copies +
        "</span><span><b>total cost</b>" + cost + "</span><span><b>amortised</b>" + (s ? (cost / s).toFixed(3) : "–") + "</span><span><b>Φ = max(0, 2·size − cap)</b>" + Math.max(0, 2 * s - c) + "</span>";
    }
    [["append", 1], ["append ×10", 10], ["append ×100", 100]].forEach(function (b) {
      var x = el("button", "md-button ml-live-btn", b[0]); x.onclick = function () { if (c * 2 > 4096) return; for (var i = 0; i < b[1]; i++) add(); draw(); }; ctl.appendChild(x);
    });
    var r = el("button", "md-button ml-live-btn", "reset"); r.onclick = reset; ctl.appendChild(r); reset();
  };

  W["algo-karatsuba"] = function (box) {
    var ctl = el("div", "ml-live-controls"), info = el("div", "ml-live-info");
    var ix = el("input"), iy = el("input"), go = el("button", "md-button ml-live-btn", "multiply");
    ix.type = iy.type = "number"; ix.value = 1234; iy.value = 5678; ix.min = iy.min = 1; ix.max = iy.max = 99999999;
    ctl.append(el("span", "", "x = "), ix, el("span", "", " y = "), iy, go); box.append(ctl, info);
    function k(x, y, s) {
      if (x < 10 || y < 10) { s.n++; return x * y; }
      var m = Math.floor(Math.max(String(x).length, String(y).length) / 2), B = Math.pow(10, m);
      var a = Math.floor(x / B), b = x % B, c = Math.floor(y / B), d = y % B;
      var ac = k(a, c, s), bd = k(b, d, s), mid = k(a + b, c + d, s);
      return ac * B * B + (mid - ac - bd) * B + bd;
    }
    function run() {
      var x = Math.floor(+ix.value), y = Math.floor(+iy.value); if (!(x > 0 && y > 0)) { info.textContent = "enter positive integers"; return; }
      var m = Math.floor(Math.max(String(x).length, String(y).length) / 2), B = Math.pow(10, m), s = { n: 0 };
      var a = Math.floor(x / B), b = x % B, c = Math.floor(y / B), d = y % B, r = k(x, y, s);
      var ac = a * c, bd = b * d, pm = (a + b) * (c + d), L = Math.max(String(x).length, String(y).length);
      info.innerHTML = "<span><b>split B = 10^" + m + "</b>a=" + a + ", b=" + b + ", c=" + c + ", d=" + d + "</span><span><b>ac</b>" + ac + "</span><span><b>bd</b>" + bd +
        "</span><span><b>(a+b)(c+d)</b>" + pm + "</span><span><b>ad+bc</b>" + (pm - ac - bd) + "</span><span><b>result</b>" + r + (r === x * y ? " ✓" : " ✗") +
        "</span><span><b>digit products (Karatsuba)</b>" + s.n + "</span><span><b>schoolbook</b>" + (String(x).length * String(y).length) + "</span>";
    }
    go.onclick = run; ix.onchange = iy.onchange = run; run();
  };

  W["algo-search"] = function (box) {
    var ctl = el("div", "ml-live-controls"), cv = el("canvas", "ml-live-canvas"), info = el("div", "ml-live-info");
    cv.width = 640; cv.height = 110; box.append(ctl, cv, info);
    var N = 64, alg = el("select"), dat = el("select"), tgt, a = [];
    [["Linear", "linear"], ["Binary", "binary"], ["Jump", "jump"], ["Interpolation", "interp"], ["Exponential", "expo"]].forEach(function (o) { alg.add(new Option(o[0], o[1])); });
    [["uniform keys", "u"], ["quadratic keys", "q"], ["exponential keys", "e"]].forEach(function (o) { dat.add(new Option(o[0], o[1])); });
    ctl.append(el("span", "", "algorithm "), alg, el("span", "", " keys "), dat);
    function build() { a = []; for (var i = 0; i < N; i++) a.push(dat.value === "u" ? 10 * i : dat.value === "q" ? 3 * i * i + i : Math.round(10 * Math.pow(1.2, i))); }
    function search(x) {
      var P = [], lo = 0, hi = N - 1, i, m;
      function bin(l, h) { while (l <= h) { m = (l + h) >> 1; P.push(m); if (a[m] === x) return m; if (a[m] < x) l = m + 1; else h = m - 1; } return -1; }
      if (alg.value === "linear") { for (i = 0; i < N; i++) { P.push(i); if (a[i] === x) return P; } }
      else if (alg.value === "binary") bin(0, N - 1);
      else if (alg.value === "jump") { var s = 8, prev = 0; while (prev < N) { P.push(Math.min(prev + s, N) - 1); if (a[Math.min(prev + s, N) - 1] >= x) break; prev += s; } for (i = prev; i < Math.min(prev + s, N); i++) { P.push(i); if (a[i] === x) break; } }
      else if (alg.value === "interp") { while (lo <= hi && a[lo] <= x && x <= a[hi]) { m = lo + Math.floor((x - a[lo]) * (hi - lo) / (a[hi] - a[lo] || 1)); P.push(m); if (a[m] === x) break; if (a[m] < x) lo = m + 1; else hi = m - 1; } }
      else { var h = 1; P.push(1); while (h < N && a[h] < x) { h *= 2; P.push(Math.min(h, N - 1)); } bin(h >> 1, Math.min(h, N - 1)); }
      return P;
    }
    function draw() {
      build(); var x = a[tgt.get()], P = search(x), g = cv.getContext("2d"), w = (cv.width - 10) / N;
      g.clearRect(0, 0, cv.width, cv.height);
      for (var i = 0; i < N; i++) { g.fillStyle = "rgba(128,128,128,.25)"; g.fillRect(5 + i * w, 30, w - 1, 40); }
      P.forEach(function (p, k) { g.fillStyle = "hsl(" + (170 - 150 * k / Math.max(P.length, 1)) + ",70%,45%)"; g.fillRect(5 + p * w, 30, w - 1, 40); });
      g.strokeStyle = "#e11d48"; g.lineWidth = 2; g.strokeRect(5 + tgt.get() * w, 26, w - 1, 48);
      g.fillStyle = getComputedStyle(document.body).color; g.font = "11px sans-serif"; g.fillText("red outline = target; colour goes from teal (first probe) to orange (last)", 5, 95);
      info.innerHTML = "<span><b>target</b>" + x + " (index " + tgt.get() + ")</span><span><b>probes</b>" + P.length + "</span><span><b>sequence</b>" + P.slice(0, 14).join(", ") + (P.length > 14 ? ", …" : "") + "</span>";
    }
    tgt = slider(ctl, " target index", 0, N - 1, 1, 41, draw); alg.onchange = dat.onchange = draw; tgt.run();
  };

  W["algo-sort"] = function (box) {
    var ctl = el("div", "ml-live-controls"), cv = el("canvas", "ml-live-canvas"), info = el("div", "ml-live-info");
    cv.width = 640; cv.height = 190; box.append(ctl, cv, info);
    var N = 28, alg = el("select"), F = [], timer = null, base = [];
    [["Bubble", "bubble"], ["Insertion", "insertion"], ["Selection", "selection"], ["Merge", "merge"], ["Quick", "quick"], ["Heap", "heap"]].forEach(function (o) { alg.add(new Option(o[0], o[1])); });
    var bShuf = el("button", "md-button ml-live-btn", "new array"), bPlay = el("button", "md-button ml-live-btn", "play");
    ctl.append(el("span", "", "algorithm "), alg, bShuf, bPlay);
    function shuffle() { base = []; for (var i = 1; i <= N; i++) base.push(i); for (i = N - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = base[i]; base[i] = base[j]; base[j] = x; } }
    function gen() {
      var a = base.slice(), c = 0, w = 0; F = [];
      function snap(h) { F.push({ a: a.slice(), h: h, c: c, w: w }); }
      function swap(i, j) { var x = a[i]; a[i] = a[j]; a[j] = x; w++; }
      function cmp(i, j) { c++; snap([i, j]); return a[i] > a[j]; }
      var n = a.length, i, j;
      if (alg.value === "bubble") { for (i = 0; i < n - 1; i++) for (j = 0; j < n - 1 - i; j++) if (cmp(j, j + 1)) { swap(j, j + 1); snap([j, j + 1]); } }
      else if (alg.value === "insertion") { for (i = 1; i < n; i++) for (j = i; j > 0 && cmp(j - 1, j); j--) { swap(j - 1, j); snap([j - 1, j]); } }
      else if (alg.value === "selection") { for (i = 0; i < n - 1; i++) { var m = i; for (j = i + 1; j < n; j++) if (cmp(m, j)) m = j; if (m !== i) { swap(i, m); snap([i, m]); } } }
      else if (alg.value === "merge") { (function ms(lo, hi) { if (hi - lo < 1) return; var mid = (lo + hi) >> 1; ms(lo, mid); ms(mid + 1, hi);
        var L = a.slice(lo, mid + 1), R = a.slice(mid + 1, hi + 1), p = 0, q = 0, k = lo;
        while (p < L.length && q < R.length) { c++; snap([lo + p, mid + 1 + q]); a[k++] = L[p] <= R[q] ? L[p++] : R[q++]; w++; snap([k - 1]); }
        while (p < L.length) { a[k++] = L[p++]; w++; snap([k - 1]); } while (q < R.length) { a[k++] = R[q++]; w++; snap([k - 1]); } })(0, n - 1); }
      else if (alg.value === "quick") { (function qs(lo, hi) { if (lo >= hi) return; var s = lo - 1; for (var t = lo; t < hi; t++) if (cmp(hi, t)) { s++; swap(s, t); snap([s, t]); } swap(s + 1, hi); snap([s + 1, hi]); qs(lo, s); qs(s + 2, hi); })(0, n - 1); }
      else { var sift = function (r, e) { while (2 * r + 1 < e) { var ch = 2 * r + 1; if (ch + 1 < e && cmp(ch + 1, ch)) ch++; if (!cmp(ch, r)) return; swap(r, ch); snap([r, ch]); r = ch; } };
        for (i = (n >> 1) - 1; i >= 0; i--) sift(i, n); for (i = n - 1; i > 0; i--) { swap(0, i); snap([0, i]); sift(0, i); } }
      snap([]); sl.max = F.length - 1;
    }
    var slEl = el("input"); slEl.type = "range"; slEl.min = 0; slEl.value = 0; slEl.style.width = "100%"; var sl = slEl; box.insertBefore(slEl, info);
    function draw() {
      var f = F[+sl.value], g = cv.getContext("2d"), bw = (cv.width - 10) / N; g.clearRect(0, 0, cv.width, cv.height);
      f.a.forEach(function (v, i) { g.fillStyle = f.h.indexOf(i) >= 0 ? "#f97316" : C; var h = v / N * (cv.height - 10); g.fillRect(5 + i * bw + 1, cv.height - h, bw - 2, h); });
      info.innerHTML = "<span><b>step</b>" + sl.value + " / " + (F.length - 1) + "</span><span><b>comparisons</b>" + f.c + "</span><span><b>writes</b>" + f.w + "</span>";
    }
    function reset() { clearInterval(timer); timer = null; bPlay.textContent = "play"; gen(); sl.value = 0; draw(); }
    sl.addEventListener("input", draw); alg.onchange = reset; bShuf.onclick = function () { shuffle(); reset(); };
    bPlay.onclick = function () { if (timer) { clearInterval(timer); timer = null; bPlay.textContent = "play"; return; } if (+sl.value >= F.length - 1) sl.value = 0; bPlay.textContent = "pause";
      timer = setInterval(function () { sl.value = Math.min(F.length - 1, +sl.value + Math.ceil(F.length / 220)); draw(); if (+sl.value >= F.length - 1) { clearInterval(timer); timer = null; bPlay.textContent = "play"; } }, 40); };
    shuffle(); reset();
  };

  W["algo-dsu"] = function (box) {
    var ctl = el("div", "ml-live-controls"), cv = el("canvas", "ml-live-canvas"), info = el("div", "ml-live-info");
    cv.width = 640; cv.height = 210; box.append(ctl, cv, info);
    var N = 14, par, sz, steps, ops, mode = el("select");
    [["no heuristics", "n"], ["union by size", "s"], ["union by size + path compression", "sc"]].forEach(function (o) { mode.add(new Option(o[0], o[1])); });
    var bU = el("button", "md-button ml-live-btn", "union random pair"), bF = el("button", "md-button ml-live-btn", "find random"), bR = el("button", "md-button ml-live-btn", "reset");
    ctl.append(mode, bU, bF, bR);
    function reset() { par = []; sz = []; for (var i = 0; i < N; i++) { par.push(i); sz.push(1); } steps = 0; ops = 0; draw([]); }
    function find(x, hl) { var r = x; hl.push(x); while (par[r] !== r) { r = par[r]; steps++; hl.push(r); }
      if (mode.value === "sc") { while (par[x] !== r) { var nx = par[x]; par[x] = r; x = nx; } } return r; }
    function union(a, b, hl) { a = find(a, hl); b = find(b, hl); if (a === b) return; if (mode.value !== "n" && sz[a] < sz[b]) { var t = a; a = b; b = t; } par[b] = a; sz[a] += sz[b]; }
    function depth(x) { var d = 0; while (par[x] !== x) { x = par[x]; d++; } return d; }
    function draw(hl) {
      var g = cv.getContext("2d"), kids = {}, roots = [], i; g.clearRect(0, 0, cv.width, cv.height);
      for (i = 0; i < N; i++) { if (par[i] === i) roots.push(i); else (kids[par[i]] = kids[par[i]] || []).push(i); }
      var xs = {}, ys = {}, leaf = 0, maxd = 0;
      roots.forEach(function (r) { (function lay(v, d) { ys[v] = d; maxd = Math.max(maxd, d); if (!kids[v]) { xs[v] = leaf++; return; } kids[v].forEach(function (c) { lay(c, d + 1); }); xs[v] = (xs[kids[v][0]] + xs[kids[v][kids[v].length - 1]]) / 2; })(r, 0); });
      var sx = (cv.width - 40) / Math.max(leaf, 1), sy = Math.min(36, (cv.height - 40) / Math.max(maxd, 1));
      g.strokeStyle = "rgba(128,128,128,.6)";
      for (i = 0; i < N; i++) if (par[i] !== i) { g.beginPath(); g.moveTo(20 + xs[i] * sx, 18 + ys[i] * sy); g.lineTo(20 + xs[par[i]] * sx, 18 + ys[par[i]] * sy); g.stroke(); }
      for (i = 0; i < N; i++) { g.beginPath(); g.arc(20 + xs[i] * sx, 18 + ys[i] * sy, 11, 0, 7); g.fillStyle = hl.indexOf(i) >= 0 ? "#f97316" : C; g.fill();
        g.fillStyle = "#fff"; g.font = "11px sans-serif"; g.textAlign = "center"; g.fillText(i, 20 + xs[i] * sx, 22 + ys[i] * sy); }
      var md = 0; for (i = 0; i < N; i++) md = Math.max(md, depth(i));
      info.innerHTML = "<span><b>operations</b>" + ops + "</span><span><b>parent steps so far</b>" + steps + "</span><span><b>sets</b>" + roots.length + "</span><span><b>max depth</b>" + md + "</span>";
    }
    bU.onclick = function () { var hl = [], a = Math.floor(Math.random() * N), b = Math.floor(Math.random() * N); union(a, b, hl); ops++; draw(hl); };
    bF.onclick = function () { var hl = []; find(Math.floor(Math.random() * N), hl); ops++; draw(hl); };
    bR.onclick = reset; mode.onchange = reset; reset();
  };

  function init() {
    document.querySelectorAll(".ml-live[data-widget^='algo-']:not(.ml-live-ready)").forEach(function (b) {
      var f = W[b.getAttribute("data-widget")];
      if (!f) return;                       // not registered yet: a later script will call init() again
      b.classList.add("ml-live-ready");
      try { f(b); } catch (e) { b.textContent = "Playground could not start: " + e.message; }
    });
  }
  window.AlgoLive = { widgets: W, init: init };
  if (window.document$) { window.document$.subscribe(init); } else { document.addEventListener("DOMContentLoaded", init); }
})();
