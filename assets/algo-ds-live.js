/* Data-structure playgrounds for the Algorithms track (extends algo-live.js).
   <div class="ml-live" data-widget="algo-tree"></div>   (also algo-btree, algo-heap, algo-hash, algo-bloom, algo-fenwick) */
(function () {
  "use strict";
  var A = window.AlgoLive; if (!A) return;
  var W = A.widgets, TEAL = "#0d9488", ORANGE = "#f97316", RED = "#dc2626", SLATE = "#334155";
  function el(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; }
  function btn(box, label, fn) { var b = el("button", "md-button ml-live-btn", label); b.onclick = fn; box.appendChild(b); return b; }
  function num(box, label, v, mn, mx) { var i = el("input"); i.type = "number"; i.value = v; i.min = mn; i.max = mx; i.style.width = "72px"; box.append(el("span", "", label), i); return i; }
  function sel(box, label, opts) { var s = el("select"); opts.forEach(function (o) { s.add(new Option(o[0], o[1])); }); box.append(el("span", "", label), s); return s; }
  function ink() { return getComputedStyle(document.body).color; }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function circle(g, x, y, r, fill, text, small) {
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); g.fillStyle = "#fff"; g.font = "bold 11px sans-serif"; g.textAlign = "center"; g.fillText(text, x, y + 4);
    if (small !== undefined) { g.fillStyle = ink(); g.font = "9px sans-serif"; g.fillText(small, x, y + r + 10); }
  }
  function panel(box, w, h) { var ctl = el("div", "ml-live-controls"), cv = el("canvas", "ml-live-canvas"), info = el("div", "ml-live-info"); cv.width = w; cv.height = h; box.append(ctl, cv, info); return { ctl: ctl, cv: cv, info: info, g: cv.getContext("2d") }; }
  function stat(info, pairs) { info.innerHTML = pairs.map(function (p) { return "<span><b>" + p[0] + "</b>" + p[1] + "</span>"; }).join(""); }

  /* ---------------- BST / AVL / red-black / treap / splay ---------------- */
  W["algo-tree"] = function (box) {
    var P = panel(box, 680, 290), g = P.g, ctl = P.ctl, root = null, rot = 0, path = [], msg = "empty tree";
    var mode = sel(ctl, "tree ", [["BST (no balancing)", "bst"], ["AVL", "avl"], ["Red-black (left-leaning)", "rb"], ["Treap", "treap"], ["Splay", "splay"]]);
    var key = num(ctl, " key ", 42, 0, 999);
    function H(n) { return n ? n.h : 0; } function upd(n) { n.h = 1 + Math.max(H(n.l), H(n.r)); }
    function fix(n) { if (!n) return 0; n.h = 1 + Math.max(fix(n.l), fix(n.r)); return n.h; }
    function isRed(n) { return !!(n && n.red); }
    function rR(y) { var x = y.l; y.l = x.r; x.r = y; rot++; if (mode.value === "rb") { x.red = y.red; y.red = true; } upd(y); upd(x); return x; }
    function rL(x) { var y = x.r; x.r = y.l; y.l = x; rot++; if (mode.value === "rb") { y.red = x.red; x.red = true; } upd(x); upd(y); return y; }
    function bal(n) { upd(n); var b = H(n.l) - H(n.r);
      if (b > 1) { if (H(n.l.l) < H(n.l.r)) n.l = rL(n.l); return rR(n); }
      if (b < -1) { if (H(n.r.r) < H(n.r.l)) n.r = rR(n.r); return rL(n); } return n; }
    function splay(t, k) {
      if (!t || t.k === k) return t;
      if (k < t.k) { if (!t.l) return t;
        if (k < t.l.k) { t.l.l = splay(t.l.l, k); t = rR(t); } else if (k > t.l.k) { t.l.r = splay(t.l.r, k); if (t.l.r) t.l = rL(t.l); }
        return t.l ? rR(t) : t; }
      if (!t.r) return t;
      if (k > t.r.k) { t.r.r = splay(t.r.r, k); t = rL(t); } else if (k < t.r.k) { t.r.l = splay(t.r.l, k); if (t.r.l) t.r = rR(t.r); }
      return t.r ? rL(t) : t;
    }
    function ins(n, k) {
      if (!n) return { k: k, l: null, r: null, h: 1, p: rnd(10, 99), red: true };
      if (k === n.k) { msg = "key " + k + " is already present"; return n; }
      if (k < n.k) n.l = ins(n.l, k); else n.r = ins(n.r, k);
      var m = mode.value;
      if (m === "avl") return bal(n);
      if (m === "treap") { upd(n); if (n.l && n.l.p > n.p) return rR(n); if (n.r && n.r.p > n.p) return rL(n); return n; }
      if (m === "rb") { if (isRed(n.r) && !isRed(n.l)) n = rL(n); if (isRed(n.l) && isRed(n.l.l)) n = rR(n);
        if (isRed(n.l) && isRed(n.r)) { n.red = true; n.l.red = false; n.r.red = false; } }
      upd(n); return n;
    }
    function del(n, k) {
      if (!n) return null;
      if (k < n.k) n.l = del(n.l, k); else if (k > n.k) n.r = del(n.r, k);
      else {
        if (mode.value === "treap") { if (!n.l) return n.r; if (!n.r) return n.l;
          if (n.l.p > n.r.p) { n = rR(n); n.r = del(n.r, k); } else { n = rL(n); n.l = del(n.l, k); } upd(n); return n; }
        if (!n.l) return n.r; if (!n.r) return n.l;
        var s = n.r; while (s.l) s = s.l; n.k = s.k; n.r = del(n.r, s.k);
      }
      if (mode.value === "avl") return bal(n); upd(n); return n;
    }
    function count(n) { return n ? 1 + count(n.l) + count(n.r) : 0; }
    function insert(k) {
      msg = "inserted " + k;
      if (mode.value === "splay") { if (!root) root = { k: k, l: null, r: null, h: 1, p: 0 }; else { root = splay(root, k);
        if (root.k === k) msg = "key " + k + " is already present"; else { var n = { k: k, l: null, r: null, h: 1, p: 0 };
          if (k < root.k) { n.r = root; n.l = root.l; root.l = null; } else { n.l = root; n.r = root.r; root.r = null; } root = n; } } }
      else { root = ins(root, k); if (mode.value === "rb") root.red = false; }
      path = [k];
    }
    function find(k) { var n = root, p = []; while (n) { p.push(n.k); if (k === n.k) break; n = k < n.k ? n.l : n.r; } return p; }
    function draw() {
      fix(root); g.clearRect(0, 0, 680, 290); var pos = {}, c = 0, md = 0, m = mode.value;
      (function lay(n, d) { if (!n) return; lay(n.l, d + 1); pos[n.k] = { x: c++, d: d, n: n }; md = Math.max(md, d); lay(n.r, d + 1); })(root, 0);
      var sx = Math.min(46, 640 / Math.max(c, 1)), sy = Math.min(52, 230 / Math.max(md, 1)), ox = (680 - (c - 1) * sx) / 2;
      g.strokeStyle = "rgba(128,128,128,.7)"; g.lineWidth = 1.2;
      (function edges(n) { if (!n) return; [n.l, n.r].forEach(function (ch) { if (ch) { g.beginPath(); g.moveTo(ox + pos[n.k].x * sx, 24 + pos[n.k].d * sy); g.lineTo(ox + pos[ch.k].x * sx, 24 + pos[ch.k].d * sy); g.stroke(); edges(ch); } }); })(root);
      Object.keys(pos).forEach(function (k) { var q = pos[k], n = q.n, on = path.indexOf(n.k) >= 0, fill = on ? ORANGE : TEAL, small;
        if (m === "rb") fill = on ? ORANGE : (n.red ? RED : SLATE);
        if (m === "avl") small = "bf " + (H(n.l) - H(n.r)); if (m === "treap") small = "p" + n.p;
        circle(g, ox + q.x * sx, 24 + q.d * sy, 13, fill, n.k, small); });
      var bal = true; (function chk(n) { if (!n) return; if (Math.abs(H(n.l) - H(n.r)) > 1) bal = false; chk(n.l); chk(n.r); })(root);
      stat(P.info, [["nodes", count(root)], ["height (levels)", H(root)], ["perfect would be", count(root) ? Math.ceil(Math.log2(count(root) + 1)) : 0], ["rotations so far", rot], ["AVL-balanced", bal ? "yes" : "no"], ["last", msg]]);
    }
    btn(ctl, "insert", function () { insert(+key.value); draw(); });
    btn(ctl, "delete", function () { var k = +key.value; if (mode.value === "rb") { msg = "delete is not implemented for the left-leaning red-black mode here"; } else if (mode.value === "splay") {
        root = splay(root, k); if (root && root.k === k) { var l = root.l, r = root.r; if (!l) root = r; else { l = splay(l, k); l.r = r; root = l; } msg = "deleted " + k; } else msg = "key " + k + " not found"; }
      else { var had = find(k).slice(-1)[0] === k; root = del(root, k); msg = had ? "deleted " + k : "key " + k + " not found"; } path = []; draw(); });
    btn(ctl, "search", function () { var k = +key.value; if (mode.value === "splay") { var had = find(k).slice(-1)[0] === k; root = splay(root, k); path = root ? [root.k] : []; msg = (had ? "found " : "not found; splayed ") + (root ? root.k : "") + " to the root"; }
      else { path = find(k); msg = path.slice(-1)[0] === k ? "found " + k + " after " + path.length + " comparisons" : "not found after " + path.length + " comparisons"; } draw(); });
    btn(ctl, "insert 8 random", function () { for (var i = 0; i < 8; i++) insert(rnd(1, 99)); msg = "inserted 8 random keys"; draw(); });
    btn(ctl, "insert 1 … 12 in order", function () { for (var i = 1; i <= 12; i++) insert(i); msg = "inserted 1..12 in sorted order"; draw(); });
    btn(ctl, "reset", function () { root = null; rot = 0; path = []; msg = "empty tree"; draw(); });
    mode.onchange = function () { root = null; rot = 0; path = []; msg = "switched to " + mode.options[mode.selectedIndex].text + "; empty tree"; draw(); };
    draw();
  };

  /* ---------------- B-tree and B+ tree ---------------- */
  W["algo-btree"] = function (box) {
    var P = panel(box, 700, 260), g = P.g, ctl = P.ctl, root, splits = 0, nkeys = 0, hl = [], msg = "empty";
    var mode = sel(ctl, "tree ", [["B-tree", "b"], ["B+ tree", "bp"]]), cap = sel(ctl, " max keys per node ", [["3", 3], ["4", 4], ["5", 5]]);
    var key = num(ctl, " key ", 35, 0, 999), lo = num(ctl, " range from ", 20, 0, 999), hi = num(ctl, " to ", 60, 0, 999);
    function Node(leaf) { return { keys: [], kids: [], leaf: leaf, next: null }; }
    function reset() { root = Node(true); splits = 0; nkeys = 0; hl = []; msg = "empty"; }
    function insert(k) {
      var m = +cap.value, plus = mode.value === "bp";
      function ins(n) {
        if (n.leaf) { if (n.keys.indexOf(k) >= 0) return null; n.keys.push(k); n.keys.sort(function (a, b) { return a - b; }); nkeys++; if (n.keys.length <= m) return null;
          var mid = n.keys.length >> 1, r = Node(true); splits++;
          if (plus) { r.keys = n.keys.slice(mid); n.keys = n.keys.slice(0, mid); r.next = n.next; n.next = r; return { key: r.keys[0], right: r }; }
          var up = n.keys[mid]; r.keys = n.keys.slice(mid + 1); n.keys = n.keys.slice(0, mid); return { key: up, right: r }; }
        var i = 0; while (i < n.keys.length && (plus ? n.keys[i] <= k : n.keys[i] < k)) i++;
        var res = ins(n.kids[i]); if (!res) return null;
        n.keys.splice(i, 0, res.key); n.kids.splice(i + 1, 0, res.right); if (n.keys.length <= m) return null;
        var md = n.keys.length >> 1, r = Node(false), up = n.keys[md]; splits++;
        r.keys = n.keys.slice(md + 1); r.kids = n.kids.slice(md + 1); n.keys = n.keys.slice(0, md); n.kids = n.kids.slice(0, md + 1); return { key: up, right: r };
      }
      var res = ins(root); if (res) { var nr = Node(false); nr.keys = [res.key]; nr.kids = [root, res.right]; root = nr; }
    }
    function height() { var n = root, h = 1; while (!n.leaf) { n = n.kids[0]; h++; } return h; }
    function nodes() { var c = 0; (function w(n) { c++; n.kids.forEach(w); })(root); return c; }
    function draw() {
      g.clearRect(0, 0, 700, 260); var lay = [], W2 = 6.6, c = 0, depthMax = height();
      (function L(n, d) { var box = { n: n, d: d, w: Math.max(26, n.keys.join(" ").length * W2 + 14) };
        if (n.leaf) { box.x = c + box.w / 2; c += box.w + 14; } else { n.kids.forEach(function (k) { L(k, d + 1); }); var f = n.kids[0].__b, l = n.kids[n.kids.length - 1].__b; box.x = (f.x + l.x) / 2; }
        n.__b = box; lay.push(box); })(root, 0);
      var s = Math.min(1, 660 / Math.max(c, 1)), sy = 70, off = Math.max(12, (700 / s - c) / 2); g.save(); g.scale(s, 1); g.translate(off, 0);
      lay.forEach(function (b) { if (!b.n.leaf) b.n.kids.forEach(function (k) { g.strokeStyle = "rgba(128,128,128,.7)"; g.beginPath(); g.moveTo(b.x, 24 + b.d * sy + 12); g.lineTo(k.__b.x, 24 + k.__b.d * sy - 12); g.stroke(); }); });
      lay.forEach(function (b) { var on = hl.indexOf(b.n) >= 0; g.fillStyle = on ? "rgba(249,115,22,.25)" : "rgba(13,148,136,.15)"; g.strokeStyle = on ? ORANGE : TEAL; g.lineWidth = 1.5;
        g.fillRect(b.x - b.w / 2, 24 + b.d * sy - 12, b.w, 24); g.strokeRect(b.x - b.w / 2, 24 + b.d * sy - 12, b.w, 24); g.fillStyle = ink(); g.font = "12px sans-serif"; g.textAlign = "center"; g.fillText(b.n.keys.join("  "), b.x, 24 + b.d * sy + 4);
        if (mode.value === "bp" && b.n.leaf && b.n.next) { var nb = b.n.next.__b; g.strokeStyle = ORANGE; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(b.x + b.w / 2, 24 + b.d * sy); g.lineTo(nb.x - nb.w / 2, 24 + b.d * sy); g.stroke(); g.setLineDash([]); } });
      g.restore();
      stat(P.info, [["keys", nkeys], ["height (levels)", height()], ["nodes", nodes()], ["splits so far", splits], ["last", msg]]);
    }
    btn(ctl, "insert", function () { hl = []; insert(+key.value); msg = "inserted " + key.value; draw(); });
    btn(ctl, "insert 10 random", function () { hl = []; for (var i = 0; i < 10; i++) insert(rnd(1, 99)); msg = "inserted 10 random keys"; draw(); });
    btn(ctl, "insert 10, 20 … 100", function () { hl = []; for (var i = 1; i <= 10; i++) insert(10 * i); msg = "inserted 10..100 in order"; draw(); });
    btn(ctl, "range query", function () { var a = +lo.value, b = +hi.value, vis = [], out = [];
      if (mode.value === "bp") { var n = root; vis.push(n); while (!n.leaf) { var i = 0; while (i < n.keys.length && n.keys[i] <= a) i++; n = n.kids[i]; vis.push(n); }
        while (n) { n.keys.forEach(function (x) { if (x >= a && x <= b) out.push(x); }); if (n.keys.length && n.keys[n.keys.length - 1] > b) break; n = n.next; if (n) vis.push(n); } }
      else { (function walk(n) { vis.push(n); for (var i = 0; i < n.keys.length; i++) { if (!n.leaf && n.keys[i] >= a) walk(n.kids[i]); if (n.keys[i] >= a && n.keys[i] <= b) out.push(n.keys[i]); if (n.keys[i] > b) return; } if (!n.leaf) walk(n.kids[n.kids.length - 1]); })(root); }
      hl = vis; msg = "range [" + a + "," + b + "]: " + out.length + " keys, " + vis.length + " nodes read"; draw(); });
    btn(ctl, "reset", function () { reset(); draw(); });
    mode.onchange = cap.onchange = function () { reset(); draw(); };
    reset(); draw();
  };

  /* ---------------- binary heap ---------------- */
  W["algo-heap"] = function (box) {
    var P = panel(box, 680, 250), g = P.g, ctl = P.ctl, a = [], swaps = 0, hl = [], msg = "empty heap";
    var mode = sel(ctl, "heap ", [["max-heap", "max"], ["min-heap", "min"]]), val = num(ctl, " value ", 50, 1, 99);
    function better(x, y) { return mode.value === "max" ? x > y : x < y; }
    function sw(i, j) { var t = a[i]; a[i] = a[j]; a[j] = t; swaps++; }
    function up(i) { hl = [i]; while (i > 0) { var p = (i - 1) >> 1; if (better(a[i], a[p])) { sw(i, p); i = p; hl.push(i); } else break; } }
    function down(i) { for (;;) { var l = 2 * i + 1, r = l + 1, b = i; if (l < a.length && better(a[l], a[b])) b = l; if (r < a.length && better(a[r], a[b])) b = r; if (b === i) return; sw(i, b); i = b; hl.push(i); } }
    function draw() {
      g.clearRect(0, 0, 680, 250); var n = a.length, lv = n ? Math.floor(Math.log2(n)) + 1 : 0, sy = Math.min(48, 150 / Math.max(lv - 1, 1));
      var xy = function (i) { var d = Math.floor(Math.log2(i + 1)), idx = i + 1 - (1 << d); return [(idx + 0.5) / (1 << d) * 660 + 10, 22 + d * sy]; };
      g.strokeStyle = "rgba(128,128,128,.7)"; for (var i = 1; i < n; i++) { var p = xy((i - 1) >> 1), c = xy(i); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(c[0], c[1]); g.stroke(); }
      for (i = 0; i < n; i++) { var q = xy(i); circle(g, q[0], q[1], 13, hl.indexOf(i) >= 0 ? ORANGE : TEAL, a[i], "[" + i + "]"); }
      var bw = Math.min(40, 660 / Math.max(n, 1)); for (i = 0; i < n; i++) { g.fillStyle = hl.indexOf(i) >= 0 ? "rgba(249,115,22,.3)" : "rgba(13,148,136,.2)"; g.fillRect(10 + i * bw, 215, bw - 2, 24); g.fillStyle = ink(); g.font = "11px sans-serif"; g.textAlign = "center"; g.fillText(a[i], 10 + i * bw + bw / 2 - 1, 231); }
      var ok = true; for (i = 1; i < n; i++) if (better(a[i], a[(i - 1) >> 1])) ok = false;
      stat(P.info, [["size", n], ["height", lv], ["swaps so far", swaps], ["heap property", ok ? "holds" : "BROKEN"], ["last", msg]]);
    }
    btn(ctl, "insert", function () { a.push(+val.value); var s = swaps; up(a.length - 1); msg = "inserted " + val.value + " (sift-up, " + (swaps - s) + " swaps)"; draw(); });
    btn(ctl, "extract top", function () { if (!a.length) { msg = "heap is empty"; draw(); return; } var top = a[0], last = a.pop(), s = swaps; hl = []; if (a.length) { a[0] = last; hl = [0]; down(0); } msg = "extracted " + top + " (sift-down, " + (swaps - s) + " swaps)"; draw(); });
    btn(ctl, "build heap from 12 random", function () { a = []; for (var i = 0; i < 12; i++) a.push(rnd(1, 99)); swaps = 0; hl = []; for (i = (a.length >> 1) - 1; i >= 0; i--) down(i); msg = "bottom-up build: " + swaps + " swaps"; draw(); });
    btn(ctl, "reset", function () { a = []; swaps = 0; hl = []; msg = "empty heap"; draw(); });
    mode.onchange = function () { a = []; swaps = 0; hl = []; msg = "empty heap"; draw(); };
    draw();
  };

  /* ---------------- hash table ---------------- */
  W["algo-hash"] = function (box) {
    var P = panel(box, 680, 250), g = P.g, ctl = P.ctl, T, n, probesSum, ops, hl = [], msg = "empty table";
    var mode = sel(ctl, "collisions ", [["chaining", "ch"], ["linear probing", "lp"], ["double hashing", "dh"]]), size = sel(ctl, " slots m ", [["7", 7], ["11", 11], ["13", 13], ["17", 17]]), key = num(ctl, " key ", 42, 0, 999);
    function m() { return +size.value; }
    function seq(k, i) { var h1 = k % m(); return mode.value === "dh" ? (h1 + i * (1 + k % (m() - 1))) % m() : (h1 + i) % m(); }
    function reset() { T = []; for (var i = 0; i < m(); i++) T.push(mode.value === "ch" ? [] : null); n = 0; probesSum = 0; ops = 0; hl = []; msg = "empty table"; }
    function insert(k) {
      if (mode.value === "ch") { if (T[k % m()].indexOf(k) >= 0) { msg = k + " already present"; return; } T[k % m()].push(k); hl = [k % m()]; n++; msg = "inserted " + k + " into slot " + k % m(); return; }
      if (n >= m()) { msg = "table is full"; return; } hl = [];
      for (var i = 0; i < m(); i++) { var s = seq(k, i); hl.push(s); if (T[s] === null) { T[s] = k; n++; probesSum += i + 1; ops++; msg = "inserted " + k + " after " + (i + 1) + " probe(s)"; return; } if (T[s] === k) { msg = k + " already present"; return; } }
      msg = "no free slot reached (double hashing can miss slots when m is not prime)";
    }
    function search(k) {
      hl = []; var c = 0;
      if (mode.value === "ch") { var L = T[k % m()]; hl = [k % m()]; c = L.indexOf(k) >= 0 ? L.indexOf(k) + 1 : L.length; msg = (L.indexOf(k) >= 0 ? "found " : "not found, ") + k + ": " + c + " key(s) examined in slot " + k % m(); return; }
      for (var i = 0; i < m(); i++) { var s = seq(k, i); hl.push(s); c++; if (T[s] === null) { msg = k + " not found after " + c + " probe(s)"; return; } if (T[s] === k) { msg = "found " + k + " after " + c + " probe(s)"; return; } }
      msg = k + " not found after " + c + " probe(s)";
    }
    function draw() {
      g.clearRect(0, 0, 680, 250); var w = 660 / m();
      for (var i = 0; i < m(); i++) { var x = 10 + i * w, on = hl.indexOf(i) >= 0; g.fillStyle = on ? "rgba(249,115,22,.3)" : "rgba(13,148,136,.15)"; g.strokeStyle = on ? ORANGE : TEAL; g.lineWidth = 1.5;
        g.fillRect(x + 2, 20, w - 4, 34); g.strokeRect(x + 2, 20, w - 4, 34); g.fillStyle = ink(); g.font = "11px sans-serif"; g.textAlign = "center"; g.fillText(i, x + w / 2, 14);
        if (mode.value === "ch") { T[i].forEach(function (k, j) { g.fillStyle = on ? ORANGE : TEAL; g.fillRect(x + 6, 62 + j * 26, w - 12, 22); g.fillStyle = "#fff"; g.fillText(k, x + w / 2, 77 + j * 26); }); }
        else { g.fillStyle = ink(); g.font = "13px sans-serif"; g.fillText(T[i] === null ? "" : T[i], x + w / 2, 43); } }
      var longest = 0; if (mode.value === "ch") T.forEach(function (L) { longest = Math.max(longest, L.length); }); else { var run = 0; T.forEach(function (v) { run = v === null ? 0 : run + 1; longest = Math.max(longest, run); }); }
      stat(P.info, [["keys", n], ["load factor α", (n / m()).toFixed(2)], [mode.value === "ch" ? "longest chain" : "longest cluster", longest], ["avg insert probes", ops ? (probesSum / ops).toFixed(2) : "–"], ["last", msg]]);
    }
    btn(ctl, "insert", function () { insert(+key.value); draw(); }); btn(ctl, "search", function () { search(+key.value); draw(); });
    btn(ctl, "insert 5 random", function () { for (var i = 0; i < 5; i++) insert(rnd(1, 999)); msg = "inserted random keys"; draw(); });
    btn(ctl, "insert multiples of m", function () { var k = m(), c = 0; for (var i = 1; c < 4; i++) { insert(k * i); c++; } msg = "inserted 4 keys that all hash to slot 0"; draw(); });
    btn(ctl, "reset", function () { reset(); draw(); }); mode.onchange = size.onchange = function () { reset(); draw(); };
    reset(); draw();
  };

  /* ---------------- Bloom filter ---------------- */
  W["algo-bloom"] = function (box) {
    var P = panel(box, 680, 190), g = P.g, ctl = P.ctl, bits, items, fpTests, fpHits, hl = [], msg = "empty filter";
    var mb = sel(ctl, "bits m ", [["64", 64], ["128", 128], ["256", 256]]), kk = sel(ctl, " hashes k ", [["1", 1], ["2", 2], ["3", 3], ["4", 4], ["5", 5], ["7", 7]]), word = el("input"); word.value = "apple"; word.style.width = "100px"; ctl.append(el("span", "", " word "), word);
    function m() { return +mb.value; }
    function h(s, i) { var x = (2166136261 ^ (i * 40503 + 17)) >>> 0; for (var j = 0; j < s.length; j++) { x ^= s.charCodeAt(j); x = Math.imul(x, 16777619) >>> 0; } x ^= x >>> 16; x = Math.imul(x, 0x85ebca6b) >>> 0; x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35) >>> 0; x ^= x >>> 16; return (x >>> 0) % m(); }
    function pos(s) { var p = []; for (var i = 0; i < +kk.value; i++) p.push(h(s, i)); return p; }
    function reset() { bits = []; for (var i = 0; i < m(); i++) bits.push(0); items = []; fpTests = 0; fpHits = 0; hl = []; msg = "empty filter"; }
    function add(s) { if (items.indexOf(s) < 0) items.push(s); pos(s).forEach(function (p) { bits[p] = 1; }); }
    function draw() {
      g.clearRect(0, 0, 680, 190); var cols = 32, cw = 660 / cols, rows = m() / cols, ones = 0;
      for (var i = 0; i < m(); i++) { var x = 10 + (i % cols) * cw, y = 12 + Math.floor(i / cols) * 34, on = hl.indexOf(i) >= 0; ones += bits[i];
        g.fillStyle = bits[i] ? (on ? ORANGE : TEAL) : "rgba(128,128,128,.2)"; g.fillRect(x + 1, y, cw - 2, 28); if (on) { g.strokeStyle = ORANGE; g.lineWidth = 2; g.strokeRect(x + 1, y, cw - 2, 28); }
        g.fillStyle = bits[i] ? "#fff" : ink(); g.font = "9px sans-serif"; g.textAlign = "center"; g.fillText(bits[i], x + cw / 2, y + 18); }
      var n = items.length, theo = Math.pow(1 - Math.exp(-+kk.value * n / m()), +kk.value);
      stat(P.info, [["words added", n], ["bits set", ones + " / " + m()], ["theoretical false-positive rate", (theo * 100).toFixed(1) + "%"], ["measured on absent words", fpTests ? (100 * fpHits / fpTests).toFixed(1) + "% (" + fpHits + "/" + fpTests + ")" : "–"], ["last", msg]]);
    }
    btn(ctl, "add word", function () { add(word.value); hl = pos(word.value); msg = "added “" + word.value + "”, setting bits " + hl.join(", "); draw(); });
    btn(ctl, "query word", function () { var s = word.value; hl = pos(s); var ans = hl.every(function (p) { return bits[p]; }), real = items.indexOf(s) >= 0;
      msg = "“" + s + "”: " + (ans ? (real ? "possibly present (truly present)" : "possibly present, but it was never added: FALSE POSITIVE") : "definitely NOT present"); if (!real) { fpTests++; if (ans) fpHits++; } draw(); });
    btn(ctl, "add 10 random words", function () { for (var i = 0; i < 10; i++) add("w" + rnd(1000, 9999)); hl = []; msg = "added 10 random words"; draw(); });
    btn(ctl, "test 1000 absent words", function () { for (var i = 0; i < 1000; i++) { var s = "absent" + rnd(0, 1e6) + "_" + i, ans = pos(s).every(function (p) { return bits[p]; }); fpTests++; if (ans) fpHits++; } hl = []; msg = "tested 1000 words that were never added"; draw(); });
    btn(ctl, "reset", function () { reset(); draw(); }); mb.onchange = kk.onchange = function () { reset(); draw(); };
    reset(); draw();
  };

  /* ---------------- Fenwick tree ---------------- */
  W["algo-fenwick"] = function (box) {
    var P = panel(box, 680, 230), g = P.g, ctl = P.ctl, N = 16, a = [], t = [], hl = [], mark = "", msg = "choose an index";
    var idx = el("input"); idx.type = "range"; idx.min = 1; idx.max = N; idx.value = 11; var lab = el("output"); lab.textContent = idx.value; var dv = num(ctl, " add ", 5, -9, 9);
    ctl.append(el("span", "", " index i = "), lab, idx);
    function build() { a = []; t = []; for (var i = 0; i <= N; i++) { a.push(i ? rnd(-5, 9) : 0); t.push(0); } for (i = 1; i <= N; i++) addT(i, a[i]); hl = []; msg = "new random array"; }
    function addT(i, v) { var p = []; for (; i <= N; i += i & -i) { t[i] += v; p.push(i); } return p; }
    function draw() {
      g.clearRect(0, 0, 680, 230); var cw = 660 / N; g.font = "11px sans-serif"; g.textAlign = "center";
      for (var i = 1; i <= N; i++) { var x = 10 + (i - 1) * cw; g.fillStyle = "rgba(13,148,136,.2)"; g.fillRect(x + 1, 24, cw - 2, 28); g.fillStyle = ink(); g.fillText(a[i], x + cw / 2, 43); g.fillText(i, x + cw / 2, 18); }
      for (i = 1; i <= N; i++) { var low = i & -i, lvl = Math.log2(low), x0 = 10 + (i - low) * cw, on = hl.indexOf(i) >= 0, y = 66 + lvl * 26;
        g.fillStyle = on ? ORANGE : "rgba(13,148,136,.55)"; g.fillRect(x0 + 2, y, low * cw - 4, 20); g.fillStyle = "#fff"; g.fillText("t[" + i + "]=" + t[i], x0 + low * cw / 2, y + 14); }
      stat(P.info, [["i in binary", (+idx.value).toString(2)], ["nodes touched", hl.length ? hl.join(" → ") : "–"], ["result", mark || "–"], ["last", msg]]);
    }
    idx.oninput = function () { lab.textContent = idx.value; };
    btn(ctl, "prefix sum(i)", function () { var i = +idx.value, s = 0; hl = []; for (; i > 0; i &= i - 1) { s += t[i]; hl.push(i); } var chk = 0; for (var j = 1; j <= +idx.value; j++) chk += a[j]; mark = s + (s === chk ? " ✓ equals the direct sum" : " ✗"); msg = "prefix(" + idx.value + ") walked " + hl.length + " nodes"; draw(); });
    btn(ctl, "update a[i] += add", function () { var i = +idx.value; a[i] += +dv.value; hl = addT(i, +dv.value); mark = ""; msg = "updated " + hl.length + " nodes"; draw(); });
    btn(ctl, "new random array", function () { build(); mark = ""; draw(); });
    build(); draw();
  };

  A.init();
})();
