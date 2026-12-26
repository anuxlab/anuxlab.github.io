import numpy as np, matplotlib, random, math, sys; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); 
src = open(Path(__file__).parent / "ch03_searching.py").read().split("A = [2,")[0]; ns = {}; exec(src, ns)
out = Path(__file__).resolve().parent.parent / "images"; random.seed(5)
sizes = [2**k for k in range(4, 17)]; res = {k: [] for k in ("linear", "jump", "binary", "interpolation")}
for n in sizes:
    a = sorted(random.sample(range(10 * n), n)); t = [random.choice(a) for _ in range(300)]
    res["linear"].append(np.mean([ns["linear"](a, x)[1] for x in t])); res["jump"].append(np.mean([ns["jump"](a, x)[1] for x in t]))
    res["binary"].append(np.mean([len(ns["binary"](a, x)[1]) for x in t])); res["interpolation"].append(np.mean([ns["interpolation"](a, x)[1] for x in t]))
fig, (a1, a2) = plt.subplots(1, 2, figsize=(9.5, 3.5))
for k, v in res.items(): a1.loglog(sizes, v, "o-", ms=3, label=k)
a1.set(xlabel="n (sorted array)", ylabel="mean probes (random present key)", title="Searching a sorted array"); a1.legend(fontsize=8); a1.grid(alpha=.3)
n = 4096; uni = [10 * i for i in range(n)]; geo = sorted({int(1.0025 ** i * 10) + i for i in range(n)}); geo = geo[:n]
for lab, a in (("uniform keys", uni), ("skewed keys (exponential)", geo)):
    t = [random.choice(a) for _ in range(500)]; a2.hist([ns["interpolation"](a, x)[1] for x in t], bins=range(1, 40), alpha=.6, label=lab)
a2.set(xlabel="probes of interpolation search", ylabel="number of searches", title=f"Distribution matters (n = {n})"); a2.legend(fontsize=8)
fig.tight_layout(); fig.savefig(out / "ch03_probes.png", dpi=140); print("fig ok")
