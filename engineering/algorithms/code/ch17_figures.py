import numpy as np, matplotlib, random, sys; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from pathlib import Path
src = open(Path(__file__).parent / "ch17_online.py").read().split("B = 10\n")[0]; ns = {}; exec(src, ns)
out = Path(__file__).resolve().parent.parent / "images"; B = 10
t = np.arange(1, 61); opt = np.minimum(t, B)
fig, (a1, a2) = plt.subplots(1, 2, figsize=(9.5, 3.5))
a1.plot(t, [ns["ski_cost"](B, d) / min(d, B) for d in t], label="break-even (rent B−1 days, then buy)")
a1.plot(t, B / opt, label="always buy on day 1"); a1.plot(t, t / B, label="always rent")
a1.axhline(2 - 1 / B, color="k", ls=":", lw=.8); a1.set(xlabel="trip length (days)", ylabel="cost / OPT", ylim=(0, 8), title=f"Ski rental, B = {B}"); a1.legend(fontsize=7.5); a1.grid(alpha=.3)
rng = random.Random(3); pages = 40; w = 1 / np.arange(1, pages + 1); w /= w.sum()
seq = list(rng.choices(range(pages), weights=w, k=3000)); ks = list(range(2, 21, 2))
for nm in ("lru", "fifo", "opt"): a2.plot(ks, [ns[nm](seq, k) for k in ks], "o-", ms=3, label=nm.upper())
a2.set(xlabel="cache size k", ylabel="page faults (3,000 requests)", title="Paging on a skewed request stream"); a2.legend(fontsize=8); a2.grid(alpha=.3)
fig.tight_layout(); fig.savefig(out / "ch17_online.png", dpi=140); print("fig ok")
