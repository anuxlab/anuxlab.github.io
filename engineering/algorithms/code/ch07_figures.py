import numpy as np, matplotlib, sys; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); from ch07_dp import *
out = Path(__file__).resolve().parent.parent / "images"
ns = np.arange(2, 31)
fig, (a1, a2) = plt.subplots(1, 2, figsize=(9.5, 3.6))
a1.semilogy(ns, [fib_naive_calls(int(n)) if n <= 27 else 2 * round(((1 + 5 ** .5) / 2) ** (n + 1) / 5 ** .5) - 1 for n in ns], "o-", ms=3, label="plain recursion  (2F(n+1) − 1 calls)")
a1.semilogy(ns, [fib_memo_calls(int(n)) for n in ns], "s-", ms=3, label="memoised recursion  (2n − 1 calls)"); a1.semilogy(ns, ns - 1, "^-", ms=3, label="bottom-up table  (n − 1 additions)")
a1.set(xlabel="n", ylabel="operations", title="Fibonacci: overlapping subproblems"); a1.title.set_fontsize(9); a1.legend(fontsize=7.5); a1.grid(alpha=.3)
ls = np.arange(1, 9); a2.semilogy(ls, [edit_calls("a" * int(n), "b" * int(n)) for n in ls], "o-", ms=3, label="plain recursion (calls)")
a2.semilogy(ls, (ls + 1) ** 2, "s-", ms=3, label="DP table (cells, (n+1)²)"); a2.set(xlabel="length n of both strings", ylabel="work", title="Edit distance: exponential vs quadratic"); a2.title.set_fontsize(9); a2.legend(fontsize=7.5); a2.grid(alpha=.3)
fig.tight_layout(); fig.savefig(out / "ch07_dp.png", dpi=140); print("fig ok")
