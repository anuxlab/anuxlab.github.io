"""Chapter 21 experiments. Usage: python ch21_experiment.py <part>   parts: single | parallel | flow | jobshop | cases
Results cached in code/ch21_results/*.json (seeds fixed)."""
import sys, os, json, time, math, itertools, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scheduling_tools import *
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ch21_results"); os.makedirs(OUT, exist_ok=True)
def dump(n, o): json.dump(o, open(os.path.join(OUT, n + ".json"), "w"))
def part_single():
    rng = np.random.default_rng(2101); rows = []
    for k in range(40):
        n = 10; p = rng.integers(2, 16, n).astype(float); w = rng.integers(1, 6, n).astype(float); d = np.floor(rng.uniform(0.3, 1.1, n) * p.sum() * rng.uniform(0.35, 0.8)).astype(float)
        opt, seq = best_wT_dp(p, d, w); fifo = list(range(n)); r = {"FIFO": total_wT(fifo, p, d, w), "SPT": total_wT(spt(p), p, d, w), "EDD": total_wT(edd(d), p, d, w), "WSPT": total_wT(wspt(p, w), p, d, w), "ATC": total_wT(atc(p, d, w), p, d, w)}
        rows.append(dict(opt=opt, rules=r, p=p.tolist(), d=d.tolist(), w=w.tolist()))
    # exactness checks of the classical rules by brute force (n = 7)
    chk = dict(spt=0, wspt=0, edd=0, moore=0, N=30)
    for k in range(30):
        n = 7; p = rng.integers(1, 12, n).astype(float); w = rng.integers(1, 6, n).astype(float); d = rng.integers(5, 40, n).astype(float); perms = list(itertools.permutations(range(n)))
        chk["spt"] += abs(wsum_C(spt(p), p) - min(wsum_C(s, p) for s in perms)) < 1e-9; chk["wspt"] += abs(wsum_C(wspt(p, w), p, w) - min(wsum_C(s, p, w) for s in perms)) < 1e-9
        chk["edd"] += abs(Lmax(edd(d), p, d) - min(Lmax(s, p, d) for s in perms)) < 1e-9; seq, rem_ = moore_hodgson(p, d); chk["moore"] += n_tardy(seq + rem_, p, d) == min(n_tardy(s, p, d) for s in perms)
    dump("single", dict(rows=rows, checks=chk))
def part_parallel():
    rng = np.random.default_rng(2102); rows = []
    for k in range(40):
        n, m = 12, 3; p = rng.integers(1, 21, n).astype(float); ex = pcmax_exact(list(p), m); l = lpt(list(p), m)[0]; fifo = [0.0] * m
        for j in range(n): i = int(np.argmin(fifo)); fifo[i] += p[j]
        rows.append(dict(opt=ex, lpt=l, list=max(fifo), lb=max(p.max(), p.sum() / m)))
    worst = {}
    for m in (2, 3, 4, 5):
        p = [m + (m - 1 - i // 2) for i in range(2 * (m - 1))] if False else sorted([2 * m - 1 - k for k in range(m) for _ in range(2)] + [m], reverse=True)[:2 * m + 1]
        worst[m] = dict(p=p, lpt=lpt(p, m)[0], opt=pcmax_exact(p, m) if len(p) <= 15 else None)
    dump("parallel", dict(rows=rows, worst=worst))
def part_flow():
    rng = np.random.default_rng(2103); small = []
    for k in range(40):
        P = rng.integers(1, 21, (8, 5)).astype(float); t0 = time.perf_counter(); opt, ob = flow_exact(P); te = time.perf_counter() - t0
        seq, mk = neh(P); s2, m2 = insertion_search(P, seq); rnd = np.mean([makespan(P, rng.permutation(8)) for _ in range(200)]); lt = makespan(P, sorted(range(8), key=lambda j: -P[j].sum()))
        small.append(dict(opt=opt, neh=mk, neh_ls=m2, random=float(rnd), ltf=lt, t=te)); print(k, opt, mk, m2, flush=True)
    dump("flow", dict(small=small, big=[]))
def part_flowbig():
    rng = np.random.default_rng(2113); big = []
    for k in range(12):
        P = rng.integers(1, 100, (20, 10)).astype(float); seq, mk = neh(P); s2, m2 = insertion_search(P, seq); rnd = np.mean([makespan(P, rng.permutation(20)) for _ in range(200)]); best = m2
        for r in range(8): sr, mr = insertion_search(P, list(rng.permutation(20))); best = min(best, mr)
        big.append(dict(neh=mk, neh_ls=m2, random=float(rnd), best=best, lb=float(max(P.sum(0).max(), P.sum(1).max())))); print('big', k, mk, m2, best, flush=True)
    d = json.load(open(os.path.join(OUT, "flow.json"))); d["big"] = big; dump("flow", d)
def part_jobshop():
    rng = np.random.default_rng(2104); rows = []
    for k in range(40):
        n, m = 5, 4; ops = [[(int(mm), int(rng.integers(1, 10))) for mm in rng.permutation(m)] for _ in range(n)]; opt, res = jobshop_milp(ops, 60); opt = round(opt)
        r = {rule: jobshop_dispatch(ops, rule)[0] for rule in ("SPT", "FIFO", "MWKR", "LWKR")}; r["best of 50 random"] = min(jobshop_dispatch(ops, "RANDOM", rng)[0] for _ in range(50)); rows.append(dict(opt=opt, rules=r))
    chk = []
    for k in range(15):
        n, m = 3, 3; ops = [[(int(mm), int(rng.integers(1, 8))) for mm in rng.permutation(m)] for _ in range(n)]; chk.append((round(jobshop_milp(ops)[0]), jobshop_exact_gt(ops)))
    dump("jobshop", dict(rows=rows, check=chk))
def part_cases():
    rng = np.random.default_rng(2105); out = {}
    # A: machining shop, one bottleneck machine, 10 jobs; due dates in days from now; penalty Rs 1000 per weight unit per day late
    p = np.array([3, 1, 4, 2, 6, 2, 5, 3, 1, 4.]); w = np.array([3, 1, 2, 5, 1, 4, 2, 1, 3, 2.]); d = np.array([6, 3, 15, 9, 20, 8, 22, 12, 5, 18.])
    opt, oseq = best_wT_dp(p, d, w); rules = {"FIFO (order of arrival)": list(range(10)), "SPT": spt(p), "EDD": edd(d), "WSPT": wspt(p, w), "ATC": atc(p, d, w), "optimal (DP)": oseq}
    out["A"] = dict(p=p.tolist(), w=w.tolist(), d=d.tolist(), rules={k: dict(seq=[int(x) for x in s], wT=total_wT(s, p, d, w), tardy=n_tardy(s, p, d), Lmax=Lmax(s, p, d), sumC=wsum_C(s, p)) for k, s in rules.items()})
    # B: tea packing line: sorting -> blending -> packing, 8 batches (hours)
    P = np.array([[4, 6, 3], [2, 3, 5], [5, 2, 4], [3, 4, 6], [6, 5, 2], [2, 6, 5], [4, 3, 3], [5, 4, 4.]]); ex, eb = flow_exact(P); nseq, nm = neh(P); rnd = [makespan(P, rng.permutation(8)) for _ in range(1000)]
    out["B"] = dict(P=P.tolist(), exact=ex, exact_seq=[int(x) for x in eb], neh=nm, neh_seq=[int(x) for x in nseq], arrival=makespan(P, list(range(8))), random_mean=float(np.mean(rnd)), random_worst=float(max(rnd)), random_best=float(min(rnd)), lb=float(max(P.sum(0).max(), P.sum(1).max())))
    # C: injection moulding, 3 machines, 20 jobs (hours)
    pc = rng.integers(2, 17, 20).astype(float); l, asg = lpt(list(pc), 3); fifo = [0.0] * 3; fa = [[] for _ in range(3)]
    for j in range(20): i = int(np.argmin(fifo)); fifo[i] += pc[j]; fa[i].append(j)
    out["C"] = dict(p=pc.tolist(), lpt=l, lpt_assign=asg, list=max(fifo), list_assign=fa, lb=max(pc.max(), pc.sum() / 3), total=float(pc.sum()), loads_lpt=[sum(pc[j] for j in a) for a in asg], loads_list=[sum(pc[j] for j in a) for a in fa])
    dump("cases", out)
if __name__ == "__main__": globals()["part_" + sys.argv[1]]()
