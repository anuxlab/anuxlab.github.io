import numpy as np, matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from pathlib import Path
out = Path(__file__).resolve().parent.parent / "images"

n = np.logspace(0, 3, 300)
fig, ax = plt.subplots(figsize=(6.4, 4))
for lab, y in [("log n", np.log2(n)), ("n", n), ("n log n", n*np.log2(n)), ("n²", n**2), ("2ⁿ", 2.0**np.minimum(n, 60)), ]:
    ax.loglog(n, np.maximum(y, 1e-3), label=lab)
ax.set(xlabel="input size n", ylabel="operations", title="Growth rates (log-log; 2ⁿ truncated at n=60)", ylim=(1, 1e12)); ax.legend(); ax.grid(alpha=.3)
fig.tight_layout(); fig.savefig(out / "ch01_growth.png", dpi=140); plt.close(fig)

# recursion-tree level costs for T(n)=aT(n/b)+n^k, n=2^10: the three master-theorem regimes
fig, axs = plt.subplots(1, 3, figsize=(9, 2.9), sharey=False)
for ax, (a, b, k, t) in zip(axs, [(4, 2, 1, "4T(n/2)+n: leaves dominate"), (2, 2, 1, "2T(n/2)+n: balanced"), (2, 2, 2, "2T(n/2)+n²: root dominates")]):
    L = np.arange(11); cost = (a ** L) * ((2.0**10 / b ** L) ** k)
    ax.bar(L, cost, color="#0d9488"); ax.set_yscale("log"); ax.set_title(t, fontsize=8.5); ax.set_xlabel("tree level i")
axs[0].set_ylabel("cost of level i")
fig.tight_layout(); fig.savefig(out / "ch01_levels.png", dpi=140); plt.close(fig)
print("figures ok")
