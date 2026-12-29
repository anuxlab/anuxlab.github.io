import random, math
from itertools import combinations

def vc_branch(edges, k, stats):                    # bounded search tree: O(2^k) leaves
    stats[0] += 1
    if not edges: return set()
    if k == 0: return None
    u, v = edges[0]                                # some endpoint of every edge must be in the cover
    for w in (u, v):
        rest = [e for e in edges if w not in e]
        sol = vc_branch(rest, k - 1, stats)
        if sol is not None: return sol | {w}
    return None

def buss_kernel(edges, k):                         # returns (forced, kernel edges, k') or None for "no"
    forced, edges = set(), list(edges)
    while True:
        deg = {}
        for u, v in edges: deg[u] = deg.get(u, 0) + 1; deg[v] = deg.get(v, 0) + 1
        big = next((x for x, d in deg.items() if d > k - len(forced)), None)
        if big is None: break
        forced.add(big); edges = [e for e in edges if big not in e]   # degree > k': must be in any cover
        if len(forced) > k: return None
    kk = k - len(forced)
    if len(edges) > kk * kk if kk else bool(edges): return None       # k' vertices of degree <= k' cover <= k'^2 edges
    return forced, edges, kk

def colorful_path(adj, k, colour):                 # DP over (colour set, end vertex)
    reach = {(1 << colour[v], v) for v in adj}
    for _ in range(k - 1):
        reach = {(m | 1 << colour[w], w) for m, v in reach for w in adj[v] if not m >> colour[w] & 1}
    return bool(reach)

def color_coding(adj, k, trials, rng):             # Monte Carlo: finds a k-vertex path if one exists
    for t in range(1, trials + 1):
        if colorful_path(adj, k, {v: rng.randrange(k) for v in adj}): return t
    return None

C6 = [(1, 2), (2, 3), (3, 4), (4, 5), (5, 6), (6, 1)]
for k in (2, 3):
    st = [0]; print(f"vertex cover of C6, k={k}:", vc_branch(C6, k, st), "| search-tree nodes:", st[0], "| bound 2^(k+1)-1 =", 2 ** (k + 1) - 1)
star = [(0, i) for i in range(1, 7)] + [(10, 11)]
print("Buss kernel, star K1,6 + one edge, k=2:", buss_kernel(star, 2))
print("Buss kernel, 5 disjoint edges, k=2:", buss_kernel([(1, 2), (3, 4), (5, 6), (7, 8), (9, 10)], 2))
k = 5; print(f"k!/k^k for k=5: {math.factorial(k)/k**k:.4f} | e^-k = {math.exp(-k):.4f}")
path = {i: [j for j in (i - 1, i + 1) if 0 <= j < 12] for i in range(12)}
starg = {0: list(range(1, 7)), **{i: [0] for i in range(1, 7)}}
rng = random.Random(11)
print("color coding, graph with a 5-vertex path found after trials:", color_coding(path, 5, 400, rng) is not None,
      "| star has no 4-vertex path, found:", color_coding(starg, 4, 400, rng) is not None)
n = 10**4; print(f"n={n}, k=10: 2^k*n = {2**10*n:.2e}  vs  n^k = {float(n)**10:.2e}")
