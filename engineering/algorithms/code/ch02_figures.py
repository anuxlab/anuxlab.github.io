import numpy as np, matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from pathlib import Path
out = Path(__file__).resolve().parent.parent / "images"
fig, (a1, a2) = plt.subplots(1, 2, figsize=(9, 3.4))
n = np.logspace(0, 4, 100)
a1.loglog(n, n**2, label="schoolbook  n²"); a1.loglog(n, n**np.log2(3), label="Karatsuba  n^1.585"); a1.loglog(n, n*np.log2(n+1), label="n log n (FFT-class)")
a1.set(xlabel="digits n", ylabel="digit operations", title="Multiplying n-digit numbers"); a1.legend(fontsize=8); a1.grid(alpha=.3)
rng = np.random.default_rng(0); xs, ys = [], []
for _ in range(400):
    a, b = int(rng.integers(10, 10**6)), int(rng.integers(10, 10**6)); s = 0
    while b: a, b = b, a % b; s += 1
    xs.append(max(a, 1)); ys.append(s)
bound = lambda m: np.log(np.sqrt(5)*m)/np.log((1+5**.5)/2)
a2.scatter([int(rng.integers(10, 10**6)) for _ in ys], ys, s=6, alpha=.5, label="random pairs")
m = np.logspace(1, 6, 50); a2.semilogx(m, bound(m), "r", label="Lamé bound ≈ log_φ(√5·m)")
a2.set(xlabel="smaller input m", ylabel="division steps", title="Euclid's algorithm"); a2.legend(fontsize=8); a2.grid(alpha=.3)
fig.tight_layout(); fig.savefig(out / "ch02_cost.png", dpi=140); print("fig ok")
