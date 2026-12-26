from itertools import combinations, product

def verify(clauses, assign):                 # the NP certificate check: polynomial time
    return all(any(assign[abs(l)] == (l > 0) for l in c) for c in clauses)

def brute_sat(clauses, n):                   # 2^n assignments
    for bits in product([False, True], repeat=n):
        assign = dict(enumerate(bits, 1))
        if verify(clauses, assign):
            return assign
    return None

def sat_to_independent_set(clauses):         # the reduction: (graph, target size k)
    nodes = [(i, l) for i, c in enumerate(clauses) for l in c]
    edges = [(a, b) for a, b in combinations(nodes, 2)
             if a[0] == b[0] or a[1] == -b[1]]   # same clause, or complementary literals
    return nodes, edges, len(clauses)

def has_independent_set(nodes, edges, k):    # brute force
    bad = set(edges)
    return any(all((a, b) not in bad for a, b in combinations(s, 2))
               for s in combinations(nodes, k))

sat = [(1, 2, -3), (-1, -2, 3), (1, -2, 3)]
unsat = [(1,), (-1,)]
m = brute_sat(sat, 3)
print(m, verify(sat, m))
print(brute_sat(unsat, 1))
print(has_independent_set(*sat_to_independent_set(sat)),
      has_independent_set(*sat_to_independent_set(unsat)))
