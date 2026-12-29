/* More live playgrounds for the ML track (extends ml-live.js). Vanilla JS, no libraries. */
(function () {
  "use strict";
  if (!window.MLLive) return;
  var W = window.MLLive.widgets, H = window.MLLive.h;
  var build = H.build, frame = H.frame, line = H.line, dots = H.dots, legend = H.legend, kv = H.kv, rng = H.rng, gauss = H.gauss, solve = H.solve,
    Phi = H.Phi, phi = H.phi, fmt = H.fmt, PAL = H.PAL, CLS = H.CLS, sigmoid = H.sigmoid;
  var pow10 = function (v) { return Math.pow(10, v); };
  function sci(v) { return v < 0.01 ? v.toExponential(1) : fmt(v, v < 1 ? 3 : 2); }
  function heat(t) { t = Math.max(0, Math.min(1, t)); var r = Math.round(40 + 215 * t), g = Math.round(90 + 130 * (1 - Math.abs(t - .5) * 2)), b = Math.round(220 - 190 * t); return "rgba(" + r + "," + g + "," + b + ",.55)"; }
  function cells(ui, f, fn, nx, ny) {
    var c = ui.ctx, cw = f.w / nx, ch = f.h / ny; c.save(); c.beginPath(); c.rect(f.l, f.t, f.w, f.h); c.clip();
    for (var i = 0; i < nx; i++) for (var j = 0; j < ny; j++) { var x = f.x0 + (i + .5) / nx * (f.x1 - f.x0), y = f.y0 + (j + .5) / ny * (f.y1 - f.y0); c.fillStyle = heat(fn(x, y)); c.fillRect(f.l + i * cw, f.t + f.h - (j + 1) * ch, cw + .6, ch + .6); }
    c.restore();
  }
  function dot(ui, f, x, y, col, r) { var c = ui.ctx; c.save(); c.fillStyle = col; c.beginPath(); c.arc(f.X(x), f.Y(y), r || 5, 0, 2 * Math.PI); c.fill(); c.restore(); }
  function chol(A) {
    var n = A.length, L = A.map(function () { return new Array(n).fill(0); });
    for (var i = 0; i < n; i++) for (var j = 0; j <= i; j++) { var s = A[i][j]; for (var k = 0; k < j; k++) s -= L[i][k] * L[j][k]; L[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / L[j][j]; }
    return L;
  }
  function cholSolve(L, b) {
    var n = b.length, y = new Array(n), x = new Array(n), i, k;
    for (i = 0; i < n; i++) { var s = b[i]; for (k = 0; k < i; k++) s -= L[i][k] * y[k]; y[i] = s / L[i][i]; }
    for (i = n - 1; i >= 0; i--) { var t = y[i]; for (k = i + 1; k < n; k++) t -= L[k][i] * x[k]; x[i] = t / L[i][i]; }
    return x;
  }

  /* ---- ch02: gradient descent fitting a line ---- */
  W.gdline = function (root) {
    function prep(ui) {
      var r = rng(8), n = 12, xs0 = [], ys = [], i; for (i = 0; i < n; i++) { var x = 1 + i * 0.8 + 0.2 * r(); xs0.push(x); ys.push(2 + 0.7 * x + 0.5 * gauss(r)); }
      ui.s.raw = { xs: xs0, ys: ys, n: n };
    }
    function stats(ui) {
      var raw = ui.s.raw, n = raw.n, i, mx0 = 0; raw.xs.forEach(function (x) { mx0 += x; }); mx0 /= n;
      var xs = raw.xs.map(function (x) { return ui.v.scale === "centred x" ? x - mx0 : x; }), ys = raw.ys;
      var mx = 0, my = 0, mxx = 0, mxy = 0; for (i = 0; i < n; i++) { mx += xs[i]; my += ys[i]; mxx += xs[i] * xs[i]; mxy += xs[i] * ys[i]; } mx /= n; my /= n; mxx /= n; mxy /= n;
      var b1 = (mxy - mx * my) / (mxx - mx * mx), b0 = my - b1 * mx, tr = 1 + mxx, det = mxx - mx * mx, sq = Math.sqrt(tr * tr / 4 - det);
      return { xs: xs, ys: ys, n: n, b0: b0, b1: b1, lmax: tr / 2 + sq, lmin: tr / 2 - sq };
    }
    function loss(d, b0, b1) { var s = 0; for (var i = 0; i < d.n; i++) { var e = b0 + b1 * d.xs[i] - d.ys[i]; s += e * e; } return s / (2 * d.n); }
    build(root, {
      h: 330,
      controls: [
        { id: "lr", label: "Learning rate η", min: -3, max: -0.2, step: 0.02, value: -1.3, map: pow10, fmt: function (v) { return fmt(v, 4); } },
        { id: "steps", label: "Steps", min: 1, max: 300, step: 1, value: 60 },
        { id: "scale", label: "Input scaling", options: ["raw x", "centred x"], value: "raw x" }
      ],
      init: function (ui) { prep(ui); },
      draw: function (ui) {
        var d = stats(ui), lr = ui.v.lr, b0 = 0, b1 = 0, path = [[0, 0]], ls = [loss(d, 0, 0)], blew = false, i;
        for (i = 0; i < ui.v.steps; i++) {
          var g0 = 0, g1 = 0; for (var k = 0; k < d.n; k++) { var e = b0 + b1 * d.xs[k] - d.ys[k]; g0 += e; g1 += e * d.xs[k]; }
          b0 -= lr * g0 / d.n; b1 -= lr * g1 / d.n; var L = loss(d, b0, b1);
          if (!isFinite(L) || L > 1e12) { blew = true; break; }
          path.push([b0, b1]); ls.push(L);
        }
        var half = ui.W * 0.5, f1 = frame(ui, -1, 7, -0.5, 1.6, { w: half, xl: "intercept β₀", yl: "slope β₁" });
        var lmax = Math.log10(loss(d, -1, -0.5) + 1), lmin = Math.log10(loss(d, d.b0, d.b1) + 1);
        cells(ui, f1, function (x, y) { return (Math.log10(loss(d, x, y) + 1) - lmin) / (lmax - lmin); }, 50, 36);
        var c = ui.ctx; c.save(); c.beginPath(); c.rect(f1.l, f1.t, f1.w, f1.h); c.clip(); line(ui, f1, path, PAL.b, 2); c.restore();
        dot(ui, f1, 0, 0, PAL.g, 4); dot(ui, f1, d.b0, d.b1, PAL.c, 6);
        var f2 = frame(ui, 0, Math.max(10, ls.length - 1), -4, 3, { ox: half, w: half, xl: "step", yl: "log₁₀ loss", dx: 0, dy: 0 });
        line(ui, f2, ls.map(function (v, j) { return [j, Math.max(-4, Math.min(3, Math.log10(v)))]; }), PAL.a, 2.5);
        var thr = 2 / d.lmax, conv = Math.sqrt(Math.pow(b0 - d.b0, 2) + Math.pow(b1 - d.b1, 2)) < 0.02;
        ui.s.res = { thr: thr, verdict: blew || lr > thr ? "diverges: η is above 2/λ_max" : conv ? "converged" : "still crawling toward the optimum", b0: b0, b1: b1, kappa: d.lmax / d.lmin, d: d };
      },
      info: function (ui) {
        var r = ui.s.res, d = r.d; return kv([["η", fmt(ui.v.lr, 4)], ["stability limit 2/λ_max", fmt(r.thr, 4)], ["verdict", r.verdict], ["condition number λ_max/λ_min", fmt(r.kappa, 1)],
          ["current line", "β₀ = " + fmt(r.b0, 2) + ", β₁ = " + fmt(r.b1, 3)], ["least-squares optimum", "β₀ = " + fmt(d.b0, 2) + ", β₁ = " + fmt(d.b1, 3)]]);
      }
    });
  };

  /* ---- ch02: ridge vs lasso shrinkage ---- */
  W.shrink = function (root) {
    build(root, {
      h: 320,
      controls: [
        { id: "lam", label: "Ridge λ", min: 0, max: 4, step: 0.1, value: 0.5, fmt: function (v) { return fmt(v, 1); } },
        { id: "t", label: "Lasso threshold t", min: 0, max: 4, step: 0.1, value: 1.5, fmt: function (v) { return fmt(v, 1); } }
      ],
      draw: function (ui) {
        var f = frame(ui, -4, 4, -4, 4, { xl: "least-squares coefficient", yl: "penalised coefficient" }), lam = ui.v.lam, t = ui.v.t, soft = function (b) { return Math.sign(b) * Math.max(0, Math.abs(b) - t); };
        line(ui, f, [[-4, -4], [4, 4]], PAL.g, 1, [4, 4]);
        var rp = [], lp = [], b; for (b = -4; b <= 4.001; b += 0.05) { rp.push([b, b / (1 + lam)]); lp.push([b, soft(b)]); }
        line(ui, f, rp, PAL.a, 2.5); line(ui, f, lp, PAL.b, 2.5);
        [3, -1, 0.4].forEach(function (v) { dot(ui, f, v, v / (1 + lam), PAL.a, 5); dot(ui, f, v, soft(v), PAL.b, 5); });
        legend(ui, [["ridge: divide by 1+λ", PAL.a], ["lasso: soft threshold", PAL.b], ["no penalty", PAL.g]], f.l + 8, f.t + 16);
      },
      info: function (ui) { var s = function (b) { return Math.sign(b) * Math.max(0, Math.abs(b) - ui.v.t); }; return kv([["ridge on (3, −1, 0.4)", [3, -1, 0.4].map(function (b) { return fmt(b / (1 + ui.v.lam), 3); }).join(", ")], ["lasso on (3, −1, 0.4)", [3, -1, 0.4].map(function (b) { return fmt(s(b), 3); }).join(", ")]]); }
    });
  };

  /* ---- ch01: central limit theorem ---- */
  W.clt = function (root) {
    function drawOne(r, kind) { if (kind === "uniform") return r(); if (kind === "exponential") return -Math.log(1 - r()); return r() < 0.1 ? 1 : 0; }
    var MU = { uniform: [0.5, Math.sqrt(1 / 12)], exponential: [1, 1], "rare coin (p=0.1)": [0.1, 0.3] };
    build(root, {
      h: 320,
      controls: [
        { id: "kind", label: "Distribution", options: ["uniform", "exponential", "rare coin (p=0.1)"], value: "exponential" },
        { id: "n", label: "Sample size n", min: 1, max: 200, step: 1, value: 1 }
      ],
      draw: function (ui) {
        var kind = ui.v.kind, n = ui.v.n, r = rng(31), M = 3000, means = [], i, j, k = kind === "rare coin (p=0.1)" ? "coin" : kind;
        for (i = 0; i < M; i++) { var s = 0; for (j = 0; j < n; j++) s += drawOne(r, k === "coin" ? "coin" : k); means.push(s / n); }
        var mu = MU[kind][0], sd = MU[kind][1] / Math.sqrt(n), lo = mu - 4 * MU[kind][1] / Math.sqrt(Math.min(n, 4)) , hi = mu + 4 * MU[kind][1] / Math.sqrt(Math.min(n, 4));
        lo = Math.min(lo, mu - 4 * sd); hi = Math.max(hi, mu + 4 * sd); if (kind === "uniform") { lo = 0; hi = 1; } if (kind !== "uniform") lo = Math.max(lo, -0.2 * MU[kind][1]);
        var bins = 40, cnt = new Array(bins).fill(0); means.forEach(function (m) { var b = Math.floor((m - lo) / (hi - lo) * bins); if (b >= 0 && b < bins) cnt[b]++; });
        var dens = cnt.map(function (c) { return c / M / ((hi - lo) / bins); }), ymax = Math.max.apply(null, dens.concat([phi(0) / sd])) * 1.1;
        var f = frame(ui, lo, hi, 0, ymax, { xl: "sample mean", yl: "density", dx: 2, dy: 1 }), c = ui.ctx;
        c.save(); c.fillStyle = "rgba(43,108,176,.55)"; dens.forEach(function (d, b) { var x0 = f.X(lo + b * (hi - lo) / bins), x1 = f.X(lo + (b + 1) * (hi - lo) / bins); c.fillRect(x0, f.Y(d), x1 - x0 - 1, f.Y(0) - f.Y(d)); }); c.restore();
        var curve = [], x; for (i = 0; i <= 200; i++) { x = lo + (hi - lo) * i / 200; curve.push([x, phi((x - mu) / sd) / sd]); } line(ui, f, curve, PAL.b, 2.5);
        legend(ui, [["histogram of 3000 sample means", PAL.a], ["normal curve N(μ, σ²/n)", PAL.b]], f.l + 8, f.t + 16);
        var mm = means.reduce(function (a, b) { return a + b; }) / M, vv = means.reduce(function (a, b) { return a + (b - mm) * (b - mm); }, 0) / M;
        ui.s.res = { mm: mm, sd: Math.sqrt(vv), th: sd };
      },
      info: function (ui) { return kv([["mean of the means", fmt(ui.s.res.mm, 3)], ["std of the means", fmt(ui.s.res.sd, 3)], ["theory σ/√n", fmt(ui.s.res.th, 3)]]); }
    });
  };

  /* ---- ch03: sigmoid and log-odds ---- */
  W.sigmoid = function (root) {
    build(root, {
      h: 320,
      controls: [
        { id: "w", label: "Weight w", min: -4, max: 4, step: 0.1, value: 1.5, fmt: function (v) { return fmt(v, 1); } },
        { id: "b", label: "Bias b", min: -4, max: 4, step: 0.1, value: -1, fmt: function (v) { return fmt(v, 1); } },
        { id: "x0", label: "A point x", min: -4, max: 4, step: 0.1, value: 1.2, fmt: function (v) { return fmt(v, 1); } }
      ],
      draw: function (ui) {
        var w = ui.v.w, b = ui.v.b, f = frame(ui, -4, 4, 0, 1, { xl: "x", yl: "P(y=1 | x)", dy: 2 }), pts = [], x;
        for (x = -4; x <= 4.001; x += 0.05) pts.push([x, sigmoid(w * x + b)]);
        line(ui, f, [[-4, 0.5], [4, 0.5]], PAL.g, 1, [4, 4]); line(ui, f, pts, PAL.b, 3);
        if (Math.abs(w) > 1e-6 && Math.abs(-b / w) < 4) line(ui, f, [[-b / w, 0], [-b / w, 1]], PAL.c, 1.5, [5, 4]);
        var p = sigmoid(w * ui.v.x0 + b); dot(ui, f, ui.v.x0, p, PAL.e, 6); ui.s.p = p;
      },
      info: function (ui) { var w = ui.v.w, b = ui.v.b, p = ui.s.p; return kv([["log-odds at x", fmt(w * ui.v.x0 + b, 2)], ["probability", fmt(p, 3)], ["odds multiplier per +1 in x", fmt(Math.exp(w), 3)], ["decision boundary x", Math.abs(w) < 1e-6 ? "none" : fmt(-b / w, 2)], ["loss if y=1", fmt(-Math.log(p), 3)], ["loss if y=0", fmt(-Math.log(1 - p), 3)]]); }
    });
  };

  /* ---- ch04: learning curves ---- */
  function cheb(t, d) { var r = [1, t]; for (var k = 2; k <= d; k++) r.push(2 * t * r[k - 1] - r[k - 2]); return r.slice(0, d + 1); }
  function pfit(xs, ys, d) {
    var p = d + 1, A = [], b = new Array(p).fill(0), i, j, k; for (i = 0; i < p; i++) A.push(new Array(p).fill(0));
    xs.forEach(function (x, n) { var f = cheb(2 * x - 1, d); for (j = 0; j < p; j++) { b[j] += f[j] * ys[n]; for (k = 0; k < p; k++) A[j][k] += f[j] * f[k]; } });
    for (i = 0; i < p; i++) A[i][i] += 1e-9; return solve(A, b);
  }
  function peval(w, x) { var f = cheb(2 * x - 1, w.length - 1), s = 0; for (var j = 0; j < w.length; j++) s += w[j] * f[j]; return s; }
  W.learncurve = function (root) {
    build(root, {
      h: 320,
      controls: [
        { id: "deg", label: "Model degree", min: 1, max: 10, step: 1, value: 3 },
        { id: "sig", label: "Noise σ", min: 0.1, max: 0.6, step: 0.05, value: 0.3, fmt: function (v) { return fmt(v, 2); } }
      ],
      draw: function (ui) {
        var d = ui.v.deg, sg = ui.v.sig, r = rng(5), ns = [], tr = [], te = [], n, rep, i;
        for (n = Math.max(d + 2, 6); n <= 100; n += 4) {
          var a = 0, bsum = 0, R = 25;
          for (rep = 0; rep < R; rep++) {
            var xs = [], ys = []; for (i = 0; i < n; i++) { var x = r(); xs.push(x); ys.push(Math.sin(2 * Math.PI * x) + sg * gauss(r)); }
            var w = pfit(xs, ys, d), e = 0; for (i = 0; i < n; i++) { var q = peval(w, xs[i]) - ys[i]; e += q * q; } a += e / n;
            var t = 0, G = 60; for (i = 0; i < G; i++) { var xx = (i + .5) / G, z = peval(w, xx) - Math.sin(2 * Math.PI * xx); t += z * z; } bsum += t / G + sg * sg;
          }
          ns.push(n); tr.push(a / R); te.push(bsum / R);
        }
        var ymax = Math.min(1.2, Math.max(sg * sg * 2.2, 0.15)); var f = frame(ui, 0, 100, 0, ymax, { xl: "training set size n", yl: "mean squared error", dx: 0, dy: 2 });
        var c = ui.ctx; c.save(); c.beginPath(); c.rect(f.l, f.t, f.w, f.h); c.clip();
        line(ui, f, [[0, sg * sg], [100, sg * sg]], PAL.g, 1.5, [5, 4]); line(ui, f, ns.map(function (v, j) { return [v, tr[j]]; }), PAL.a, 2.5); line(ui, f, ns.map(function (v, j) { return [v, te[j]]; }), PAL.b, 2.5); c.restore();
        legend(ui, [["training error", PAL.a], ["expected test error", PAL.b], ["noise floor σ²", PAL.g]], f.l + 8, f.t + 16);
        ui.s.res = { tr: tr[tr.length - 1], te: te[te.length - 1], n0: ns[0], te0: te[0] };
      },
      info: function (ui) { var r = ui.s.res; return kv([["at n=" + r.n0 + " test error", fmt(r.te0, 3)], ["at n≈100 train / test", fmt(r.tr, 3) + " / " + fmt(r.te, 3)], ["reading", "a gap between the curves means variance; both high means bias"]]); }
    });
  };

  /* ---- ch05: Bayes rule with natural frequencies ---- */
  W.bayestest = function (root) {
    build(root, {
      h: 300,
      controls: [
        { id: "prev", label: "Prevalence", min: -3, max: -0.3, step: 0.05, value: -2, map: pow10, fmt: function (v) { return fmt(v * 100, 2) + "%"; } },
        { id: "sens", label: "Sensitivity", min: 0.5, max: 0.999, step: 0.001, value: 0.95, fmt: function (v) { return fmt(v * 100, 1) + "%"; } },
        { id: "spec", label: "Specificity", min: 0.5, max: 0.999, step: 0.001, value: 0.95, fmt: function (v) { return fmt(v * 100, 1) + "%"; } }
      ],
      draw: function (ui) {
        var N = 1000, inf = Math.round(ui.v.prev * N), tp = Math.round(ui.v.sens * inf), fn = inf - tp, fp = Math.round((1 - ui.v.spec) * (N - inf)), c = ui.ctx, cols = 50, sz = Math.min(12, (ui.W - 20) / cols), x0 = (ui.W - cols * sz) / 2;
        c.save(); for (var i = 0; i < N; i++) { var kind = i < tp ? "tp" : i < tp + fn ? "fn" : i < tp + fn + fp ? "fp" : "tn"; c.fillStyle = kind === "tp" ? PAL.b : kind === "fn" ? "#9c4221" : kind === "fp" ? PAL.d : "rgba(128,128,128,.35)"; c.fillRect(x0 + (i % cols) * sz, 12 + Math.floor(i / cols) * sz, sz - 1.5, sz - 1.5); }
        c.fillStyle = ui.fg; c.font = "12px sans-serif"; c.textAlign = "left";
        var y = 12 + 20 * sz + 18; [["true positive", PAL.b], ["false negative", "#9c4221"], ["false positive", PAL.d], ["true negative", "rgba(128,128,128,.6)"]].forEach(function (a, k) { c.fillStyle = a[1]; c.fillRect(x0 + k * 150, y - 9, 12, 12); c.fillStyle = ui.fg; c.fillText(a[0], x0 + k * 150 + 18, y + 1); });
        c.restore();
        var post = ui.v.sens * ui.v.prev / (ui.v.sens * ui.v.prev + (1 - ui.v.spec) * (1 - ui.v.prev)); ui.s.res = { post: post, tp: tp, fp: fp, inf: inf };
      },
      info: function (ui) { var r = ui.s.res; return kv([["of 1000 people", r.inf + " have the condition"], ["flagged positive", (r.tp + r.fp) + " (" + r.tp + " true, " + r.fp + " false)"], ["P(condition | positive)", fmt(r.post * 100, 1) + "%"]]); }
    });
  };

  /* ---- ch05: curse of dimensionality ---- */
  W.curse = function (root) {
    var cache = null;
    function compute() {
      var r = rng(2), ds = [1, 2, 3, 5, 8, 12, 20, 35, 60, 100, 200, 400], out = [];
      ds.forEach(function (d) {
        var acc = 0, Q = 25, N = 100;
        for (var q = 0; q < Q; q++) {
          var qq = [], j; for (j = 0; j < d; j++) qq.push(r()); var mn = 1e9, mx = 0;
          for (var i = 0; i < N; i++) { var s = 0; for (j = 0; j < d; j++) { var t = r() - qq[j]; s += t * t; } s = Math.sqrt(s); if (s < mn) mn = s; if (s > mx) mx = s; }
          acc += (mx - mn) / mn;
        }
        out.push([d, acc / Q]);
      });
      return out;
    }
    build(root, {
      h: 320,
      controls: [{ id: "d", label: "Dimension d", min: 0, max: 11, step: 1, value: 3, map: function (i) { return [1, 2, 3, 5, 8, 12, 20, 35, 60, 100, 200, 400][i]; } }],
      draw: function (ui) {
        if (!cache) cache = compute();
        var f = frame(ui, 0, 2.7, 0, Math.ceil(cache[0][1] * 1.05), { xl: "dimension (log scale: 1 to 400)", yl: "(farthest − nearest) / nearest", dx: 1, dy: 0, noGrid: true });
        var c = ui.ctx; c.save(); c.fillStyle = ui.fg; c.font = "11px sans-serif"; c.textAlign = "center"; [1, 10, 100, 400].forEach(function (v) { c.fillText(v, f.X(Math.log10(v)), f.t + f.h + 14); }); c.restore();
        line(ui, f, cache.map(function (p) { return [Math.log10(p[0]), Math.log10(p[1])]; }), PAL.a, 2.5);
        var cur = cache.filter(function (p) { return p[0] === ui.v.d; })[0]; dot(ui, f, Math.log10(cur[0]), Math.log10(cur[1]), PAL.e, 6); ui.s.cur = cur;
      },
      info: function (ui) { return kv([["dimension", ui.s.cur[0]], ["relative contrast between farthest and nearest of 100 random points", fmt(ui.s.cur[1], 3)], ["meaning", "as it approaches 0, 'nearest' neighbour carries little information"]]); }
    });
  };

  /* ---- ch06: loss functions in the margin ---- */
  W.losses = function (root) {
    build(root, {
      h: 320,
      controls: [{ id: "m", label: "Your margin m = y·f(x)", min: -3, max: 3, step: 0.1, value: 0.5, fmt: function (v) { return fmt(v, 1); } }],
      draw: function (ui) {
        var f = frame(ui, -3, 3, 0, 4, { xl: "margin m = y f(x)", yl: "loss" }), fs = {
          "0-1": function (m) { return m <= 0 ? 1 : 0; }, hinge: function (m) { return Math.max(0, 1 - m); }, logistic: function (m) { return Math.log(1 + Math.exp(-m)) / Math.LN2; }, squared: function (m) { return (1 - m) * (1 - m); }
        }, cols = { "0-1": PAL.g, hinge: PAL.b, logistic: PAL.a, squared: PAL.c };
        Object.keys(fs).forEach(function (k) { var pts = [], m; for (m = -3; m <= 3.001; m += 0.02) pts.push([m, Math.min(4, fs[k](m))]); line(ui, f, pts, cols[k], k === "0-1" ? 1.5 : 2.5, k === "0-1" ? [4, 3] : null); });
        line(ui, f, [[ui.v.m, 0], [ui.v.m, 4]], ui.fg, 1, [3, 3]);
        legend(ui, [["0-1 loss", PAL.g], ["hinge (SVM)", PAL.b], ["logistic (in bits)", PAL.a], ["squared", PAL.c]], f.l + f.w - 150, f.t + 16);
        ui.s.fs = fs;
      },
      info: function (ui) { var m = ui.v.m, fs = ui.s.fs; return kv([["0-1", fmt(fs["0-1"](m), 0)], ["hinge", fmt(fs.hinge(m), 3)], ["logistic", fmt(fs.logistic(m), 3)], ["squared", fmt(fs.squared(m), 3)], ["note", "hinge is exactly 0 beyond margin 1, which is why only support vectors matter"]]); }
    });
  };

  /* ---- ch07: choosing a split ---- */
  W.split = function (root) {
    build(root, {
      h: 330,
      controls: [
        { id: "crit", label: "Impurity", options: ["gini", "entropy"], value: "gini" },
        { id: "t", label: "Threshold", min: 0, max: 10, step: 0.1, value: 4.5, fmt: function (v) { return fmt(v, 1); } }
      ],
      init: function (ui) { var r = rng(14), xs = [], ys = []; for (var i = 0; i < 30; i++) { var x = r() * 10; xs.push(x); ys.push((x + 1.3 * gauss(r)) > 5.5 ? 1 : 0); } ui.s.xs = xs; ui.s.ys = ys; },
      draw: function (ui) {
        var xs = ui.s.xs, ys = ui.s.ys, imp = function (p) { if (p <= 0 || p >= 1) return 0; return ui.v.crit === "gini" ? 2 * p * (1 - p) : -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p)); };
        var wgt = function (t) { var a = 0, an = 0, b = 0, bn = 0; xs.forEach(function (x, i) { if (x <= t) { an++; a += ys[i]; } else { bn++; b += ys[i]; } }); var n = xs.length; return { w: (an ? an / n * imp(a / an) : 0) + (bn ? bn / n * imp(b / bn) : 0), an: an, bn: bn, pa: an ? a / an : 0, pb: bn ? b / bn : 0 }; };
        var ymax = ui.v.crit === "gini" ? 0.55 : 1.05, f = frame(ui, 0, 10, -0.18 * ymax, ymax, { xl: "feature value", yl: "weighted impurity after split", dy: 2 });
        var pts = [], best = { w: 9, t: 0 }; for (var t = 0.05; t < 10; t += 0.05) { var r = wgt(t); pts.push([t, r.w]); if (r.w < best.w - 1e-12 && r.an > 0 && r.bn > 0) best = { w: r.w, t: t }; }
        line(ui, f, pts, PAL.a, 2.5); line(ui, f, [[ui.v.t, -0.18 * ymax], [ui.v.t, ymax]], PAL.b, 2, [5, 4]);
        xs.forEach(function (x, i) { var c = ui.ctx; c.save(); c.fillStyle = CLS[ys[i]]; c.beginPath(); c.arc(f.X(x), f.Y(-0.09 * ymax) + (i % 2 ? 4 : -4), 4, 0, 2 * Math.PI); c.fill(); c.restore(); });
        var cur = wgt(ui.v.t), parent = imp(ys.reduce(function (a, b) { return a + b; }) / ys.length); ui.s.res = { cur: cur, best: best, parent: parent };
      },
      info: function (ui) { var r = ui.s.res; return kv([["parent impurity", fmt(r.parent, 3)], ["left / right", r.cur.an + " / " + r.cur.bn + " points"], ["weighted child impurity", fmt(r.cur.w, 3)], ["information gain", fmt(r.parent - r.cur.w, 3)], ["best threshold", fmt(r.best.t, 2) + " (impurity " + fmt(r.best.w, 3) + ")"]]); }
    });
  };

  /* ---- ch08: EM for a 1-D mixture ---- */
  W.em1d = function (root) {
    function pdf(x, m, s) { return phi((x - m) / s) / s; }
    function reset(ui) { ui.s.mu = [ui.v.m1, ui.v.m2]; ui.s.sg = [1.5, 1.5]; ui.s.pi = [0.5, 0.5]; ui.s.it = 0; ui.s.ll = ll(ui); }
    function ll(ui) { var s = 0; ui.s.X.forEach(function (x) { s += Math.log(ui.s.pi[0] * pdf(x, ui.s.mu[0], ui.s.sg[0]) + ui.s.pi[1] * pdf(x, ui.s.mu[1], ui.s.sg[1]) + 1e-300); }); return s; }
    function step(ui) {
      var X = ui.s.X, n = X.length, N = [0, 0], S = [0, 0], i, k;
      for (i = 0; i < n; i++) { var a = ui.s.pi[0] * pdf(X[i], ui.s.mu[0], ui.s.sg[0]), b = ui.s.pi[1] * pdf(X[i], ui.s.mu[1], ui.s.sg[1]), g0 = a / (a + b + 1e-300); N[0] += g0; N[1] += 1 - g0; S[0] += g0 * X[i]; S[1] += (1 - g0) * X[i]; }
      var mu = [S[0] / N[0], S[1] / N[1]], v = [0, 0];
      for (i = 0; i < n; i++) { var a2 = ui.s.pi[0] * pdf(X[i], ui.s.mu[0], ui.s.sg[0]), b2 = ui.s.pi[1] * pdf(X[i], ui.s.mu[1], ui.s.sg[1]), r0 = a2 / (a2 + b2 + 1e-300); v[0] += r0 * Math.pow(X[i] - mu[0], 2); v[1] += (1 - r0) * Math.pow(X[i] - mu[1], 2); }
      for (k = 0; k < 2; k++) { ui.s.mu[k] = mu[k]; ui.s.sg[k] = Math.max(0.05, Math.sqrt(v[k] / N[k])); ui.s.pi[k] = N[k] / n; }
      ui.s.it++; ui.s.ll = ll(ui);
    }
    build(root, {
      h: 320,
      controls: [
        { id: "m1", label: "Start mean 1", min: -6, max: 6, step: 0.5, value: -1, fmt: function (v) { return fmt(v, 1); } },
        { id: "m2", label: "Start mean 2", min: -6, max: 6, step: 0.5, value: 1, fmt: function (v) { return fmt(v, 1); } }
      ],
      buttons: [{ label: "One EM step", onclick: function (ui) { step(ui); } }, { label: "Run 30 steps", onclick: function (ui) { for (var i = 0; i < 30; i++) step(ui); } }, { label: "Restart", onclick: function (ui) { reset(ui); } }],
      init: function (ui) { var r = rng(19), X = []; for (var i = 0; i < 120; i++) X.push(i % 3 === 0 ? 3 + 1.1 * gauss(r) : -2 + 0.9 * gauss(r)); ui.s.X = X; reset(ui); },
      onchange: function (ui) { reset(ui); },
      draw: function (ui) {
        var X = ui.s.X, lo = -7, hi = 7, bins = 28, cnt = new Array(bins).fill(0); X.forEach(function (x) { var b = Math.floor((x - lo) / (hi - lo) * bins); if (b >= 0 && b < bins) cnt[b]++; });
        var dens = cnt.map(function (c) { return c / X.length / ((hi - lo) / bins); }), f = frame(ui, lo, hi, 0, 0.5, { xl: "x", yl: "density", dy: 2 }), c = ui.ctx;
        c.save(); c.fillStyle = "rgba(128,128,128,.35)"; dens.forEach(function (d, b) { var x0 = f.X(lo + b * (hi - lo) / bins), x1 = f.X(lo + (b + 1) * (hi - lo) / bins); c.fillRect(x0, f.Y(d), x1 - x0 - 1, f.Y(0) - f.Y(d)); }); c.restore();
        var p0 = [], p1 = [], pm = [], x; for (x = lo; x <= hi; x += 0.1) { var a = ui.s.pi[0] * pdf(x, ui.s.mu[0], ui.s.sg[0]), b = ui.s.pi[1] * pdf(x, ui.s.mu[1], ui.s.sg[1]); p0.push([x, a]); p1.push([x, b]); pm.push([x, a + b]); }
        line(ui, f, p0, PAL.a, 2, [5, 3]); line(ui, f, p1, PAL.b, 2, [5, 3]); line(ui, f, pm, PAL.c, 3);
        legend(ui, [["component 1", PAL.a], ["component 2", PAL.b], ["mixture", PAL.c]], f.l + 8, f.t + 16);
      },
      info: function (ui) { return kv([["EM steps", ui.s.it], ["log-likelihood", fmt(ui.s.ll, 3)], ["means", fmt(ui.s.mu[0], 2) + ", " + fmt(ui.s.mu[1], 2)], ["weights", fmt(ui.s.pi[0], 2) + ", " + fmt(ui.s.pi[1], 2)], ["rule", "the log-likelihood never decreases"]]); }
    });
  };

  /* ---- ch09: SVD low-rank approximation ---- */
  W.svdimg = function (root) {
    var N = 24, A = [], sv = null;
    (function () { for (var i = 0; i < N; i++) { A.push([]); for (var j = 0; j < N; j++) { var d2 = Math.pow(i - 11.5, 2) + Math.pow(j - 11.5, 2); A[i].push(Math.exp(-d2 / 60) + 0.35 * Math.sin(i / 2.5) * Math.cos(j / 3.5) + (i > j ? 0.25 : 0) + (i === j ? 0.6 : 0)); } } })();
    function svd() {
      var R = A.map(function (r) { return r.slice(); }), comps = [], k, i, j, it;
      for (k = 0; k < 12; k++) {
        var v = []; for (j = 0; j < N; j++) v.push(Math.sin(j * 1.7 + k) + 0.1); var s = 0, u = new Array(N).fill(0);
        for (it = 0; it < 300; it++) {
          for (i = 0; i < N; i++) { u[i] = 0; for (j = 0; j < N; j++) u[i] += R[i][j] * v[j]; }
          var nu = Math.sqrt(u.reduce(function (a, b) { return a + b * b; }, 0)); u = u.map(function (x) { return x / nu; });
          for (j = 0; j < N; j++) { v[j] = 0; for (i = 0; i < N; i++) v[j] += R[i][j] * u[i]; }
          s = Math.sqrt(v.reduce(function (a, b) { return a + b * b; }, 0)); v = v.map(function (x) { return x / s; });
        }
        comps.push({ s: s, u: u.slice(), v: v.slice() });
        for (i = 0; i < N; i++) for (j = 0; j < N; j++) R[i][j] -= s * u[i] * v[j];
      }
      return comps;
    }
    build(root, {
      h: 280,
      controls: [{ id: "k", label: "Rank k", min: 1, max: 12, step: 1, value: 2 }],
      draw: function (ui) {
        if (!sv) sv = svd();
        var k = ui.v.k, B = A.map(function () { return new Array(N).fill(0); }), i, j, c, kk;
        for (kk = 0; kk < k; kk++) for (i = 0; i < N; i++) for (j = 0; j < N; j++) B[i][j] += sv[kk].s * sv[kk].u[i] * sv[kk].v[j];
        var cs = Math.min(8, (ui.W / 2 - 40) / N), ox = [20, ui.W / 2 + 10], ctx = ui.ctx, mn = -0.6, mxv = 1.6;
        [A, B].forEach(function (M, q) { for (i = 0; i < N; i++) for (j = 0; j < N; j++) { var t = (M[i][j] - mn) / (mxv - mn); t = Math.max(0, Math.min(1, t)); var g = Math.round(255 * (1 - t)); ctx.fillStyle = "rgb(" + g + "," + g + "," + g + ")"; ctx.fillRect(ox[q] + j * cs, 28 + i * cs, cs + 0.5, cs + 0.5); } });
        ctx.save(); ctx.fillStyle = ui.fg; ctx.font = "12px sans-serif"; ctx.fillText("original 24×24", ox[0], 18); ctx.fillText("rank-" + k + " approximation", ox[1], 18); ctx.restore();
        var err = 0, tot = 0, tail = 0; for (i = 0; i < N; i++) for (j = 0; j < N; j++) { err += Math.pow(A[i][j] - B[i][j], 2); tot += A[i][j] * A[i][j]; }
        for (kk = k; kk < 12; kk++) tail += sv[kk].s * sv[kk].s; var allS = 0; sv.forEach(function (c2) { allS += c2.s * c2.s; });
        ui.s.res = { rel: Math.sqrt(err / tot), sing: sv.slice(0, 6).map(function (c3) { return fmt(c3.s, 2); }).join(", "), energy: 1 - (tot - allS + tail) / tot, tail: Math.sqrt(err) };
      },
      info: function (ui) { var r = ui.s.res; return kv([["relative error ‖A−A_k‖/‖A‖", fmt(r.rel, 4)], ["energy kept", fmt(r.energy * 100, 2) + "%"], ["storage", ui.v.k * (2 * 24 + 1) + " numbers vs 576"], ["top singular values", r.sing]]); }
    });
  };

  /* ---- ch10: activations and vanishing gradients ---- */
  W.actgrad = function (root) {
    var F = {
      sigmoid: [function (z) { return sigmoid(z); }, function (z) { var s = sigmoid(z); return s * (1 - s); }],
      tanh: [Math.tanh, function (z) { var t = Math.tanh(z); return 1 - t * t; }],
      ReLU: [function (z) { return Math.max(0, z); }, function (z) { return z > 0 ? 1 : 0; }],
      "leaky ReLU": [function (z) { return z > 0 ? z : 0.1 * z; }, function (z) { return z > 0 ? 1 : 0.1; }]
    };
    build(root, {
      h: 320,
      controls: [
        { id: "a", label: "Activation", options: Object.keys(F), value: "sigmoid" },
        { id: "z", label: "Pre-activation z", min: -6, max: 6, step: 0.1, value: 0, fmt: function (v) { return fmt(v, 1); } },
        { id: "L", label: "Layers L", min: 1, max: 30, step: 1, value: 10 }
      ],
      draw: function (ui) {
        var fn = F[ui.v.a], f = frame(ui, -6, 6, -1.2, 2, { xl: "z", yl: "value" }), p = [], q = [], z;
        for (z = -6; z <= 6.001; z += 0.05) { p.push([z, Math.max(-1.2, Math.min(2, fn[0](z)))]); q.push([z, fn[1](z)]); }
        line(ui, f, p, PAL.a, 2.5); line(ui, f, q, PAL.b, 2.5); line(ui, f, [[ui.v.z, -1.2], [ui.v.z, 2]], PAL.g, 1, [4, 4]);
        legend(ui, [["activation f(z)", PAL.a], ["derivative f′(z)", PAL.b]], f.l + 8, f.t + 16);
      },
      info: function (ui) { var fn = F[ui.v.a], d = fn[1](ui.v.z), mx = 0; for (var z = -6; z <= 6; z += 0.01) mx = Math.max(mx, fn[1](z)); return kv([["f′(z) here", fmt(d, 4)], ["largest possible f′", fmt(mx, 3)], ["product over L layers at this z", d ? d.toExponential(2) : "0"], ["best case (max f′)^L", Math.pow(mx, ui.v.L).toExponential(2)]]); }
    });
  };

  /* ---- ch10: optimiser race ---- */
  W.optim = function (root) {
    build(root, {
      h: 330,
      controls: [
        { id: "kappa", label: "Condition number κ", min: 1, max: 100, step: 1, value: 20 },
        { id: "lr", label: "Learning rate", min: -3, max: 0, step: 0.05, value: -1.5, map: pow10, fmt: function (v) { return fmt(v, 4); } },
        { id: "steps", label: "Steps", min: 5, max: 200, step: 5, value: 60 }
      ],
      draw: function (ui) {
        var k = ui.v.kappa, lr = ui.v.lr, T = ui.v.steps, fq = function (x, y) { return 0.5 * (x * x + k * y * y); }, gr = function (x, y) { return [x, k * y]; };
        var run = function (kind) {
          var x = -4, y = 1, vx = 0, vy = 0, mx = 0, my = 0, sx = 0, sy = 0, pts = [[x, y]], i;
          for (i = 1; i <= T; i++) {
            var g = gr(x, y);
            if (kind === "GD") { x -= lr * g[0]; y -= lr * g[1]; }
            else if (kind === "momentum") { vx = 0.9 * vx + g[0]; vy = 0.9 * vy + g[1]; x -= lr * vx; y -= lr * vy; }
            else { mx = 0.9 * mx + 0.1 * g[0]; my = 0.9 * my + 0.1 * g[1]; sx = 0.999 * sx + 0.001 * g[0] * g[0]; sy = 0.999 * sy + 0.001 * g[1] * g[1]; var c1 = 1 - Math.pow(0.9, i), c2 = 1 - Math.pow(0.999, i); x -= lr * (mx / c1) / (Math.sqrt(sx / c2) + 1e-8); y -= lr * (my / c1) / (Math.sqrt(sy / c2) + 1e-8); }
            if (!isFinite(x) || Math.abs(x) > 1e6 || Math.abs(y) > 1e6) { pts.push([NaN, NaN]); break; } pts.push([x, y]);
          }
          return pts;
        };
        var f = frame(ui, -5, 5, -1.6, 1.6, { xl: "x", yl: "y", dy: 1 }), c = ui.ctx, res = {};
        c.save(); c.beginPath(); c.rect(f.l, f.t, f.w, f.h); c.clip(); c.strokeStyle = "rgba(128,128,128,.4)";
        [0.5, 2, 6, 14].forEach(function (lev) { c.beginPath(); for (var a = 0; a <= 6.29; a += 0.05) { var r = Math.sqrt(2 * lev); var px = r * Math.cos(a), py = r * Math.sin(a) / Math.sqrt(k); a === 0 ? c.moveTo(f.X(px), f.Y(py)) : c.lineTo(f.X(px), f.Y(py)); } c.closePath(); c.stroke(); });
        [["GD", PAL.a], ["momentum", PAL.b], ["Adam", PAL.c]].forEach(function (q) { var pts = run(q[0]); var good = pts.filter(function (p) { return isFinite(p[0]); }); line(ui, f, good, q[1], 2); res[q[0]] = pts[pts.length - 1]; });
        c.restore(); dot(ui, f, 0, 0, ui.fg, 4);
        legend(ui, [["gradient descent", PAL.a], ["momentum 0.9", PAL.b], ["Adam", PAL.c]], f.l + 8, f.t + 16);
        ui.s.res = res; ui.s.fq = fq;
      },
      info: function (ui) { var r = ui.s.res, out = []; ["GD", "momentum", "Adam"].forEach(function (n) { var p = r[n]; out.push([n + " final loss", isFinite(p[0]) ? ui.s.fq(p[0], p[1]).toExponential(2) : "diverged"]); }); out.push(["GD stability limit", "η < 2/κ = " + fmt(2 / ui.v.kappa, 4)]); return kv(out); }
    });
  };

  /* ---- ch11: Gaussian process regression ---- */
  W.gp = function (root) {
    build(root, {
      h: 330,
      controls: [
        { id: "ell", label: "Length-scale ℓ", min: 0.03, max: 1, step: 0.01, value: 0.2, fmt: function (v) { return fmt(v, 2); } },
        { id: "noise", label: "Noise σₙ", min: 0.01, max: 0.6, step: 0.01, value: 0.1, fmt: function (v) { return fmt(v, 2); } },
        { id: "n", label: "Data points", min: 3, max: 15, step: 1, value: 8 }
      ],
      buttons: [{ label: "New data", onclick: function (ui) { ui.s.seed++; gen(ui); } }],
      init: function (ui) { ui.s.seed = 3; gen(ui); },
      draw: function (ui) {
        var n = ui.v.n, xs = ui.s.xs.slice(0, n), ys = ui.s.ys.slice(0, n), l = ui.v.ell, sn2 = ui.v.noise * ui.v.noise, k = function (a, b) { return Math.exp(-0.5 * (a - b) * (a - b) / (l * l)); };
        var K = xs.map(function (a, i) { return xs.map(function (b, j) { return k(a, b) + (i === j ? sn2 : 0); }); }), L = chol(K), al = cholSolve(L, ys), mean = [], up = [], lo = [], x, i;
        for (x = 0; x <= 1.0001; x += 0.01) { var ks = xs.map(function (a) { return k(a, x); }), m = 0; for (i = 0; i < n; i++) m += ks[i] * al[i]; var v = cholSolve(L, ks), q = 0; for (i = 0; i < n; i++) q += ks[i] * v[i]; var sd = Math.sqrt(Math.max(0, 1 - q)); mean.push([x, m]); up.push([x, m + 2 * sd]); lo.push([x, m - 2 * sd]); }
        var f = frame(ui, 0, 1, -2.5, 2.5, { xl: "x", yl: "y" }), c = ui.ctx; c.save(); c.beginPath(); c.rect(f.l, f.t, f.w, f.h); c.clip(); c.fillStyle = "rgba(43,108,176,.18)"; c.beginPath();
        up.forEach(function (p, j) { j ? c.lineTo(f.X(p[0]), f.Y(p[1])) : c.moveTo(f.X(p[0]), f.Y(p[1])); }); for (i = lo.length - 1; i >= 0; i--) c.lineTo(f.X(lo[i][0]), f.Y(lo[i][1])); c.fill();
        line(ui, f, mean, PAL.a, 2.5); c.restore(); dots(ui, f, xs.map(function (a, j) { return [a, ys[j]]; }), null, { colors: [PAL.b] });
        var yal = 0, ld = 0; for (i = 0; i < n; i++) { yal += ys[i] * al[i]; ld += Math.log(L[i][i]); } ui.s.lml = -0.5 * yal - ld - 0.5 * n * Math.log(2 * Math.PI);
        legend(ui, [["posterior mean", PAL.a], ["±2 sd band (function uncertainty)", "rgba(43,108,176,.5)"]], f.l + 8, f.t + 16);
      },
      info: function (ui) { return kv([["log marginal likelihood", fmt(ui.s.lml, 2)], ["tip", "the likelihood is highest for a length-scale that explains the data without chasing the noise"]]); }
    });
    function gen(ui) { var r = rng(ui.s.seed * 13), xs = [], ys = []; for (var i = 0; i < 15; i++) { var x = r(); xs.push(x); ys.push(Math.sin(2 * Math.PI * x) + 0.15 * gauss(r)); } ui.s.xs = xs; ui.s.ys = ys; }
  };

  /* ---- ch11: Metropolis-Hastings step size ---- */
  W.mh = function (root) {
    build(root, {
      h: 340,
      controls: [{ id: "step", label: "Proposal step size", min: -1.3, max: 1.3, step: 0.05, value: 0, map: pow10, fmt: function (v) { return fmt(v, 2); } }],
      draw: function (ui) {
        var tgt = function (x) { return 0.5 * phi((x + 2) / 0.8) / 0.8 + 0.5 * phi((x - 2) / 0.8) / 0.8; }, r = rng(77), x = -2, N = 6000, ch = [], acc = 0, s = ui.v.step, i;
        for (i = 0; i < N; i++) { var y = x + s * gauss(r); if (r() < tgt(y) / tgt(x)) { x = y; acc++; } ch.push(x); }
        var half = ui.H * 0.62, c = ui.ctx, lo = -6, hi = 6, bins = 48, cnt = new Array(bins).fill(0), burn = ch.slice(300); burn.forEach(function (v) { var b = Math.floor((v - lo) / (hi - lo) * bins); if (b >= 0 && b < bins) cnt[b]++; });
        var dens = cnt.map(function (q) { return q / burn.length / ((hi - lo) / bins); }), saveH = ui.H; ui.H = half; var f = frame(ui, lo, hi, 0, 0.4, { xl: "x", yl: "density", dy: 2 });
        c.save(); c.fillStyle = "rgba(43,108,176,.5)"; dens.forEach(function (d, b) { var x0 = f.X(lo + b * (hi - lo) / bins), x1 = f.X(lo + (b + 1) * (hi - lo) / bins); c.fillRect(x0, f.Y(d), x1 - x0 - 1, f.Y(0) - f.Y(d)); }); c.restore();
        var tp = []; for (var xx = lo; xx <= hi; xx += 0.1) tp.push([xx, tgt(xx)]); line(ui, f, tp, PAL.b, 2.5);
        ui.H = saveH; c.save(); c.translate(0, half); var sh = ui.H; ui.H = saveH - half; var f2 = frame(ui, 0, 300, -6, 6, { xl: "iteration (first 300)", yl: "x", dx: 0, dy: 0, t: 6, b: 24 }); line(ui, f2, ch.slice(0, 300).map(function (v, j) { return [j, v]; }), PAL.a, 1.3); c.restore(); ui.H = sh;
        var m = 0, v2 = 0; burn.forEach(function (q) { m += q; }); m /= burn.length; burn.forEach(function (q) { v2 += (q - m) * (q - m); }); v2 /= burn.length;
        var ac = 0; for (i = 1; i < burn.length; i++) ac += (burn[i] - m) * (burn[i - 1] - m); ui.s.res = { acc: acc / N, m: m, sd: Math.sqrt(v2), ac: ac / burn.length / v2 };
      },
      info: function (ui) { var r = ui.s.res; return kv([["acceptance rate", fmt(r.acc * 100, 1) + "%"], ["chain mean (true 0)", fmt(r.m, 2)], ["chain std (true 2.154)", fmt(r.sd, 2)], ["lag-1 autocorrelation", fmt(r.ac, 2)], ["reading", "tiny steps accept often but crawl; huge steps are rejected and the chain sticks"]]); }
    });
  };

  /* ---- ch12: bandits ---- */
  W.bandit = function (root) {
    function gamma(r, a) { var d = a - 1 / 3, c = 1 / Math.sqrt(9 * d); for (;;) { var x, v; do { x = gauss(r); v = 1 + c * x; } while (v <= 0); v = v * v * v; var u = r(); if (u < 1 - 0.0331 * x * x * x * x || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v; } }
    function betaS(r, a, b) { var x = gamma(r, a), y = gamma(r, b); return x / (x + y); }
    build(root, {
      h: 330,
      controls: [
        { id: "eps", label: "ε for ε-greedy", min: 0, max: 0.5, step: 0.01, value: 0.1, fmt: function (v) { return fmt(v, 2); } },
        { id: "gap", label: "Gap between best and second best arm", min: 0.02, max: 0.3, step: 0.01, value: 0.1, fmt: function (v) { return fmt(v, 2); } }
      ],
      draw: function (ui) {
        var mu = [0.2, 0.4, 0.5, 0.7 - ui.v.gap, 0.7], best = 0.7, T = 1000, R = 30, algos = ["random", "ε-greedy", "UCB1", "Thompson"], reg = algos.map(function () { return new Array(T).fill(0); }), r = rng(9), a, run, t, k;
        for (a = 0; a < 4; a++) for (run = 0; run < R; run++) {
          var n = [0, 0, 0, 0, 0], s = [0, 0, 0, 0, 0], cum = 0;
          for (t = 0; t < T; t++) {
            var arm;
            if (a === 0) arm = Math.floor(r() * 5);
            else if (a === 1) { if (r() < ui.v.eps || t < 5) arm = t < 5 ? t : Math.floor(r() * 5); else { arm = 0; for (k = 1; k < 5; k++) if (s[k] / n[k] > s[arm] / n[arm]) arm = k; } }
            else if (a === 2) { if (t < 5) arm = t; else { arm = 0; var bv = -1; for (k = 0; k < 5; k++) { var u = s[k] / n[k] + Math.sqrt(2 * Math.log(t + 1) / n[k]); if (u > bv) { bv = u; arm = k; } } } }
            else { arm = 0; var bt = -1; for (k = 0; k < 5; k++) { var th = betaS(r, 1 + s[k], 1 + n[k] - s[k]); if (th > bt) { bt = th; arm = k; } } }
            var rew = r() < mu[arm] ? 1 : 0; n[arm]++; s[arm] += rew; cum += best - mu[arm]; reg[a][t] += cum / R;
          }
        }
        var ymax = Math.max.apply(null, reg.map(function (q) { return q[T - 1]; })) * 1.05, f = frame(ui, 0, T, 0, ymax, { xl: "round t", yl: "expected cumulative regret", dx: 0, dy: 0 }); var cols = [PAL.g, PAL.a, PAL.b, PAL.c];
        reg.forEach(function (q, j) { var pts = []; for (t = 0; t < T; t += 10) pts.push([t, q[t]]); line(ui, f, pts, cols[j], 2.5); });
        legend(ui, algos.map(function (nme, j) { return [nme, cols[j]]; }), f.l + 8, f.t + 16); ui.s.fin = reg.map(function (q) { return q[T - 1]; });
      },
      info: function (ui) { var n = ["random", "ε-greedy", "UCB1", "Thompson"]; return kv(ui.s.fin.map(function (v, j) { return [n[j] + " regret at T=1000", fmt(v, 1)]; }).concat([["reading", "smaller gap = harder problem; average of 30 runs on 5 Bernoulli arms"]])); }
    });
  };

  /* ---- ch13: peeking at an A/B test ---- */
  W.peek = function (root) {
    var data = null, M = 1500, T = 2000;
    function prep() { var r = rng(123); data = new Float32Array(M * (T + 1)); for (var i = 0; i < M; i++) { var s = 0; for (var t = 1; t <= T; t++) { s += gauss(r); data[i * (T + 1) + t] = s; } } }
    function rate(L) { var rej = 0; for (var i = 0; i < M; i++) { var hit = false; for (var k = 1; k <= L; k++) { var n = Math.round(T * k / L), z = data[i * (T + 1) + n] / Math.sqrt(n); if (Math.abs(z) > 1.96) { hit = true; break; } } if (hit) rej++; } return rej / M; }
    build(root, {
      h: 320,
      controls: [{ id: "L", label: "Number of looks", min: 1, max: 20, step: 1, value: 5 }],
      draw: function (ui) {
        if (!data) { prep(); ui.s.tab = []; for (var L = 1; L <= 20; L++) ui.s.tab.push(rate(L)); }
        var f = frame(ui, 0.5, 20.5, 0, 0.35, { xl: "number of looks at the data", yl: "false-positive rate", dx: 0, dy: 2 }), c = ui.ctx;
        line(ui, f, [[0.5, 0.05], [20.5, 0.05]], PAL.g, 1.5, [5, 4]);
        c.save(); ui.s.tab.forEach(function (v, i) { c.fillStyle = i + 1 === ui.v.L ? PAL.e : "rgba(43,108,176,.6)"; c.fillRect(f.X(i + 1 - 0.35), f.Y(v), f.X(i + 1 + 0.35) - f.X(i + 1 - 0.35), f.Y(0) - f.Y(v)); }); c.restore();
        legend(ui, [["nominal 5% level", PAL.g]], f.l + 8, f.t + 16);
      },
      info: function (ui) { return kv([["looks", ui.v.L], ["false-positive rate (1500 simulated A/A tests)", fmt(ui.s.tab[ui.v.L - 1] * 100, 1) + "%"], ["lesson", "every extra look is another chance for noise to cross 1.96"]]); }
    });
  };

  window.MLLive.init();
})();
