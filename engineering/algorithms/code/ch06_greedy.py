import heapq, math, random
from itertools import combinations, permutations

# ---------------- interval scheduling: four greedy rules (half-open [s, f))
def pick(intervals, key):
    chosen = []
    for s, f in sorted(intervals, key=key):
        if all(f <= a or s >= b for a, b in chosen): chosen.append((s, f))
    return sorted(chosen)
RULES = {"earliest finish": lambda iv: (iv[1], iv[0]), "earliest start": lambda iv: (iv[0], iv[1]), "shortest": lambda iv: (iv[1] - iv[0], iv[0])}
def fewest_conflicts(iv):
    c = lambda x: sum(1 for y in iv if y != x and x[0] < y[1] and y[0] < x[1]); return lambda x: (c(x), x[1])
def max_overlap(iv):                                   # interval partitioning: depth = rooms needed
    ev = sorted([(s, 1) for s, f in iv] + [(f, -1) for s, f in iv], key=lambda e: (e[0], e[1])); cur = best = 0
    for _, d in ev: cur += d; best = max(best, cur)
    return best

# ---------------- minimising maximum lateness (EDF) and total completion time (SPT)
def max_lateness(jobs):                                # jobs = [(processing, deadline)] in the given order
    t, worst = 0, float("-inf")
    for p, d in jobs: t += p; worst = max(worst, t - d)
    return worst
def total_completion(ps):
    t = tot = 0
    for p in ps: t += p; tot += t
    return tot

# ---------------- knapsack
def frac_knapsack(items, cap):                         # (value, weight)
    tot = 0
    for v, w in sorted(items, key=lambda x: x[0] / x[1], reverse=True):
        take = min(w, cap); tot += v * take / w; cap -= take
    return tot
def ratio_greedy_01(items, cap):
    tot = 0
    for v, w in sorted(items, key=lambda x: x[0] / x[1], reverse=True):
        if w <= cap: tot += v; cap -= w
    return tot
def dp_01(items, cap):
    best = [0] * (cap + 1)
    for v, w in items:
        for c in range(cap, w - 1, -1): best[c] = max(best[c], best[c - w] + v)
    return best[cap]

# ---------------- Huffman coding
def huffman(freq):                                     # {symbol: weight} -> {symbol: code}
    h = [(w, i, s) for i, (s, w) in enumerate(freq.items())]; heapq.heapify(h); n = len(h)
    while len(h) > 1:
        a, b = heapq.heappop(h), heapq.heappop(h); n += 1; heapq.heappush(h, (a[0] + b[0], n, (a[2], b[2])))
    codes = {}
    def walk(t, pre):
        if isinstance(t, tuple): walk(t[0], pre + "0"); walk(t[1], pre + "1")
        else: codes[t] = pre or "0"
    walk(h[0][2], ""); return codes

# ---------------- matroid greedy on the graphic matroid = Kruskal
def kruskal(n, edges):                                 # (w, u, v) -> (weight, edges)
    p = list(range(n))
    def f(x):
        while p[x] != x: p[x] = p[p[x]]; x = p[x]
        return x
    tot, used = 0, []
    for w, u, v in sorted(edges):
        a, b = f(u), f(v)
        if a != b: p[a] = b; tot += w; used.append((u, v, w))
    return tot, used
def brute_mst(n, edges):
    best = float("inf")
    for sub in combinations(edges, n - 1):
        p = list(range(n))
        def f(x):
            while p[x] != x: x = p[x]
            return x
        ok = True
        for w, u, v in sub:
            a, b = f(u), f(v)
            if a == b: ok = False; break
            p[a] = b
        if ok: best = min(best, sum(e[0] for e in sub))
    return best

# ---------------- set cover: greedy vs the classic bad instance; coin change
def greedy_set_cover(universe, sets):
    left, chosen = set(universe), []
    while left:
        i = max(range(len(sets)), key=lambda i: len(sets[i] & left)); chosen.append(i); left -= sets[i]
    return chosen
def bad_instance(k):                                   # blocks of size 2,4,...,2^k, two halves A and B
    blocks, e = [], 0
    for j in range(1, k + 1): blocks.append(list(range(e, e + 2 ** j))); e += 2 ** j
    A = {x for b in blocks for x in b[: len(b) // 2]}; B = {x for b in blocks for x in b[len(b) // 2:]}
    return set(range(e)), [set(b) for b in blocks] + [A, B]
def coin_greedy(coins, amt):
    n = 0
    for c in sorted(coins, reverse=True): n += amt // c; amt %= c
    return n
def coin_dp(coins, amt):
    best = [0] + [10 ** 9] * amt
    for a in range(1, amt + 1): best[a] = min((best[a - c] + 1 for c in coins if c <= a), default=10 ** 9)
    return best[amt]
def canonical(coins):                                  # Kozen-Zaks: a counterexample, if any, is below c[-2] + c[-1]
    cs = sorted(coins); lim = cs[-2] + cs[-1] if len(cs) > 1 else 1
    return next((a for a in range(1, lim) if coin_greedy(coins, a) != coin_dp(coins, a)), None)

if __name__ == "__main__":
    iv = [(1, 4), (3, 5), (0, 6), (5, 7), (8, 9), (5, 9)]
    for name, key in list(RULES.items()) + [("fewest conflicts", fewest_conflicts(iv))]: print(f"interval scheduling, {name:16s}:", pick(iv, key))
    random.seed(8); worse = {k: 0 for k in ("earliest start", "shortest", "fewest conflicts")}; tot = {k: 0 for k in list(RULES) + ["fewest conflicts"]}
    for _ in range(500):
        I = [(s, s + random.randint(1, 8)) for s in (random.randint(0, 40) for _ in range(30))]
        o = len(pick(I, RULES["earliest finish"]))
        for k, key in list(RULES.items()) + [("fewest conflicts", fewest_conflicts(I))]:
            c = len(pick(I, key)); tot[k] += c
            if k in worse and c < o: worse[k] += 1
    print("500 random instances (30 intervals): mean selected", {k: round(v / 500, 2) for k, v in tot.items()}, "| rule worse than earliest-finish in", worse)
    print("rooms needed for", iv, "=", max_overlap(iv))
    J = [(1, 10), (2, 3), (3, 5)]
    edf = sorted(J, key=lambda j: j[1]); spt = sorted(J, key=lambda j: j[0]); worst = max(permutations(J), key=max_lateness)
    print("max lateness: EDF", max_lateness(edf), "| SPT", max_lateness(spt), "| worst order", max_lateness(worst), "| best of all orders", min(max_lateness(o) for o in permutations(J)))
    print("total completion time for processing times [3,1,2]: given order", total_completion([3, 1, 2]), "| SPT", total_completion(sorted([3, 1, 2])), "| longest first", total_completion(sorted([3, 1, 2], reverse=True)))
    items = [(60, 10), (100, 20), (120, 30)]
    print("knapsack cap 50: fractional", frac_knapsack(items, 50), "| 0/1 ratio-greedy", ratio_greedy_01(items, 50), "| 0/1 optimum", dp_01(items, 50))
    adv = [(2, 1), (100, 100)]; print("adversarial 0/1, cap 100: ratio-greedy", ratio_greedy_01(adv, 100), "| optimum", dp_01(adv, 100), "| max(greedy, best single item)", max(ratio_greedy_01(adv, 100), max(v for v, w in adv if w <= 100)))
    fr = {"a": 45, "b": 13, "c": 12, "d": 16, "e": 9, "f": 5}; cd = huffman(fr); T = sum(fr.values())
    print("Huffman codes:", dict(sorted(cd.items())), "| lengths", {s: len(c) for s, c in sorted(cd.items())})
    print("  total bits per 100 symbols:", sum(fr[s] * len(cd[s]) for s in fr), "| fixed 3-bit:", 3 * T, "| entropy bound:", round(sum(w / T * math.log2(T / w) for w in fr.values()) * T, 1), "| Kraft sum:", sum(2 ** -len(c) for c in cd.values()))
    E = [(4, 0, 1), (8, 0, 2), (11, 1, 2), (8, 1, 3), (7, 2, 4), (1, 2, 5), (2, 3, 4), (6, 4, 5), (4, 3, 5)]
    print("matroid greedy (Kruskal) MST weight:", kruskal(6, E)[0], "| brute force over all 5-edge subsets:", brute_mst(6, E), "| edges:", kruskal(6, E)[1])
    for k in (3, 5, 8):
        U, S = bad_instance(k); print(f"set cover bad instance k={k}: n={len(U)}, greedy uses {len(greedy_set_cover(U, S))} sets, optimum 2, H_n = {sum(1/i for i in range(1, len(U)+1)):.2f}")
    print("coins {1,3,4}, amount 6: greedy", coin_greedy([1, 3, 4], 6), "coins | optimal", coin_dp([1, 3, 4], 6), "| smallest counterexample", canonical([1, 3, 4]))
    for cs in ([1, 5, 10, 25], [1, 5, 10, 20, 25], [1, 2, 5, 10], [1, 4, 6]): print("  coin system", cs, "-> smallest amount where greedy fails:", canonical(cs))
