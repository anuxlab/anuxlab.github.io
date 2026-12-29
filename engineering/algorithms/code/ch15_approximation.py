def vertex_cover_2approx(edges):             # endpoints of a maximal matching
    cover = set()
    for u, v in edges:
        if u not in cover and v not in cover:
            cover |= {u, v}
    return cover

def greedy_set_cover(universe, sets):        # most new elements first
    left, chosen = set(universe), []
    while left:
        i = max(range(len(sets)), key=lambda i: len(sets[i] & left))
        if not sets[i] & left:
            raise ValueError("not coverable")
        chosen.append(i)
        left -= sets[i]
    return chosen

def knapsack_fptas(items, cap, eps):         # (value, weight); value >= (1-eps) * OPT
    n, vmax = len(items), max(v for v, w in items if w <= cap)
    K = eps * vmax / n                       # scaling factor
    best = {0: (0, 0)}                       # scaled value -> (weight, true value)
    for v, w in items:
        sv = int(v / K)
        for s, (cw, tv) in list(best.items()):
            ns, nw = s + sv, cw + w
            if nw <= cap and (ns not in best or nw < best[ns][0]):
                best[ns] = (nw, tv + v)
    return max(tv for _, tv in best.values())

path = [(1, 2), (2, 3), (3, 4)]
print(sorted(vertex_cover_2approx(path)))
print(greedy_set_cover(range(1, 7), [{1, 2, 3, 4}, {3, 4, 5}, {5, 6}, {1, 2}]))
print(knapsack_fptas([(60, 10), (100, 20), (120, 30)], 50, 0.1))
