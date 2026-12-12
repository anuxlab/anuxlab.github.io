"""Original figures for the Deep Learning Systems Wiki (part 1).
All figures are computed from scratch with NumPy/Matplotlib and released with the wiki.
"""
import numpy as np, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from math import erf

import os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "images") + os.sep
plt.rcParams.update({"figure.dpi": 130, "font.size": 10, "axes.grid": True, "grid.alpha": .25,
                     "axes.spines.top": False, "axes.spines.right": False, "figure.facecolor": "white"})
C = ["#2563eb", "#dc2626", "#16a34a", "#9333ea", "#ea580c", "#0891b2"]
rng = np.random.default_rng(0)

def save(name):
    plt.tight_layout(); plt.savefig(OUT + name, bbox_inches="tight"); plt.close()

# ---- M01: unit circle -> ellipse (SVD geometry) -------------------------------------
A = np.array([[2.0, 1.0], [0.5, 1.2]])
U, S, Vt = np.linalg.svd(A)
th = np.linspace(0, 2 * np.pi, 200); circ = np.vstack([np.cos(th), np.sin(th)]); ell = A @ circ
fig, ax = plt.subplots(1, 2, figsize=(8.4, 3.8))
ax[0].plot(*circ, C[0]); ax[0].set_title("Input: unit circle with right singular vectors $v_1,v_2$")
for i in range(2):
    ax[0].annotate("", xy=Vt[i], xytext=(0, 0), arrowprops=dict(arrowstyle="->", color=C[i + 1], lw=2))
    ax[0].text(*(Vt[i] * 1.15), f"$v_{i+1}$", color=C[i + 1])
ax[1].plot(*ell, C[0]); ax[1].set_title("Output: ellipse $A\\mathbf{x}$, semi-axes $\\sigma_i u_i$")
for i in range(2):
    v = U[:, i] * S[i]
    ax[1].annotate("", xy=v, xytext=(0, 0), arrowprops=dict(arrowstyle="->", color=C[i + 1], lw=2))
    ax[1].text(*(v * 1.1), f"$\\sigma_{i+1}u_{i+1}$", color=C[i + 1])
for a in ax: a.set_aspect("equal"); a.axhline(0, c="k", lw=.5); a.axvline(0, c="k", lw=.5)
save("m01_svd_geometry.png")

# ---- M01: low-rank approximation (Eckart-Young) --------------------------------------
n = 60; r = 5
M = rng.normal(size=(n, r)) @ rng.normal(size=(r, n)) + 0.3 * rng.normal(size=(n, n))
s = np.linalg.svd(M, compute_uv=False)
U2, S2, V2 = np.linalg.svd(M)
err = [np.linalg.norm(M - (U2[:, :k] * S2[:k]) @ V2[:k], "fro") / np.linalg.norm(M, "fro") for k in range(1, 31)]
fig, ax = plt.subplots(1, 2, figsize=(8.4, 3.4))
ax[0].stem(range(1, 31), s[:30], basefmt=" "); ax[0].set_title("Singular values: rank-5 signal + noise")
ax[0].set_xlabel("index $i$"); ax[0].set_ylabel("$\\sigma_i$")
ax[1].plot(range(1, 31), err, "o-", ms=3); ax[1].set_title("Relative error of best rank-$k$ approximation")
ax[1].set_xlabel("rank $k$"); ax[1].set_ylabel("$\\|M-M_k\\|_F/\\|M\\|_F$")
save("m01_lowrank.png")

# ---- M03: KL divergence is asymmetric -------------------------------------------------
x = np.linspace(-6, 8, 800)
pdf = lambda x, m, s: np.exp(-(x - m) ** 2 / (2 * s * s)) / (s * np.sqrt(2 * np.pi))
p = pdf(x, 0, 1) + 1e-300; q = pdf(x, 1.5, 2) + 1e-300
fig, ax = plt.subplots(1, 2, figsize=(8.6, 3.4))
ax[0].plot(x, p, C[0], label="$p=\\mathcal{N}(0,1)$"); ax[0].plot(x, q, C[1], label="$q=\\mathcal{N}(1.5,2^2)$")
ax[0].legend(); ax[0].set_title("Two distributions")
kl_pq = np.trapezoid(p * np.log(p / q), x); kl_qp = np.trapezoid(q * np.log(q / p), x)
ax[1].fill_between(x, p * np.log(p / q), color=C[0], alpha=.4, label=f"$D_{{KL}}(p\\|q)={kl_pq:.3f}$")
ax[1].fill_between(x, q * np.log(q / p), color=C[1], alpha=.4, label=f"$D_{{KL}}(q\\|p)={kl_qp:.3f}$")
ax[1].legend(); ax[1].set_title("Integrands: KL is not symmetric")
save("m03_kl_asymmetry.png")

# ---- M04: perceptron AND vs XOR --------------------------------------------------------
fig, ax = plt.subplots(1, 2, figsize=(8, 3.6))
pts = np.array([[0, 0], [0, 1], [1, 0], [1, 1]])
for a, y, ttl in [(ax[0], [0, 0, 0, 1], "AND: linearly separable"), (ax[1], [0, 1, 1, 0], "XOR: not linearly separable")]:
    for pt, lab in zip(pts, y):
        a.scatter(*pt, s=180, c=C[0] if lab == 0 else C[1], edgecolor="k", zorder=3)
    a.set_xlim(-.3, 1.3); a.set_ylim(-.3, 1.3); a.set_title(ttl); a.set_xlabel("$x_1$"); a.set_ylabel("$x_2$")
xx = np.linspace(-.3, 1.3, 10); ax[0].plot(xx, 1.5 - xx, "k--", label="$x_1+x_2-1.5=0$"); ax[0].legend(loc="lower left")
ax[1].text(.5, .5, "no single\nline works", ha="center", va="center", color="gray")
save("m04_perceptron_xor.png")

# ---- M05: activation functions and derivatives -----------------------------------------
z = np.linspace(-5, 5, 400)
sig = 1 / (1 + np.exp(-z)); gelu = 0.5 * z * (1 + np.vectorize(erf)(z / np.sqrt(2)))
acts = {"sigmoid": (sig, sig * (1 - sig)), "tanh": (np.tanh(z), 1 - np.tanh(z) ** 2),
        "ReLU": (np.maximum(0, z), (z > 0) * 1.0), "Leaky ReLU (0.1)": (np.where(z > 0, z, .1 * z), np.where(z > 0, 1, .1)),
        "GELU": (gelu, np.gradient(gelu, z)), "SiLU / Swish": (z * sig, sig + z * sig * (1 - sig))}
fig, axs = plt.subplots(2, 3, figsize=(10, 5.4))
for a, (k, (f, d)) in zip(axs.ravel(), acts.items()):
    a.plot(z, f, C[0], label="$f(z)$"); a.plot(z, d, C[1], ls="--", label="$f'(z)$"); a.set_title(k); a.set_ylim(-1.6, 3)
axs[0, 0].legend()
save("m05_activations.png")

# ---- M06: loss functions ---------------------------------------------------------------------
r = np.linspace(-3, 3, 400); d = 1.0
huber = np.where(np.abs(r) <= d, .5 * r ** 2, d * (np.abs(r) - .5 * d))
mg = np.linspace(-2.5, 2.5, 400)
fig, ax = plt.subplots(1, 2, figsize=(9, 3.6))
ax[0].plot(r, .5 * r ** 2, C[0], label="MSE ($\\frac{1}{2} r^2$)"); ax[0].plot(r, np.abs(r), C[1], label="MAE ($|r|$)")
ax[0].plot(r, huber, C[2], label="Huber ($\\delta=1$)"); ax[0].set_ylim(0, 4); ax[0].legend(); ax[0].set_xlabel("residual $r=\\hat y-y$"); ax[0].set_title("Regression losses")
ax[1].plot(mg, (mg <= 0) * 1.0, "k", label="0-1 loss"); ax[1].plot(mg, np.maximum(0, 1 - mg), C[1], label="hinge")
ax[1].plot(mg, np.log(1 + np.exp(-mg)) / np.log(2), C[0], label="logistic (base 2)"); ax[1].plot(mg, np.exp(-mg), C[2], label="exponential")
ax[1].set_ylim(0, 3.5); ax[1].legend(); ax[1].set_xlabel("margin $m=y\\,f(x)$"); ax[1].set_title("Classification surrogates")
save("m06_losses.png")

# ---- M07: a 2-2-1 tanh network learns XOR (trained from scratch with backprop) ---------------
X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]], float); Y = np.array([[0], [1], [1], [0]], float)
for seed in range(20):
    rg = np.random.default_rng(seed)
    W1 = rg.normal(0, 1, (2, 3)); b1 = np.zeros(3); W2 = rg.normal(0, 1, (3, 1)); b2 = np.zeros(1)
    losses = []
    for it in range(4000):
        H = np.tanh(X @ W1 + b1); P = 1 / (1 + np.exp(-(H @ W2 + b2)))
        losses.append(-np.mean(Y * np.log(P + 1e-12) + (1 - Y) * np.log(1 - P + 1e-12)))
        dZ2 = (P - Y) / 4; dW2 = H.T @ dZ2; db2 = dZ2.sum(0)
        dH = dZ2 @ W2.T; dZ1 = dH * (1 - H ** 2); dW1 = X.T @ dZ1; db1 = dZ1.sum(0)
        for p_, g_ in ((W1, dW1), (b1, db1), (W2, dW2), (b2, db2)): p_ -= 0.5 * g_
    if losses[-1] < 0.05: break
g = np.linspace(-.5, 1.5, 200); G = np.array(np.meshgrid(g, g)).reshape(2, -1).T
Pg = 1 / (1 + np.exp(-(np.tanh(G @ W1 + b1) @ W2 + b2))); Pg = Pg.reshape(200, 200)
fig, ax = plt.subplots(1, 2, figsize=(8.6, 3.6))
ax[0].plot(losses, C[0]); ax[0].set_xlabel("iteration"); ax[0].set_ylabel("cross-entropy"); ax[0].set_title("Training loss (3 hidden tanh units)")
ax[1].contourf(g, g, Pg, levels=20, cmap="RdBu_r", alpha=.8)
for pt, lab in zip(X, Y[:, 0]): ax[1].scatter(*pt, s=140, c="white", edgecolor="k")
ax[1].set_title("Learned XOR decision regions $P(y{=}1)$"); ax[1].set_xlabel("$x_1$"); ax[1].set_ylabel("$x_2$")
save("m07_xor_mlp.png")
print("xor final loss", losses[-1])

# ---- M08: conditioning, momentum, saddle, LR schedules ----------------------------------------
Hs = np.diag([1.0, 25.0]); f = lambda w: .5 * w @ Hs @ w
def run(lr, beta, steps=60):
    w = np.array([-4.0, 1.2]); v = np.zeros(2); path = [w.copy()]
    for _ in range(steps):
        v = beta * v - lr * (Hs @ w); w = w + v; path.append(w.copy())
    return np.array(path)
gd = run(2/26, 0.0, 40); mom = run(4/36, (2/3)**2, 40)  # optimal GD and heavy-ball steps for kappa=25
gx, gy = np.meshgrid(np.linspace(-5, 5, 200), np.linspace(-2.6, 2.6, 200))
fig, ax = plt.subplots(1, 2, figsize=(9.4, 3.6), sharey=True)
for a, pth, ttl in [(ax[0], gd, "Gradient descent ($\\eta=2/(m{+}L)\\approx0.077$), rate 0.923"), (ax[1], mom, "Heavy-ball ($\\eta=1/9,\\ \\beta=4/9$), rate 0.667")]:
    a.contour(gx, gy, .5 * (gx ** 2 + 25 * gy ** 2), levels=12, cmap="Greys"); a.plot(pth[:, 0], pth[:, 1], "o-", ms=3, c=C[1]); a.set_title(ttl)
    a.set_xlabel("$w_1$ (curvature 1)")
ax[0].set_ylabel("$w_2$ (curvature 25)")
save("m08_conditioning.png")

fig = plt.figure(figsize=(8.8, 3.8)); a1 = fig.add_subplot(121, projection="3d")
sx, sy = np.meshgrid(np.linspace(-2, 2, 60), np.linspace(-2, 2, 60)); a1.plot_surface(sx, sy, sx ** 2 - sy ** 2, cmap="coolwarm", alpha=.9)
a1.set_title("Saddle: $f=x^2-y^2$"); a1.set_xlabel("x"); a1.set_ylabel("y")
a2 = fig.add_subplot(122); ts = np.arange(1000)
a2.plot(ts, np.full(1000, 1.0), label="constant"); a2.plot(ts, np.where(ts < 500, 1, np.where(ts < 800, .1, .01)), label="step")
a2.plot(ts, .5 * (1 + np.cos(np.pi * ts / 1000)), label="cosine")
w = np.minimum(1, ts / 100); a2.plot(ts, w * .5 * (1 + np.cos(np.pi * np.clip((ts - 100) / 900, 0, 1))), label="warm-up + cosine")
a2.set_title("Learning-rate schedules"); a2.set_xlabel("step"); a2.set_ylabel("$\\eta_t/\\eta_{max}$"); a2.legend(fontsize=8)
save("m08_saddle_schedules.png")
print("part1 done")
