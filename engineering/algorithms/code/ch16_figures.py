import numpy as np, matplotlib; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from pathlib import Path
out = Path(__file__).resolve().parent.parent / "images"
k = np.arange(1, 31); n = 1000
fig, ax = plt.subplots(figsize=(6.6, 3.8))
ax.semilogy(k, 2.0**k * n, "o-", ms=3, label="FPT:  2ᵏ · n   (e.g. vertex cover branching)")
ax.semilogy(k, 1.2**k * n, "s-", ms=3, label="FPT:  1.2ᵏ · n  (better algorithms)")
ax.semilogy(k, float(n)**k, "^-", ms=3, label="XP:  nᵏ   (e.g. brute-force clique)")
ax.set(xlabel="parameter k", ylabel="running time (steps), n = 1000", ylim=(1e2, 1e20), title="Why the parameter belongs in the exponent's base, not in the exponent of n")
ax.title.set_fontsize(9); ax.legend(fontsize=8); ax.grid(alpha=.3); fig.tight_layout(); fig.savefig(out / "ch16_fpt_xp.png", dpi=140); print("fig ok")
