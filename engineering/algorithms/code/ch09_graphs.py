import heapq, math, random
from collections import deque, defaultdict

# ---------------- traversal: BFS levels, DFS times and edge classes, topological order
def bfs(adj, s):
    d, q, order = {s: 0}, deque([s]), []
    while q:
        u = q.popleft(); order.append(u)
        for v in adj[u]:
            if v not in d: d[v] = d[u] + 1; q.append(v)
    return d, order
def dfs_all(adj):
    t, disc, fin, cls, color = [0], {}, {}, {}, {}
    def go(u):
        t[0] += 1; disc[u] = t[0]; color[u] = "g"
        for v in adj[u]:
            if v not in color: cls[(u, v)] = "tree"; go(v)
            elif color[v] == "g": cls[(u, v)] = "back"
            else: cls[(u, v)] = "forward" if disc[u] < disc[v] else "cross"
        color[u] = "b"; t[0] += 1; fin[u] = t[0]
    for u in sorted(adj):
        if u not in color: go(u)
    return disc, fin, cls
def kahn(adj):
    indeg = {u: 0 for u in adj}
    for u in adj:
        for v in adj[u]: indeg[v] += 1
    q, out = deque(sorted(u for u in adj if not indeg[u])), []
    while q:
        u = q.popleft(); out.append(u)
        for v in adj[u]:
            indeg[v] -= 1
            if not indeg[v]: q.append(v)
    return out if len(out) == len(adj) else None

# ---------------- weighted graphs: Dijkstra, Prim, Kruskal
def dijkstra(adj, s):                          # adj[u] = [(v, w)]
    d, pq, done, order = {s: 0}, [(0, s)], set(), []
    while pq:
        du, u = heapq.heappop(pq)
        if u in done: continue
        done.add(u); order.append((u, du))
        for v, w in adj[u]:
            if du + w < d.get(v, math.inf): d[v] = du + w; heapq.heappush(pq, (du + w, v))
    return d, order
def prim(adj, s):
    seen, pq, tot, edges = {s}, [(w, s, v) for v, w in adj[s]], 0, []
    heapq.heapify(pq)
    while pq:
        w, u, v = heapq.heappop(pq)
        if v in seen: continue
        seen.add(v); tot += w; edges.append((u, v, w))
        for x, wx in adj[v]:
            if x not in seen: heapq.heappush(pq, (wx, v, x))
    return tot, edges
def kruskal(nodes, E):
    p = {x: x for x in nodes}
    def f(x):
        while p[x] != x: p[x] = p[p[x]]; x = p[x]
        return x
    tot, log = 0, []
    for w, u, v in sorted(E):
        a, b = f(u), f(v)
        if a != b: p[a] = b; tot += w; log.append((u, v, w, "add"))
        else: log.append((u, v, w, "skip (cycle)"))
    return tot, log

# ---------------- connectivity: Kosaraju SCC, bridges and articulation points
def scc(adj):
    seen, order = set(), []
    def go(u):
        seen.add(u)
        for v in adj[u]:
            if v not in seen: go(v)
        order.append(u)
    for u in sorted(adj):
        if u not in seen: go(u)
    radj = defaultdict(list)
    for u in adj:
        for v in adj[u]: radj[v].append(u)
    comp, comps = {}, []
    def go2(u, c):
        comp[u] = c; comps[c].append(u)
        for v in radj[u]:
            if v not in comp: go2(v, c)
    for u in reversed(order):
        if u not in comp: comps.append([]); go2(u, len(comps) - 1)
    return [sorted(c) for c in comps]
def bridges_and_cuts(adj):
    t, disc, low, br, cuts = [0], {}, {}, [], set()
    def go(u, parent):
        t[0] += 1; disc[u] = low[u] = t[0]; kids = 0
        for v in adj[u]:
            if v == parent: continue
            if v in disc: low[u] = min(low[u], disc[v])
            else:
                kids += 1; go(v, u); low[u] = min(low[u], low[v])
                if low[v] > disc[u]: br.append(tuple(sorted((u, v))))
                if parent is not None and low[v] >= disc[u]: cuts.add(u)
        if parent is None and kids > 1: cuts.add(u)
    for u in sorted(adj):
        if u not in disc: go(u, None)
    return sorted(br), sorted(cuts), disc, low

# ---------------- maximum flow: Edmonds-Karp (BFS) and Ford-Fulkerson with DFS, min cut
def max_flow(cap, s, t, bfs_paths=True, prefer=None):   # prefer: paths an adversary tries first (to show why path choice matters)
    R = defaultdict(lambda: defaultdict(int))
    for u in cap:
        for v, c in cap[u].items(): R[u][v] += c; R[v][u] += 0
    flow, log = 0, []
    def find():
        par = {s: None}
        for pth in (prefer or []):
            if all(R[pth[i]][pth[i + 1]] > 0 for i in range(len(pth) - 1)):
                return {pth[i + 1]: pth[i] for i in range(len(pth) - 1)} | {s: None}
        if bfs_paths:
            q = deque([s])
            while q and t not in par:
                u = q.popleft()
                for v in R[u]:
                    if R[u][v] > 0 and v not in par: par[v] = u; q.append(v)
        else:
            st = [s]
            while st and t not in par:
                u = st.pop()
                for v in sorted(R[u], reverse=True):
                    if R[u][v] > 0 and v not in par: par[v] = u; st.append(v)
        return par if t in par else None
    while True:
        par = find()
        if par is None: break
        path, v = [], t
        while par[v] is not None: path.append(v); v = par[v]
        path.append(s); path.reverse(); b = min(R[path[i]][path[i + 1]] for i in range(len(path) - 1))
        for i in range(len(path) - 1): R[path[i]][path[i + 1]] -= b; R[path[i + 1]][path[i]] += b
        flow += b; log.append((path, b))
    S, q = {s}, deque([s])
    while q:
        u = q.popleft()
        for v in R[u]:
            if R[u][v] > 0 and v not in S: S.add(v); q.append(v)
    cut = [(u, v, c) for u in cap for v, c in cap[u].items() if u in S and v not in S]
    return flow, log, S, cut

# ---------------- matching: Kuhn's augmenting paths, Hall violator, Gale-Shapley
def kuhn(L, adj):
    match, log = {}, []
    def try_(u, seen):
        for v in adj[u]:
            if v in seen: continue
            seen.add(v)
            if v not in match or try_(match[v], seen): match[v] = u; return True
        return False
    for u in L: log.append((u, try_(u, set())))
    return {u: v for v, u in match.items()}, log
def hall_violator(L, adj):
    from itertools import combinations
    for k in range(1, len(L) + 1):
        for S in combinations(L, k):
            N = set().union(*(adj[u] for u in S))
            if len(N) < len(S): return S, sorted(N)
    return None
def gale_shapley(men, women):
    free, nxt, eng, props = list(men), {m: 0 for m in men}, {}, 0
    rank = {w: {m: i for i, m in enumerate(women[w])} for w in women}
    while free:
        m = free.pop(0); w = men[m][nxt[m]]; nxt[m] += 1; props += 1
        if w not in eng: eng[w] = m
        elif rank[w][m] < rank[w][eng[w]]: free.append(eng[w]); eng[w] = m
        else: free.append(m)
    return {m: w for w, m in eng.items()}, props

if __name__ == "__main__":
    U = {"A": ["B", "C"], "B": ["A", "D", "E"], "C": ["A", "F"], "D": ["B"], "E": ["B", "F"], "F": ["C", "E"]}
    print("BFS from A:", bfs(U, "A"))
    D = {"u": ["v", "w"], "v": ["x"], "w": ["v", "x"], "x": ["y"], "y": ["v"], "z": ["y", "x"]}
    disc, fin, cls = dfs_all(D); print("DFS times (disc/fin):", {k: (disc[k], fin[k]) for k in sorted(disc)}); print("edge classes:", cls)
    print("topological order of a DAG:", kahn({"shirt": ["tie", "belt"], "tie": ["jacket"], "pants": ["belt", "shoes"], "belt": ["jacket"], "socks": ["shoes"], "shoes": [], "jacket": []}), "| cyclic graph:", kahn({"a": ["b"], "b": ["c"], "c": ["a"]}))
    W = {"A": [("B", 7), ("D", 5)], "B": [("A", 7), ("C", 8), ("D", 9), ("E", 7)], "C": [("B", 8), ("E", 5)], "D": [("A", 5), ("B", 9), ("E", 15), ("F", 6)],
         "E": [("B", 7), ("C", 5), ("D", 15), ("F", 8), ("G", 9)], "F": [("D", 6), ("E", 8), ("G", 11)], "G": [("E", 9), ("F", 11)]}
    d, order = dijkstra(W, "A"); print("Dijkstra from A, extraction order:", order, "| distances:", d)
    print("Prim from A:", prim(W, "A"))
    E = sorted({(w, min(u, v), max(u, v)) for u in W for v, w in W[u]}); tot, log = kruskal(list(W), E); print("Kruskal total:", tot); [print("   ", l) for l in log]
    neg = {"s": [("a", 1), ("b", 3)], "a": [("c", 1)], "b": [("a", -5)], "c": []}; dn = dijkstra(neg, "s")[0]; print("Dijkstra with a negative edge: d[a] =", dn["a"], "| d[c] =", dn["c"], "| true: a = 3 + (-5) = -2, c = -2 + 1 = -1")
    G8 = {"a": ["b"], "b": ["c", "e", "f"], "c": ["d", "g"], "d": ["c", "h"], "e": ["a", "f"], "f": ["g"], "g": ["f", "h"], "h": ["h"]}; print("SCCs (Kosaraju):", scc(G8))
    H = {"1": ["2", "3"], "2": ["1", "3"], "3": ["1", "2", "4"], "4": ["3", "5"], "5": ["4", "6", "7"], "6": ["5", "7"], "7": ["5", "6"]}; br, cu, _, _ = bridges_and_cuts(H); print("bridges:", br, "| articulation points:", cu)
    cap = {"s": {"a": 16, "c": 13}, "a": {"b": 12}, "c": {"a": 4, "d": 14}, "b": {"c": 9, "t": 20}, "d": {"b": 7, "t": 4}, "t": {}}
    f, log, S, cut = max_flow(cap, "s", "t"); print("Edmonds-Karp max flow:", f, "| augmenting paths:", [(" > ".join(p), b) for p, b in log]); print("min cut S side:", sorted(S), "| cut edges:", cut, "| capacity", sum(c for _, _, c in cut))
    for C in (10, 100, 1000):
        bad = {"s": {"a": C, "b": C}, "a": {"b": 1, "t": C}, "b": {"t": C}, "t": {}}
        adv = max_flow(bad, "s", "t", True, prefer=[["s", "a", "b", "t"], ["s", "b", "a", "t"]]); print(f"pathological network C={C}: Ford-Fulkerson with adversarial paths = {len(adv[1])} augmentations, Edmonds-Karp (shortest paths) = {len(max_flow(bad, 's', 't', True)[1])}, flow = {adv[0]}")
    Lm = ["w1", "w2", "w3", "w4"]; A = {"w1": ["t1", "t2"], "w2": ["t1"], "w3": ["t2", "t3"], "w4": ["t3"]}; m, lg = kuhn(Lm, A); print("Kuhn matching:", m, "| steps:", lg, "| size", len(m))
    A2 = {"w1": ["t1"], "w2": ["t1"], "w3": ["t1", "t2"], "w4": ["t3"]}; m2, _ = kuhn(Lm, A2); print("no perfect matching:", m2, "| Hall violator:", hall_violator(Lm, A2))
    men = {"A": ["x", "y", "z"], "B": ["y", "x", "z"], "C": ["x", "y", "z"]}; women = {"x": ["B", "A", "C"], "y": ["A", "B", "C"], "z": ["A", "B", "C"]}; print("Gale-Shapley:", gale_shapley(men, women))
    print("Koenigsberg degrees:", [3, 3, 3, 5], "-> odd-degree vertices:", 4, "-> no Euler trail")
