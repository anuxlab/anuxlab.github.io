import math
from functools import lru_cache
from itertools import combinations

# ---------------- overlapping subproblems: Fibonacci
def fib_naive_calls(n):
    return 1 if n < 2 else fib_naive_calls(n - 1) + fib_naive_calls(n - 2) + 1
def fib_memo_calls(n):
    seen, calls = {}, [0]
    def f(k):
        calls[0] += 1
        if k < 2: return k
        if k not in seen: seen[k] = f(k - 1) + f(k - 2)
        return seen[k]
    f(n); return calls[0]

# ---------------- 0/1 knapsack with traceback
def knapsack_table(items, cap):
    K = [[0] * (cap + 1) for _ in range(len(items) + 1)]
    for i, (v, w) in enumerate(items, 1):
        for c in range(cap + 1):
            K[i][c] = K[i - 1][c]
            if w <= c: K[i][c] = max(K[i][c], K[i - 1][c - w] + v)
    take, c = [], cap
    for i in range(len(items), 0, -1):
        if K[i][c] != K[i - 1][c]: take.append(i); c -= items[i - 1][1]
    return K, sorted(take)

# ---------------- LCS and edit distance with tables
def lcs(x, y):
    L = [[0] * (len(y) + 1) for _ in range(len(x) + 1)]
    for i in range(1, len(x) + 1):
        for j in range(1, len(y) + 1):
            L[i][j] = L[i - 1][j - 1] + 1 if x[i - 1] == y[j - 1] else max(L[i - 1][j], L[i][j - 1])
    s, i, j = "", len(x), len(y)
    while i and j:
        if x[i - 1] == y[j - 1]: s = x[i - 1] + s; i -= 1; j -= 1
        elif L[i - 1][j] >= L[i][j - 1]: i -= 1
        else: j -= 1
    return L, s
def edit(x, y):
    D = [[0] * (len(y) + 1) for _ in range(len(x) + 1)]
    for i in range(len(x) + 1): D[i][0] = i
    for j in range(len(y) + 1): D[0][j] = j
    for i in range(1, len(x) + 1):
        for j in range(1, len(y) + 1): D[i][j] = min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (x[i - 1] != y[j - 1]))
    ops, i, j = [], len(x), len(y)
    while i or j:
        if i and j and D[i][j] == D[i - 1][j - 1] + (x[i - 1] != y[j - 1]):
            if x[i - 1] != y[j - 1]: ops.append(f"substitute {x[i-1]}->{y[j-1]}")
            i -= 1; j -= 1
        elif i and D[i][j] == D[i - 1][j] + 1: ops.append(f"delete {x[i-1]}"); i -= 1
        else: ops.append(f"insert {y[j-1]}"); j -= 1
    return D, ops[::-1]
def edit_calls(x, y):                            # plain recursion without memo: counts calls
    c = [0]
    def f(i, j):
        c[0] += 1
        if i == 0: return j
        if j == 0: return i
        return min(f(i - 1, j) + 1, f(i, j - 1) + 1, f(i - 1, j - 1) + (x[i - 1] != y[j - 1]))
    f(len(x), len(y)); return c[0]
def md_table(T, rows, cols, corner=""):
    h = "| " + corner + " | " + " | ".join(cols) + " |\n|" + "---|" * (len(cols) + 1) + "\n"
    return h + "\n".join("| " + r + " | " + " | ".join(str(v) for v in row) + " |" for r, row in zip(rows, T))

# ---------------- longest increasing subsequence (patience), matrix chain, coins
from bisect import bisect_left
def lis_tails(a):
    tails, hist = [], []
    for x in a:
        k = bisect_left(tails, x)
        if k == len(tails): tails.append(x)
        else: tails[k] = x
        hist.append(list(tails))
    return len(tails), hist
def matrix_chain(p):
    n = len(p) - 1; m = [[0] * (n + 1) for _ in range(n + 1)]; s = [[0] * (n + 1) for _ in range(n + 1)]
    for L in range(2, n + 1):
        for i in range(1, n - L + 2):
            j = i + L - 1; m[i][j] = float("inf")
            for k in range(i, j):
                q = m[i][k] + m[k + 1][j] + p[i - 1] * p[k] * p[j]
                if q < m[i][j]: m[i][j], s[i][j] = q, k
    def par(i, j): return f"A{i}" if i == j else "(" + par(i, s[i][j]) + par(s[i][j] + 1, j) + ")"
    return m, par(1, n)
def coin_min(coins, a):
    b = [0] + [10 ** 9] * a
    for x in range(1, a + 1): b[x] = min((b[x - c] + 1 for c in coins if c <= x), default=10 ** 9)
    return b
def coin_ways(coins, a, ordered):
    w = [1] + [0] * a
    if ordered:
        for x in range(1, a + 1): w[x] = sum(w[x - c] for c in coins if c <= x)
    else:
        for c in coins:
            for x in range(c, a + 1): w[x] += w[x - c]
    return w[a]

# ---------------- graph and tree DP
INF = float("inf")
def bellman_ford_rounds(n, edges, s):
    d = [INF] * n; d[s] = 0; rounds = [list(d)]
    for _ in range(n - 1):
        nd = list(d)
        for u, v, w in edges:
            if d[u] + w < nd[v]: nd[v] = d[u] + w
        d = nd; rounds.append(list(d))
    return rounds
def floyd(W):
    n = len(W); d = [r[:] for r in W]
    for k in range(n):
        for i in range(n):
            for j in range(n): d[i][j] = min(d[i][j], d[i][k] + d[k][j])
    return d
def held_karp(dist):
    n = len(dist); C = {}
    for j in range(1, n): C[(1 << j, j)] = dist[0][j]
    for size in range(2, n):
        for sub in combinations(range(1, n), size):
            mask = sum(1 << j for j in sub)
            for j in sub: C[(mask, j)] = min(C[(mask ^ (1 << j), k)] + dist[k][j] for k in sub if k != j)
    full = sum(1 << j for j in range(1, n)); return min(C[(full, j)] + dist[j][0] for j in range(1, n)), len(C)
def tree_mis(children, weight, v=0):                # maximum-weight independent set on a tree
    ins, out = weight[v], 0
    for c in children.get(v, []):
        ci, co = tree_mis(children, weight, c); ins += co; out += max(ci, co)
    return ins, out
def catalan(n): return math.comb(2 * n, n) // (n + 1)

if __name__ == "__main__":
    print("Fibonacci calls: n=30 naive", fib_naive_calls(30), "| 2F(31)-1 =", 2 * 1346269 - 1, "| memoised", fib_memo_calls(30), "| table additions 29")
    K, take = knapsack_table([(60, 10), (100, 20), (120, 30)], 50)
    print("knapsack rows at capacities 0,10..50:", [[row[c] for c in range(0, 51, 10)] for row in K], "| answer", K[3][50], "| items", take)
    L, s = lcs("ABCBDAB", "BDCABA"); print("LCS ABCBDAB / BDCABA:", len(s), s)
    print("LCS TABLE\n" + md_table(L, ["·"] + list("ABCBDAB"), ["·"] + list("BDCABA"), "x \\ y"))
    D, ops = edit("kitten", "sitting"); print("edit distance kitten -> sitting:", D[6][7], ops)
    print("EDIT TABLE\n" + md_table(D, ["·"] + list("kitten"), ["·"] + list("sitting"), "x \\ y"))
    print("recursion calls vs table cells, edit distance of two strings of length n with no equal letters:", [(n, edit_calls("a" * n, "b" * n), (n + 1) ** 2) for n in (2, 4, 6, 8)])
    n, hist = lis_tails([10, 9, 2, 5, 3, 7, 101, 18]); print("LIS length", n, "| tails after each element:", hist)
    m, par = matrix_chain([10, 30, 5, 60]); print("matrix chain dims 10,30,5,60:", m[1][3], par, "| table m12, m23, m13 =", m[1][2], m[2][3], m[1][3])
    m, par = matrix_chain([30, 35, 15, 5, 10, 20, 25]); print("matrix chain CLRS dims:", m[1][6], par, "| parenthesisations of 6 matrices: Catalan(5) =", catalan(5), "| 10 matrices:", catalan(9), "| 20 matrices:", catalan(19))
    print("coins {1,3,4}: min coins for 0..6 =", coin_min([1, 3, 4], 6), "| unordered ways to make 6:", coin_ways([1, 3, 4], 6, False), "| ordered ways:", coin_ways([1, 3, 4], 6, True))
    r = bellman_ford_rounds(4, [(0, 1, 4), (0, 2, 5), (1, 2, -3), (2, 3, 3), (1, 3, 6)], 0); print("Bellman-Ford distances after rounds 0..3 (s,a,b,c):", r)
    Wm = [[0, 3, INF, 7], [8, 0, 2, INF], [5, INF, 0, 1], [2, INF, INF, 0]]; print("Floyd-Warshall:", floyd(Wm))
    dist = [[0, 10, 15, 20], [10, 0, 35, 25], [15, 35, 0, 30], [20, 25, 30, 0]]; hk, states = held_karp(dist)
    print("Held-Karp TSP:", hk, "| table entries", states, "| n=20: states (n-1)*2^(n-2) =", 19 * 2 ** 18, "(about", f"{19 * 2 ** 18 * 19:.1e}", "operations) vs 19! =", f"{math.factorial(19):.2e}")
    ch = {0: [1, 2], 1: [3, 4], 2: [5]}; wt = [5, 4, 3, 6, 2, 7]; print("tree max-weight independent set (in, out at root):", tree_mis(ch, wt), "->", max(tree_mis(ch, wt)))
