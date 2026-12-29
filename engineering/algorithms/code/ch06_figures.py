import numpy as np, matplotlib, random, sys; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); from ch06_greedy import *
out = Path(__file__).resolve().parent.parent / "images"; random.seed(8)
rules = ["earliest finish", "earliest start", "shortest", "fewest conflicts"]; res = {r: [] for r in rules}
for _ in range(500):
    I = [(s, s + random.randint(1, 8)) for s in (random.randint(0, 40) for _ in range(30))]; o = len(pick(I, RULES["earliest finish"]))
    for r in rules: res[r].append(len(pick(I, fewest_conflicts(I) if r == "fewest conflicts" else RULES[r])) / o)
fig, (a1, a2) = plt.subplots(1, 2, figsize=(9.5, 3.6))
a1.bar(range(4), [np.mean(res[r]) for r in rules], color=["#0d9488", "#f97316", "#64748b", "#a78bfa"])
for i, r in enumerate(rules): a1.text(i, np.mean(res[r]) + .01, f"{np.mean(res[r]):.2f}", ha="center", fontsize=8)
a1.set_xticks(range(4)); a1.set_xticklabels(["earliest\nfinish", "earliest\nstart", "shortest\nfirst", "fewest\nconflicts"], fontsize=8); a1.set_ylim(0, 1.15)
a1.set(ylabel="intervals chosen / optimum", title="Interval scheduling: only one rule is provably optimal"); a1.title.set_fontsize(9)
ratios = []
for _ in range(2000):
    its = [(random.randint(1, 30), random.randint(1, 15)) for _ in range(8)]; cap = random.randint(10, 40); o = dp_01(its, cap)
    if o: ratios.append(ratio_greedy_01(its, cap) / o)
a2.hist(ratios, bins=np.linspace(0.3, 1.0001, 25), color="#0d9488"); a2.axvline(np.mean(ratios), color="r", ls="--", label=f"mean {np.mean(ratios):.3f}")
a2.set(xlabel="ratio-greedy value / optimum (0/1 knapsack)", ylabel="instances (of 2000)", title=f"0/1 knapsack: ratio greedy is optimal in {100*np.mean(np.array(ratios) > 0.9999):.0f}% of cases"); a2.title.set_fontsize(9); a2.legend(fontsize=8)
fig.tight_layout(); fig.savefig(out / "ch06_greedy.png", dpi=140); print("fig ok; knapsack ratios: mean", round(float(np.mean(ratios)), 3), "min", round(float(min(ratios)), 3), "optimal in", round(100 * float(np.mean(np.array(ratios) > 0.9999)), 1), "%")
