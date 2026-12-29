import numpy as np, matplotlib, random, sys; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); from ch10_strings import *
out = Path(__file__).resolve().parent.parent / "images"; random.seed(4)
ns = [200, 500, 1000, 2000, 5000, 10000]; nv, kp = [], []
for n in ns: t = "a" * n; p = "a" * 49 + "b"; nv.append(naive(t, p)[1]); kp.append(kmp(t, p)[1])
fig, (a1, a2) = plt.subplots(1, 2, figsize=(9.6, 3.7))
a1.loglog(ns, nv, "o-", ms=3, label="naive (n·m)"); a1.loglog(ns, kp, "s-", ms=3, label="KMP (≤ 2n)"); a1.loglog(ns, ns, "k:", lw=.8, label="n")
a1.set(xlabel="text length n (pattern a⁴⁹b, text aaaa…)", ylabel="character comparisons", title="Worst case: KMP stays linear"); a1.title.set_fontsize(9); a1.legend(fontsize=8); a1.grid(alpha=.3)
sig = [2, 4, 8, 26]; res = {"naive": [], "KMP": [], "Horspool": []}
for k in sig:
    al = "abcdefghijklmnopqrstuvwxyz"[:k]; T = "".join(random.choice(al) for _ in range(20000)); tot = {"naive": 0, "KMP": 0, "Horspool": 0}; reps = 30
    for _ in range(reps):
        P = "".join(random.choice(al) for _ in range(8)); tot["naive"] += naive(T, P)[1]; tot["KMP"] += kmp(T, P)[1]; tot["Horspool"] += horspool(T, P)[1]
    for nm in res: res[nm].append(tot[nm] / reps / len(T))
x = np.arange(len(sig)); w = .26
for i, (nm, v) in enumerate(res.items()): a2.bar(x + (i - 1) * w, v, w, label=nm)
a2.set_xticks(x); a2.set_xticklabels([f"{k} letters" for k in sig]); a2.axhline(1, color="k", ls=":", lw=.8)
a2.set(ylabel="comparisons per text character", title="Random text, pattern length 8: Horspool goes sublinear"); a2.title.set_fontsize(9); a2.legend(fontsize=8)
fig.tight_layout(); fig.savefig(out / "ch10_strings.png", dpi=140); print("fig ok", {k: [round(x, 2) for x in v] for k, v in res.items()})
