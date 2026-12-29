/* Live playgrounds for the Machine Learning track. Vanilla JS + canvas, no external libraries.
   Usage in a page: <div class="ml-live" data-widget="biasvar"></div> */
(function () {
  "use strict";
  var W = {};
  var PAL = { a: "#2b6cb0", b: "#dd6b20", c: "#2f855a", d: "#805ad5", e: "#d53f8c", g: "#718096" };
  var CLS = [PAL.a, PAL.b, PAL.c, PAL.d, PAL.e, "#b7791f", "#319795", "#718096"];

  /* ---------- maths helpers ---------- */
  function rng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function gauss(r) { var u = 0, v = 0; while (u === 0) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function solve(A, b) {
    var n = b.length, M = A.map(function (r, i) { return r.slice().concat([b[i]]); });
    for (var i = 0; i < n; i++) {
      var p = i; for (var r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
      var t = M[i]; M[i] = M[p]; M[p] = t;
      var d = M[i][i] || 1e-12;
      for (var r2 = i + 1; r2 < n; r2++) { var f = M[r2][i] / d; if (f) for (var c = i; c <= n; c++) M[r2][c] -= f * M[i][c]; }
    }
    var x = new Array(n).fill(0);
    for (var i2 = n - 1; i2 >= 0; i2--) { var s = M[i2][n]; for (var c2 = i2 + 1; c2 < n; c2++) s -= M[i2][c2] * x[c2]; x[i2] = s / (M[i2][i2] || 1e-12); }
    return x;
  }
  function erf(x) {
    var ax = Math.abs(x); if (ax > 6) return x < 0 ? -1 : 1;
    var s = 0, term = ax, n = 0;
    while (Math.abs(term) > 1e-17 && n < 200) { s += term / (2 * n + 1); n++; term = -term * ax * ax / n; }
    var v = 2 / Math.sqrt(Math.PI) * s; return x < 0 ? -v : v;
  }
  function Phi(z) { return 0.5 * (1 + erf(z / Math.SQRT2)); }
  function phi(z) { return Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI); }
  function invPhi(p) { var lo = -9, hi = 9; for (var i = 0; i < 80; i++) { var m = (lo + hi) / 2; if (Phi(m) < p) lo = m; else hi = m; } return (lo + hi) / 2; }
  function sigmoid(z) { return 1 / (1 + Math.exp(-z)); }
  function fmt(x, d) { return (+x).toFixed(d === undefined ? 3 : d); }
  function commas(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }

  /* ---------- data generators ---------- */
  function blobs(seed, n, sep) {
    var r = rng(seed), X = [], y = [];
    for (var i = 0; i < n; i++) { var c = i % 2; X.push([gauss(r) + (c ? sep / 2 : -sep / 2), gauss(r) + (c ? sep / 4 : -sep / 4)]); y.push(c); }
    return { X: X, y: y };
  }
  function moons(seed, n, noise) {
    var r = rng(seed), X = [], y = [];
    for (var i = 0; i < n; i++) {
      var c = i % 2, t = Math.PI * r();
      X.push(c ? [1 - Math.cos(t) + noise * gauss(r), 0.5 - Math.sin(t) + noise * gauss(r)] : [Math.cos(t) + noise * gauss(r), Math.sin(t) + noise * gauss(r)]);
      y.push(c);
    }
    return { X: X, y: y };
  }
  function circles(seed, n, noise) {
    var r = rng(seed), X = [], y = [];
    for (var i = 0; i < n; i++) { var c = i % 2, t = 2 * Math.PI * r(), rad = c ? 0.45 : 1; X.push([rad * Math.cos(t) + noise * gauss(r), rad * Math.sin(t) + noise * gauss(r)]); y.push(c); }
    return { X: X, y: y };
  }
  function xor(seed, n, noise) {
    var r = rng(seed), X = [], y = [];
    for (var i = 0; i < n; i++) { var a = r() < .5 ? -1 : 1, b = r() < .5 ? -1 : 1; X.push([a * .6 + noise * gauss(r), b * .6 + noise * gauss(r)]); y.push(a * b > 0 ? 1 : 0); }
    return { X: X, y: y };
  }
  function bounds(X, pad) {
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    X.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    pad = pad === undefined ? .3 : pad; return { x0: x0 - pad, x1: x1 + pad, y0: y0 - pad, y1: y1 + pad };
  }

  /* ---------- UI scaffold ---------- */
  function build(root, spec) {
    root.classList.add("ml-live-ready");
    root.innerHTML = "";
    var bar = document.createElement("div"); bar.className = "ml-live-controls"; root.appendChild(bar);
    var cv = document.createElement("canvas"); cv.className = "ml-live-canvas"; root.appendChild(cv);
    var info = document.createElement("div"); info.className = "ml-live-info"; root.appendChild(info);
    var ui = { v: {}, s: {}, root: root, cv: cv, info: info, outs: {} };
    ui.H = spec.h || 340;
    function setup() {
      var w = Math.max(280, Math.min(root.clientWidth || 700, 900)), dpr = window.devicePixelRatio || 1;
      cv.style.width = w + "px"; cv.style.height = ui.H + "px"; cv.width = Math.round(w * dpr); cv.height = Math.round(ui.H * dpr);
      ui.W = w; ui.ctx = cv.getContext("2d"); ui.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ui.fg = getComputedStyle(root).color || "#333";
    }
    ui.draw = function () {
      setup(); ui.ctx.clearRect(0, 0, ui.W, ui.H);
      try { spec.draw(ui); info.innerHTML = spec.info ? spec.info(ui) : ""; } catch (e) { info.textContent = "Error: " + e.message; if (window.console) console.error(e); }
    };
    function changed(id) { if (spec.onchange) spec.onchange(ui, id); ui.draw(); }
    ui.changed = changed;
    (spec.controls || []).forEach(function (c) {
      var lab = document.createElement("label"); lab.className = "ml-live-ctl";
      var name = document.createElement("span"); name.textContent = c.label; lab.appendChild(name);
      var inp;
      if (c.options) {
        inp = document.createElement("select");
        c.options.forEach(function (o) { var op = document.createElement("option"); op.value = o; op.textContent = o; inp.appendChild(op); });
        inp.value = c.value; ui.v[c.id] = c.value;
        inp.addEventListener("change", function () { ui.v[c.id] = inp.value; changed(c.id); });
        lab.appendChild(inp);
      } else {
        inp = document.createElement("input"); inp.type = "range"; inp.min = c.min; inp.max = c.max; inp.step = c.step; inp.value = c.value; inp.id = "ml-" + c.id + "-" + Math.random().toString(36).slice(2, 6);
        var out = document.createElement("output"); ui.outs[c.id] = out;
        var show = function () { var val = c.map ? c.map(+inp.value) : +inp.value; ui.v[c.id] = val; out.textContent = c.fmt ? c.fmt(val) : val; };
        show(); inp.addEventListener("input", function () { show(); changed(c.id); });
        lab.appendChild(inp); lab.appendChild(out);
        ui.outs[c.id].set = function (val) { inp.value = c.inv ? c.inv(val) : val; show(); };
      }
      bar.appendChild(lab);
    });
    (spec.buttons || []).forEach(function (b) {
      var bt = document.createElement("button"); bt.type = "button"; bt.className = "md-button ml-live-btn"; bt.textContent = b.label;
      bt.addEventListener("click", function () { b.onclick(ui); ui.draw(); }); bar.appendChild(bt); ui.s["btn_" + b.label] = bt;
    });
    if (spec.init) spec.init(ui);
    ui.draw();
    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(ui.draw, 120); });
    return ui;
  }

  /* ---------- drawing helpers ---------- */
  function frame(ui, x0, x1, y0, y1, o) {
    o = o || {}; var c = ui.ctx, L = o.l === undefined ? 44 : o.l, R = o.r === undefined ? 12 : o.r, T = o.t === undefined ? 12 : o.t, B = o.b === undefined ? 28 : o.b;
    var ox = o.ox || 0, w = (o.w || ui.W) - L - R, h = ui.H - T - B;
    var X = function (x) { return ox + L + (x - x0) / (x1 - x0) * w; }, Y = function (y) { return T + h - (y - y0) / (y1 - y0) * h; };
    c.save(); c.strokeStyle = "rgba(128,128,128,.28)"; c.fillStyle = ui.fg; c.font = "11px sans-serif"; c.lineWidth = 1;
    if (!o.noGrid) {
      for (var i = 0; i <= 4; i++) {
        var xv = x0 + (x1 - x0) * i / 4, yv = y0 + (y1 - y0) * i / 4;
        c.beginPath(); c.moveTo(X(xv), T); c.lineTo(X(xv), T + h); c.stroke();
        c.beginPath(); c.moveTo(ox + L, Y(yv)); c.lineTo(ox + L + w, Y(yv)); c.stroke();
        c.textAlign = "center"; c.fillText(fmt(xv, o.dx === undefined ? 1 : o.dx), X(xv), T + h + 14);
        c.textAlign = "right"; c.fillText(fmt(yv, o.dy === undefined ? 1 : o.dy), ox + L - 4, Y(yv) + 4);
      }
    }
    c.strokeStyle = "rgba(128,128,128,.6)"; c.strokeRect(ox + L, T, w, h);
    if (o.xl) { c.textAlign = "center"; c.fillText(o.xl, ox + L + w / 2, ui.H - 3); }
    if (o.yl) { c.save(); c.translate(ox + 11, T + h / 2); c.rotate(-Math.PI / 2); c.textAlign = "center"; c.fillText(o.yl, 0, 0); c.restore(); }
    c.restore();
    return { X: X, Y: Y, l: ox + L, t: T, w: w, h: h, x0: x0, x1: x1, y0: y0, y1: y1 };
  }
  function line(ui, f, pts, color, wd, dash) {
    var c = ui.ctx; c.save(); c.beginPath(); c.strokeStyle = color; c.lineWidth = wd || 2; if (dash) c.setLineDash(dash);
    pts.forEach(function (p, i) { var x = f.X(p[0]), y = f.Y(p[1]); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); c.restore();
  }
  function dots(ui, f, X, y, o) {
    o = o || {}; var c = ui.ctx; c.save();
    X.forEach(function (p, i) { c.beginPath(); c.fillStyle = (o.colors || CLS)[o.labels ? o.labels[i] : y ? y[i] : 0]; c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 1; c.arc(f.X(p[0]), f.Y(p[1]), o.r || 3.6, 0, 2 * Math.PI); c.fill(); c.stroke(); });
    c.restore();
  }
  function region(ui, f, fn, nx, ny, colors) {
    var c = ui.ctx, cw = f.w / nx, ch = f.h / ny; c.save(); c.beginPath(); c.rect(f.l, f.t, f.w, f.h); c.clip();
    for (var i = 0; i < nx; i++) for (var j = 0; j < ny; j++) {
      var x = f.x0 + (i + .5) / nx * (f.x1 - f.x0), y = f.y0 + (j + .5) / ny * (f.y1 - f.y0), p = fn(x, y);
      var col = colors || [PAL.a, PAL.b]; c.globalAlpha = .12 + .26 * Math.abs(p - .5) * 2; c.fillStyle = p >= .5 ? col[1] : col[0];
      c.fillRect(f.l + i * cw, f.t + f.h - (j + 1) * ch, cw + .6, ch + .6);
    }
    c.restore();
  }
  function legend(ui, items, x, y) {
    var c = ui.ctx; c.save(); c.font = "11px sans-serif"; var yy = y;
    items.forEach(function (it) { c.fillStyle = it[1]; c.fillRect(x, yy - 8, 14, 3); c.fillStyle = ui.fg; c.textAlign = "left"; c.fillText(it[0], x + 18, yy); yy += 15; }); c.restore();
  }
  function kv(pairs) { return pairs.map(function (p) { return "<span><b>" + p[0] + "</b> " + p[1] + "</span>"; }).join(""); }

  /* =====================  1. Bias-variance (ch01)  ===================== */
  function cheb(t, d) { var r = [1, t]; for (var k = 2; k <= d; k++) r.push(2 * t * r[k - 1] - r[k - 2]); return r.slice(0, d + 1); }
  function polyFit(xs, ys, d, lam) {
    var p = d + 1, A = [], b = new Array(p).fill(0), i, j, k;
    for (i = 0; i < p; i++) A.push(new Array(p).fill(0));
    xs.forEach(function (x, n) { var f = cheb(2 * x - 1, d); for (j = 0; j < p; j++) { b[j] += f[j] * ys[n]; for (k = 0; k < p; k++) A[j][k] += f[j] * f[k]; } });
    for (i = 0; i < p; i++) A[i][i] += lam;
    return solve(A, b);
  }
  function polyEval(w, x) { var f = cheb(2 * x - 1, w.length - 1), s = 0; for (var j = 0; j < w.length; j++) s += w[j] * f[j]; return s; }
  W.biasvar = function (root) {
    build(root, {
      h: 340,
      controls: [
        { id: "deg", label: "Polynomial degree", min: 0, max: 14, step: 1, value: 3 },
        { id: "n", label: "Training points n", min: 6, max: 60, step: 1, value: 20 },
        { id: "sig", label: "Noise σ", min: 0, max: 0.8, step: 0.05, value: 0.3, fmt: function (v) { return fmt(v, 2); } }
      ],
      buttons: [{ label: "Resample data", onclick: function (ui) { ui.s.seed++; gen(ui); } }],
      init: function (ui) { ui.s.seed = 7; gen(ui); },
      onchange: function () { },
      draw: function (ui) {
        var v = ui.v, n = v.n, xs = ui.s.xs.slice(0, n), ys = xs.map(function (x, i) { return Math.sin(2 * Math.PI * x) + v.sig * ui.s.z[i]; });
        var w = polyFit(xs, ys, v.deg, 1e-9), tr = 0; xs.forEach(function (x, i) { var e = polyEval(w, x) - ys[i]; tr += e * e; }); tr /= n;
        var g = [], truth = [], te = 0, m = 200; for (var i = 0; i <= m; i++) { var x = i / m, fx = polyEval(w, x); g.push([x, fx]); truth.push([x, Math.sin(2 * Math.PI * x)]); te += Math.pow(fx - Math.sin(2 * Math.PI * x), 2); }
        te = te / (m + 1) + v.sig * v.sig;
        var f = frame(ui, 0, 1, -2, 2, { xl: "x", yl: "y" });
        line(ui, f, truth, PAL.g, 2, [6, 4]);
        ui.ctx.save(); ui.ctx.beginPath(); ui.ctx.rect(f.l, f.t, f.w, f.h); ui.ctx.clip(); line(ui, f, g, PAL.b, 2.5); ui.ctx.restore();
        dots(ui, f, xs.map(function (x, i) { return [x, ys[i]]; }), null, { colors: [PAL.a] });
        legend(ui, [["true curve sin(2πx)", PAL.g], ["fitted polynomial", PAL.b]], f.l + 8, f.t + 16);
        ui.s.tr = tr; ui.s.te = te;
      },
      info: function (ui) { return kv([["training MSE", fmt(ui.s.tr, 4)], ["expected test MSE", fmt(ui.s.te, 4)], ["irreducible noise σ²", fmt(ui.v.sig * ui.v.sig, 4)], ["parameters", ui.v.deg + 1]]); }
    });
    function gen(ui) { var r = rng(ui.s.seed); ui.s.xs = []; ui.s.z = []; for (var i = 0; i < 60; i++) { ui.s.xs.push(r()); ui.s.z.push(gauss(r)); } }
  };

  /* =====================  2. One outlier vs the line (ch02)  ===================== */
  W.outlier = function (root) {
    build(root, {
      h: 340,
      controls: [
        { id: "off", label: "Move the last point by", min: -12, max: 12, step: 0.5, value: 8 },
        { id: "lam", label: "Ridge penalty λ", min: 0, max: 100, step: 1, value: 0 }
      ],
      init: function (ui) { var r = rng(3); ui.s.x = []; ui.s.z = []; for (var i = 0; i < 12; i++) { ui.s.x.push(i * 0.9 + 0.5); ui.s.z.push(gauss(r) * 0.8); } },
      draw: function (ui) {
        var n = 12, xs = ui.s.x, ys = xs.map(function (x, i) { return 1 + 0.8 * x + ui.s.z[i] + (i === n - 1 ? ui.v.off : 0); });
        var mx = xs.reduce(function (a, b) { return a + b; }) / n, my = ys.reduce(function (a, b) { return a + b; }) / n, sxx = 0, sxy = 0;
        xs.forEach(function (x, i) { sxx += (x - mx) * (x - mx); sxy += (x - mx) * (ys[i] - my); });
        var b1 = sxy / sxx, b0 = my - b1 * mx, br = sxy / (sxx + ui.v.lam), ar = my - br * mx;
        var wts = new Array(n).fill(1), hb0 = b0, hb1 = b1;
        for (var it = 0; it < 30; it++) {
          var res = ys.map(function (y, i) { return y - hb0 - hb1 * xs[i]; }), ab = res.map(Math.abs).sort(function (a, b) { return a - b; });
          var s = Math.max(1e-6, ab[Math.floor(n / 2)] / 0.6745), k = 1.345 * s;
          wts = res.map(function (e) { return Math.abs(e) <= k ? 1 : k / Math.abs(e); });
          var sw = 0, swx = 0, swy = 0; xs.forEach(function (x, i) { sw += wts[i]; swx += wts[i] * x; swy += wts[i] * ys[i]; });
          var mxw = swx / sw, myw = swy / sw, a = 0, bq = 0; xs.forEach(function (x, i) { a += wts[i] * (x - mxw) * (ys[i] - myw); bq += wts[i] * (x - mxw) * (x - mxw); });
          hb1 = a / bq; hb0 = myw - hb1 * mxw;
        }
        var f = frame(ui, 0, 10, -14, 22, { xl: "x", yl: "y", dx: 0, dy: 0 });
        var ln = function (a, b) { return [[0, a], [10, a + 10 * b]]; };
        ui.ctx.save(); ui.ctx.beginPath(); ui.ctx.rect(f.l, f.t, f.w, f.h); ui.ctx.clip();
        line(ui, f, ln(1, 0.8), PAL.g, 2, [6, 4]); line(ui, f, ln(b0, b1), PAL.b, 2.5); line(ui, f, ln(ar, br), PAL.d, 2.5); line(ui, f, ln(hb0, hb1), PAL.c, 2.5);
        ui.ctx.restore();
        dots(ui, f, xs.map(function (x, i) { return [x, ys[i]]; }), null, { colors: [PAL.a] });
        legend(ui, [["true line", PAL.g], ["OLS", PAL.b], ["ridge", PAL.d], ["Huber (robust)", PAL.c]], f.l + 8, f.t + 16);
        ui.s.res = { b1: b1, br: br, hb1: hb1 };
      },
      info: function (ui) { var r = ui.s.res; return kv([["true slope", "0.800"], ["OLS slope", fmt(r.b1)], ["ridge slope", fmt(r.br)], ["Huber slope", fmt(r.hb1)]]); }
    });
  };

  /* =====================  3. Logistic regression (ch03)  ===================== */
  W.logistic = function (root) {
    build(root, {
      h: 340,
      controls: [
        { id: "sep", label: "Class separation", min: 0.5, max: 5, step: 0.25, value: 2.5 },
        { id: "it", label: "Gradient steps", min: 0, max: 400, step: 5, value: 60 },
        { id: "l2", label: "L2 penalty λ", min: 0, max: 1, step: 0.02, value: 0, fmt: function (v) { return fmt(v, 2); } }
      ],
      buttons: [{ label: "New sample", onclick: function (ui) { ui.s.seed++; } }],
      init: function (ui) { ui.s.seed = 11; },
      draw: function (ui) {
        var d = blobs(ui.s.seed, 80, ui.v.sep), X = d.X, y = d.y, w = [0, 0, 0], lr = 0.5, n = X.length, i, t;
        for (t = 0; t < ui.v.it; t++) {
          var g = [0, 0, 0];
          for (i = 0; i < n; i++) { var p = sigmoid(w[0] + w[1] * X[i][0] + w[2] * X[i][1]) - y[i]; g[0] += p; g[1] += p * X[i][0]; g[2] += p * X[i][1]; }
          w[0] -= lr * g[0] / n; w[1] -= lr * (g[1] / n + ui.v.l2 * w[1]); w[2] -= lr * (g[2] / n + ui.v.l2 * w[2]);
        }
        var b = bounds(X), f = frame(ui, b.x0, b.x1, b.y0, b.y1, { xl: "x₁", yl: "x₂" });
        region(ui, f, function (x, yy) { return sigmoid(w[0] + w[1] * x + w[2] * yy); }, 50, 34);
        dots(ui, f, X, y);
        var loss = 0, acc = 0; for (i = 0; i < n; i++) { var z = w[0] + w[1] * X[i][0] + w[2] * X[i][1], p2 = sigmoid(z); loss -= y[i] ? Math.log(p2 + 1e-12) : Math.log(1 - p2 + 1e-12); acc += (p2 >= .5) === (y[i] === 1) ? 1 : 0; }
        ui.s.res = { loss: loss / n, acc: acc / n, w: w };
      },
      info: function (ui) { var r = ui.s.res; return kv([["log-loss", fmt(r.loss)], ["accuracy", fmt(r.acc * 100, 1) + "%"], ["weights", "(" + r.w.map(function (q) { return fmt(q, 2); }).join(", ") + ")"]]); }
    });
  };

  /* =====================  4. Threshold explorer (ch04)  ===================== */
  W.threshold = function (root) {
    build(root, {
      h: 320,
      controls: [
        { id: "d", label: "Separation d (in σ)", min: 0, max: 4, step: 0.1, value: 1.5, fmt: function (v) { return fmt(v, 1); } },
        { id: "t", label: "Threshold t", min: -2, max: 5, step: 0.05, value: 0.75, fmt: function (v) { return fmt(v, 2); } },
        { id: "pi", label: "Positive share π", min: 0.01, max: 0.5, step: 0.01, value: 0.5, fmt: function (v) { return fmt(v, 2); } }
      ],
      draw: function (ui) {
        var d = ui.v.d, t = ui.v.t, pi = ui.v.pi, half = ui.W / 2;
        var f1 = frame(ui, -3, 7, 0, 0.45, { w: half, xl: "score", yl: "density", dy: 2 });
        var neg = [], pos = [], i; for (i = 0; i <= 200; i++) { var x = -3 + 10 * i / 200; neg.push([x, (1 - pi) * phi(x)]); pos.push([x, pi * phi(x - d)]); }
        line(ui, f1, neg, PAL.a, 2); line(ui, f1, pos, PAL.b, 2);
        line(ui, f1, [[t, 0], [t, 0.45]], ui.fg, 1.5, [4, 3]);
        legend(ui, [["negatives × (1−π)", PAL.a], ["positives × π", PAL.b]], f1.l + 6, f1.t + 14);
        var f2 = frame(ui, 0, 1, 0, 1, { ox: half, w: half, xl: "false-positive rate", yl: "true-positive rate" });
        var roc = []; for (i = 0; i <= 100; i++) { var tt = -4 + 12 * i / 100; roc.push([1 - Phi(tt), 1 - Phi(tt - d)]); }
        line(ui, f2, [[0, 0], [1, 1]], PAL.g, 1, [4, 4]); line(ui, f2, roc, PAL.c, 2.5);
        var fpr = 1 - Phi(t), tpr = 1 - Phi(t - d);
        ui.ctx.save(); ui.ctx.fillStyle = PAL.e; ui.ctx.beginPath(); ui.ctx.arc(f2.X(fpr), f2.Y(tpr), 6, 0, 2 * Math.PI); ui.ctx.fill(); ui.ctx.restore();
        var tp = tpr * pi, fp = fpr * (1 - pi), prec = tp + fp > 0 ? tp / (tp + fp) : 1;
        ui.s.res = { tpr: tpr, fpr: fpr, prec: prec, f1: prec + tpr > 0 ? 2 * prec * tpr / (prec + tpr) : 0, acc: tp + (1 - pi) * (1 - fpr), auc: Phi(d / Math.SQRT2) };
      },
      info: function (ui) { var r = ui.s.res; return kv([["recall (TPR)", fmt(r.tpr)], ["FPR", fmt(r.fpr)], ["precision", fmt(r.prec)], ["F1", fmt(r.f1)], ["accuracy", fmt(r.acc)], ["AUC", fmt(r.auc)]]); }
    });
  };

  /* =====================  5. k-NN (ch05)  ===================== */
  function knnPredict(X, y, k, q, skip) {
    var ds = []; for (var i = 0; i < X.length; i++) { if (i === skip) continue; var dx = X[i][0] - q[0], dy = X[i][1] - q[1]; ds.push([dx * dx + dy * dy, y[i]]); }
    ds.sort(function (a, b) { return a[0] - b[0]; }); var s = 0; for (var j = 0; j < k; j++) s += ds[j][1]; return s / k;
  }
  W.knn = function (root) {
    build(root, {
      h: 340,
      controls: [
        { id: "k", label: "Neighbours k", min: 1, max: 51, step: 2, value: 1 },
        { id: "noise", label: "Noise", min: 0.05, max: 0.5, step: 0.05, value: 0.25, fmt: function (v) { return fmt(v, 2); } }
      ],
      buttons: [{ label: "New sample", onclick: function (ui) { ui.s.seed++; } }],
      init: function (ui) { ui.s.seed = 5; },
      draw: function (ui) {
        var d = moons(ui.s.seed, 120, ui.v.noise), X = d.X, y = d.y, k = ui.v.k, b = bounds(X, .4), f = frame(ui, b.x0, b.x1, b.y0, b.y1);
        region(ui, f, function (x, yy) { return knnPredict(X, y, k, [x, yy], -1); }, 56, 38);
        dots(ui, f, X, y);
        var tr = 0, lo = 0; for (var i = 0; i < X.length; i++) { tr += (knnPredict(X, y, k, X[i], -1) >= .5) === (y[i] === 1); lo += (knnPredict(X, y, Math.min(k, X.length - 1), X[i], i) >= .5) === (y[i] === 1); }
        ui.s.res = { tr: tr / X.length, lo: lo / X.length };
      },
      info: function (ui) { return kv([["training accuracy (point counts itself)", fmt(ui.s.res.tr * 100, 1) + "%"], ["leave-one-out accuracy", fmt(ui.s.res.lo * 100, 1) + "%"]]); }
    });
  };

  /* =====================  6. Kernel boundary (ch06)  ===================== */
  W.kernel = function (root) {
    build(root, {
      h: 340,
      controls: [
        { id: "g", label: "Kernel width γ", min: -1, max: 1.7, step: 0.05, value: 0.3, map: function (v) { return Math.pow(10, v); }, fmt: function (v) { return fmt(v, 2); } },
        { id: "lam", label: "Regularisation λ", min: -3, max: 1, step: 0.1, value: -1, map: function (v) { return Math.pow(10, v); }, fmt: function (v) { return v < 0.01 ? v.toExponential(1) : fmt(v, 3); } },
        { id: "data", label: "Data", options: ["moons", "circles", "xor"], value: "moons" }
      ],
      buttons: [{ label: "New sample", onclick: function (ui) { ui.s.seed++; } }],
      init: function (ui) { ui.s.seed = 4; },
      draw: function (ui) {
        var gen = { moons: moons, circles: circles, xor: xor }[ui.v.data], d = gen(ui.s.seed, 80, ui.v.data === "xor" ? 0.3 : 0.18), X = d.X, y = d.y.map(function (q) { return q ? 1 : -1; }), n = X.length, g = ui.v.g;
        var K = function (a, b) { var dx = a[0] - b[0], dy = a[1] - b[1]; return Math.exp(-g * (dx * dx + dy * dy)); };
        var A = X.map(function (a, i) { return X.map(function (b, j) { return K(a, b) + (i === j ? ui.v.lam : 0); }); }), al = solve(A, y);
        var score = function (x, yy) { var s = 0, q = [x, yy]; for (var i = 0; i < n; i++) s += al[i] * K(X[i], q); return s; };
        var b = bounds(X, .4), f = frame(ui, b.x0, b.x1, b.y0, b.y1);
        region(ui, f, function (x, yy) { return 0.5 + 0.5 * Math.max(-1, Math.min(1, score(x, yy))); }, 56, 38);
        dots(ui, f, X, null, { labels: y.map(function (q) { return q > 0 ? 1 : 0; }) });
        var acc = 0; X.forEach(function (p, i) { acc += (score(p[0], p[1]) >= 0) === (y[i] > 0); }); ui.s.acc = acc / n;
      },
      info: function (ui) { return kv([["training accuracy", fmt(ui.s.acc * 100, 1) + "%"], ["model", "kernel ridge classifier with an RBF kernel (same kernel idea as an SVM, squared loss instead of hinge)"]]); }
    });
  };

  /* =====================  7. Tree and forest (ch07)  ===================== */
  function gini(c0, c1) { var n = c0 + c1; if (!n) return 0; var p = c1 / n; return 2 * p * (1 - p); }
  function grow(X, y, idx, depth, maxd, r, mtry) {
    var c1 = 0; idx.forEach(function (i) { c1 += y[i]; });
    var leaf = { p: idx.length ? c1 / idx.length : .5 };
    if (depth >= maxd || c1 === 0 || c1 === idx.length || idx.length < 2) return leaf;
    var feats = [0, 1]; if (mtry === 1) feats = [Math.floor(r() * 2)];
    var best = null;
    feats.forEach(function (ft) {
      var s = idx.slice().sort(function (a, b) { return X[a][ft] - X[b][ft]; }), l1 = 0, n = s.length;
      for (var i = 0; i < n - 1; i++) {
        l1 += y[s[i]]; if (X[s[i]][ft] === X[s[i + 1]][ft]) continue;
        var nl = i + 1, g = (nl * gini(nl - l1, l1) + (n - nl) * gini((n - nl) - (c1 - l1), c1 - l1)) / n;
        if (!best || g < best.g) best = { g: g, ft: ft, th: (X[s[i]][ft] + X[s[i + 1]][ft]) / 2 };
      }
    });
    if (!best) return leaf;
    var L = idx.filter(function (i) { return X[i][best.ft] <= best.th; }), R = idx.filter(function (i) { return X[i][best.ft] > best.th; });
    if (!L.length || !R.length) return leaf;
    return { ft: best.ft, th: best.th, l: grow(X, y, L, depth + 1, maxd, r, mtry), r: grow(X, y, R, depth + 1, maxd, r, mtry) };
  }
  function tpred(t, q) { while (t.l) t = q[t.ft] <= t.th ? t.l : t.r; return t.p; }
  W.forest = function (root) {
    build(root, {
      h: 340,
      controls: [
        { id: "depth", label: "Max depth", min: 1, max: 12, step: 1, value: 3 },
        { id: "trees", label: "Number of trees", min: 1, max: 60, step: 1, value: 1 },
        { id: "noise", label: "Noise", min: 0.1, max: 0.5, step: 0.05, value: 0.3, fmt: function (v) { return fmt(v, 2); } }
      ],
      buttons: [{ label: "New sample", onclick: function (ui) { ui.s.seed++; } }],
      init: function (ui) { ui.s.seed = 9; },
      draw: function (ui) {
        var d = moons(ui.s.seed, 100, ui.v.noise), te = moons(ui.s.seed + 1000, 400, ui.v.noise), X = d.X, y = d.y, n = X.length, r = rng(ui.s.seed * 7 + 1), T = [], i, t;
        for (t = 0; t < ui.v.trees; t++) {
          var idx = []; if (ui.v.trees === 1) for (i = 0; i < n; i++) idx.push(i); else for (i = 0; i < n; i++) idx.push(Math.floor(r() * n));
          T.push(grow(X, y, idx, 0, ui.v.depth, r, ui.v.trees === 1 ? 2 : 1));
        }
        var pr = function (q) { var s = 0; T.forEach(function (tt) { s += tpred(tt, q); }); return s / T.length; };
        var b = bounds(X, .4), f = frame(ui, b.x0, b.x1, b.y0, b.y1);
        region(ui, f, function (x, yy) { return pr([x, yy]); }, 50, 34); dots(ui, f, X, y);
        var a1 = 0, a2 = 0; X.forEach(function (p, i2) { a1 += (pr(p) >= .5) === (y[i2] === 1); }); te.X.forEach(function (p, i3) { a2 += (pr(p) >= .5) === (te.y[i3] === 1); });
        ui.s.res = { tr: a1 / X.length, te: a2 / te.X.length };
      },
      info: function (ui) { return kv([["training accuracy", fmt(ui.s.res.tr * 100, 1) + "%"], ["accuracy on 400 fresh points", fmt(ui.s.res.te * 100, 1) + "%"], ["model", ui.v.trees === 1 ? "single CART tree" : "random forest (bootstrap + 1 random feature per split)"]]); }
    });
  };

  /* =====================  8. k-means (ch08)  ===================== */
  W.kmeans = function (root) {
    function reseed(ui) {
      var r = rng(ui.s.seed * 31 + 7), k = ui.v.k; ui.s.cent = []; ui.s.iter = 0;
      for (var j = 0; j < k; j++) { var p = ui.s.X[Math.floor(r() * ui.s.X.length)]; ui.s.cent.push([p[0], p[1]]); }
      assign(ui);
    }
    function assign(ui) {
      var X = ui.s.X, C = ui.s.cent, inertia = 0; ui.s.lab = X.map(function (p) { var bj = 0, bd = 1e18; C.forEach(function (c, j) { var d = (p[0] - c[0]) * (p[0] - c[0]) + (p[1] - c[1]) * (p[1] - c[1]); if (d < bd) { bd = d; bj = j; } }); inertia += bd; return bj; });
      ui.s.inertia = inertia;
    }
    function step(ui) {
      var C = ui.s.cent, sx = C.map(function () { return [0, 0, 0]; }); ui.s.X.forEach(function (p, i) { var s = sx[ui.s.lab[i]]; s[0] += p[0]; s[1] += p[1]; s[2]++; });
      var moved = 0; sx.forEach(function (s, j) { if (s[2]) { var nx = s[0] / s[2], ny = s[1] / s[2]; moved += Math.abs(nx - C[j][0]) + Math.abs(ny - C[j][1]); C[j] = [nx, ny]; } });
      ui.s.iter++; assign(ui); return moved;
    }
    build(root, {
      h: 340,
      controls: [
        { id: "k", label: "Clusters k", min: 1, max: 8, step: 1, value: 4 },
        { id: "spread", label: "Cluster spread", min: 0.3, max: 1.5, step: 0.1, value: 0.7, fmt: function (v) { return fmt(v, 1); } }
      ],
      buttons: [
        { label: "One step", onclick: function (ui) { step(ui); } },
        { label: "Run to convergence", onclick: function (ui) { for (var i = 0; i < 100; i++) if (step(ui) < 1e-9) break; } },
        { label: "Random restart", onclick: function (ui) { ui.s.seed++; reseed(ui); } }
      ],
      init: function (ui) { ui.s.seed = 2; mk(ui); reseed(ui); },
      onchange: function (ui, id) { if (id === "spread") mk(ui); reseed(ui); },
      draw: function (ui) {
        var X = ui.s.X, b = bounds(X, .6), f = frame(ui, b.x0, b.x1, b.y0, b.y1);
        dots(ui, f, X, null, { labels: ui.s.lab, r: 3.4 });
        var c = ui.ctx; c.save(); ui.s.cent.forEach(function (p, j) { c.strokeStyle = "#000"; c.fillStyle = CLS[j % CLS.length]; c.lineWidth = 2; c.beginPath(); c.arc(f.X(p[0]), f.Y(p[1]), 8, 0, 2 * Math.PI); c.fill(); c.stroke(); }); c.restore();
      },
      info: function (ui) { return kv([["iteration", ui.s.iter], ["inertia (sum of squared distances)", fmt(ui.s.inertia, 2)], ["tip", "restart several times: different starts can end in different local optima"]]); }
    });
    function mk(ui) { var r = rng(77), cs = [[-2.5, -2], [2.5, -2], [-2.5, 2.2], [2.5, 2.2]], X = []; for (var i = 0; i < 160; i++) { var c = cs[i % 4]; X.push([c[0] + ui.v.spread * gauss(r), c[1] + ui.v.spread * gauss(r)]); } ui.s.X = X; }
  };

  /* =====================  9. PCA (ch09)  ===================== */
  W.pca = function (root) {
    build(root, {
      h: 340,
      controls: [
        { id: "ang", label: "Rotate the cloud (°)", min: 0, max: 175, step: 5, value: 35, fmt: function (v) { return v + "°"; } },
        { id: "ratio", label: "Elongation σ₁/σ₂", min: 1, max: 6, step: 0.25, value: 3, fmt: function (v) { return fmt(v, 2); } },
        { id: "me", label: "Your axis (°)", min: 0, max: 175, step: 5, value: 100, fmt: function (v) { return v + "°"; } }
      ],
      init: function (ui) { var r = rng(21); ui.s.z = []; for (var i = 0; i < 150; i++) ui.s.z.push([gauss(r), gauss(r)]); },
      draw: function (ui) {
        var a = ui.v.ang * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), X = ui.s.z.map(function (z) { var u = z[0] * ui.v.ratio * 0.8, w = z[1] * 0.8; return [ca * u - sa * w, sa * u + ca * w]; });
        var mx = 0, my = 0; X.forEach(function (p) { mx += p[0]; my += p[1]; }); mx /= X.length; my /= X.length; X = X.map(function (p) { return [p[0] - mx, p[1] - my]; });
        var sxx = 0, syy = 0, sxy = 0; X.forEach(function (p) { sxx += p[0] * p[0]; syy += p[1] * p[1]; sxy += p[0] * p[1]; }); sxx /= X.length; syy /= X.length; sxy /= X.length;
        var tr = sxx + syy, det = sxx * syy - sxy * sxy, disc = Math.sqrt(Math.max(0, tr * tr / 4 - det)), l1 = tr / 2 + disc, l2 = tr / 2 - disc, th = 0.5 * Math.atan2(2 * sxy, sxx - syy), v1 = [Math.cos(th), Math.sin(th)];
        var m = ui.v.me * Math.PI / 180, u = [Math.cos(m), Math.sin(m)], vu = sxx * u[0] * u[0] + 2 * sxy * u[0] * u[1] + syy * u[1] * u[1];
        var R = 9, f = frame(ui, -R, R, -R * 340 / ui.W, R * 340 / ui.W, { noGrid: false });
        dots(ui, f, X, null, { colors: [PAL.a], r: 3.2 });
        var c = ui.ctx; c.save(); c.beginPath(); c.rect(f.l, f.t, f.w, f.h); c.clip();
        line(ui, f, [[-12 * u[0], -12 * u[1]], [12 * u[0], 12 * u[1]]], PAL.b, 2.5, [7, 4]);
        line(ui, f, [[-12 * v1[0], -12 * v1[1]], [12 * v1[0], 12 * v1[1]]], PAL.c, 2.5);
        X.forEach(function (p) { var s = p[0] * u[0] + p[1] * u[1]; line(ui, f, [[p[0], p[1]], [s * u[0], s * u[1]]], "rgba(221,107,32,.25)", 1); });
        c.restore();
        legend(ui, [["principal axis (PC1)", PAL.c], ["your axis", PAL.b]], f.l + 8, f.t + 16);
        ui.s.res = { l1: l1, l2: l2, vu: vu, err: tr - vu, errPc: l2 };
      },
      info: function (ui) { var r = ui.s.res; return kv([["λ₁, λ₂", fmt(r.l1, 2) + ", " + fmt(r.l2, 2)], ["PC1 explains", fmt(100 * r.l1 / (r.l1 + r.l2), 1) + "%"], ["variance on your axis", fmt(r.vu, 2)], ["reconstruction error on your axis", fmt(r.err, 2)], ["smallest possible error (PC1)", fmt(r.errPc, 2)]]); }
    });
  };

  /* =====================  10. Tiny neural network (ch10)  ===================== */
  W.nn = function (root) {
    function init(ui) {
      var H = ui.v.h, r = rng(100 + ui.s.seed); ui.s.W1 = []; ui.s.b1 = []; ui.s.W2 = []; ui.s.b2 = 0; ui.s.ep = 0; ui.s.loss = NaN;
      for (var j = 0; j < H; j++) { ui.s.W1.push([gauss(r) * 0.8, gauss(r) * 0.8]); ui.s.b1.push(0); ui.s.W2.push(gauss(r) * 0.8); }
      var gen = { moons: moons, circles: circles, xor: xor }[ui.v.data]; ui.s.d = gen(3, 100, ui.v.data === "xor" ? 0.2 : 0.1);
      if (ui.v.data === "moons") ui.s.d.X = ui.s.d.X.map(function (p) { return [p[0] - 0.5, p[1] - 0.25]; });
    }
    function fwd(ui, x) { var h = [], z = ui.s.b2; for (var j = 0; j < ui.s.W1.length; j++) { var a = Math.tanh(ui.s.W1[j][0] * x[0] + ui.s.W1[j][1] * x[1] + ui.s.b1[j]); h.push(a); z += ui.s.W2[j] * a; } return { h: h, p: sigmoid(z) }; }
    function train(ui, n) {
      var X = ui.s.d.X, y = ui.s.d.y, N = X.length, H = ui.s.W1.length, lr = ui.v.lr;
      for (var e = 0; e < n; e++) {
        var g1 = ui.s.W1.map(function () { return [0, 0]; }), gb1 = new Array(H).fill(0), g2 = new Array(H).fill(0), gb2 = 0, loss = 0;
        for (var i = 0; i < N; i++) {
          var o = fwd(ui, X[i]), d = o.p - y[i]; loss -= y[i] ? Math.log(o.p + 1e-12) : Math.log(1 - o.p + 1e-12); gb2 += d;
          for (var j = 0; j < H; j++) { g2[j] += d * o.h[j]; var dh = d * ui.s.W2[j] * (1 - o.h[j] * o.h[j]); g1[j][0] += dh * X[i][0]; g1[j][1] += dh * X[i][1]; gb1[j] += dh; }
        }
        for (var k = 0; k < H; k++) { ui.s.W1[k][0] -= lr * g1[k][0] / N; ui.s.W1[k][1] -= lr * g1[k][1] / N; ui.s.b1[k] -= lr * gb1[k] / N; ui.s.W2[k] -= lr * g2[k] / N; }
        ui.s.b2 -= lr * gb2 / N; ui.s.ep++; ui.s.loss = loss / N;
      }
    }
    build(root, {
      h: 340,
      controls: [
        { id: "data", label: "Data", options: ["xor", "circles", "moons"], value: "xor" },
        { id: "h", label: "Hidden units", min: 1, max: 16, step: 1, value: 4 },
        { id: "lr", label: "Learning rate", min: 0.05, max: 2, step: 0.05, value: 0.5, fmt: function (v) { return fmt(v, 2); } }
      ],
      buttons: [
        { label: "Train 200 epochs", onclick: function (ui) { train(ui, 200); } },
        { label: "Train 1000 epochs", onclick: function (ui) { train(ui, 1000); } },
        { label: "Reset weights", onclick: function (ui) { ui.s.seed++; init(ui); } }
      ],
      init: function (ui) { ui.s.seed = 1; init(ui); },
      onchange: function (ui, id) { if (id !== "lr") init(ui); },
      draw: function (ui) {
        var X = ui.s.d.X, y = ui.s.d.y, b = bounds(X, .5), f = frame(ui, b.x0, b.x1, b.y0, b.y1);
        region(ui, f, function (x, yy) { return fwd(ui, [x, yy]).p; }, 50, 34); dots(ui, f, X, y);
        var acc = 0, loss = 0; X.forEach(function (p, i) { var q = fwd(ui, p).p; acc += (q >= .5) === (y[i] === 1); loss -= y[i] ? Math.log(q + 1e-12) : Math.log(1 - q + 1e-12); }); ui.s.acc = acc / X.length; ui.s.cur = loss / X.length;
      },
      info: function (ui) { return kv([["epochs", ui.s.ep], ["log-loss", fmt(ui.s.cur, 4)], ["accuracy", fmt(ui.s.acc * 100, 1) + "%"], ["parameters", ui.v.h * 4 + 1]]); }
    });
  };

  /* =====================  11. Beta-binomial (ch11)  ===================== */
  W.beta = function (root) {
    build(root, {
      h: 320,
      controls: [
        { id: "a", label: "Prior α", min: 0.5, max: 30, step: 0.5, value: 2 },
        { id: "b", label: "Prior β", min: 0.5, max: 30, step: 0.5, value: 2 },
        { id: "n", label: "Tosses n", min: 0, max: 200, step: 1, value: 10 },
        { id: "hf", label: "Observed heads share", min: 0, max: 1, step: 0.05, value: 0.7, fmt: function (v) { return fmt(v, 2); } }
      ],
      draw: function (ui) {
        var a = ui.v.a, b = ui.v.b, n = ui.v.n, h = Math.round(ui.v.hf * n), N = 600, th = [], pri = [], lik = [], pos = [], i;
        var lg = function (x) { return x * Math.log(x) - x; };
        for (i = 1; i < N; i++) {
          var t = i / N; th.push(t);
          pri.push(Math.exp((a - 1) * Math.log(t) + (b - 1) * Math.log(1 - t)));
          lik.push(Math.exp(h * Math.log(t) + (n - h) * Math.log(1 - t)));
        }
        var norm = function (arr) { var s = arr.reduce(function (p, q) { return p + q; }) / N; return arr.map(function (v) { return v / s; }); };
        pri = norm(pri); var lk = norm(lik); pos = norm(pri.map(function (p, j) { return p * lik[j]; }));
        var cum = 0, lo = null, hi = null; pos.forEach(function (p, j) { cum += p / N; if (lo === null && cum >= .025) lo = th[j]; if (hi === null && cum >= .975) hi = th[j]; });
        var ymax = Math.max.apply(null, pri.concat(lk, pos)) * 1.08, f = frame(ui, 0, 1, 0, Math.min(ymax, 40), { xl: "probability of heads θ", yl: "density", dy: 1 });
        var mk = function (arr) { return th.map(function (t, j) { return [t, Math.min(arr[j], 40)]; }); };
        line(ui, f, mk(pri), PAL.a, 2); line(ui, f, mk(lk), PAL.g, 2, [5, 4]); line(ui, f, mk(pos), PAL.b, 3);
        var c = ui.ctx; c.save(); c.fillStyle = "rgba(221,107,32,.18)"; c.beginPath(); c.moveTo(f.X(lo), f.Y(0));
        th.forEach(function (t, j) { if (t >= lo && t <= hi) c.lineTo(f.X(t), f.Y(Math.min(pos[j], 40))); }); c.lineTo(f.X(hi), f.Y(0)); c.fill(); c.restore();
        legend(ui, [["prior Beta(α,β)", PAL.a], ["likelihood (scaled)", PAL.g], ["posterior + 95% interval", PAL.b]], f.l + 8, f.t + 16);
        ui.s.res = { h: h, mean: (a + h) / (a + b + n), lo: lo, hi: hi, mle: n ? h / n : NaN, pm: a / (a + b) };
      },
      info: function (ui) { var r = ui.s.res; return kv([["heads", r.h + " of " + ui.v.n], ["prior mean", fmt(r.pm)], ["MLE", isNaN(r.mle) ? "–" : fmt(r.mle)], ["posterior mean (α+h)/(α+β+n)", fmt(r.mean, 4)], ["95% credible interval", "[" + fmt(r.lo, 3) + ", " + fmt(r.hi, 3) + "]"]]); }
    });
  };

  /* =====================  12. Cliff walking (ch12)  ===================== */
  W.cliff = function (root) {
    var R = 4, C = 12, MOVES = [[-1, 0], [0, 1], [1, 0], [0, -1]], ARR = ["↑", "→", "↓", "←"];
    function stepEnv(s, a) {
      var r = Math.floor(s / C), c = s % C, nr = Math.min(R - 1, Math.max(0, r + MOVES[a][0])), nc = Math.min(C - 1, Math.max(0, c + MOVES[a][1]));
      if (nr === R - 1 && nc > 0 && nc < C - 1) return { s: (R - 1) * C, r: -100, done: false };
      var ns = nr * C + nc; return { s: ns, r: -1, done: ns === R * C - 1 };
    }
    function run(ui) {
      var Q = []; for (var i = 0; i < R * C; i++) Q.push([0, 0, 0, 0]);
      var rg = rng(12), al = ui.v.alpha, eps = ui.v.eps, ga = 1, sarsa = ui.v.algo === "SARSA", rets = [];
      var pick = function (s) { if (rg() < eps) return Math.floor(rg() * 4); var b = 0; for (var a = 1; a < 4; a++) if (Q[s][a] > Q[s][b] + 1e-12) b = a; else if (Math.abs(Q[s][a] - Q[s][b]) <= 1e-12 && rg() < .5) b = a; return b; };
      for (var ep = 0; ep < ui.v.eps_n; ep++) {
        var s = (R - 1) * C, a = pick(s), tot = 0, t = 0;
        while (t++ < 300) {
          var o = stepEnv(s, a), a2 = pick(o.s), tgt = o.done ? 0 : (sarsa ? Q[o.s][a2] : Math.max.apply(null, Q[o.s]));
          Q[s][a] += al * (o.r + ga * tgt - Q[s][a]); tot += o.r; s = o.s; a = a2; if (o.done) break;
        }
        rets.push(tot);
      }
      ui.s.Q = Q; ui.s.rets = rets;
    }
    build(root, {
      h: 300,
      controls: [
        { id: "algo", label: "Algorithm", options: ["Q-learning", "SARSA"], value: "Q-learning" },
        { id: "eps", label: "Exploration ε", min: 0, max: 0.5, step: 0.01, value: 0.1, fmt: function (v) { return fmt(v, 2); } },
        { id: "alpha", label: "Learning rate α", min: 0.05, max: 1, step: 0.05, value: 0.5, fmt: function (v) { return fmt(v, 2); } },
        { id: "eps_n", label: "Training episodes", min: 0, max: 800, step: 10, value: 500 }
      ],
      init: function (ui) { run(ui); },
      onchange: function (ui) { run(ui); },
      draw: function (ui) {
        var c = ui.ctx, cw = Math.min(ui.W / C, 62), chh = (ui.H - 20) / R, ox = (ui.W - cw * C) / 2;
        var path = {}, s = (R - 1) * C, t = 0; while (t++ < 60 && s !== R * C - 1) { path[s] = true; var b = 0; for (var a = 1; a < 4; a++) if (ui.s.Q[s][a] > ui.s.Q[s][b] + 1e-12) b = a; var o = stepEnv(s, b); s = o.s; }
        path[s] = true;
        c.save(); c.font = "16px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
        for (var i = 0; i < R * C; i++) {
          var r = Math.floor(i / C), cc = i % C, x = ox + cc * cw, y = 10 + r * chh, cliff = r === R - 1 && cc > 0 && cc < C - 1;
          c.fillStyle = cliff ? "rgba(197,48,48,.35)" : path[i] ? "rgba(47,133,90,.30)" : "rgba(128,128,128,.10)"; c.fillRect(x + 1, y + 1, cw - 2, chh - 2);
          c.fillStyle = ui.fg;
          if (cliff) { c.font = "11px sans-serif"; c.fillText("cliff", x + cw / 2, y + chh / 2); c.font = "16px sans-serif"; }
          else if (i === (R - 1) * C) c.fillText("S", x + cw / 2, y + chh / 2 - 8);
          else if (i === R * C - 1) c.fillText("G", x + cw / 2, y + chh / 2);
          if (!cliff && i !== R * C - 1) { var q = ui.s.Q[i], bb = 0; for (var k = 1; k < 4; k++) if (q[k] > q[bb] + 1e-12) bb = k; c.fillStyle = path[i] ? PAL.c : ui.fg; c.fillText(ARR[bb], x + cw / 2, y + chh / 2 + (i === (R - 1) * C ? 10 : 0)); }
        }
        c.restore();
        var last = ui.s.rets.slice(-50); ui.s.avg = last.length ? last.reduce(function (p, q) { return p + q; }) / last.length : NaN; ui.s.plen = Object.keys(path).length - 1;
      },
      info: function (ui) { return kv([["mean return, last 50 training episodes", isNaN(ui.s.avg) ? "–" : fmt(ui.s.avg, 1)], ["greedy path length", ui.s.plen + " steps"], ["reading", "green = the greedy path; Q-learning hugs the cliff, SARSA keeps away when ε > 0"]]); }
    });
  };

  /* =====================  13a. Drift (ch13)  ===================== */
  var DEC = [-1.2815515655, -0.8416212336, -0.5244005101, -0.2533471031, 0, 0.2533471031, 0.5244005101, 0.8416212336, 1.2815515655];
  W.drift = function (root) {
    build(root, {
      h: 320,
      controls: [
        { id: "mu", label: "Mean shift (in σ)", min: -1, max: 3, step: 0.05, value: 0.5, fmt: function (v) { return fmt(v, 2); } },
        { id: "sr", label: "Spread ratio", min: 0.5, max: 2, step: 0.05, value: 1, fmt: function (v) { return fmt(v, 2); } }
      ],
      draw: function (ui) {
        var mu = ui.v.mu, sr = ui.v.sr, f = frame(ui, -4, 6, 0, 0.5, { xl: "feature value", yl: "density", dy: 2 }), ref = [], liv = [], i;
        for (i = 0; i <= 200; i++) { var x = -4 + 10 * i / 200; ref.push([x, phi(x)]); liv.push([x, phi((x - mu) / sr) / sr]); }
        line(ui, f, ref, PAL.a, 2.5); line(ui, f, liv, PAL.b, 2.5);
        DEC.forEach(function (e) { line(ui, f, [[e, 0], [e, 0.5]], "rgba(128,128,128,.35)", 1, [3, 3]); });
        legend(ui, [["reference (training)", PAL.a], ["live traffic", PAL.b], ["dotted: 10 reference deciles", PAL.g]], f.l + 8, f.t + 16);
        var edges = [-Infinity].concat(DEC, [Infinity]), psi = 0;
        for (i = 0; i < 10; i++) { var e = 0.1, a = (edges[i + 1] === Infinity ? 1 : Phi((edges[i + 1] - mu) / sr)) - (edges[i] === -Infinity ? 0 : Phi((edges[i] - mu) / sr)); a = Math.max(a, 1e-12); psi += (a - e) * Math.log(a / e); }
        var ks = 0; for (i = 0; i <= 800; i++) { var xx = -6 + 14 * i / 800; ks = Math.max(ks, Math.abs(Phi(xx) - Phi((xx - mu) / sr))); }
        ui.s.res = { psi: psi, ks: ks };
      },
      info: function (ui) { var p = ui.s.res.psi; return kv([["PSI (10 reference-decile bins)", fmt(p, 4)], ["verdict (convention)", p < 0.1 ? "stable" : p < 0.25 ? "moderate shift" : "major shift"], ["KS distance", fmt(ui.s.res.ks, 3)]]); }
    });
  };

  /* =====================  13b. A/B sample size (ch13)  ===================== */
  W.abtest = function (root) {
    build(root, {
      h: 320,
      controls: [
        { id: "p1", label: "Baseline rate", min: 0.01, max: 0.5, step: 0.005, value: 0.1, fmt: function (v) { return fmt(v * 100, 1) + "%"; } },
        { id: "lift", label: "Smallest lift to detect (points)", min: 0.1, max: 5, step: 0.1, value: 1, fmt: function (v) { return fmt(v, 1) + " pt"; } },
        { id: "pw", label: "Power", min: 0.7, max: 0.95, step: 0.05, value: 0.8, fmt: function (v) { return fmt(v * 100, 0) + "%"; } },
        { id: "al", label: "Significance α", min: 0.01, max: 0.1, step: 0.01, value: 0.05, fmt: function (v) { return fmt(v, 2); } }
      ],
      draw: function (ui) {
        var p1 = ui.v.p1, p2 = Math.min(0.999, p1 + ui.v.lift / 100), za = invPhi(1 - ui.v.al / 2), zb = invPhi(ui.v.pw);
        var nfun = function (d) { var q2 = Math.min(0.999, p1 + d); return Math.pow(za + zb, 2) * (p1 * (1 - p1) + q2 * (1 - q2)) / ((q2 - p1) * (q2 - p1)); };
        var f = frame(ui, 0.1, 5, 0, 1, { xl: "lift to detect (percentage points)", yl: "users per arm (log scale)", noGrid: true });
        var lo = Math.log10(Math.max(50, nfun(5) * 0.5)), hi = Math.log10(nfun(0.1) * 1.5), pts = [], c = ui.ctx, i;
        for (i = 0; i <= 100; i++) { var d = 0.1 + 4.9 * i / 100; pts.push([d, (Math.log10(nfun(d / 100)) - lo) / (hi - lo)]); }
        c.save(); c.font = "11px sans-serif"; c.fillStyle = ui.fg; c.strokeStyle = "rgba(128,128,128,.28)";
        for (i = 0; i <= 4; i++) { var xv = 0.1 + 4.9 * i / 4; c.textAlign = "center"; c.fillText(fmt(xv, 1), f.X(xv), f.t + f.h + 14); }
        for (var e = Math.ceil(lo); e <= Math.floor(hi); e++) { var yy = f.Y((e - lo) / (hi - lo)); c.beginPath(); c.moveTo(f.l, yy); c.lineTo(f.l + f.w, yy); c.stroke(); c.textAlign = "right"; c.fillText("10^" + e, f.l - 4, yy + 4); }
        c.restore();
        line(ui, f, pts, PAL.b, 2.5);
        var n = nfun(ui.v.lift / 100); c.save(); c.fillStyle = PAL.e; c.beginPath(); c.arc(f.X(ui.v.lift), f.Y((Math.log10(n) - lo) / (hi - lo)), 6, 0, 2 * Math.PI); c.fill(); c.restore();
        ui.s.res = { n: n, p2: p2 };
      },
      info: function (ui) { var n = ui.s.res.n; return kv([["users per arm", commas(Math.ceil(n))], ["total users (two arms)", commas(2 * Math.ceil(n))], ["alternative rate", fmt(ui.s.res.p2 * 100, 1) + "%"], ["rule", "halving the lift roughly quadruples the sample"]]); }
    });
  };

  function init() {
    document.querySelectorAll(".ml-live[data-widget]:not(.ml-live-ready)").forEach(function (el) {
      var fn = W[el.getAttribute("data-widget")]; if (fn) { try { fn(el); } catch (e) { el.textContent = "Playground could not start: " + e.message; } }
    });
  }
  window.MLLive = { widgets: W, init: init, _math: { Phi: Phi, invPhi: invPhi, erf: erf },
    h: { build: build, frame: frame, line: line, dots: dots, region: region, legend: legend, kv: kv, rng: rng, gauss: gauss, solve: solve, Phi: Phi, phi: phi, invPhi: invPhi, sigmoid: sigmoid, fmt: fmt, commas: commas, PAL: PAL, CLS: CLS, blobs: blobs, moons: moons, bounds: bounds } };

  if (window.document$) { window.document$.subscribe(init); } else { document.addEventListener("DOMContentLoaded", init); }
})();
