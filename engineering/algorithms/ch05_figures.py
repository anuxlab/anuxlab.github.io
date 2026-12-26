import numpy as np, matplotlib, random, math, sys; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); from ch05_structures import DSU, avl_insert, bst_height
out = Path(__file__).resolve().parent.parent / "images"; random.seed(1)
sizes = [2**k for k in range(8, 16)]; res = {}
for name, kw in (("no heuristics", dict(by_size=False, compress=False)), ("union by size", dict(by_size=True, compress=False)),
                 ("path compression only", dict(by_size=False, compress=True)), ("size + compression", dict(by_size=True, compress=True))):
    res[name] = []
    for N in sizes:
        d = DSU(N, **kw); ops = [(random.randrange(N), random.randrange(N)) for _ in range(N)]
        for a, b in ops: d.union(a, b)
        for a, b in ops: d.find(a)
        res[name].append(d.steps / (2 * N))
fig, (a1, a2) = plt.subplots(1, 2, figsize=(9.5, 3.5))
for k, v in res.items(): a1.semilogx(sizes, v, "o-", ms=3, label=k)
a1.set_yscale("log"); a1.set(xlabel="n (elements = operations)", ylabel="average parent steps per operation", title="Union-find: what each heuristic buys"); a1.legend(fontsize=7.5); a1.grid(alpha=.3)
ns = [2**k for k in range(4, 11)]; bh, ah = [], []
for n in ns:
    r = None
    for k in range(n): r = avl_insert(r, k)
    bh.append(bst_height(list(range(n)))); ah.append(r.h)
a2.loglog(ns, bh, "s-", ms=3, label="plain BST (sorted inserts)"); a2.loglog(ns, ah, "o-", ms=3, label="AVL tree")
a2.loglog(ns, [1.44 * math.log2(n + 2) for n in ns], "k--", lw=.8, label="1.44 log₂(n+2) bound"); a2.loglog(ns, [math.log2(n) for n in ns], "k:", lw=.8, label="log₂ n")
a2.set(xlabel="n keys", ylabel="tree height (nodes on longest path)", title="Balancing keeps height logarithmic"); a2.legend(fontsize=7.5); a2.grid(alpha=.3)
fig.tight_layout(); fig.savefig(out / "ch05_structures.png", dpi=140); print("fig ok")
