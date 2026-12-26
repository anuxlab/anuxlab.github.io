import heapq
from collections import deque

G = {"A": {"B": 4, "C": 1}, "B": {"D": 1}, "C": {"B": 2, "D": 5}, "D": {}}

def dijkstra(g, s):                      # non-negative weights
    dist, pq = {s: 0}, [(0, s)]
    while pq:
        d, u = heapq.heappop(pq)
        if d > dist[u]:
            continue                     # stale entry
        for v, w in g[u].items():
            if d + w < dist.get(v, float("inf")):
                dist[v] = d + w
                heapq.heappush(pq, (d + w, v))
    return dist

def topo(g):                             # Kahn
    indeg = {u: 0 for u in g}
    for u in g:
        for v in g[u]: indeg[v] += 1
    q, order = deque(u for u in g if not indeg[u]), []
    while q:
        u = q.popleft(); order.append(u)
        for v in g[u]:
            indeg[v] -= 1
            if not indeg[v]: q.append(v)
    return order                         # shorter than g if there is a cycle

def max_flow(g, s, t):                   # Edmonds-Karp
    r = {u: {} for u in g}
    for u in g:
        for v, c in g[u].items():
            r[u][v] = r[u].get(v, 0) + c
            r[v].setdefault(u, 0)
    flow = 0
    while True:
        par, q = {s: None}, deque([s])
        while q and t not in par:
            u = q.popleft()
            for v, c in r[u].items():
                if c and v not in par:
                    par[v] = u; q.append(v)
        if t not in par:
            return flow
        path, v = [], t
        while par[v] is not None:
            path.append((par[v], v)); v = par[v]
        f = min(r[u][v] for u, v in path)
        for u, v in path:
            r[u][v] -= f; r[v][u] += f
        flow += f

print(dijkstra(G, "A"))
print(topo(G))
print(max_flow(G, "A", "D"))
