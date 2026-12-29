"""Chapter 20 experiments. Usage: python ch20_experiment.py <part> [arg]   parts: study | scaling | case | uflbound | assam
Results cached in code/ch20_results/*.json (seeds fixed)."""
import sys, os, json, time, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from logistics_tools import *
from exp_tools import spawn_seeds
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ch20_results"); os.makedirs(OUT, exist_ok=True)
def dump(n, o): json.dump(o, open(os.path.join(OUT, n + ".json"), "w"))
def make(n, seed, kind="uniform", Q=None):
    rng = np.random.default_rng(seed)
    if kind == "uniform": P = rng.uniform(0, 100, (n + 1, 2))
    else:
        cen = rng.uniform(15, 85, (3, 2)); P = np.vstack([rng.uniform(40, 60, (1, 2)), np.clip(cen[rng.integers(3, size=n)] + rng.normal(0, 7, (n, 2)), 0, 100)])
    q = [0] + [int(v) for v in rng.integers(1, 11, n)]; Q = Q or int(math.ceil(sum(q) / 3 * 1.15)); return P, q, Q
def methods(P, q, Q, D, rng=None):
    out = {}; t0 = time.perf_counter(); cw = clarke_wright(D, q, Q); out["Clarke-Wright"] = (total_len(D, [best_order(D, r) if len(r) <= 9 else r for r in cw]) if False else total_len(D, cw), time.perf_counter() - t0)
    t0 = time.perf_counter(); cwl = local_search(D, q, Q, cw); out["CW + local search"] = (total_len(D, cwl), time.perf_counter() - t0)
    t0 = time.perf_counter(); sw = [best_order(D, r) if len(r) <= 9 else r for r in sweep(P, q, Q)]; out["sweep"] = (total_len(D, sw), time.perf_counter() - t0)
    t0 = time.perf_counter(); swl = local_search(D, q, Q, sw); out["sweep + local search"] = (total_len(D, swl), time.perf_counter() - t0)
    if rng is not None:
        t0 = time.perf_counter(); b, bl = sa_vrp(D, q, Q, cwl, rng, 15000); out["simulated annealing"] = (bl, time.perf_counter() - t0)
    return out
def part_study():
    res = []
    for kind in ("uniform", "clustered"):
        for n in (10, 12):
            for k in range(10):
                seed = 3000 + (0 if kind == "uniform" else 500) + 10 * n + k; P, q, Q = make(n, seed, kind); D = dist(P); t0 = time.perf_counter(); ex, er = cvrp_exact_dp(D, q, Q); te = time.perf_counter() - t0
                m = methods(P, q, Q, D, np.random.default_rng(seed)); res.append(dict(kind=kind, n=n, k=k, seed=seed, Q=Q, demand=sum(q), exact=ex, t_exact=te, nroutes=len(er), methods={a: dict(len=v[0], time=v[1]) for a, v in m.items()})); print(kind, n, k, round(ex, 2), {a: round(v[0], 2) for a, v in m.items()}, round(te, 2), flush=True)
    # cross-check the DP against the MILP on the smaller instances
    chk = []
    for r in res[:3] + res[10:13]:
        P, q, Q = make(r["n"], r["seed"], r["kind"]); D = dist(P)
        if r["n"] <= 10: v, _, _ = cvrp_milp(D, q, Q, 60); chk.append((r["seed"], r["exact"], v))
    dump("study", dict(rows=res, milp_check=chk))
def part_scaling():
    res = []
    for n in (20, 30, 40):
        for k in range(5):
            seed = 4000 + 10 * n + k; P, q, Q = make(n, seed, "uniform"); D = dist(P); rng = np.random.default_rng(seed); m = methods(P, q, Q, D, rng); res.append(dict(n=n, k=k, Q=Q, lb_vehicles=math.ceil(sum(q) / Q), methods={a: dict(len=v[0], time=v[1]) for a, v in m.items()})); print(n, k, {a: round(v[0], 1) for a, v in m.items()}, flush=True)
    dump("scaling", res)
def part_case():
    rng = np.random.default_rng(2026); n = 20; depot = np.array([10.0, 10.0]); P = np.vstack([depot, rng.uniform(0, 30, (n, 2))]); q = [0] + [int(v) for v in rng.integers(5, 21, n)]; Q = 100; D = dist(P)
    # current practice: one vehicle at a time, repeatedly drive to the nearest unserved customer that still fits
    left = set(range(1, n + 1)); cur_routes = []
    while left:
        r = []; load = 0; pos = 0
        while True:
            cand = [c for c in left if load + q[c] <= Q]
            if not cand: break
            c = min(cand, key=lambda c: (D[pos, c], c)); r.append(c); load += q[c]; left.remove(c); pos = c
        cur_routes.append(r)
    cw = clarke_wright(D, q, Q); cwl = local_search(D, q, Q, cw); sa, sl = sa_vrp(D, q, Q, cwl, np.random.default_rng(1), 40000)
    rec = dict(P=P.tolist(), q=q, Q=Q, current=cur_routes, cw=cw, cwl=cwl, sa=sa, len=dict(current=total_len(D, cur_routes), cw=total_len(D, cw), cwl=total_len(D, cwl), sa=sl), lb_vehicles=math.ceil(sum(q) / Q), demand=sum(q))
    dump("case", rec); print(rec["len"], [len(r) for r in cur_routes], [len(r) for r in sa])
def part_uflbound():
    rng = np.random.default_rng(2027); rows = []
    for k in range(30):
        m, n = 10, 30; Pf = rng.uniform(0, 100, (m, 2)); Pc = rng.uniform(0, 100, (n, 2)); C = np.sqrt(((Pf[:, None] - Pc[None]) ** 2).sum(-1)); f = rng.uniform(150, 450, m)
        t0 = time.perf_counter(); opt, S, _ = ufl_exact(f, C, True, True); t_ex = time.perf_counter() - t0
        lp_s, _, _ = ufl_exact(f, C, True, False); lp_w, _, _ = ufl_exact(f, C, False, False); gS, gc, _ = greedy_add(f, C); sS, sc = swap_search(f, C, gS)
        rows.append(dict(opt=opt, lp_strong=lp_s, lp_weak=lp_w, greedy=gc, swap=sc, nopen=len(S), t=t_ex)); print(k, round(opt, 1), round(lp_s, 1), round(lp_w, 1), round(gc, 1), round(sc, 1), flush=True)
    dump("uflbound", rows)
TOWNS = [("Guwahati", 26.14, 91.74, 100), ("Jorhat", 26.75, 94.21, 30), ("Dibrugarh", 27.48, 94.91, 35), ("Silchar", 24.83, 92.78, 40), ("Tezpur", 26.63, 92.80, 25), ("Nagaon", 26.35, 92.68, 35), ("Tinsukia", 27.49, 95.36, 25), ("Bongaigaon", 26.48, 90.56, 20), ("Dhubri", 26.02, 89.98, 18), ("Diphu", 25.84, 93.43, 12), ("Nalbari", 26.45, 91.44, 15), ("Goalpara", 26.17, 90.62, 14)]
def part_assam():
    lat = [t[1] for t in TOWNS]; lon = [t[2] for t in TOWNS]; w = np.array([t[3] for t in TOWNS], float); Dk = haversine(lat, lon); C = Dk * w[None, :]          # demand-weighted distance: facility j (row) serving town i (column)
    res = {"pmedian": {}, "ufl": {}}
    for p in range(1, 6): v, S = pmedian_exact(C, p); res["pmedian"][p] = dict(cost=v, sites=[TOWNS[j][0] for j in S], mean_km=v / w.sum())
    for fixed in (2000, 5000, 10000, 20000):
        f = np.full(len(TOWNS), float(fixed)); opt, S, x = ufl_exact(f, C, True, True); gS, gc, tr = greedy_add(f, C); sS, sc = swap_search(f, C, gS); res["ufl"][fixed] = dict(cost=opt, sites=[TOWNS[j][0] for j in S], greedy=gc, greedy_sites=[TOWNS[j][0] for j in gS], swap=sc, mean_km=(opt - fixed * len(S)) / w.sum())
    # sensitivity of the 3-median sites to +-20 % demand error at random
    rng = np.random.default_rng(5); cnt = {}
    for _ in range(200):
        ww = w * rng.uniform(0.8, 1.2, len(w)); v, S = pmedian_exact(Dk * ww[None, :], 3); key = tuple(sorted(TOWNS[j][0] for j in S)); cnt[key] = cnt.get(key, 0) + 1
    res["sens"] = [(list(k), v) for k, v in sorted(cnt.items(), key=lambda kv: -kv[1])]; res["dist"] = Dk.tolist(); res["towns"] = TOWNS; dump("assam", res); print(res["pmedian"], res["sens"][:3])
if __name__ == "__main__": globals()["part_" + sys.argv[1]]()
