"""Logistics tools for Chapter 20: capacitated vehicle routing (CVRP) and facility location. NumPy/SciPy only.
Node 0 is the depot; customers are 1..n with demands q[1..n] (q[0] = 0). D is a symmetric distance matrix."""
import math, itertools, numpy as np
from scipy.optimize import milp, LinearConstraint, Bounds, linprog
from scipy.sparse import lil_matrix
from meta_tools import held_karp

def dist(P): P = np.asarray(P, float); return np.sqrt(((P[:, None] - P[None]) ** 2).sum(-1))
def haversine(lat, lon):
    lat = np.radians(np.asarray(lat, float)); lon = np.radians(np.asarray(lon, float)); dl = lat[:, None] - lat[None]; dn = lon[:, None] - lon[None]
    a = np.sin(dl / 2) ** 2 + np.cos(lat)[:, None] * np.cos(lat)[None] * np.sin(dn / 2) ** 2; return 2 * 6371.0 * np.arcsin(np.sqrt(a))
def route_len(D, r): return float(sum(D[a, b] for a, b in zip([0] + list(r), list(r) + [0]))) if len(r) else 0.0
def total_len(D, routes): return float(sum(route_len(D, r) for r in routes))
def feasible(q, Q, routes, n): seen = sorted(c for r in routes for c in r); return seen == list(range(1, n + 1)) and all(sum(q[c] for c in r) <= Q + 1e-9 for r in routes)

# ------------------------------------------------------------------ constructive heuristics
def savings_table(D):
    n = len(D) - 1; return sorted(((D[0, i] + D[0, j] - D[i, j], i, j) for i in range(1, n + 1) for j in range(i + 1, n + 1)), key=lambda t: (-t[0], t[1], t[2]))
def clarke_wright(D, q, Q, log=None):
    """parallel savings algorithm: start with one route per customer, merge the two routes with the largest saving s_ij = d0i + d0j - dij
    whenever i and j are end customers of different routes and the combined load fits the vehicle."""
    n = len(D) - 1; routes = {i: [i] for i in range(1, n + 1)}; where = {i: i for i in range(1, n + 1)}
    for s, i, j in savings_table(D):
        ri, rj = where[i], where[j]; note = ""
        if ri == rj: note = "same route"
        else:
            A, B = routes[ri], routes[rj]; load = sum(q[c] for c in A) + sum(q[c] for c in B)
            if load > Q: note = f"load {load} > {Q}"
            elif not ((A[0] == i or A[-1] == i) and (B[0] == j or B[-1] == j)): note = "not end customers"
            else:
                if A[-1] != i: A = A[::-1]
                if B[0] != j: B = B[::-1]
                new = A + B; routes[ri] = new; del routes[rj]
                for c in B: where[c] = ri
                note = "MERGE"
        if log is not None: log.append((s, i, j, note))
    return [r for r in routes.values()]
def sweep(P, q, Q):
    P = np.asarray(P, float); ang = np.arctan2(P[1:, 1] - P[0, 1], P[1:, 0] - P[0, 0]); order = list(np.argsort(ang) + 1); routes = []; cur = []; load = 0
    for c in order:
        if load + q[c] > Q: routes.append(cur); cur = []; load = 0
        cur.append(int(c)); load += q[c]
    if cur: routes.append(cur)
    return routes
def best_order(D, r):
    """optimal visiting order of one route (Held-Karp on the depot + its customers)"""
    r = list(r)
    if len(r) <= 2: return r if len(r) < 2 or D[0, r[0]] + D[r[0], r[1]] + D[r[1], 0] <= D[0, r[1]] + D[r[1], r[0]] + D[r[0], 0] else r[::-1]
    idx = [0] + r; sub = D[np.ix_(idx, idx)]; _, tour = held_karp(sub); k = tour.index(0); tour = tour[k:] + tour[:k]; seq = [idx[t] for t in tour[1:]]
    return seq if route_len(D, seq) <= route_len(D, seq[::-1]) else seq[::-1]

# ------------------------------------------------------------------ local search (relocate, swap, intra-route 2-opt)
def local_search(D, q, Q, routes):
    routes = [list(r) for r in routes if r]; improved = True
    while improved:
        improved = False; base = total_len(D, routes)
        for a in range(len(routes)):                                   # intra-route 2-opt
            r = routes[a]
            for i in range(len(r) - 1):
                for j in range(i + 1, len(r)):
                    nr = r[:i] + r[i:j + 1][::-1] + r[j + 1:]
                    if route_len(D, nr) < route_len(D, r) - 1e-9: routes[a] = nr; r = nr; improved = True
        for a in range(len(routes)):                                   # relocate one customer to any position of another route
            for pos, c in enumerate(list(routes[a])):
                for b in range(len(routes)):
                    if a == b or sum(q[x] for x in routes[b]) + q[c] > Q: continue
                    for k in range(len(routes[b]) + 1):
                        na = routes[a][:pos] + routes[a][pos + 1:]; nb = routes[b][:k] + [c] + routes[b][k:]
                        if route_len(D, na) + route_len(D, nb) < route_len(D, routes[a]) + route_len(D, routes[b]) - 1e-9: routes[a], routes[b] = na, nb; improved = True; break
                    if improved: break
                if improved: break
            if improved: break
        if improved: routes = [r for r in routes if r]; continue
        for a in range(len(routes)):                                   # swap two customers between routes
            for b in range(a + 1, len(routes)):
                for i, c in enumerate(routes[a]):
                    for j, d in enumerate(routes[b]):
                        if sum(q[x] for x in routes[a]) - q[c] + q[d] > Q or sum(q[x] for x in routes[b]) - q[d] + q[c] > Q: continue
                        na = routes[a][:i] + [d] + routes[a][i + 1:]; nb = routes[b][:j] + [c] + routes[b][j + 1:]
                        if route_len(D, na) + route_len(D, nb) < route_len(D, routes[a]) + route_len(D, routes[b]) - 1e-9: routes[a], routes[b] = na, nb; improved = True; break
                    if improved: break
                if improved: break
            if improved: break
        routes = [r for r in routes if r]
    return routes

# ------------------------------------------------------------------ exact methods
def cvrp_exact_dp(D, q, Q):
    """exact CVRP for n <= 13 by dynamic programming over subsets: cost of the best single route for every subset that fits, then the best partition."""
    n = len(D) - 1; N = 1 << n; INF = math.inf; dem = [0] * N
    for S in range(1, N): lb = (S & -S).bit_length() - 1; dem[S] = dem[S & (S - 1)] + q[lb + 1]
    g = [[INF] * n for _ in range(N)]
    for j in range(n): g[1 << j][j] = D[0, j + 1]
    best = [INF] * N; first = [None] * N
    for S in range(1, N):
        if dem[S] > Q: continue
        for j in range(n):
            if not S >> j & 1 or g[S][j] == INF: continue
            for k in range(n):
                if S >> k & 1: continue
                v = g[S][j] + D[j + 1, k + 1]; T = S | 1 << k
                if dem[T] <= Q and v < g[T][k]: g[T][k] = v
        best[S] = min(g[S][j] + D[j + 1, 0] for j in range(n) if S >> j & 1)
    F = [INF] * N; arg = [0] * N; F[0] = 0
    for S in range(1, N):
        low = S & -S; T = S
        while T:
            if T & low and best[T] < INF and F[S ^ T] + best[T] < F[S]: F[S] = F[S ^ T] + best[T]; arg[S] = T
            T = (T - 1) & S
    routes = []; S = N - 1
    while S:
        T = arg[S]; cs = [j + 1 for j in range(n) if T >> j & 1]; routes.append(best_order(D, cs)); S ^= T
    return float(F[N - 1]), routes
def cvrp_milp(D, q, Q, time_limit=60.0):
    """two-index formulation with load variables: u_j >= u_i + q_j - Q(1 - x_ij), q_i <= u_i <= Q (capacity-aware Miller-Tucker-Zemlin)"""
    n = len(D) - 1; idx = {}; k = 0
    for i in range(n + 1):
        for j in range(n + 1):
            if i != j: idx[(i, j)] = k; k += 1
    nx = k; nv = nx + n; c = np.zeros(nv)
    for (i, j), v in idx.items(): c[v] = D[i, j]
    rows = []; lb = []; ub = []; A = lil_matrix((2 * n + n * (n - 1), nv)); r = 0
    for j in range(1, n + 1):
        for i in range(n + 1):
            if i != j: A[r, idx[(i, j)]] = 1
        lb.append(1); ub.append(1); r += 1
    for i in range(1, n + 1):
        for j in range(n + 1):
            if i != j: A[r, idx[(i, j)]] = 1
        lb.append(1); ub.append(1); r += 1
    for i in range(1, n + 1):
        for j in range(1, n + 1):
            if i != j: A[r, nx + j - 1] = 1; A[r, nx + i - 1] = -1; A[r, idx[(i, j)]] = -Q; lb.append(q[j] - Q); ub.append(np.inf); r += 1
    A = A[:r].tocsr(); lo = np.concatenate([np.zeros(nx), [q[i] for i in range(1, n + 1)]]); hi = np.concatenate([np.ones(nx), np.full(n, Q)])
    res = milp(c, constraints=LinearConstraint(A, lb, ub), integrality=np.concatenate([np.ones(nx), np.zeros(n)]), bounds=Bounds(lo, hi), options=dict(time_limit=time_limit, mip_rel_gap=0.0))
    if res.x is None: return None, None, res
    succ = {}; 
    for (i, j), v in idx.items():
        if res.x[v] > .5: succ.setdefault(i, []).append(j)
    routes = []
    for s in succ.get(0, []):
        rt = [s]
        while succ.get(rt[-1], [0])[0] != 0: rt.append(succ[rt[-1]][0])
        routes.append(rt)
    return float(res.fun), routes, res

# ------------------------------------------------------------------ facility location
def ufl_cost(f, C, open_set): 
    open_set = list(open_set); return float(sum(f[j] for j in open_set) + C[open_set].min(0).sum()) if open_set else math.inf
def ufl_exact(f, C, strong=True, integer=True):
    """uncapacitated facility location: min sum f_j y_j + sum c_ji x_ji, each customer served once, x_ji <= y_j (strong) or sum_i x_ji <= n y_j (weak)."""
    m, n = C.shape; nv = m + m * n; c = np.concatenate([f, C.flatten()]); xi = lambda j, i: m + j * n + i; rows = []; lb = []; ub = []
    if strong: A = lil_matrix((n + m * n, nv))
    else: A = lil_matrix((n + m, nv))
    r = 0
    for i in range(n):
        for j in range(m): A[r, xi(j, i)] = 1
        lb.append(1); ub.append(1); r += 1
    if strong:
        for j in range(m):
            for i in range(n): A[r, xi(j, i)] = 1; A[r, j] = -1; lb.append(-np.inf); ub.append(0); r += 1
    else:
        for j in range(m):
            for i in range(n): A[r, xi(j, i)] = 1
            A[r, j] = -n; lb.append(-np.inf); ub.append(0); r += 1
    integrality = np.concatenate([np.ones(m) if integer else np.zeros(m), np.zeros(m * n)])
    res = milp(c, constraints=LinearConstraint(A.tocsr(), lb, ub), integrality=integrality, bounds=Bounds(np.zeros(nv), np.ones(nv)), options=dict(mip_rel_gap=0.0))
    y = res.x[:m]; return float(res.fun), [j for j in range(m) if y[j] > .5], res.x
def pmedian_exact(C, p):
    m, n = C.shape; nv = m + m * n; c = np.concatenate([np.zeros(m), C.flatten()]); xi = lambda j, i: m + j * n + i; A = lil_matrix((n + m * n + 1, nv)); lb = []; ub = []; r = 0
    for i in range(n):
        for j in range(m): A[r, xi(j, i)] = 1
        lb.append(1); ub.append(1); r += 1
    for j in range(m):
        for i in range(n): A[r, xi(j, i)] = 1; A[r, j] = -1; lb.append(-np.inf); ub.append(0); r += 1
    for j in range(m): A[r, j] = 1
    lb.append(p); ub.append(p)
    res = milp(c, constraints=LinearConstraint(A.tocsr(), lb, ub), integrality=np.concatenate([np.ones(m), np.zeros(m * n)]), bounds=Bounds(np.zeros(nv), np.ones(nv)), options=dict(mip_rel_gap=0.0))
    return float(res.fun), [j for j in range(m) if res.x[j] > .5]
def greedy_add(f, C):
    """greedy ADD: open the facility that lowers the total cost most until no facility improves it"""
    m = len(f); S = []; cur = math.inf; trace = []
    while True:
        cand = [(ufl_cost(f, C, S + [j]), j) for j in range(m) if j not in S]
        if not cand: break
        v, j = min(cand)
        if v >= cur - 1e-9: break
        S.append(j); cur = v; trace.append((j, v))
    return S, cur, trace
def swap_search(f, C, S):
    S = list(S); cur = ufl_cost(f, C, S); improved = True; m = len(f)
    while improved:
        improved = False
        for j in range(m):
            for k in list(S):
                if j in S: continue
                T = [x for x in S if x != k] + [j]; v = ufl_cost(f, C, T)
                if v < cur - 1e-9: S, cur, improved = T, v, True; break
            if improved: break
        if not improved:
            for k in list(S):
                if len(S) > 1:
                    T = [x for x in S if x != k]; v = ufl_cost(f, C, T)
                    if v < cur - 1e-9: S, cur, improved = T, v, True; break
    return S, cur

# ------------------------------------------------------------------ simulated annealing on routes (relocate / swap / intra-route reversal), start from any feasible solution
def sa_vrp(D, q, Q, routes, rng, iters=20000, T0=0.05, Tf=0.002):
    import math as _m
    R = [list(r) for r in routes if r]; cur = total_len(D, R); best = [list(r) for r in R]; bl = cur; dbar = float(D.sum() / (len(D) * (len(D) - 1)))
    loads = [sum(q[c] for c in r) for r in R]
    for it in range(iters):
        T = T0 * dbar * (Tf / T0) ** (it / max(iters - 1, 1)); mv = rng.integers(3); a = int(rng.integers(len(R)))
        if not R[a]: continue
        if mv == 0:                                                           # relocate
            b = int(rng.integers(len(R) + 1)); i = int(rng.integers(len(R[a]))); c = R[a][i]
            if b < len(R) and (b == a or loads[b] + q[c] > Q + 1e-9): continue
            na = R[a][:i] + R[a][i + 1:]
            if b == len(R): nb = [c]; old = route_len(D, R[a]); new = route_len(D, na) + route_len(D, nb)
            else: k = int(rng.integers(len(R[b]) + 1)); nb = R[b][:k] + [c] + R[b][k:]; old = route_len(D, R[a]) + route_len(D, R[b]); new = route_len(D, na) + route_len(D, nb)
            d = new - old
            if d <= 0 or rng.random() < _m.exp(-d / T):
                R[a] = na; loads[a] -= q[c]
                if b == len(R): R.append(nb); loads.append(q[c])
                else: R[b] = nb; loads[b] += q[c]
                cur += d
        elif mv == 1 and len(R) > 1:                                          # swap
            b = int(rng.integers(len(R)))
            if b == a or not R[b]: continue
            i = int(rng.integers(len(R[a]))); j = int(rng.integers(len(R[b]))); c, e = R[a][i], R[b][j]
            if loads[a] - q[c] + q[e] > Q + 1e-9 or loads[b] - q[e] + q[c] > Q + 1e-9: continue
            na = R[a][:i] + [e] + R[a][i + 1:]; nb = R[b][:j] + [c] + R[b][j + 1:]; d = route_len(D, na) + route_len(D, nb) - route_len(D, R[a]) - route_len(D, R[b])
            if d <= 0 or rng.random() < _m.exp(-d / T): R[a], R[b] = na, nb; loads[a] += q[e] - q[c]; loads[b] += q[c] - q[e]; cur += d
        elif len(R[a]) > 1:                                                   # reverse a segment inside a route
            i, j = sorted(int(x) for x in rng.integers(len(R[a]), size=2))
            if i == j: continue
            na = R[a][:i] + R[a][i:j + 1][::-1] + R[a][j + 1:]; d = route_len(D, na) - route_len(D, R[a])
            if d <= 0 or rng.random() < _m.exp(-d / T): R[a] = na; cur += d
        if cur < bl - 1e-9: bl = cur; best = [list(r) for r in R if r]
        if it % 500 == 0:
            keep = [k for k, r in enumerate(R) if r]; R = [R[k] for k in keep]; loads = [loads[k] for k in keep]
    return best, bl
