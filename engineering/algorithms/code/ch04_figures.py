import numpy as np, matplotlib, random, math; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from pathlib import Path
src = open(Path(__file__).parent / "ch04_sorting.py").read().split("A = [5, 2")[0]; ns = {}; exec(src, ns)
out = Path(__file__).resolve().parent.parent / "images"; random.seed(2)
sizes = [2**k for k in range(5, 12)]; ins, qk, mg = [], [], []
def merge_cmps(a):
    if len(a) <= 1: return a, 0
    l, cl = merge_cmps(a[:len(a)//2]); r, cr = merge_cmps(a[len(a)//2:]); o, i, j, c = [], 0, 0, 0
    while i < len(l) and j < len(r):
        c += 1
        if l[i] <= r[j]: o.append(l[i]); i += 1
        else: o.append(r[j]); j += 1
    return o + l[i:] + r[j:], cl + cr + c
for n in sizes:
    a = random.sample(range(10 * n), n); ins.append(ns["insertion"](a)[1]); c = [0]; ns["quick"](a, c); qk.append(c[0]); mg.append(merge_cmps(a)[1])
fig, (a1, a2) = plt.subplots(1, 2, figsize=(9.5, 3.5)); sz = np.array(sizes)
a1.loglog(sz, ins, "o-", ms=3, label="insertion"); a1.loglog(sz, qk, "s-", ms=3, label="quick (random pivot)"); a1.loglog(sz, mg, "^-", ms=3, label="merge")
a1.loglog(sz, sz*np.log2(sz), "k--", lw=.8, label="n log₂ n"); a1.loglog(sz, sz**2/4, "k:", lw=.8, label="n²/4")
a1.set(xlabel="n", ylabel="comparisons", title="Comparisons on random input"); a1.legend(fontsize=7.5); a1.grid(alpha=.3)
n = 1000; runs = []
for _ in range(1500): c = [0]; ns["quick"](random.sample(range(n), n), c); runs.append(c[0])
a2.hist(runs, bins=40, color="#0d9488"); a2.axvline(2*n*math.log(n), color="r", label="2n ln n")
a2.set(xlabel="comparisons in one run (n = 1000)", ylabel="runs", title="Randomised quicksort concentrates"); a2.legend(fontsize=8)
fig.tight_layout(); fig.savefig(out / "ch04_sorting.png", dpi=140); print("fig ok")
