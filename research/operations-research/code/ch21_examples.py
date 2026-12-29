"""Verified numbers for Chapter 21 (run: python code/ch21_examples.py). Reads cached experiments in code/ch21_results/."""
import os, json, math, itertools, numpy as np
from scheduling_tools import *
HERE = os.path.dirname(os.path.abspath(__file__)); L = lambda n: json.load(open(os.path.join(HERE, "ch21_results", n + ".json")))
p = np.array([7, 3, 9, 5, 4, 6.]); d = np.array([10, 8, 25, 18, 12, 30.]); w = np.array([2, 1, 3, 1, 2, 1.]); perms = list(itertools.permutations(range(6)))
print("six jobs: SPT sum C", wsum_C(spt(p), p), "= brute force", min(wsum_C(s, p) for s in perms), "| WSPT sum wC", wsum_C(wspt(p, w), p, w), "= brute force", min(wsum_C(s, p, w) for s in perms))
print("EDD Lmax", Lmax(edd(d), p, d), "= brute force", min(Lmax(s, p, d) for s in perms), "| Moore-Hodgson tardy", len(moore_hodgson(p, d)[1]), "= brute force", min(n_tardy(s, p, d) for s in perms))
print("sum wT: DP optimum", best_wT_dp(p, d, w), "| WSPT", total_wT(wspt(p, w), p, d, w), "| ATC", total_wT(atc(p, d, w), p, d, w), "| EDD", total_wT(edd(d), p, d, w))
s = L("single"); print("random-instance checks (30 each, n=7) that the classical rules equal the brute-force optimum:", s["checks"])
print("LPT on Graham's instance m=3:", lpt([5, 5, 4, 4, 3, 3, 3], 3)[0], "optimal", pcmax_exact([5, 5, 4, 4, 3, 3, 3], 3), "ratio", 11 / 9, "bound", 4 / 3 - 1 / 9)
pr = L("parallel"); print("LPT worst cases (m: LPT, optimal):", {m: (v["lpt"], v["opt"]) for m, v in pr["worst"].items()}, " random 12-job instances: max ratio", round(max(r["lpt"] / r["opt"] for r in pr["rows"]), 3))
P = np.array([[3, 6], [5, 2], [1, 2], [6, 6], [7, 5.]]); print("Johnson", johnson(P), makespan(P, johnson(P)), "exact", flow_exact(P))
PN = np.array([[5, 9, 8], [9, 3, 10], [9, 4, 5], [4, 8, 8.]]); print("NEH", neh(PN), "exact", flow_exact(PN))
ops = [[(0, 3), (1, 2), (2, 2)], [(1, 2), (0, 4), (2, 1)], [(0, 2), (2, 3), (1, 3)]]; print("job shop 3x3: MILP", round(jobshop_milp(ops)[0]), "exact (active-schedule enumeration)", jobshop_exact_gt(ops), {r: jobshop_dispatch(ops, r)[0] for r in ("SPT", "FIFO", "MWKR", "LWKR")})
jb = L("jobshop"); print("job-shop MILP vs enumeration on 15 random 3x3 instances: agree", sum(a == b for a, b in jb["check"]), "/ 15")
c = L("cases"); print("case A weighted tardiness by rule:", {k: v["wT"] for k, v in c["A"]["rules"].items()}); print("case B makespans: exact", c["B"]["exact"], "NEH", c["B"]["neh"], "arrival order", c["B"]["arrival"], "random mean", round(c["B"]["random_mean"], 1)); print("case C: LPT", c["C"]["lpt"], "list order", c["C"]["list"], "lower bound", round(c["C"]["lb"], 2))
