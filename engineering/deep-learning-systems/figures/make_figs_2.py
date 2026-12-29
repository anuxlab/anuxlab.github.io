"""Original figures for the Deep Learning Systems Wiki (part 2: modules 09-24)."""
import numpy as np, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "images") + os.sep
plt.rcParams.update({"figure.dpi": 130, "font.size": 10, "axes.grid": True, "grid.alpha": .25,
                     "axes.spines.top": False, "axes.spines.right": False, "figure.facecolor": "white"})
C = ["#2563eb", "#dc2626", "#16a34a", "#9333ea", "#ea580c", "#0891b2"]
rng = np.random.default_rng(1)
def save(n): plt.tight_layout(); plt.savefig(OUT + n, bbox_inches="tight"); plt.close()

# ---- M09: signal variance through a deep ReLU network for different initialisations ----------
def propagate(std_fn, L=40, d=512, B=256):
    h = rng.normal(size=(B, d)); out = []
    for _ in range(L):
        W = rng.normal(size=(d, d)) * std_fn(d); h = np.maximum(0, h @ W); out.append(np.mean(h ** 2))
    return out
fig, ax = plt.subplots(figsize=(6.4, 3.8))
for lab, fn, c in [("std = 0.01 (too small)", lambda d: .01, C[1]), ("Xavier  $\\sqrt{1/d}$", lambda d: np.sqrt(1 / d), C[4]),
                   ("He  $\\sqrt{2/d}$ (matched to ReLU)", lambda d: np.sqrt(2 / d), C[2]), ("std = 0.1 (too large)", lambda d: .1, C[3])]:
    ax.semilogy(range(1, 41), propagate(fn), label=lab, c=c)
ax.set_xlabel("layer"); ax.set_ylabel("mean squared activation (log scale)"); ax.set_title("ReLU network, width 512: forward signal vs. depth"); ax.legend(fontsize=8)
save("m09_init_signal.png")

# ---- M10: bias-variance (Legendre polynomial fits) and double descent (min-norm least squares) ------
from numpy.polynomial import legendre as Lg
xs = np.linspace(0, 1, 200); ftrue = lambda x: np.sin(2 * np.pi * x); m = lambda x: 2 * x - 1
deg = np.arange(1, 10); bias2 = []; var = []
for d in deg:
    preds = []
    for _ in range(400):
        xt = rng.uniform(0, 1, 50); yt = ftrue(xt) + .3 * rng.normal(size=50)
        preds.append(Lg.legval(m(xs), Lg.legfit(m(xt), yt, d)))
    preds = np.array(preds); bias2.append(np.mean((preds.mean(0) - ftrue(xs)) ** 2)); var.append(np.mean(preds.var(0)))
bias2, var = np.array(bias2), np.array(var)
# Double descent: y = x.beta + noise, x ~ N(0, I_D). Fit minimum-norm least squares on the first p of D features.
n_tr, D, sig = 40, 150, 0.5; beta = 1 / np.arange(1, D + 1); beta /= np.linalg.norm(beta); ps = np.arange(1, D + 1); te = []
for p in ps:
    errs = []
    for _ in range(60):
        X = rng.normal(size=(n_tr, D)); y = X @ beta + sig * rng.normal(size=n_tr)
        bh = np.zeros(D); bh[:p] = np.linalg.pinv(X[:, :p]) @ y
        errs.append(np.sum((beta - bh) ** 2) + sig ** 2)       # exact test MSE for isotropic Gaussian x
    te.append(np.median(errs))
fig, ax = plt.subplots(1, 2, figsize=(9.6, 3.6))
ax[0].plot(deg, bias2, C[0], label="bias$^2$"); ax[0].plot(deg, var, C[1], label="variance"); ax[0].plot(deg, bias2 + var, "k", label="bias$^2$ + variance")
ax[0].set_yscale("log"); ax[0].set_xlabel("polynomial degree (Legendre basis)"); ax[0].legend(); ax[0].set_title("Bias-variance (50 noisy samples, 400 resamples)")
ax[1].plot(ps, te, C[2]); ax[1].axvline(n_tr, c="k", ls="--"); ax[1].text(n_tr + 3, max(te) * .5, "interpolation\nthreshold $p=n$", fontsize=8)
ax[1].set_yscale("log"); ax[1].set_xlabel("number of features used $p$ (of $D=150$)"); ax[1].set_ylabel("test MSE (median of 60 trials)")
ax[1].set_title("Double descent: min-norm least squares, $n=40$")
save("m10_bias_variance_double_descent.png")
print("DD: min before n", min(te[:30]), "peak", max(te), "at", ps[int(np.argmax(te))], "end", te[-1])

# ---- M11: convolution as edge detection ------------------------------------------------------------
img = np.zeros((40, 40)); img[8:30, 10:28] = 1; yy, xx = np.mgrid[:40, :40]; img[((yy - 19) ** 2 + (xx - 19) ** 2) < 40] = .4
def conv2(a, k):
    kh, kw = k.shape; out = np.zeros((a.shape[0] - kh + 1, a.shape[1] - kw + 1))
    for i in range(out.shape[0]):
        for j in range(out.shape[1]): out[i, j] = np.sum(a[i:i + kh, j:j + kw] * k)
    return out
Kx = np.array([[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]]); Ky = Kx.T
fig, ax = plt.subplots(1, 3, figsize=(9.6, 3.3))
for a, im, t in zip(ax, [img, conv2(img, Kx), conv2(img, Ky)], ["Input $40\\times40$", "Vertical-edge filter (Sobel $K_x$)", "Horizontal-edge filter ($K_y$)"]):
    a.imshow(im, cmap="gray" if t.startswith("Input") else "RdBu_r"); a.set_title(t, fontsize=9); a.axis("off")
save("m11_conv_filters.png")

# ---- M12: vanishing / exploding gradients through time ----------------------------------------------
fig, ax = plt.subplots(figsize=(6.2, 3.6)); T = np.arange(0, 51)
for rho, c in [(.9, C[0]), (1.0, C[2]), (1.1, C[1])]:
    Q, _ = np.linalg.qr(rng.normal(size=(30, 30))); W = rho * Q
    ax.semilogy(T, [np.linalg.norm(np.linalg.matrix_power(W, t), 2) for t in T], c=c, label=f"spectral radius $\\rho={rho}$")
ax.set_xlabel("time steps $t$ between loss and parameter"); ax.set_ylabel("$\\|W^t\\|_2$"); ax.set_title("Gradient scale through a linear RNN"); ax.legend()
save("m12_gradient_vanish.png")

# ---- M14: attention weights with and without a causal mask ---------------------------------------------
T = 8; Q = rng.normal(size=(T, 16)); K = rng.normal(size=(T, 16)); S = Q @ K.T / np.sqrt(16)
sm = lambda s: np.exp(s - s.max(1, keepdims=True)) / np.exp(s - s.max(1, keepdims=True)).sum(1, keepdims=True)
Sc = np.where(np.tril(np.ones((T, T))) == 1, S, -np.inf)
fig, ax = plt.subplots(1, 2, figsize=(8.2, 3.6))
for a, M, t in [(ax[0], sm(S), "Bidirectional (encoder) attention"), (ax[1], sm(Sc), "Causal (decoder) attention")]:
    im = a.imshow(M, cmap="viridis", vmin=0); a.set_title(t, fontsize=10); a.set_xlabel("key position $j$"); a.set_ylabel("query position $i$"); a.grid(False)
fig.subplots_adjust(left=.08, right=.86, wspace=.3, bottom=.17)
cax = fig.add_axes([.89, .2, .02, .65]); fig.colorbar(im, cax=cax, label="attention weight")
plt.savefig(OUT + "m14_attention_mask.png", bbox_inches="tight"); plt.close()

# ---- M15: sinusoidal positional encoding ---------------------------------------------------------------
P, D = 64, 64; pos = np.arange(P)[:, None]; i = np.arange(D // 2)[None]; ang = pos / (10000 ** (2 * i / D))
PE = np.zeros((P, D)); PE[:, 0::2] = np.sin(ang); PE[:, 1::2] = np.cos(ang)
fig, ax = plt.subplots(1, 2, figsize=(9.6, 3.6))
im = ax[0].imshow(PE, cmap="RdBu_r", aspect="auto"); ax[0].set_xlabel("dimension"); ax[0].set_ylabel("position"); ax[0].set_title("Sinusoidal encoding $PE_{pos,\\cdot}$"); ax[0].grid(False)
dots = PE @ PE[32]; ax[1].plot(np.arange(P) - 32, dots / D, C[0]); ax[1].set_xlabel("offset from position 32"); ax[1].set_ylabel("$PE_{32}\\cdot PE_{j}/d$")
ax[1].set_title("Similarity depends only on offset $j-32$")
save("m15_positional_encoding.png")

# ---- M19: GAN value function: optimal discriminator between two 1-D Gaussians --------------------------------
x = np.linspace(-5, 7, 500); g = lambda x, m, s: np.exp(-(x - m) ** 2 / (2 * s * s)) / (s * np.sqrt(2 * np.pi))
pd_, pg_ = g(x, 0, 1), g(x, 2.5, 1.4)
fig, ax = plt.subplots(figsize=(6.4, 3.6)); ax.plot(x, pd_, C[0], label="$p_{data}$"); ax.plot(x, pg_, C[1], label="$p_g$")
ax.plot(x, pd_ / (pd_ + pg_), "k--", label="$D^*(x)=p_{data}/(p_{data}+p_g)$"); ax.legend(fontsize=8); ax.set_title("Optimal discriminator for fixed generator")
save("m19_optimal_discriminator.png")

# ---- M20: forward diffusion: schedules and noised 2-D data -------------------------------------------------------
Tn = 1000; t = np.arange(1, Tn + 1); beta = np.linspace(1e-4, 0.02, Tn); ab_lin = np.cumprod(1 - beta)
s = 0.008; f = np.cos(((np.arange(Tn + 1) / Tn) + s) / (1 + s) * np.pi / 2) ** 2; ab_cos = f[1:] / f[0]
th = rng.uniform(0, np.pi, 600); half = np.c_[np.cos(th), np.sin(th)] * 1.0; th2 = rng.uniform(0, np.pi, 600)
moons = np.vstack([half, np.c_[1 - np.cos(th2), .5 - np.sin(th2)]]); moons = (moons - moons.mean(0)) / moons.std(0)
fig, ax = plt.subplots(1, 5, figsize=(13, 2.9)); ax = list(ax)
a0 = ax[0]; ax = ax[1:]
a0.plot(t, ab_lin, C[0], label="linear $\\beta$"); a0.plot(t, ab_cos, C[1], label="cosine"); a0.set_title("$\\bar\\alpha_t$"); a0.set_xlabel("t"); a0.legend(fontsize=7)
for a, tt in zip(ax, [0, 100, 300, 999]):
    abar = 1.0 if tt == 0 else ab_lin[tt - 1]; xt = np.sqrt(abar) * moons + np.sqrt(1 - abar) * rng.normal(size=moons.shape)
    a.scatter(*xt.T, s=3, c=C[0]); a.set_xlim(-4, 4); a.set_ylim(-4, 4); a.set_title(f"$t={tt}$,  $\\bar\\alpha_t={abar:.3f}$", fontsize=9); a.set_aspect("equal")
save("m20_forward_diffusion.png")

# ---- M21: GCN smoothing: node features before/after repeated normalised propagation ----------------------------------------------
Nn = 30; Aadj = np.zeros((Nn, Nn))
for i_ in range(Nn): Aadj[i_, (i_ + 1) % Nn] = Aadj[(i_ + 1) % Nn, i_] = 1
Aadj[0, 15] = Aadj[15, 0] = 1; At = Aadj + np.eye(Nn); Dm = np.diag(1 / np.sqrt(At.sum(1))); Ah = Dm @ At @ Dm
x0 = rng.normal(size=Nn); xs_ = [x0]
for _ in range(20): xs_.append(Ah @ xs_[-1])
fig, ax = plt.subplots(1, 2, figsize=(9, 3.4))
for k, c in zip([0, 1, 3, 10, 20], C): ax[0].plot(xs_[k], c=c, label=f"{k} layers")
ax[0].set_xlabel("node index"); ax[0].legend(fontsize=7, ncol=2); ax[0].set_title("Node feature over a ring graph")
ax[1].semilogy([np.std(v) for v in xs_], "o-", ms=3); ax[1].set_xlabel("propagation steps $K$"); ax[1].set_title("Spread of node features (over-smoothing)")
save("m21_oversmoothing.png")

# ---- M24: ROC, PR and reliability diagrams --------------------------------------------------------------------------------------------------
n = 4000; y = (rng.uniform(size=n) < .1).astype(int); sc = rng.normal(size=n) + 1.6 * y; pr = 1 / (1 + np.exp(-(1.4 * sc - 1.8)))
o = np.argsort(-sc); yy_ = y[o]; tp = np.cumsum(yy_); fp = np.cumsum(1 - yy_); tpr = tp / y.sum(); fpr = fp / (n - y.sum()); prec = tp / (tp + fp)
auc = np.trapezoid(tpr, fpr); ap = np.sum(np.diff(np.r_[0, tpr]) * prec)
bins = np.linspace(0, 1, 11); idx = np.clip(np.digitize(pr, bins) - 1, 0, 9)
conf = [pr[idx == k].mean() for k in range(10) if (idx == k).sum() > 20]; acc = [y[idx == k].mean() for k in range(10) if (idx == k).sum() > 20]
fig, ax = plt.subplots(1, 3, figsize=(11, 3.4))
ax[0].plot(fpr, tpr, C[0]); ax[0].plot([0, 1], [0, 1], "k--"); ax[0].set_xlabel("FPR"); ax[0].set_ylabel("TPR"); ax[0].set_title(f"ROC (AUC={auc:.2f})")
ax[1].plot(tpr, prec, C[1]); ax[1].axhline(y.mean(), c="k", ls="--"); ax[1].set_xlabel("recall"); ax[1].set_ylabel("precision"); ax[1].set_title(f"PR (AP={ap:.2f}; dashed = prevalence {y.mean():.2f})")
ax[2].plot(conf, acc, "o-", c=C[2]); ax[2].plot([0, 1], [0, 1], "k--"); ax[2].set_xlabel("mean predicted probability"); ax[2].set_ylabel("observed frequency"); ax[2].set_title("Reliability diagram (miscalibrated)")
save("m24_roc_pr_calibration.png")
print("part2 done")
