import heapq, itertools, math, random
from itertools import permutations, product

# ---------------- N-Queens: backtracking versus checking only complete permutations
def queens_backtrack(n, first_only=False):
    cols, d1, d2, sols, nodes = set(), set(), set(), [], [0]
    pos = []
    def go(r):
        nodes[0] += 1
        if r == n: sols.append(tuple(pos)); return first_only
        for c in range(n):
            if c in cols or r - c in d1 or r + c in d2: continue
            cols.add(c); d1.add(r - c); d2.add(r + c); pos.append(c)
            if go(r + 1): return True
            cols.discard(c); d1.discard(r - c); d2.discard(r + c); pos.pop()
        return False
    go(0); return sols, nodes[0]
def queens_perm_nodes(n):                      # nodes of the permutation tree explored when diagonals are checked only at the leaves
    return sum(math.perm(n, k) for k in range(n + 1))

# ---------------- Sudoku: naive cell order versus most-constrained cell
def peers():
    P = {}
    for r in range(9):
        for c in range(9):
            P[(r, c)] = {(r, k) for k in range(9)} | {(k, c) for k in range(9)} | {(r // 3 * 3 + i, c // 3 * 3 + j) for i in range(3) for j in range(3)}
            P[(r, c)].discard((r, c))
    return P
PEERS = peers()
def sudoku(puzzle, mrv, cap=3_000_000):
    g = [int(ch) if ch.isdigit() else 0 for ch in puzzle]; board = {(i // 9, i % 9): g[i] for i in range(81)}; stats = {"nodes": 0, "backtracks": 0}
    def cands(cell): return [v for v in range(1, 10) if all(board[p] != v for p in PEERS[cell])]
    def solve():
        empty = [c for c in board if board[c] == 0]
        if not empty: return True
        if mrv: cell = min(empty, key=lambda c: len(cands(c)))
        else: cell = empty[0]
        for v in cands(cell):
            stats["nodes"] += 1
            if stats["nodes"] > cap: return False
            board[cell] = v
            if solve(): return True
            board[cell] = 0; stats["backtracks"] += 1
        return False
    ok = solve(); return ok, stats, "".join(str(board[(i // 9, i % 9)]) for i in range(81))

# ---------------- graph colouring (Petersen graph, 3 colours)
def coloring(n, edges, k):
    adj = {i: set() for i in range(n)}
    for a, b in edges: adj[a].add(b); adj[b].add(a)
    col, nodes = [-1] * n, [0]
    def go(v):
        nodes[0] += 1
        if v == n: return True
        for c in range(k):
            if all(col[u] != c for u in adj[v]):
                col[v] = c
                if go(v + 1): return True
                col[v] = -1
        return False
    return go(0), nodes[0], list(col)
PET = [(i, (i + 1) % 5) for i in range(5)] + [(i, i + 5) for i in range(5)] + [(5 + i, 5 + (i + 2) % 5) for i in range(5)]

# ---------------- knapsack branch and bound (items sorted by ratio): DFS and best-first
def knap_bb(items, cap, order="dfs", bound="fractional"):
    items = sorted(items, key=lambda x: x[0] / x[1], reverse=True); n = len(items)
    def ub(i, val, room):
        if bound == "none": return float("inf")
        if bound == "sum": return val + sum(v for v, w in items[i:])
        for v, w in items[i:]:
            if w > room: return val + v * room / w
            val, room = val + v, room - w
        return val
    best, nodes, pruned = 0, 0, 0; log = []
    if order == "dfs":
        def go(i, val, room, path):
            nonlocal best, nodes, pruned
            nodes += 1; b = ub(i, val, room); log.append((path, val, round(b, 2)))
            if val > best: best = val
            if i == n or b <= best: pruned += (b <= best and i < n); return
            v, w = items[i]
            if w <= room: go(i + 1, val + v, room - w, path + "1")
            go(i + 1, val, room, path + "0")
        go(0, 0, cap, "")
    else:
        h = [(-ub(0, 0, cap), "", 0, 0, cap)]
        while h:
            b, path, i, val, room = heapq.heappop(h); b = -b; nodes += 1; log.append((path, val, round(b, 2)))
            if b <= best: pruned += 1; continue
            best = max(best, val)
            if i == n: continue
            v, w = items[i]
            if w <= room: heapq.heappush(h, (-ub(i + 1, val + v, room - w), path + "1", i + 1, val + v, room - w))
            heapq.heappush(h, (-ub(i + 1, val, room), path + "0", i + 1, val, room))
    return best, nodes, pruned, log
def knap_dp(items, cap):
    b = [0] * (cap + 1)
    for v, w in items:
        for c in range(cap, w - 1, -1): b[c] = max(b[c], b[c - w] + v)
    return b[cap]

# ---------------- integer programming: branch and bound with an exact two-variable LP (vertex enumeration)
def lp2(cons, obj):                            # maximise obj.x s.t. a*x + b*y <= c (x,y >= 0); returns (value, x, y) or None
    L = cons + [(-1, 0, 0), (0, -1, 0)]; best = None
    for (a1, b1, c1), (a2, b2, c2) in itertools.combinations(L, 2):
        d = a1 * b2 - a2 * b1
        if abs(d) < 1e-12: continue
        x, y = (c1 * b2 - c2 * b1) / d, (a1 * c2 - a2 * c1) / d
        if all(a * x + b * y <= c + 1e-9 for a, b, c in L):
            v = obj[0] * x + obj[1] * y
            if best is None or v > best[0] + 1e-12: best = (v, x, y)
    return best
def ip_bb(base, obj):
    best, inc, log, stack = -1, None, [], [(base, "root")]
    while stack:
        cons, name = stack.pop(); r = lp2(cons, obj)
        if r is None: log.append((name, "infeasible")); continue
        v, x, y = r; log.append((name, round(v, 3), round(x, 3), round(y, 3)))
        if v <= best + 1e-9: continue
        if abs(x - round(x)) < 1e-9 and abs(y - round(y)) < 1e-9: best, inc = v, (round(x), round(y)); continue
        if abs(x - round(x)) > 1e-9: f = math.floor(x); stack += [(cons + [(-1, 0, -(f + 1))], f"x>={f+1}"), (cons + [(1, 0, f)], f"x<={f}")]
        else: f = math.floor(y); stack += [(cons + [(0, -1, -(f + 1))], f"y>={f+1}"), (cons + [(0, 1, f)], f"y<={f}")]
    return best, inc, log

def subset_sum_bt(a, T):
    a = sorted(a); nodes = [0]; suffix = [sum(a[i:]) for i in range(len(a) + 1)]
    def go(i, s, chosen):
        nodes[0] += 1
        if s == T: return chosen
        if i == len(a) or s > T or s + suffix[i] < T: return None
        return go(i + 1, s + a[i], chosen + [a[i]]) or go(i + 1, s, chosen)
    return go(0, 0, []), nodes[0]

if __name__ == "__main__":
    print("N-Queens (solutions, backtracking nodes, permutation-tree nodes with leaf-only check, n^n, n!):")
    for n in range(4, 11):
        s, nd = queens_backtrack(n); print(f"  n={n:2d}: {len(s):4d} solutions | {nd:8,d} nodes | {queens_perm_nodes(n):10,d} | {n**n:14,d} | {math.factorial(n):9,d}")
    print("4-queens solutions:", queens_backtrack(4)[0], "| nodes for FIRST 8-queens solution:", queens_backtrack(8, True)[1], "->", queens_backtrack(8, True)[0][0])
    s4 = queens_backtrack(4)[1]; print("4-queens full search visits", s4, "nodes")
    easy = "530070000600195000098000060800060003400803001700020006060000280000419005000080079"
    hard = "000000010400000000020000000000050407008000300001090000300400200050100000000806000"
    for nm, pz in (("easy (Wikipedia)", easy), ("hard", hard)):
        for mrv in (False, True):
            ok, st, sol = sudoku(pz, mrv); print(f"sudoku {nm:16s} {'most-constrained' if mrv else 'first empty cell':17s}: solved={ok} nodes={st['nodes']:,} backtracks={st['backtracks']:,}")
    print("3-colouring Petersen:", coloring(10, PET, 3)[:2], "| 2 colours:", coloring(10, PET, 2)[:2])
    items = [(60, 10), (100, 20), (120, 30)]
    for order in ("dfs", "best"):
        b, nd, pr, log = knap_bb(items, 50, order); print(f"knapsack B&B textbook, {order:4s}: best {b}, nodes {nd}, pruned {pr} (full tree 2^4-1 = 15)")
    print("  DFS log (path, value, bound):", knap_bb(items, 50, "dfs")[3])
    random.seed(12); its = [(random.randint(10, 99), random.randint(5, 40)) for _ in range(20)]; cap = sum(w for v, w in its) // 2
    for order, bd in (("dfs", "fractional"), ("best", "fractional"), ("dfs", "sum"), ("dfs", "none")):
        b, nd, pr, _ = knap_bb(its, cap, order, bd); print(f"knapsack n=20 cap={cap}, {order:4s} bound={bd:10s}: best {b} (DP {knap_dp(its, cap)}), nodes {nd:,} of 2^21-1 = {2**21-1:,}")
    base = [(6, 4, 24), (1, 2, 6)]; best, inc, log = ip_bb(base, (5, 4))
    print("integer program max 5x+4y, 6x+4y<=24, x+2y<=6: optimum", best, "at", inc, "| brute force:", max((5 * x + 4 * y, (x, y)) for x in range(0, 6) for y in range(0, 7) if 6 * x + 4 * y <= 24 and x + 2 * y <= 6))
    for row in log: print("   node", row)
    print("subset sum [3,34,4,12,5,2], target 9:", subset_sum_bt([3, 34, 4, 12, 5, 2], 9))
