"""Verified numbers for Chapter 20 (run: python code/ch20_examples.py). Reads cached experiments in code/ch20_results/."""
import os, json, math, itertools, numpy as np
from scipy import stats
from logistics_tools import *
HERE = os.path.dirname(os.path.abspath(__file__)); L = lambda n: json.load(open(os.path.join(HERE, "ch20_results", n + ".json")))
P = np.array([(0, 0), (4, 6), (7, 2), (-3, 5), (-6, -2), (2, -6), (8, -3), (-4, -7)], float); q = [0, 4, 3, 5, 4, 6, 2, 3]; Q = 12; D = dist(P)
cw = clarke_wright(D, q, Q); ex, er = cvrp_exact_dp(D, q, Q); mv, mr, _ = cvrp_milp(D, q, Q)
print("7-customer CVRP: Clarke-Wright", cw, round(total_len(D, cw), 3), "| exact DP", round(ex, 3), er, "| MILP", round(mv, 3), "(agree:", abs(ex - mv) < 1e-6, ")")
sw = sweep(P, q, Q); print("sweep routes", sw, "after optimal ordering", round(total_len(D, [best_order(D, r) for r in sw]), 3)); print("Clarke-Wright + local search:", round(total_len(D, local_search(D, q, Q, cw)), 3))
st = L("study"); print("study: 40 instances (10-12 customers), exact DP vs MILP check:", [(s, round(a, 3), round(b, 3)) for s, a, b in st["milp_check"]])
M = list(st["rows"][0]["methods"]); G = np.array([[100 * (r["methods"][m]["len"] - r["exact"]) / r["exact"] for m in M] for r in st["rows"]]); print("mean gap %:", dict(zip(M, G.mean(0).round(2).tolist())), " optimal:", dict(zip(M, (G < 1e-6).sum(0).tolist())))
u = L("uflbound"); print("UFL 30 random instances: strong LP = optimum in", sum(abs(r["lp_strong"] - r["opt"]) < 1e-6 for r in u), "; weak LP / optimum mean", round(np.mean([r["lp_weak"] / r["opt"] for r in u]), 3), "min", round(min(r["lp_weak"] / r["opt"] for r in u), 3))
f = np.array([14, 12, 18, 10.]); C = np.array([[4, 6, 9, 12, 14, 16], [10, 5, 4, 8, 12, 15], [16, 13, 9, 5, 4, 6], [12, 10, 14, 9, 6, 3.]]); print("hand UFL: optimum", ufl_exact(f, C)[:2], " strong LP", round(ufl_exact(f, C, True, False)[0], 3), " weak LP", round(ufl_exact(f, C, False, False)[0], 3), " greedy", greedy_add(f, C)[:2])
a = L("assam"); print("Assam p-median (demand-weighted straight-line km):", {p: (round(v["cost"]), v["sites"]) for p, v in a["pmedian"].items()}); print("sensitivity of the 3-median set to +-20 % demand noise:", a["sens"])
c = L("case"); print("delivery case: km/day", {k: round(v, 2) for k, v in c["len"].items()}, "vehicles", len(c["current"]), len(c["sa"]))
