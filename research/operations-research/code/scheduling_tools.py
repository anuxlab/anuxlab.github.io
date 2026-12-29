"""Production-scheduling tools for Chapter 21. NumPy/SciPy only.
Jobs are indexed 0..n-1. Single machine: p (processing), d (due dates), w (weights). Flow shop: P[j, i] = time of job j on machine i (all jobs visit machines 0..m-1 in order).
Job shop: ops[j] = list of (machine, time) in the job's routing."""
import math, itertools, numpy as np
from scipy.optimize import milp, LinearConstraint, Bounds
from scipy.sparse import lil_matrix

# ------------------------------------------------------------------ single machine
def completion(seq, p): t = 0.0; C = {}; 
def completion_times(seq, p):
    t = 0.0; C = np.zeros(len(p))
    for j in seq: t += p[j]; C[j] = t
    return C
def wsum_C(seq, p, w=None): w = np.ones(len(p)) if w is None else w; return float((w * completion_times(seq, p)).sum())
def total_wT(seq, p, d, w=None): w = np.ones(len(p)) if w is None else w; return float((w * np.maximum(completion_times(seq, p) - d, 0)).sum())
def Lmax(seq, p, d): return float((completion_times(seq, p) - d).max())
def n_tardy(seq, p, d): return int((completion_times(seq, p) > d + 1e-9).sum())
def spt(p): return sorted(range(len(p)), key=lambda j: (p[j], j))
def wspt(p, w): return sorted(range(len(p)), key=lambda j: (p[j] / w[j], j))      # Smith's rule: nondecreasing p/w
def edd(d, p=None): return sorted(range(len(d)), key=lambda j: (d[j], j))
def moore_hodgson(p, d):
    """minimise the number of tardy jobs: EDD order; whenever a job would be late, remove the longest job so far"""
    seq = []; t = 0.0; removed = []
    for j in edd(d):
        seq.append(j); t += p[j]
        if t > d[j] + 1e-9: k = max(seq, key=lambda x: (p[x], x)); seq.remove(k); t -= p[k]; removed.append(k)
    return seq, removed
def atc(p, d, w, k=2.0):
    """apparent tardiness cost dispatching rule: at time t pick the job maximising (w/p) exp(-max(d-p-t, 0)/(k pbar))"""
    p = np.asarray(p, float); left = list(range(len(p))); t = 0.0; seq = []; pbar = p.mean()
    while left:
        j = max(left, key=lambda j: ((w[j] / p[j]) * math.exp(-max(d[j] - p[j] - t, 0) / (k * pbar)), -j)); seq.append(j); left.remove(j); t += p[j]
    return seq
def best_wT_dp(p, d, w):
    """exact minimum of the total weighted tardiness (1||sum wT) by dynamic programming over subsets, n <= 18"""
    n = len(p); N = 1 << n; F = [math.inf] * N; F[0] = 0.0; tot = [0.0] * N; arg = [0] * N
    for S in range(1, N): lb = (S & -S).bit_length() - 1; tot[S] = tot[S & (S - 1)] + p[lb]
    for S in range(1, N):
        for j in range(n):
            if S >> j & 1:
                v = F[S ^ (1 << j)] + w[j] * max(tot[S] - d[j], 0)
                if v < F[S]: F[S] = v; arg[S] = j
    seq = []; S = N - 1
    while S: j = arg[S]; seq.append(j); S ^= 1 << j
    return F[N - 1], seq[::-1]

# ------------------------------------------------------------------ parallel machines
def lpt(p, m):
    loads = [0.0] * m; assign = [[] for _ in range(m)]
    for j in sorted(range(len(p)), key=lambda j: (-p[j], j)): i = min(range(m), key=lambda i: (loads[i], i)); loads[i] += p[j]; assign[i].append(j)
    return max(loads), assign
def pcmax_exact(p, m):
    """minimum makespan on m identical machines by DP over subsets of jobs (n <= 16): best[S] = (fewest machines, smallest load on the last one)"""
    n = len(p); N = 1 << n; tot = [0.0] * N
    for S in range(1, N): lb = (S & -S).bit_length() - 1; tot[S] = tot[S & (S - 1)] + p[lb]
    lo, hi = max(max(p), sum(p) / m), lpt(p, m)[0]
    cands = sorted({tot[S] for S in range(1, N) if lo - 1e-9 <= tot[S] <= hi + 1e-9})
    def feasible(T):
        best = [(math.inf, math.inf)] * N; best[0] = (1, 0.0)
        for S in range(1, N):
            b = (math.inf, math.inf)
            for j in range(n):
                if S >> j & 1:
                    k, l = best[S ^ (1 << j)]
                    if l + p[j] <= T + 1e-9: c = (k, l + p[j])
                    else: c = (k + 1, p[j])
                    if c < b: b = c
            best[S] = b
        return best[N - 1][0] <= m
    a, b = 0, len(cands) - 1
    while a < b:
        mid = (a + b) // 2
        if feasible(cands[mid]): b = mid
        else: a = mid + 1
    return cands[a]

# ------------------------------------------------------------------ flow shop
def makespan(P, perm):
    """permutation flow shop: C(k, i) = max(C(k-1, i), C(k, i-1)) + p"""
    P = np.asarray(P, float); m = P.shape[1]; C = np.zeros(m)
    for j in perm:
        C[0] += P[j, 0]
        for i in range(1, m): C[i] = max(C[i], C[i - 1]) + P[j, i]
    return float(C[-1])
def completion_grid(P, perm):
    P = np.asarray(P, float); n = len(perm); m = P.shape[1]; G = np.zeros((n, m))
    for k, j in enumerate(perm):
        for i in range(m): G[k, i] = max(G[k - 1, i] if k else 0, G[k, i - 1] if i else 0) + P[j, i]
    return G
def johnson(P):
    """two-machine flow shop: jobs with p1 <= p2 first by increasing p1, then the others by decreasing p2"""
    P = np.asarray(P, float); A = sorted([j for j in range(len(P)) if P[j, 0] <= P[j, 1]], key=lambda j: (P[j, 0], j)); B = sorted([j for j in range(len(P)) if P[j, 0] > P[j, 1]], key=lambda j: (-P[j, 1], j)); return A + B
def neh(P, log=None):
    """Nawaz-Enscore-Ham: order jobs by decreasing total time; insert each job at the position of the partial sequence that minimises the makespan"""
    P = np.asarray(P, float); order = sorted(range(len(P)), key=lambda j: (-P[j].sum(), j)); seq = [order[0]]
    if log is not None: log.append((order[0], [(0, makespan(P, seq))], 0))
    for j in order[1:]:
        trials = [(makespan(P, seq[:k] + [j] + seq[k:]), k) for k in range(len(seq) + 1)]; best = min(trials); seq = seq[:best[1]] + [j] + seq[best[1]:]
        if log is not None: log.append((j, [(k, v) for v, k in trials], best[1]))
    return seq, makespan(P, seq)
def insertion_search(P, seq):
    seq = list(seq); cur = makespan(P, seq); improved = True
    while improved:
        improved = False
        for a in range(len(seq)):
            j = seq[a]; rest = seq[:a] + seq[a + 1:]
            for k in range(len(rest) + 1):
                cand = rest[:k] + [j] + rest[k:]; v = makespan(P, cand)
                if v < cur - 1e-9: seq, cur, improved = cand, v, True; break
            if improved: break
    return seq, cur
def flow_exact(P):
    n = len(P); best = (math.inf, None)
    for perm in itertools.permutations(range(n)):
        v = makespan(P, perm)
        if v < best[0]: best = (v, list(perm))
    return best

# ------------------------------------------------------------------ job shop
def jobshop_dispatch(ops, rule="SPT", rng=None):
    """non-delay-style simulation: whenever a machine is free choose among the waiting operations by the rule: SPT, FIFO, MWKR (most work remaining), LWKR, RANDOM"""
    n = len(ops); nxt = [0] * n; ready = [0.0] * n; mfree = {}; done = 0; total = sum(len(o) for o in ops); sched = []; rem = [sum(t for _, t in o) for o in ops]
    while done < total:
        cand = []
        for j in range(n):
            if nxt[j] < len(ops[j]): mch, t = ops[j][nxt[j]]; start = max(ready[j], mfree.get(mch, 0.0)); cand.append((start, j, mch, t))
        tmin = min(c[0] for c in cand)                                         # earliest possible start; choose among operations that can start at it per machine
        first = min(cand, key=lambda c: (c[0] + c[3], c[1]))                    # machine whose earliest completion is smallest (Giffler-Thompson conflict set)
        mstar = first[2]; conf = [c for c in cand if c[2] == mstar and c[0] < first[0] + first[3] - 1e-12]
        if rule == "SPT": pick = min(conf, key=lambda c: (c[3], c[1]))
        elif rule == "FIFO": pick = min(conf, key=lambda c: (ready[c[1]], c[1]))
        elif rule == "MWKR": pick = max(conf, key=lambda c: (rem[c[1]], -c[1]))
        elif rule == "LWKR": pick = min(conf, key=lambda c: (rem[c[1]], c[1]))
        else: pick = conf[int(rng.integers(len(conf)))]
        start, j, mch, t = pick; end = start + t; sched.append((j, mch, start, end)); mfree[mch] = end; ready[j] = end; nxt[j] += 1; rem[j] -= t; done += 1
    return max(e for _, _, _, e in sched), sched
def jobshop_milp(ops, time_limit=60.0):
    """disjunctive (big-M) formulation: start times s_jk; for every pair of operations on a machine: s_a + t_a <= s_b + M(1-y) and s_b + t_b <= s_a + M y"""
    n = len(ops); idx = {}; k = 0
    for j in range(n):
        for o in range(len(ops[j])): idx[(j, o)] = k; k += 1
    ns = k; M = sum(t for o in ops for _, t in o); pairs = []
    for mch in sorted({m for o in ops for m, _ in o}):
        on = [(j, o) for j in range(n) for o in range(len(ops[j])) if ops[j][o][0] == mch]
        for a, b in itertools.combinations(on, 2): pairs.append((a, b))
    ny = len(pairs); nv = ns + ny + 1; c = np.zeros(nv); c[-1] = 1; rows = []; lb = []; ub = []; A = lil_matrix((sum(len(o) - 1 for o in ops) + 2 * ny + ns, nv)); r = 0
    for j in range(n):
        for o in range(len(ops[j]) - 1): A[r, idx[(j, o + 1)]] = 1; A[r, idx[(j, o)]] = -1; lb.append(ops[j][o][1]); ub.append(np.inf); r += 1
    for q, (a, b) in enumerate(pairs):
        ta = ops[a[0]][a[1]][1]; tb = ops[b[0]][b[1]][1]
        A[r, idx[b]] = 1; A[r, idx[a]] = -1; A[r, ns + q] = -M; lb.append(ta - M); ub.append(np.inf); r += 1                     # y=1: a before b
        A[r, idx[a]] = 1; A[r, idx[b]] = -1; A[r, ns + q] = M; lb.append(tb); ub.append(np.inf); r += 1                         # y=0: b before a
    for j in range(n): A[r, nv - 1] = 1; A[r, idx[(j, len(ops[j]) - 1)]] = -1; lb.append(ops[j][-1][1]); ub.append(np.inf); r += 1
    res = milp(c, constraints=LinearConstraint(A[:r].tocsr(), lb, ub), integrality=np.concatenate([np.zeros(ns), np.ones(ny), [0]]), bounds=Bounds(np.zeros(nv), np.concatenate([np.full(ns, M), np.ones(ny), [M]])), options=dict(time_limit=time_limit, mip_rel_gap=0.0))
    return (float(res.fun) if res.x is not None else None), res

def jobshop_exact_gt(ops):
    """independent exact check for tiny instances: enumerate all active schedules (Giffler-Thompson conflict-set branching) and return the best makespan"""
    n = len(ops); best = [math.inf]
    def rec(nxt, ready, mfree, done, cur_end):
        if done == sum(len(o) for o in ops): best[0] = min(best[0], cur_end); return
        cand = []
        for j in range(n):
            if nxt[j] < len(ops[j]): mch, t = ops[j][nxt[j]]; cand.append((max(ready[j], mfree.get(mch, 0.0)), j, mch, t))
        first = min(cand, key=lambda c: (c[0] + c[3], c[1])); conf = [c for c in cand if c[2] == first[2] and c[0] < first[0] + first[3] - 1e-12]
        for start, j, mch, t in conf:
            end = start + t; nx = list(nxt); rd = list(ready); mf = dict(mfree); nx[j] += 1; rd[j] = end; mf[mch] = end; rec(nx, rd, mf, done + 1, max(cur_end, end))
    rec([0] * n, [0.0] * n, {}, 0, 0.0); return best[0]
