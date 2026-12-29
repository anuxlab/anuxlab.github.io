import random

def quickselect(a, k):                       # k-th smallest, k from 0; Las Vegas
    p = random.choice(a)
    lo = [x for x in a if x < p]
    eq = [x for x in a if x == p]
    if k < len(lo):
        return quickselect(lo, k)
    if k < len(lo) + len(eq):
        return p
    return quickselect([x for x in a if x > p], k - len(lo) - len(eq))

def reservoir(stream, k):                    # uniform k-sample in one pass
    res = []
    for i, x in enumerate(stream):
        if i < k:
            res.append(x)
        else:
            j = random.randint(0, i)         # inclusive
            if j < k:
                res[j] = x
    return res

def karger(edges, n):                        # one random contraction run
    parent = list(range(n))
    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    comps = n
    while comps > 2:
        u, v = random.choice(edges)
        ru, rv = find(u), find(v)
        if ru != rv:
            parent[ru] = rv
            comps -= 1
    return sum(find(u) != find(v) for u, v in edges)

random.seed(7)
print(quickselect([9, 1, 8, 2, 7, 3, 6, 4, 5], 4))
s = reservoir(range(1000), 5)
print(len(s), len(set(s)), all(0 <= x < 1000 for x in s))
# two 4-cliques joined by 2 edges: the minimum cut is 2
K = lambda base: [(base + i, base + j) for i in range(4) for j in range(i + 1, 4)]
edges = K(0) + K(4) + [(0, 4), (3, 7)]
print(min(karger(edges, 8) for _ in range(100)))
