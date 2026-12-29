/* Interactive playgrounds for the Statistics section (extends ml-live.js).
   100% vanilla JS + HiDPI canvas, zero external libraries, light/dark theme adaptive.
   Usage: <div class="ml-live" data-widget="stats-clt"></div> */
(function () {
  "use strict";
  if (!window.MLLive) return;
  var W = window.MLLive.widgets, H = window.MLLive.h;
  var TEAL = "#0d9488", NAVY = "#2b6cb0", AMBER = "#d97706", ROSE = "#e11d48", VIOLET = "#7c3aed", GREEN = "#059669", GREY = "rgba(128,128,128,.35)";

  function logGamma(z) {
    var g = 7, c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
    z -= 1; var x = c[0];
    for (var i = 1; i < g + 2; i++) x += c[i] / (z + i);
    var t = z + g + 0.5;
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  }
  function normPdf(x, mu, sd) { mu = mu || 0; sd = sd || 1; var z = (x - mu) / sd; return Math.exp(-0.5 * z * z) / (sd * Math.sqrt(2 * Math.PI)); }
  function tPdf(x, df) { return Math.exp(logGamma((df + 1) / 2) - logGamma(df / 2)) / Math.sqrt(df * Math.PI) * Math.pow(1 + (x * x) / df, -(df + 1) / 2); }
  function chi2Pdf(x, k) { if (x <= 0) return 0; return Math.exp((k / 2 - 1) * Math.log(x) - x / 2 - (k / 2) * Math.log(2) - logGamma(k / 2)); }
  function fPdf(x, d1, d2) {
    if (x <= 0) return 0;
    var ln = (d1 / 2) * Math.log(d1) + (d2 / 2) * Math.log(d2) + (d1 / 2 - 1) * Math.log(x) - ((d1 + d2) / 2) * Math.log(d1 * x + d2) - logGamma(d1 / 2) - logGamma(d2 / 2) + logGamma((d1 + d2) / 2);
    return Math.exp(ln);
  }
  function betaPdf(x, a, b) { if (x <= 0 || x >= 1) return 0; return Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) + logGamma(a + b) - logGamma(a) - logGamma(b)); }
  function gammaPdf(x, a, b) { if (x <= 0) return 0; return Math.exp(a * Math.log(b) - logGamma(a) + (a - 1) * Math.log(x) - b * x); }
  function poisPmf(k, lam) { return Math.exp(k * Math.log(lam) - lam - logGamma(k + 1)); }
  function binomPmf(k, n, p) { if (k < 0 || k > n) return 0; return Math.exp(logGamma(n + 1) - logGamma(k + 1) - logGamma(n - k + 1) + k * Math.log(p) + (n - k) * Math.log(1 - p)); }
  function drawBar(ctx, x, y, w, h, fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, Math.max(1, w), Math.max(0, h)); }
  function histCounts(arr, lo, hi, bins) {
    var c = new Array(bins).fill(0), bw = (hi - lo) / bins;
    arr.forEach(function (v) { var idx = Math.floor((v - lo) / bw); if (idx >= 0 && idx < bins) c[idx]++; });
    return c;
  }

  /* 1. Descriptive Statistics & Robustness to Outliers */
  W["stats-eda-shape"] = function (root) {
    H.build(root, {
      h: 300,
      controls: [
        { id: "skew", label: "Right skewness", min: 0, max: 3, step: 0.1, value: 0.6, fmt: function (v) { return H.fmt(v, 1); } },
        { id: "out", label: "Outlier value", min: 0, max: 25, step: 0.5, value: 6, fmt: function (v) { return H.fmt(v, 1); } },
        { id: "trim", label: "Trim % (each tail)", min: 0, max: 25, step: 5, value: 10, fmt: function (v) { return v + "%"; } }
      ],
      draw: function (ui) {
        var r = H.rng(42), n = 30, data = [];
        for (var i = 0; i < n; i++) {
          var z = H.gauss(r), val = ui.v.skew > 0 ? Math.exp(ui.v.skew * 0.35 * z) * 3 : z * 1.4 + 4;
          data.push(Math.max(-2, val));
        }
        data.push(ui.v.out);
        var sorted = data.slice().sort(function (a, b) { return a - b; });
        var mean = data.reduce(function (s, x) { return s + x; }, 0) / data.length;
        var med = sorted[Math.floor(sorted.length / 2)];
        var k = Math.floor(data.length * ui.v.trim / 100);
        var sub = sorted.slice(k, sorted.length - k);
        var tmean = sub.reduce(function (s, x) { return s + x; }, 0) / Math.max(1, sub.length);
        var sd = Math.sqrt(data.reduce(function (s, x) { return s + (x - mean) * (x - mean); }, 0) / (data.length - 1));
        var m3 = data.reduce(function (s, x) { return s + Math.pow((x - mean) / (sd || 1), 3); }, 0) / data.length;
        var m4 = data.reduce(function (s, x) { return s + Math.pow((x - mean) / (sd || 1), 4); }, 0) / data.length - 3;
        var maxX = Math.max(14, ui.v.out + 1), bins = 18, hc = histCounts(data, -2, maxX, bins);
        var f = H.frame(ui, -2, maxX, 0, Math.max.apply(null, hc) * 1.2 + 1, { xl: "value", yl: "count" });
        var ctx = ui.ctx, bw = (maxX + 2) / bins;
        for (var b = 0; b < bins; b++) {
          var x0 = f.X(-2 + b * bw), x1 = f.X(-2 + (b + 1) * bw);
          drawBar(ctx, x0 + 1, f.Y(hc[b]), x1 - x0 - 2, f.Y(0) - f.Y(hc[b]), "rgba(13,148,136,.42)");
        }
        [[mean, ROSE, "Mean"], [med, NAVY, "Median"], [tmean, AMBER, "Trimmed"]].forEach(function (m) {
          ctx.strokeStyle = m[1]; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(f.X(m[0]), f.t); ctx.lineTo(f.X(m[0]), f.t + f.h); ctx.stroke();
        });
        H.legend(ui, [["Mean", ROSE], ["Median", NAVY], ["Trimmed mean", AMBER]]);
        ui.s.res = { mean: mean, med: med, tmean: tmean, sd: sd, skew: m3, kurt: m4, iqr: sorted[Math.floor(sorted.length * 0.75)] - sorted[Math.floor(sorted.length * 0.25)] };
      },
      info: function (ui) {
        var s = ui.s.res;
        return H.kv([["mean", H.fmt(s.mean, 2)], ["median", H.fmt(s.med, 2)], ["trimmed", H.fmt(s.tmean, 2)], ["SD", H.fmt(s.sd, 2)], ["IQR", H.fmt(s.iqr, 2)], ["skewness", H.fmt(s.skew, 2)], ["excess kurtosis", H.fmt(s.kurt, 2)]]);
      }
    });
  };

  /* 2. Live Central Limit Theorem (incl. Cauchy counterexample!) */
  W["stats-clt"] = function (root) {
    H.build(root, {
      h: 310,
      controls: [
        { id: "dist", label: "Population", type: "select", value: "exp", options: [["exp", "Exponential(1) — skewed"], ["unif", "Uniform(0,1) — flat"], ["bimod", "Bimodal mixture"], ["cauchy", "Cauchy — CLT FAILS!"]] },
        { id: "n", label: "Sample size n", min: 1, max: 60, step: 1, value: 15 },
        { id: "m", label: "Number of samples", min: 200, max: 2000, step: 200, value: 800 },
        { id: "seed", label: "Resample seed", min: 1, max: 20, step: 1, value: 1 }
      ],
      draw: function (ui) {
        var r = H.rng(1000 + ui.v.seed * 97), n = ui.v.n, m = ui.v.m, d = ui.v.dist, means = [];
        var mu = 0, sd = 1;
        if (d === "exp") { mu = 1; sd = 1; } else if (d === "unif") { mu = 0.5; sd = Math.sqrt(1 / 12); } else if (d === "bimod") { mu = 0; sd = Math.sqrt(1 + 0.16); }
        for (var i = 0; i < m; i++) {
          var s = 0;
          for (var j = 0; j < n; j++) {
            var u = Math.max(1e-9, r());
            if (d === "exp") s += -Math.log(u);
            else if (d === "unif") s += u;
            else if (d === "bimod") s += (r() < 0.5 ? -1 : 1) + 0.4 * H.gauss(r);
            else s += Math.tan(Math.PI * (u - 0.5));
          }
          means.push(s / n);
        }
        var lo = d === "cauchy" ? -10 : (d === "exp" ? 0 : d === "unif" ? 0 : -2.2);
        var hi = d === "cauchy" ? 10 : (d === "exp" ? Math.max(2.2, 1 + 4 / Math.sqrt(n)) : d === "unif" ? 1 : 2.2);
        var bins = 32, bw = (hi - lo) / bins, hc = histCounts(means, lo, hi, bins);
        var dens = hc.map(function (c) { return c / (m * bw); });
        var se = sd / Math.sqrt(n), ymax = Math.max.apply(null, dens);
        if (d !== "cauchy") ymax = Math.max(ymax, normPdf(mu, mu, se));
        var f = H.frame(ui, lo, hi, 0, ymax * 1.18 + 0.01, { xl: "sample mean X̄", yl: "density" });
        var ctx = ui.ctx;
        for (var b = 0; b < bins; b++) {
          drawBar(ctx, f.X(lo + b * bw) + 1, f.Y(dens[b]), f.X(lo + (b + 1) * bw) - f.X(lo + b * bw) - 2, f.Y(0) - f.Y(dens[b]), "rgba(43,108,176,.45)");
        }
        if (d !== "cauchy") {
          var pts = []; for (var k = 0; k <= 120; k++) { var x = lo + (hi - lo) * k / 120; pts.push([x, normPdf(x, mu, se)]); }
          H.line(ui, f, pts, ROSE, 2.4);
          H.legend(ui, [["Simulated X̄", NAVY], ["Normal(μ, σ/√n)", ROSE]]);
        } else {
          H.legend(ui, [["Simulated X̄ (heavy tails: mean undefined!)", ROSE]]);
        }
        var empMean = means.reduce(function (a, b) { return a + b; }, 0) / m;
        var empSd = Math.sqrt(means.reduce(function (a, b) { return a + (b - empMean) * (b - empMean); }, 0) / (m - 1));
        ui.s.res = { empMean: empMean, empSd: empSd, theorySe: d === "cauchy" ? "∞ (undefined)" : H.fmt(se, 3), status: d === "cauchy" ? "FAILS (no finite mean)" : (n >= 30 ? "Well approximated" : "Converging") };
      },
      info: function (ui) {
        var r = ui.s.res;
        return H.kv([["empirical mean", H.fmt(r.empMean, 3)], ["empirical SD", H.fmt(r.empSd, 3)], ["theory σ/√n", r.theorySe], ["CLT status", r.status]]);
      }
    });
  };

  /* 3. Distribution Explorer (PDF/PMF + Shaded Tail) */
  W["stats-distributions"] = function (root) {
    H.build(root, {
      h: 300,
      controls: [
        { id: "fam", label: "Distribution", type: "select", value: "t", options: [["norm", "Normal(0, 1)"], ["t", "Student t(df)"], ["chi2", "Chi-square(df)"], ["f", "F(d1, d2)"], ["beta", "Beta(a, b)"], ["gamma", "Gamma(a, b=1)"], ["pois", "Poisson(λ)"], ["binom", "Binomial(n=20, p)"]] },
        { id: "p1", label: "Param 1 (df / a / λ / p·10)", min: 1, max: 20, step: 0.5, value: 4, fmt: function (v) { return H.fmt(v, 1); } },
        { id: "p2", label: "Param 2 (d2 / b)", min: 1, max: 20, step: 1, value: 8 },
        { id: "cut", label: "Cutoff x₀", min: 0, max: 1, step: 0.02, value: 0.65, fmt: function (v) { return H.fmt(v, 2); } }
      ],
      draw: function (ui) {
        var fam = ui.v.fam, p1 = ui.v.p1, p2 = ui.v.p2, lo = 0, hi = 10, disc = false;
        if (fam === "norm" || fam === "t") { lo = -4.5; hi = 4.5; }
        else if (fam === "chi2") { lo = 0.01; hi = Math.max(12, p1 * 3 + 4); }
        else if (fam === "f") { lo = 0.01; hi = 6; }
        else if (fam === "beta") { lo = 0.005; hi = 0.995; }
        else if (fam === "gamma") { lo = 0.01; hi = Math.max(12, p1 * 3 + 4); }
        else if (fam === "pois") { lo = 0; hi = Math.max(15, Math.ceil(p1 * 2 + 6)); disc = true; }
        else if (fam === "binom") { lo = 0; hi = 20; disc = true; }
        var x0 = lo + (hi - lo) * ui.v.cut;
        var ctx = ui.ctx;
        if (disc) {
          var ks = [], ps = [], ymax = 0, tail = 0;
          var prob = Math.min(0.95, Math.max(0.05, p1 / 20));
          for (var k = lo; k <= hi; k++) {
            var pv = fam === "pois" ? poisPmf(k, p1) : binomPmf(k, 20, prob);
            ks.push(k); ps.push(pv); ymax = Math.max(ymax, pv); if (k >= x0) tail += pv;
          }
          var f = H.frame(ui, -0.5, hi + 0.5, 0, ymax * 1.18 + 0.01, { xl: "k", yl: "P(X = k)" });
          for (var i = 0; i < ks.length; i++) {
            var col = ks[i] >= x0 ? "rgba(225,29,72,.55)" : "rgba(13,148,136,.5)";
            drawBar(ctx, f.X(ks[i] - 0.36), f.Y(ps[i]), f.X(ks[i] + 0.36) - f.X(ks[i] - 0.36), f.Y(0) - f.Y(ps[i]), col);
          }
          ui.s.res = { fam: fam, x0: H.fmt(x0, 1), tail: H.fmt(tail, 4), param: fam === "pois" ? "λ=" + p1 : "n=20, p=" + H.fmt(prob, 2) };
          return;
        }
        var fn = function (x) {
          if (fam === "norm") return normPdf(x, 0, 1);
          if (fam === "t") return tPdf(x, p1);
          if (fam === "chi2") return chi2Pdf(x, p1);
          if (fam === "f") return fPdf(x, p1, p2);
          if (fam === "beta") return betaPdf(x, p1, p2);
          return gammaPdf(x, p1, 1);
        };
        var pts = [], ym = 0, N = 160, dx = (hi - lo) / N, area = 0;
        for (var j = 0; j <= N; j++) { var xv = lo + j * dx, yv = fn(xv); if (!isFinite(yv)) yv = 0; pts.push([xv, yv]); ym = Math.max(ym, yv); if (xv >= x0 && j > 0) area += yv * dx; }
        var fr = H.frame(ui, lo, hi, 0, Math.min(ym, 8) * 1.15 + 0.01, { xl: "x", yl: "f(x)" });
        ctx.fillStyle = "rgba(225,29,72,.28)"; ctx.beginPath(); var started = false;
        pts.forEach(function (pt) { if (pt[0] >= x0) { if (!started) { ctx.moveTo(fr.X(pt[0]), fr.Y(0)); started = true; } ctx.lineTo(fr.X(pt[0]), fr.Y(Math.min(pt[1], 8))); } });
        if (started) { ctx.lineTo(fr.X(hi), fr.Y(0)); ctx.closePath(); ctx.fill(); }
        H.line(ui, fr, pts.map(function (pt) { return [pt[0], Math.min(pt[1], 8)]; }), TEAL, 2.4);
        ctx.strokeStyle = ROSE; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(fr.X(x0), fr.t); ctx.lineTo(fr.X(x0), fr.t + fr.h); ctx.stroke();
        ui.s.res = { fam: fam, x0: H.fmt(x0, 2), tail: H.fmt(Math.min(1, area), 4), param: "p1=" + H.fmt(p1, 1) + (fam === "f" || fam === "beta" ? ", p2=" + p2 : "") };
      },
      info: function (ui) { var r = ui.s.res; return H.kv([["family", r.fam], ["params", r.param], ["cutoff x₀", r.x0], ["upper tail P(X≥x₀)", r.tail]]); }
    });
  };

  /* 4. Survey Sampling: SRS vs Stratified Proportional vs Neyman */
  W["stats-sampling"] = function (root) {
    H.build(root, {
      h: 290,
      controls: [
        { id: "n", label: "Total sample n", min: 20, max: 300, step: 10, value: 90 },
        { id: "sdRatio", label: "Stratum 3 SD / Stratum 1 SD", min: 1, max: 8, step: 0.5, value: 4, fmt: function (v) { return H.fmt(v, 1) + "×"; } },
        { id: "gap", label: "Mean separation across strata", min: 0, max: 20, step: 1, value: 12 }
      ],
      draw: function (ui) {
        var W = [0.5, 0.3, 0.2], N = 1000, n = ui.v.n;
        var means = [10, 10 + ui.v.gap * 0.5, 10 + ui.v.gap];
        var sds = [2, 2 + (ui.v.sdRatio - 1) * 0.8, 2 * ui.v.sdRatio];
        var mu = W[0] * means[0] + W[1] * means[1] + W[2] * means[2];
        var s2w = W[0] * sds[0] * sds[0] + W[1] * sds[1] * sds[1] + W[2] * sds[2] * sds[2];
        var s2b = W[0] * Math.pow(means[0] - mu, 2) + W[1] * Math.pow(means[1] - mu, 2) + W[2] * Math.pow(means[2] - mu, 2);
        var fpc = (N - n) / N;
        var vSrs = fpc * (s2w + s2b) / n;
        var vProp = fpc * s2w / n;
        var wS = W[0] * sds[0] + W[1] * sds[1] + W[2] * sds[2];
        var vNey = (wS * wS) / n - s2w / N;
        var bars = [["SRSWOR", vSrs, GREY], ["Stratified (Prop.)", vProp, NAVY], ["Stratified (Neyman)", Math.max(0.01, vNey), TEAL]];
        var ymax = Math.max(vSrs, vProp, vNey) * 1.25 + 0.05;
        var f = H.frame(ui, 0, 3, 0, ymax, { xl: "sampling design", yl: "Var(ȳ)", noGrid: true });
        var ctx = ui.ctx;
        bars.forEach(function (b, i) {
          var cx = f.X(i + 0.5), bw = f.w * 0.2;
          drawBar(ctx, cx - bw / 2, f.Y(b[1]), bw, f.Y(0) - f.Y(b[1]), b[2]);
          ctx.fillStyle = ui.fg; ctx.font = "11px sans-serif"; ctx.textAlign = "center";
          ctx.fillText(b[0], cx, f.t + f.h + 15);
          ctx.fillText(H.fmt(b[1], 3), cx, f.Y(b[1]) - 5);
        });
        var nh = W.map(function (w, i) { return Math.round(n * w * sds[i] / wS); });
        ui.s.res = { srs: H.fmt(vSrs, 3), prop: H.fmt(vProp, 3), ney: H.fmt(Math.max(0.01, vNey), 3), deff: H.fmt(vNey / vSrs, 2), nh: nh.join(" / ") };
      },
      info: function (ui) {
        var r = ui.s.res;
        return H.kv([["Var(SRS)", r.srs], ["Var(Prop)", r.prop], ["Var(Neyman)", r.ney], ["Deff (Ney/SRS)", r.deff], ["Neyman nₕ", r.nh]]);
      }
    });
  };

  /* 5. 2² Factorial DoE Interaction Plot */
  W["stats-doe-factorial"] = function (root) {
    H.build(root, {
      h: 290,
      controls: [
        { id: "eA", label: "Main effect A", min: -6, max: 6, step: 0.5, value: 3, fmt: function (v) { return H.fmt(v, 1); } },
        { id: "eB", label: "Main effect B", min: -6, max: 6, step: 0.5, value: 2, fmt: function (v) { return H.fmt(v, 1); } },
        { id: "eAB", label: "Interaction A×B", min: -6, max: 6, step: 0.5, value: 2.5, fmt: function (v) { return H.fmt(v, 1); } }
      ],
      draw: function (ui) {
        var b0 = 10, a = ui.v.eA / 2, b = ui.v.eB / 2, ab = ui.v.eAB / 2;
        var y00 = b0 - a - b + ab, y10 = b0 + a - b - ab, y01 = b0 - a + b - ab, y11 = b0 + a + b + ab;
        var lo = Math.min(y00, y10, y01, y11) - 2, hi = Math.max(y00, y10, y01, y11) + 2;
        var f = H.frame(ui, -1.4, 1.4, lo, hi, { xl: "Factor A (−1 low, +1 high)", yl: "mean response y" });
        H.line(ui, f, [[-1, y00], [1, y10]], NAVY, 2.8);
        H.line(ui, f, [[-1, y01], [1, y11]], ROSE, 2.8);
        var ctx = ui.ctx;
        [[-1, y00, NAVY], [1, y10, NAVY], [-1, y01, ROSE], [1, y11, ROSE]].forEach(function (p) {
          ctx.fillStyle = p[2]; ctx.beginPath(); ctx.arc(f.X(p[0]), f.Y(p[1]), 6, 0, 7); ctx.fill();
        });
        H.legend(ui, [["Factor B = −1 (low)", NAVY], ["Factor B = +1 (high)", ROSE]]);
        ui.s.res = { y00: H.fmt(y00, 1), y10: H.fmt(y10, 1), y01: H.fmt(y01, 1), y11: H.fmt(y11, 1), status: Math.abs(ui.v.eAB) < 0.5 ? "Parallel (additive)" : "Non-parallel (interaction!)" };
      },
      info: function (ui) {
        var r = ui.s.res;
        return H.kv([["(−,−)", r.y00], ["(+,−)", r.y10], ["(−,+)", r.y01], ["(+,+)", r.y11], ["lines", r.status]]);
      }
    });
  };

  /* 6. MLE Log-Likelihood & Fisher Information / CRLB */
  W["stats-mle-crlb"] = function (root) {
    H.build(root, {
      h: 300,
      controls: [
        { id: "model", label: "Model", type: "select", value: "bern", options: [["bern", "Bernoulli(p)"], ["pois", "Poisson(λ)"], ["exp", "Exponential(rate λ)"]] },
        { id: "n", label: "Sample size n", min: 5, max: 100, step: 5, value: 25 },
        { id: "stat", label: "Sample mean x̄ (×10)", min: 1, max: 9, step: 0.5, value: 4, fmt: function (v) { return H.fmt(v / 10, 2); } }
      ],
      draw: function (ui) {
        var m = ui.v.model, n = ui.v.n, xbar = m === "bern" ? ui.v.stat / 10 : ui.v.stat * 0.5;
        var mle = m === "exp" ? 1 / xbar : xbar;
        var lo = m === "bern" ? 0.04 : Math.max(0.1, mle * 0.3), hi = m === "bern" ? 0.96 : mle * 2.1;
        var ll = function (th) {
          if (m === "bern") return n * (xbar * Math.log(th) + (1 - xbar) * Math.log(1 - th));
          if (m === "pois") return n * (xbar * Math.log(th) - th);
          return n * (Math.log(th) - th * xbar);
        };
        var maxL = ll(mle), pts = [], ymin = maxL - 1;
        for (var i = 0; i <= 140; i++) {
          var th = lo + (hi - lo) * i / 140, v = ll(th);
          if (isFinite(v)) { pts.push([th, v]); ymin = Math.min(ymin, v); }
        }
        ymin = Math.max(ymin, maxL - 18);
        var f = H.frame(ui, lo, hi, ymin, maxL + 1.2, { xl: "parameter θ", yl: "log-likelihood ℓ(θ)" });
        H.line(ui, f, pts.filter(function (p) { return p[1] >= ymin; }), TEAL, 2.5);
        var ctx = ui.ctx;
        ctx.strokeStyle = ROSE; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(f.X(mle), f.t); ctx.lineTo(f.X(mle), f.t + f.h); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = ROSE; ctx.beginPath(); ctx.arc(f.X(mle), f.Y(maxL), 5.5, 0, 7); ctx.fill();
        var infoN = m === "bern" ? n / (mle * (1 - mle)) : (m === "pois" ? n / mle : n / (mle * mle));
        var crlb = 1 / infoN;
        ui.s.res = { mle: H.fmt(mle, 3), I: H.fmt(infoN, 2), crlb: H.fmt(crlb, 5), se: H.fmt(Math.sqrt(crlb), 4) };
      },
      info: function (ui) {
        var r = ui.s.res;
        return H.kv([["MLE θ̂", r.mle], ["Fisher Iₙ(θ̂)", r.I], ["CRLB = 1/Iₙ", r.crlb], ["asymptotic SE", r.se]]);
      }
    });
  };

  /* 7. Repeated-Sampling Confidence Interval Coverage */
  W["stats-ci-coverage"] = function (root) {
    H.build(root, {
      h: 330,
      controls: [
        { id: "conf", label: "Confidence level", type: "select", value: "0.95", options: [["0.80", "80%"], ["0.90", "90%"], ["0.95", "95%"], ["0.99", "99%"]] },
        { id: "n", label: "Sample size n", min: 5, max: 60, step: 5, value: 15 },
        { id: "seed", label: "Batch seed", min: 1, max: 30, step: 1, value: 1 }
      ],
      draw: function (ui) {
        var r = H.rng(ui.v.seed * 733 + 11), n = ui.v.n, conf = parseFloat(ui.v.conf);
        var z = H.invPhi(0.5 + conf / 2), trials = 40, hits = 0, ints = [];
        for (var i = 0; i < trials; i++) {
          var s = 0, xs = [];
          for (var j = 0; j < n; j++) { var x = H.gauss(r); xs.push(x); s += x; }
          var m = s / n, sd = Math.sqrt(xs.reduce(function (a, b) { return a + (b - m) * (b - m); }, 0) / (n - 1));
          var hw = z * sd / Math.sqrt(n), ok = (m - hw <= 0 && 0 <= m + hw);
          if (ok) hits++;
          ints.push([m - hw, m + hw, m, ok]);
        }
        var f = H.frame(ui, -1.8, 1.8, 0, trials + 1, { xl: "parameter value (true μ = 0)", yl: "sample #", noGrid: true });
        var ctx = ui.ctx;
        ctx.strokeStyle = NAVY; ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(f.X(0), f.t); ctx.lineTo(f.X(0), f.t + f.h); ctx.stroke(); ctx.setLineDash([]);
        ints.forEach(function (it, idx) {
          var y = f.Y(idx + 1), col = it[3] ? TEAL : ROSE;
          ctx.strokeStyle = col; ctx.lineWidth = it[3] ? 1.8 : 2.6;
          ctx.beginPath(); ctx.moveTo(f.X(it[0]), y); ctx.lineTo(f.X(it[1]), y); ctx.stroke();
          ctx.fillStyle = col; ctx.beginPath(); ctx.arc(f.X(it[2]), y, 2.6, 0, 7); ctx.fill();
        });
        ui.s.res = { hits: hits, trials: trials, pct: H.fmt(100 * hits / trials, 1) + "%", z: H.fmt(z, 3) };
      },
      info: function (ui) {
        var r = ui.s.res;
        return H.kv([["captured μ=0", r.hits + " / " + r.trials], ["observed coverage", r.pct], ["normal z*", r.z], ["misses (red)", r.trials - r.hits]]);
      }
    });
  };

  /* 8. Hypothesis Test: Alpha, Beta, Power & Effect Size */
  W["stats-hypothesis-power"] = function (root) {
    H.build(root, {
      h: 300,
      controls: [
        { id: "d", label: "Effect size δ (in σ units)", min: 0.1, max: 1.5, step: 0.05, value: 0.5, fmt: function (v) { return H.fmt(v, 2); } },
        { id: "n", label: "Sample size n", min: 5, max: 120, step: 5, value: 30 },
        { id: "alpha", label: "Significance α (1-sided)", min: 0.01, max: 0.15, step: 0.01, value: 0.05, fmt: function (v) { return H.fmt(v, 2); } }
      ],
      draw: function (ui) {
        var se = 1 / Math.sqrt(ui.v.n), mu1 = ui.v.d, zc = H.invPhi(1 - ui.v.alpha), crit = zc * se;
        var beta = H.Phi((crit - mu1) / se), power = 1 - beta;
        var lo = -3.5 * se, hi = mu1 + 3.5 * se, ymax = normPdf(0, 0, se) * 1.18;
        var f = H.frame(ui, lo, hi, 0, ymax, { xl: "sample mean X̄", yl: "density" });
        var ctx = ui.ctx;
        function shade(mu, a, b, col) {
          ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(f.X(a), f.Y(0));
          for (var i = 0; i <= 80; i++) { var x = a + (b - a) * i / 80; ctx.lineTo(f.X(x), f.Y(normPdf(x, mu, se))); }
          ctx.lineTo(f.X(b), f.Y(0)); ctx.closePath(); ctx.fill();
        }
        shade(0, crit, hi, "rgba(225,29,72,.35)");
        shade(mu1, lo, crit, "rgba(217,119,6,.30)");
        var p0 = [], p1 = [];
        for (var i = 0; i <= 140; i++) { var x = lo + (hi - lo) * i / 140; p0.push([x, normPdf(x, 0, se)]); p1.push([x, normPdf(x, mu1, se)]); }
        H.line(ui, f, p0, NAVY, 2.2); H.line(ui, f, p1, TEAL, 2.2);
        ctx.strokeStyle = ROSE; ctx.lineWidth = 1.6; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(f.X(crit), f.t); ctx.lineTo(f.X(crit), f.t + f.h); ctx.stroke(); ctx.setLineDash([]);
        H.legend(ui, [["H₀ (μ=0) + Type I α", ROSE], ["H₁ (μ=δ) + Type II β", AMBER]]);
        ui.s.res = { crit: H.fmt(crit, 3), alpha: H.fmt(ui.v.alpha, 3), beta: H.fmt(beta, 3), power: H.fmt(power, 3) };
      },
      info: function (ui) { var r = ui.s.res; return H.kv([["critical x̄", r.crit], ["Type I (α)", r.alpha], ["Type II (β)", r.beta], ["Power (1−β)", r.power]]); }
    });
  };

  /* 9. Multiple Testing: Bonferroni vs Holm vs Benjamini-Hochberg (FDR) */
  W["stats-multiple-testing"] = function (root) {
    H.build(root, {
      h: 300,
      controls: [
        { id: "q", label: "Target level α / q", min: 0.01, max: 0.2, step: 0.01, value: 0.05, fmt: function (v) { return H.fmt(v, 2); } },
        { id: "sig", label: "True signals (out of 20)", min: 0, max: 12, step: 1, value: 5 },
        { id: "seed", label: "Dataset seed", min: 1, max: 20, step: 1, value: 3 }
      ],
      draw: function (ui) {
        var r = H.rng(ui.v.seed * 313 + 7), m = 20, q = ui.v.q, pvals = [];
        for (var i = 0; i < m; i++) {
          var z = i < ui.v.sig ? (2.6 + 0.9 * H.gauss(r)) : H.gauss(r);
          pvals.push(Math.max(1e-5, Math.min(1, 2 * (1 - H.Phi(Math.abs(z))))));
        }
        pvals.sort(function (a, b) { return a - b; });
        var bonf = q / m, nBonf = pvals.filter(function (p) { return p <= bonf; }).length;
        var nHolm = 0; for (var j = 0; j < m; j++) { if (pvals[j] <= q / (m - j)) nHolm = j + 1; else break; }
        var kBH = 0; for (var k = 0; k < m; k++) { if (pvals[k] <= ((k + 1) / m) * q) kBH = k + 1; }
        var ymax = Math.min(0.6, Math.max(q * 1.4, pvals[Math.min(14, m - 1)] * 1.1));
        var f = H.frame(ui, 0, m + 1, 0, ymax, { xl: "rank i of sorted p-values", yl: "p-value / threshold" });
        H.line(ui, f, [[1, bonf], [m, bonf]], ROSE, 2);
        var bhLine = [], holmLine = [];
        for (var t = 1; t <= m; t++) { bhLine.push([t, (t / m) * q]); holmLine.push([t, q / (m - t + 1)]); }
        H.line(ui, f, bhLine, TEAL, 2.2);
        H.line(ui, f, holmLine, AMBER, 1.8);
        var ctx = ui.ctx;
        pvals.forEach(function (pv, idx) {
          if (pv > ymax) return;
          ctx.fillStyle = idx < kBH ? TEAL : NAVY;
          ctx.beginPath(); ctx.arc(f.X(idx + 1), f.Y(pv), 4.2, 0, 7); ctx.fill();
        });
        H.legend(ui, [["Bonferroni", ROSE], ["Holm", AMBER], ["BH (FDR)", TEAL]]);
        ui.s.res = { bonf: nBonf, holm: nHolm, bh: kBH, cut: H.fmt(kBH ? pvals[kBH - 1] : 0, 4) };
      },
      info: function (ui) { var r = ui.s.res; return H.kv([["Bonferroni rej.", r.bonf], ["Holm rej.", r.holm], ["BH-FDR rej.", r.bh], ["BH p-cutoff", r.cut]]); }
    });
  };

  /* 10. Bayesian Conjugate Updating: Beta-Binomial */
  W["stats-bayes-updating"] = function (root) {
    H.build(root, {
      h: 300,
      controls: [
        { id: "a", label: "Prior α", min: 0.5, max: 15, step: 0.5, value: 2, fmt: function (v) { return H.fmt(v, 1); } },
        { id: "b", label: "Prior β", min: 0.5, max: 15, step: 0.5, value: 2, fmt: function (v) { return H.fmt(v, 1); } },
        { id: "k", label: "Observed successes k", min: 0, max: 40, step: 1, value: 14 },
        { id: "n", label: "Total trials n (≥ k)", min: 1, max: 40, step: 1, value: 20 }
      ],
      draw: function (ui) {
        var n = Math.max(ui.v.n, ui.v.k), k = ui.v.k, a0 = ui.v.a, b0 = ui.v.b, a1 = a0 + k, b1 = b0 + n - k;
        var prior = [], post = [], like = [], ymax = 0;
        for (var i = 1; i < 160; i++) {
          var th = i / 160, pr = betaPdf(th, a0, b0), po = betaPdf(th, a1, b1), lk = betaPdf(th, k + 1, n - k + 1);
          prior.push([th, pr]); post.push([th, po]); like.push([th, lk]);
          ymax = Math.max(ymax, pr, po, lk);
        }
        var f = H.frame(ui, 0, 1, 0, Math.min(ymax, 12) * 1.15 + 0.1, { xl: "probability θ", yl: "density" });
        H.line(ui, f, prior.map(function (p) { return [p[0], Math.min(p[1], 12)]; }), GREY, 2);
        H.line(ui, f, like.map(function (p) { return [p[0], Math.min(p[1], 12)]; }), AMBER, 2);
        H.line(ui, f, post.map(function (p) { return [p[0], Math.min(p[1], 12)]; }), TEAL, 2.8);
        H.legend(ui, [["Prior Beta(α,β)", GREY], ["Scaled likelihood", AMBER], ["Posterior Beta(α+k,β+n−k)", TEAL]]);
        var pMean = a1 / (a1 + b1), pVar = (a1 * b1) / ((a1 + b1) * (a1 + b1) * (a1 + b1 + 1));
        var map = (a1 > 1 && b1 > 1) ? (a1 - 1) / (a1 + b1 - 2) : pMean;
        ui.s.res = { post: "Beta(" + H.fmt(a1, 1) + ", " + H.fmt(b1, 1) + ")", mean: H.fmt(pMean, 3), mle: H.fmt(k / n, 3), map: H.fmt(map, 3), sd: H.fmt(Math.sqrt(pVar), 3) };
      },
      info: function (ui) { var r = ui.s.res; return H.kv([["posterior", r.post], ["posterior mean", r.mean], ["MAP", r.map], ["MLE k/n", r.mle], ["post SD", r.sd]]); }
    });
  };

  /* 11. Metropolis-Hastings MCMC on Bimodal Target */
  W["stats-mcmc"] = function (root) {
    H.build(root, {
      h: 300,
      controls: [
        { id: "step", label: "Proposal SD σ", min: 0.1, max: 5, step: 0.1, value: 1.2, fmt: function (v) { return H.fmt(v, 1); } },
        { id: "iters", label: "Iterations", min: 300, max: 4000, step: 300, value: 1500 },
        { id: "burn", label: "Burn-in", min: 0, max: 500, step: 50, value: 150 }
      ],
      draw: function (ui) {
        var r = H.rng(2026), logP = function (x) {
          var v = 0.45 * normPdf(x, -2.2, 0.7) + 0.55 * normPdf(x, 2.0, 0.9);
          return Math.log(Math.max(1e-18, v));
        };
        var x = -4, acc = 0, chain = [];
        for (var i = 0; i < ui.v.iters; i++) {
          var prop = x + ui.v.step * H.gauss(r);
          if (Math.log(Math.max(1e-12, r())) < logP(prop) - logP(x)) { x = prop; acc++; }
          if (i >= ui.v.burn) chain.push(x);
        }
        var lo = -5, hi = 5, bins = 36, bw = (hi - lo) / bins, hc = histCounts(chain, lo, hi, bins);
        var dens = hc.map(function (c) { return c / (chain.length * bw); }), ymax = Math.max(0.35, Math.max.apply(null, dens));
        var f = H.frame(ui, lo, hi, 0, ymax * 1.15, { xl: "parameter x (bimodal target)", yl: "density" });
        var ctx = ui.ctx;
        for (var b = 0; b < bins; b++) drawBar(ctx, f.X(lo + b * bw) + 1, f.Y(dens[b]), f.X(lo + (b + 1) * bw) - f.X(lo + b * bw) - 2, f.Y(0) - f.Y(dens[b]), "rgba(124,58,237,.4)");
        var pts = []; for (var k = 0; k <= 150; k++) { var xx = lo + (hi - lo) * k / 150; pts.push([xx, Math.exp(logP(xx))]); }
        H.line(ui, f, pts, ROSE, 2.4);
        H.legend(ui, [["MCMC histogram", VIOLET], ["Exact target density", ROSE]]);
        var m = chain.reduce(function (a, b) { return a + b; }, 0) / chain.length;
        ui.s.res = { acc: H.fmt(100 * acc / ui.v.iters, 1) + "%", kept: chain.length, mean: H.fmt(m, 3), trueMean: H.fmt(0.45 * -2.2 + 0.55 * 2.0, 3) };
      },
      info: function (ui) { var r = ui.s.res; return H.kv([["accept rate", r.acc], ["kept draws", r.kept], ["sample mean", r.mean], ["true mean", r.trueMean]]); }
    });
  };

  /* 12. Nonparametric Bootstrap CI */
  W["stats-bootstrap"] = function (root) {
    H.build(root, {
      h: 290,
      controls: [
        { id: "B", label: "Bootstrap resamples B", min: 100, max: 1500, step: 100, value: 600 },
        { id: "stat", label: "Statistic", type: "select", value: "median", options: [["mean", "Sample Mean"], ["median", "Sample Median"]] },
        { id: "seed", label: "Resample seed", min: 1, max: 20, step: 1, value: 2 }
      ],
      draw: function (ui) {
        var sample = [2.1, 2.4, 2.9, 3.0, 3.2, 3.6, 3.9, 4.1, 4.8, 5.2, 6.7, 7.9, 9.8, 12.5];
        var statFn = function (a) {
          if (ui.v.stat === "mean") return a.reduce(function (s, x) { return s + x; }, 0) / a.length;
          var s = a.slice().sort(function (x, y) { return x - y; }), mid = Math.floor(s.length / 2);
          return s.length % 2 ? s[mid] : 0.5 * (s[mid - 1] + s[mid]);
        };
        var r = H.rng(ui.v.seed * 419 + 5), boots = [];
        for (var b = 0; b < ui.v.B; b++) {
          var rs = []; for (var i = 0; i < sample.length; i++) rs.push(sample[Math.floor(r() * sample.length)]);
          boots.push(statFn(rs));
        }
        boots.sort(function (x, y) { return x - y; });
        var loCI = boots[Math.floor(0.025 * boots.length)], hiCI = boots[Math.floor(0.975 * boots.length)], obs = statFn(sample);
        var lo = Math.min(2, boots[0]), hi = Math.max(9, boots[boots.length - 1]), bins = 26, bw = (hi - lo) / bins;
        var hc = histCounts(boots, lo, hi, bins), ymax = Math.max.apply(null, hc) * 1.2 + 1;
        var f = H.frame(ui, lo, hi, 0, ymax, { xl: "bootstrap " + ui.v.stat + "*", yl: "count" });
        var ctx = ui.ctx;
        for (var j = 0; j < bins; j++) drawBar(ctx, f.X(lo + j * bw) + 1, f.Y(hc[j]), f.X(lo + (j + 1) * bw) - f.X(lo + j * bw) - 2, f.Y(0) - f.Y(hc[j]), "rgba(13,148,136,.45)");
        [[loCI, ROSE], [hiCI, ROSE], [obs, NAVY]].forEach(function (v) {
          ctx.strokeStyle = v[1]; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(f.X(v[0]), f.t); ctx.lineTo(f.X(v[0]), f.t + f.h); ctx.stroke();
        });
        H.legend(ui, [["Observed", NAVY], ["95% percentile CI", ROSE]]);
        var bmean = boots.reduce(function (s, x) { return s + x; }, 0) / boots.length;
        var se = Math.sqrt(boots.reduce(function (s, x) { return s + (x - bmean) * (x - bmean); }, 0) / (boots.length - 1));
        ui.s.res = { obs: H.fmt(obs, 2), se: H.fmt(se, 2), ci: "[" + H.fmt(loCI, 2) + ", " + H.fmt(hiCI, 2) + "]" };
      },
      info: function (ui) { var r = ui.s.res; return H.kv([["observed θ̂", r.obs], ["bootstrap SE", r.se], ["95% pct CI", r.ci]]); }
    });
  };

  /* 13. GLM Link Functions & Mean Curves */
  W["stats-glm-links"] = function (root) {
    H.build(root, {
      h: 290,
      controls: [
        { id: "fam", label: "GLM family / link", type: "select", value: "logit", options: [["gauss", "Gaussian (identity)"], ["logit", "Binomial (logit)"], ["probit", "Binomial (probit)"], ["pois", "Poisson (log)"]] },
        { id: "b0", label: "Intercept β₀", min: -3, max: 3, step: 0.25, value: 0, fmt: function (v) { return H.fmt(v, 2); } },
        { id: "b1", label: "Slope β₁", min: -2.5, max: 2.5, step: 0.25, value: 1.25, fmt: function (v) { return H.fmt(v, 2); } }
      ],
      draw: function (ui) {
        var fam = ui.v.fam, inv = function (eta) {
          if (fam === "gauss") return eta;
          if (fam === "logit") return H.sigmoid(eta);
          if (fam === "probit") return H.Phi(eta);
          return Math.min(20, Math.exp(eta));
        };
        var ymin = fam === "gauss" ? -8 : 0, ymax = fam === "gauss" ? 8 : (fam === "pois" ? 12 : 1.05);
        var f = H.frame(ui, -4, 4, ymin, ymax, { xl: "predictor x", yl: "mean response μ(x) = g⁻¹(β₀ + β₁x)" });
        var pts = []; for (var i = 0; i <= 140; i++) { var x = -4 + 8 * i / 140; pts.push([x, inv(ui.v.b0 + ui.v.b1 * x)]); }
        H.line(ui, f, pts, TEAL, 2.8);
        var y0 = inv(ui.v.b0), ctx = ui.ctx;
        ctx.fillStyle = ROSE; ctx.beginPath(); ctx.arc(f.X(0), f.Y(Math.min(ymax, y0)), 5.5, 0, 7); ctx.fill();
        ui.s.res = { fam: fam, at0: H.fmt(y0, 3), at1: H.fmt(inv(ui.v.b0 + ui.v.b1), 3), eta: "η = " + H.fmt(ui.v.b0, 2) + " + " + H.fmt(ui.v.b1, 2) + "x" };
      },
      info: function (ui) { var r = ui.s.res; return H.kv([["family", r.fam], ["linear pred.", r.eta], ["μ(0)", r.at0], ["μ(1)", r.at1]]); }
    });
  };

  /* 14. Kaplan-Meier Survival Curve (with censored ticks) */
  W["stats-kaplan"] = function (root) {
    H.build(root, {
      h: 290,
      controls: [
        { id: "haz", label: "Hazard ratio (Group B / A)", min: 0.4, max: 3, step: 0.2, value: 1.8, fmt: function (v) { return H.fmt(v, 1); } },
        { id: "cens", label: "Censoring rate", min: 0, max: 0.5, step: 0.1, value: 0.2, fmt: function (v) { return Math.round(v * 100) + "%"; } }
      ],
      draw: function (ui) {
        function sim(seed, rate) {
          var r = H.rng(seed), obs = [];
          for (var i = 0; i < 30; i++) {
            var t = -Math.log(Math.max(1e-9, r())) / rate, c = r() < ui.v.cens ? t * (0.2 + 0.7 * r()) : 999;
            obs.push([Math.min(t, c, 20), c < t && c < 20 ? 0 : (t <= 20 ? 1 : 0)]);
          }
          obs.sort(function (a, b) { return a[0] - b[0]; });
          var n = obs.length, s = 1, pts = [[0, 1]], ticks = [];
          obs.forEach(function (o) {
            if (o[1] === 1) { pts.push([o[0], s]); s *= (n - 1) / n; pts.push([o[0], s]); }
            else { ticks.push([o[0], s]); }
            n--;
          });
          pts.push([20, s]);
          var med = 20; for (var k = 0; k < pts.length; k++) if (pts[k][1] <= 0.5) { med = pts[k][0]; break; }
          return { pts: pts, ticks: ticks, med: med, endS: s };
        }
        var gA = sim(11, 0.1), gB = sim(29, 0.1 * ui.v.haz);
        var f = H.frame(ui, 0, 20, 0, 1.05, { xl: "time t", yl: "Survival Ŝ(t)" });
        H.line(ui, f, gA.pts, TEAL, 2.5); H.line(ui, f, gB.pts, ROSE, 2.5);
        var ctx = ui.ctx;
        ctx.strokeStyle = GREY; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(f.X(0), f.Y(0.5)); ctx.lineTo(f.X(20), f.Y(0.5)); ctx.stroke(); ctx.setLineDash([]);
        [[gA.ticks, TEAL], [gB.ticks, ROSE]].forEach(function (gr) {
          ctx.strokeStyle = gr[1]; ctx.lineWidth = 1.6;
          gr[0].forEach(function (tk) { ctx.beginPath(); ctx.moveTo(f.X(tk[0]), f.Y(tk[1]) - 5); ctx.lineTo(f.X(tk[0]), f.Y(tk[1]) + 5); ctx.stroke(); });
        });
        H.legend(ui, [["Group A (ticks = censored)", TEAL], ["Group B (HR=" + H.fmt(ui.v.haz, 1) + ")", ROSE]]);
        ui.s.res = { medA: H.fmt(gA.med, 1), medB: H.fmt(gB.med, 1), s20A: H.fmt(gA.endS, 2), s20B: H.fmt(gB.endS, 2) };
      },
      info: function (ui) { var r = ui.s.res; return H.kv([["median A", r.medA], ["median B", r.medB], ["Ŝ_A(20)", r.s20A], ["Ŝ_B(20)", r.s20B]]); }
    });
  };

  /* 15. Statistical Process Control: X-bar & EWMA Chart */
  W["stats-spc"] = function (root) {
    H.build(root, {
      h: 290,
      controls: [
        { id: "shift", label: "Mean shift at t=16 (in σ)", min: 0, max: 3, step: 0.25, value: 1.5, fmt: function (v) { return H.fmt(v, 2) + "σ"; } },
        { id: "lam", label: "EWMA weight λ", min: 0.1, max: 0.9, step: 0.1, value: 0.3, fmt: function (v) { return H.fmt(v, 1); } },
        { id: "seed", label: "Process seed", min: 1, max: 15, step: 1, value: 4 }
      ],
      draw: function (ui) {
        var r = H.rng(ui.v.seed * 197 + 3), n = 30, lam = ui.v.lam, xs = [], ewma = [], z = 0, oocX = 0, oocE = 0;
        var ewmaLim = 3 * Math.sqrt(lam / (2 - lam));
        for (var t = 1; t <= n; t++) {
          var v = H.gauss(r) + (t >= 16 ? ui.v.shift : 0);
          z = lam * v + (1 - lam) * z;
          xs.push([t, v]); ewma.push([t, z]);
          if (Math.abs(v) > 3) oocX++;
          if (Math.abs(z) > ewmaLim) oocE++;
        }
        var f = H.frame(ui, 1, n, -4, Math.max(4.5, ui.v.shift + 3.2), { xl: "sample time t", yl: "standardized value" });
        var ctx = ui.ctx;
        ctx.strokeStyle = GREY; ctx.setLineDash([4, 3]);
        [3, -3].forEach(function (lim) { ctx.beginPath(); ctx.moveTo(f.X(1), f.Y(lim)); ctx.lineTo(f.X(n), f.Y(lim)); ctx.stroke(); });
        ctx.strokeStyle = "rgba(13,148,136,.5)";
        [ewmaLim, -ewmaLim].forEach(function (lim) { ctx.beginPath(); ctx.moveTo(f.X(1), f.Y(lim)); ctx.lineTo(f.X(n), f.Y(lim)); ctx.stroke(); });
        ctx.setLineDash([]);
        H.line(ui, f, xs, NAVY, 1.4); H.line(ui, f, ewma, TEAL, 2.6);
        ctx.strokeStyle = AMBER; ctx.beginPath(); ctx.moveTo(f.X(16), f.t); ctx.lineTo(f.X(16), f.t + f.h); ctx.stroke();
        H.legend(ui, [["Shewhart X̄ (±3σ)", NAVY], ["EWMA (±L·σ_z)", TEAL], ["Shift start", AMBER]]);
        ui.s.res = { oocX: oocX, oocE: oocE, ewmaLim: H.fmt(ewmaLim, 2) };
      },
      info: function (ui) { var r = ui.s.res; return H.kv([["Shewhart alarms", r.oocX], ["EWMA alarms", r.oocE], ["EWMA ±limit", "±" + r.ewmaLim]]); }
    });
  };

  W["stats-srs-sim"] = function (root) {
    root.innerHTML = '<label>Sample size n: <b></b> <input type="range" min="5" max="200" step="5" value="30"></label> <button type="button">Resample</button><div style="display:flex;align-items:flex-end;height:160px;gap:1px"></div><p></p>';
    var inp = root.querySelector("input"), out = root.querySelector("p"), box = root.querySelector("div"), N = 500, pop = [];
    for (var i = 0; i < N; i++) pop.push(-10 * Math.log(1 - (i + 0.5) / N));
    var mu = pop.reduce(function (a, b) { return a + b; }, 0) / N;
    var S2 = pop.reduce(function (a, b) { return a + (b - mu) * (b - mu); }, 0) / (N - 1);
    function draw() {
      var n = +inp.value, R = 2000, sum = 0, sq = 0, bins = [], a = pop.slice();
      root.querySelector("b").textContent = n;
      for (var k = 0; k < 40; k++) bins[k] = 0;
      for (var r = 0; r < R; r++) {
        var t = 0;
        for (var j = 0; j < n; j++) { var m = j + Math.floor(Math.random() * (N - j)), x = a[m]; a[m] = a[j]; a[j] = x; t += x; }
        var y = t / n; sum += y; sq += (y - mu) * (y - mu);
        bins[Math.max(0, Math.min(39, Math.floor(y / (2 * mu) * 40)))]++;
      }
      var top = Math.max.apply(null, bins);
      box.innerHTML = bins.map(function (c) { return '<span style="flex:1;background:#5c6bc0;height:' + (100 * c / top) + '%"></span>'; }).join("");
      out.textContent = "True mean " + mu.toFixed(3) + " | average estimate " + (sum / R).toFixed(3) + " | simulated variance " + (sq / R).toFixed(3) + " | theory " + ((1 - n / N) * S2 / n).toFixed(3) + " | axis 0 to " + (2 * mu).toFixed(1);
    }
    inp.oninput = draw; root.querySelector("button").onclick = draw; draw();
  };
  W["stats-bias"] = function (root) {
    root.innerHTML = '<p><label>n <input type="range" min="10" max="400" step="10" value="50"></label> <b></b></p><p><label>Selection strength <input type="range" min="0" max="2" step="0.1" value="1"></label> <b></b></p><svg viewBox="0 0 400 140" width="100%"></svg><p></p>';
    var r = root.querySelectorAll("input"), b = root.querySelectorAll("b"), svg = root.querySelector("svg"), out = root.querySelectorAll("p")[2];
    function z() { return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()); }
    function draw() {
      var n = +r[0].value, k = +r[1].value, h = "", sum = [0, 0];
      b[0].textContent = n; b[1].textContent = k;
      for (var g = 0; g < 2; g++) {
        var bins = {};
        for (var rep = 0; rep < 200; rep++) {
          var t = 0, c = 0;
          while (c < n) { var v = z(); if (!g || Math.random() < 1 / (1 + Math.exp(-k * v))) { t += 50 + 10 * v; c++; } }
          var m = t / n, x = Math.round((m - 35) * 10); sum[g] += m; bins[x] = (bins[x] || 0) + 1;
          h += '<circle cx="' + (x * 400 / 300) + '" cy="' + (60 + g * 70 - bins[x]) + '" r="1.5" fill="' + (g ? "#ef6c00" : "#26a69a") + '"/>';
        }
      }
      svg.innerHTML = h + '<line x1="200" x2="200" y1="0" y2="135" stroke="#8b93a1"/>';
      out.textContent = "True mean 50 (line). Random sample average " + (sum[0] / 200).toFixed(2) + " (top). Self-selected average " + (sum[1] / 200).toFixed(2) + " (bottom).";
    }
    r[0].oninput = r[1].oninput = draw; draw();
  };
  W["stats-blocking"] = function (root) {
    root.innerHTML = '<p><label>Block spread <input type="range" min="0" max="10" step="1" value="4"></label> <b></b></p><button type="button">New experiment</button><svg viewBox="0 0 400 90" width="100%" fill="#8b93a1" font-size="11"></svg><p></p>';
    var inp = root.querySelector("input"), lab = root.querySelector("b"), svg = root.querySelector("svg"), out = root.querySelectorAll("p")[1];
    function z() { return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()); }
    function draw() {
      var sd = +inp.value, b = 6, a = [], c = [], i;
      lab.textContent = sd;
      for (i = 0; i < b; i++) { var e = sd * z(); a.push(e + 2 * z()); c.push(4 + e + 2 * z()); }
      function mean(v) { return v.reduce(function (s, x) { return s + x; }, 0) / v.length; }
      function v(x) { var m = mean(x); return x.reduce(function (s, y) { return s + (y - m) * (y - m); }, 0) / (x.length - 1); }
      var d = c.map(function (x, j) { return x - a[j]; }), est = mean(d);
      var h1 = 2.228 * Math.sqrt((v(a) + v(c)) / b), h2 = 2.571 * Math.sqrt(v(d) / b);
      function X(u) { return 200 + 12 * u; }
      function bar(h, y, col, name) { return '<line x1="' + X(est - h) + '" x2="' + X(est + h) + '" y1="' + y + '" y2="' + y + '" stroke="' + col + '" stroke-width="5"/><text x="4" y="' + (y + 4) + '">' + name + '</text>'; }
      svg.innerHTML = '<line x1="200" x2="200" y1="5" y2="75" stroke="#8b93a1"/><text x="196" y="87">0</text>' + bar(h1, 25, "#ef6c00", "ignored") + bar(h2, 55, "#26a69a", "blocked");
      out.textContent = "Estimated difference " + est.toFixed(2) + ". 95% half-width ignoring blocks " + h1.toFixed(2) + ", using blocks " + h2.toFixed(2) + ".";
    }
    inp.oninput = draw; root.querySelector("button").onclick = draw; draw();
  };
  W["stats-fraction"] = function (root) {
    root.innerHTML = '<label>Generator: E = <select><option>ABCD</option><option>ABC</option><option>AB</option></select></label><p></p>';
    var sel = root.querySelector("select"), out = root.querySelector("p");
    function times(x, y) { var r = ""; "ABCDE".split("").forEach(function (f) { if ((x.indexOf(f) >= 0) !== (y.indexOf(f) >= 0)) r += f; }); return r; }
    function draw() {
      var word = sel.value + "E", res = ["", "", "", "III", "IV", "V"][word.length];
      out.innerHTML = "Defining relation I = " + word + " (resolution " + res + ")<br>" + "ABCDE".split("").map(function (f) { return f + " is aliased with " + times(f, word); }).join("<br>") + "<br>AB is aliased with " + (times("AB", word) || "I");
    }
    sel.onchange = draw; draw();
  };
  W["stats-rsm"] = function (root) {
    root.innerHTML = [["b11", -3], ["b22", -2], ["b12", 1]].map(function (c) { return '<label>' + c[0] + ' <input type="range" min="-4" max="4" step="0.5" value="' + c[1] + '"></label> '; }).join("") + '<svg viewBox="0 0 300 300" width="300"></svg><p></p>';
    var r = root.querySelectorAll("input"), svg = root.querySelector("svg"), out = root.querySelector("p");
    function draw() {
      var a = +r[0].value, c = +r[1].value, h = +r[2].value, v = [], i, j;
      for (i = 0; i < 30; i++) for (j = 0; j < 30; j++) { var x = -2 + i * 4 / 29, y = 2 - j * 4 / 29; v.push(a * x * x + c * y * y + h * x * y); }
      var lo = Math.min.apply(null, v), hi = Math.max.apply(null, v);
      svg.innerHTML = v.map(function (z, k) { var t = Math.floor(8 * (z - lo) / (hi - lo + 1e-9)); return '<rect x="' + Math.floor(k / 30) * 10 + '" y="' + (k % 30) * 10 + '" width="10" height="10" fill="#26a69a" opacity="' + (0.1 + t * 0.12) + '"/>'; }).join("");
      var det = a * c - h * h / 4;
      out.textContent = "b11 " + a + ", b22 " + c + ", b12 " + h + ": " + (Math.abs(det) < 1e-9 ? "ridge or flat direction" : det < 0 ? "saddle" : a < 0 ? "maximum" : "minimum") + " at the centre.";
    }
    r[0].oninput = r[1].oninput = r[2].oninput = draw; draw();
  };
  W["stats-splitplot"] = function (root) {
    root.innerHTML = '<label>Whole-plot standard deviation <input type="range" min="0" max="8" step="0.5" value="3"></label> <b></b><p></p>';
    var inp = root.querySelector("input"), lab = root.querySelector("b"), out = root.querySelector("p");
    function draw() {
      var w = +inp.value, A = Math.sqrt(2 * (4 + 3 * w * w) / 9), B = Math.sqrt(8 / 6);
      lab.textContent = w;
      out.textContent = "Standard error of an A difference " + A.toFixed(2) + ", of a B difference " + B.toFixed(2) + ". Ratio " + (A / B).toFixed(2) + ".";
    }
    inp.oninput = draw; draw();
  };
  W["stats-lhs"] = function (root) {
    root.innerHTML = '<button type="button">New points</button><svg viewBox="0 0 420 200" width="100%" fill="#8b93a1" font-size="12"></svg>';
    var svg = root.querySelector("svg");
    function perm() { var a = [0,1,2,3,4,5,6,7], i, j, t; for (i = 7; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function draw() {
      var h = "", g, i, px = perm(), py = perm();
      for (g = 0; g < 2; g++) {
        var x0 = g * 220;
        for (i = 0; i <= 8; i++) h += '<path d="M' + (x0 + i * 20) + ' 0V160M' + x0 + ' ' + i * 20 + 'h160" stroke="#8b93a1" stroke-opacity="0.3"/>';
        for (i = 0; i < 8; i++) h += '<circle cx="' + (x0 + 160 * (g ? (px[i] + Math.random()) / 8 : Math.random())) + '" cy="' + (160 * (g ? (py[i] + Math.random()) / 8 : Math.random())) + '" r="4" fill="' + (g ? "#26a69a" : "#ef6c00") + '"/>';
        h += '<text x="' + x0 + '" y="182">' + (g ? "Latin hypercube" : "Plain random") + '</text>';
      }
      svg.innerHTML = h;
    }
    root.querySelector("button").onclick = draw; draw();
  };
  W["stats-randomise"] = function (root) {
    root.innerHTML = '<button type="button">Allocate again</button><svg viewBox="0 0 420 200" width="100%" fill="#8b93a1" font-size="12"></svg><p></p>';
    var svg = root.querySelector("svg"), out = root.querySelector("p");
    function draw() {
      var s = 0, b = 0, block = [], ps = "10,100", pb = "10,100", i, j, t;
      for (i = 1; i <= 100; i++) {
        if (!block.length) { block = [1, 1, -1, -1]; for (j = 3; j > 0; j--) { t = Math.floor(Math.random() * (j + 1)); var x = block[j]; block[j] = block[t]; block[t] = x; } }
        s += Math.random() < 0.5 ? 1 : -1; b += block.pop();
        ps += " " + (10 + 4 * i) + "," + (100 - 3 * s); pb += " " + (10 + 4 * i) + "," + (100 - 3 * b);
      }
      svg.innerHTML = '<line x1="10" x2="410" y1="100" y2="100" stroke="#8b93a1"/><polyline fill="none" stroke="#ef6c00" stroke-width="2" points="' + ps + '"/><polyline fill="none" stroke="#26a69a" stroke-width="2" points="' + pb + '"/>';
      out.textContent = "Final difference: simple " + s + " (orange), blocks of 4 " + b + " (green).";
    }
    root.querySelector("button").onclick = draw; draw();
  };
  window.MLLive.init();
})();
