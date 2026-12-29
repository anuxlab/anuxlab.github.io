/* Small shared helpers for the in-browser quant simulators (no external libraries). */
window.AXQ = (function () {
  var A = {};
  A.$ = function (id) { return document.getElementById(id); };
  var spare = null;
  A.randn = function () { if (spare !== null) { var s = spare; spare = null; return s; } var u = 0, v = 0; while (u === 0) u = Math.random(); v = Math.random(); var m = Math.sqrt(-2 * Math.log(u)); spare = m * Math.sin(2 * Math.PI * v); return m * Math.cos(2 * Math.PI * v); };
  A.erf = function (x) { var s = x < 0 ? -1 : 1; x = Math.abs(x); var t = 1 / (1 + 0.3275911 * x); var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return s * y; };
  A.cdf = function (x) { return 0.5 * (1 + A.erf(x / Math.SQRT2)); };
  A.pdf = function (x) { return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI); };
  A.invcdf = function (p) { var lo = -10, hi = 10; for (var i = 0; i < 80; i++) { var m = (lo + hi) / 2; if (A.cdf(m) < p) lo = m; else hi = m; } return (lo + hi) / 2; };
  A.bs = function (S, K, r, s, T, cp) { cp = cp || 1; if (T <= 0 || s <= 0) return Math.max(cp * (S - K), 0); var d1 = (Math.log(S / K) + (r + 0.5 * s * s) * T) / (s * Math.sqrt(T)), d2 = d1 - s * Math.sqrt(T); return cp * (S * A.cdf(cp * d1) - K * Math.exp(-r * T) * A.cdf(cp * d2)); };
  A.greeks = function (S, K, r, s, T, cp) { cp = cp || 1; var sq = Math.sqrt(T), d1 = (Math.log(S / K) + (r + 0.5 * s * s) * T) / (s * sq), d2 = d1 - s * sq; return { delta: cp === 1 ? A.cdf(d1) : A.cdf(d1) - 1, gamma: A.pdf(d1) / (S * s * sq), vega: S * A.pdf(d1) * sq / 100, theta: (-S * A.pdf(d1) * s / (2 * sq) - cp * r * K * Math.exp(-r * T) * A.cdf(cp * d2)) / 365, rho: cp * K * T * Math.exp(-r * T) * A.cdf(cp * d2) / 100 }; };
  /* Draw polylines into an <svg viewBox="0 0 W H">. series: [{y:[...], x:[...]|undefined, color, dash, width}] */
  A.plot = function (svg, series, o) {
    o = o || {}; var W = o.W || 420, H = o.H || 170, L = 38, R = 8, T = 10, B = 22, xs = [], ys = [], i, j;
    series.forEach(function (s) { s.y.forEach(function (v, k) { ys.push(v); xs.push(s.x ? s.x[k] : k); }); });
    var x0 = o.xmin !== undefined ? o.xmin : Math.min.apply(null, xs), x1 = o.xmax !== undefined ? o.xmax : Math.max.apply(null, xs), y0 = o.ymin !== undefined ? o.ymin : Math.min.apply(null, ys), y1 = o.ymax !== undefined ? o.ymax : Math.max.apply(null, ys);
    if (x1 === x0) x1 = x0 + 1; if (y1 === y0) y1 = y0 + 1;
    var px = function (v) { return L + (v - x0) / (x1 - x0) * (W - L - R); }, py = function (v) { return H - B - (v - y0) / (y1 - y0) * (H - T - B); };
    var h = '<line x1="' + L + '" y1="' + (H - B) + '" x2="' + (W - R) + '" y2="' + (H - B) + '" stroke="currentColor" opacity=".4"/><line x1="' + L + '" y1="' + T + '" x2="' + L + '" y2="' + (H - B) + '" stroke="currentColor" opacity=".4"/>';
    for (i = 0; i <= 4; i++) { var yv = y0 + (y1 - y0) * i / 4; h += '<text x="' + (L - 3) + '" y="' + (py(yv) + 3) + '" font-size="8" text-anchor="end" fill="currentColor" opacity=".7">' + (o.yfmt ? o.yfmt(yv) : yv.toPrecision(3)) + '</text>'; var xv = x0 + (x1 - x0) * i / 4; h += '<text x="' + px(xv) + '" y="' + (H - 8) + '" font-size="8" text-anchor="middle" fill="currentColor" opacity=".7">' + (o.xfmt ? o.xfmt(xv) : xv.toPrecision(3)) + '</text>'; }
    series.forEach(function (s) { if (s.points) { s.y.forEach(function (v, k) { h += '<circle cx="' + px(s.x ? s.x[k] : k) + '" cy="' + py(v) + '" r="' + (s.r || 3) + '" fill="' + (s.color || "#3b82f6") + '"/>'; }); return; } var d = s.y.map(function (v, k) { return px(s.x ? s.x[k] : k).toFixed(1) + ',' + py(v).toFixed(1); }).join(' '); h += '<polyline fill="none" stroke="' + (s.color || "#3b82f6") + '" stroke-width="' + (s.width || 1.6) + '"' + (s.dash ? ' stroke-dasharray="' + s.dash + '"' : '') + (s.opacity ? ' opacity="' + s.opacity + '"' : '') + ' points="' + d + '"/>'; });
    (o.labels || []).forEach(function (l, k) { h += '<text x="' + (L + 6 + (l.dx || 0)) + '" y="' + (T + 10 + k * 11) + '" font-size="9" fill="' + l.color + '">' + l.text + '</text>'; });
    svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.innerHTML = h;
  };
  A.stats = function (a) { var n = a.length, m = a.reduce(function (s, v) { return s + v; }, 0) / n, v = a.reduce(function (s, x) { return s + (x - m) * (x - m); }, 0) / (n - 1); return { mean: m, sd: Math.sqrt(v) }; };
  return A;
})();
