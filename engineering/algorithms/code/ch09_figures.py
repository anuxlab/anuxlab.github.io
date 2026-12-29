import numpy as np, matplotlib, random, heapq, sys; matplotlib.use("Agg")
import matplotlib.pyplot as plt
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent)); from ch09_graphs import max_flow
out = Path(__file__).resolve().parent.parent / "images"; random.seed(3)
Cs = [10, 30, 100, 300, 1000, 3000]; ff, ek = [], []
for C in Cs:
    bad = {"s": {"a": C, "b": C}, "a": {"b": 1, "t": C}, "b": {"t": C}, "t": {}}
    ff.append(len(max_flow(bad, "s", "t", True, prefer=[["s", "a", "b", "t"], ["s", "b", "a", "t"]])[1])); ek.append(len(max_flow(bad, "s", "t", True)[1]))
def graph(n, m):
    E = set()
    while len(E) < m: u, v = random.sample(range(n), 2); E.add((u, v, random.randint(1, 20)))
    return list(E)
ns = [100, 200, 400, 800, 1600]; dj, bf = [], []
for n in ns:
    E = graph(n, 4 * n); adj = {i: [] for i in range(n)}
    for u, v, w in E: adj[u].append((v, w))
    d = {0: 0}; pq = [(0, 0)]; done = set(); relax = 0
    while pq:
        du, u = heapq.heappop(pq)
        if u in done: continue
        done.add(u)
        for v, w in adj[u]:
            relax += 1
            if du + w < d.get(v, 1e18): d[v] = du + w; heapq.heappush(pq, (du + w, v))
    dj.append(relax)
    dist = {0: 0}; rounds = 0; relax = 0
    for _ in range(n - 1):
        ch = False; rounds += 1
        for u, v, w in E:
            relax += 1
            if u in dist and dist[u] + w < dist.get(v, 1e18): dist[v] = dist[u] + w; ch = True
        if not ch: break
    bf.append(relax)
fig, (a1, a2) = plt.subplots(1, 2, figsize=(9.6, 3.7))
a1.loglog(Cs, ff, "o-", ms=3, label="Ford-Fulkerson, adversarial paths (2C)"); a1.loglog(Cs, ek, "s-", ms=3, label="Edmonds-Karp, shortest paths (always 2)")
a1.set(xlabel="capacity C of the four large edges", ylabel="augmenting paths", title="Max flow: the choice of augmenting path matters"); a1.title.set_fontsize(9); a1.legend(fontsize=7.5); a1.grid(alpha=.3)
a2.loglog(ns, dj, "o-", ms=3, label="Dijkstra (edge relaxations)"); a2.loglog(ns, bf, "s-", ms=3, label="Bellman-Ford (stops when stable)")
a2.set(xlabel="vertices n (edges m = 4n)", ylabel="edge relaxations", title="Shortest paths on random sparse graphs"); a2.title.set_fontsize(9); a2.legend(fontsize=7.5); a2.grid(alpha=.3)
fig.tight_layout(); fig.savefig(out / "ch09_graphs.png", dpi=140); print("fig ok", ff, ek, dj, bf)
