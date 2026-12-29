import numpy as np, matplotlib, math, sys; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); from ch08_backtracking import *
out = Path(__file__).resolve().parent.parent / "images"
ns = list(range(4, 11)); fig, (a1, a2) = plt.subplots(1, 2, figsize=(9.6, 3.7))
a1.semilogy(ns, [n ** n for n in ns], "^-", ms=3, label="n^n  (a queen per row, no check)"); a1.semilogy(ns, [queens_perm_nodes(n) for n in ns], "s-", ms=3, label="permutation tree, check at the end")
a1.semilogy(ns, [queens_backtrack(n)[1] for n in ns], "o-", ms=3, label="backtracking (prune each placement)")
a1.set(xlabel="board size n", ylabel="nodes visited", title="N-Queens: how much pruning saves"); a1.title.set_fontsize(9); a1.legend(fontsize=7.5); a1.grid(alpha=.3)
random.seed(12); its = [(random.randint(10, 99), random.randint(5, 40)) for _ in range(20)]; cap = sum(w for v, w in its) // 2
labels = ["no bound", "sum of\nremaining", "fractional\n(DFS)", "fractional\n(best-first)"]
vals = [knap_bb(its, cap, "dfs", "none")[1], knap_bb(its, cap, "dfs", "sum")[1], knap_bb(its, cap, "dfs", "fractional")[1], knap_bb(its, cap, "best", "fractional")[1]]
bars = a2.bar(range(4), vals, color=["#94a3b8", "#a78bfa", "#0d9488", "#f97316"]); a2.set_yscale("log"); a2.axhline(2 ** 21 - 1, color="r", ls="--", lw=1, label="full tree 2²¹−1")
for b, v in zip(bars, vals): a2.text(b.get_x() + b.get_width() / 2, v * 1.2, f"{v:,}", ha="center", fontsize=8)
a2.set_xticks(range(4)); a2.set_xticklabels(labels, fontsize=8); a2.set(ylabel="nodes visited", title="Knapsack, 20 items: a better bound prunes more"); a2.title.set_fontsize(9); a2.legend(fontsize=8)
fig.tight_layout(); fig.savefig(out / "ch08_search.png", dpi=140); print("fig ok", vals)
