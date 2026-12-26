import math, random

# ---------- union-find with switchable heuristics
class DSU:
    def __init__(self, n, by_size=True, compress=True):
        self.p, self.sz, self.by_size, self.compress, self.steps = list(range(n)), [1] * n, by_size, compress, 0
    def find(self, x):
        r = x
        while self.p[r] != r: r = self.p[r]; self.steps += 1
        if self.compress:
            while self.p[x] != r: self.p[x], x = r, self.p[x]
        return r
    def union(self, a, b):
        a, b = self.find(a), self.find(b)
        if a == b: return
        if self.by_size and self.sz[a] < self.sz[b]: a, b = b, a
        self.p[b] = a; self.sz[a] += self.sz[b]
    def depth(self, x):
        d = 0
        while self.p[x] != x: x = self.p[x]; d += 1
        return d

# ---------- AVL tree (insert only)
class Node:
    def __init__(self, k): self.k, self.l, self.r, self.h = k, None, None, 1
H = lambda n: n.h if n else 0
def upd(n): n.h = 1 + max(H(n.l), H(n.r))
def rot_r(y): x = y.l; y.l, x.r = x.r, y; upd(y); upd(x); return x
def rot_l(x): y = x.r; x.r, y.l = y.l, x; upd(x); upd(y); return y
def avl_insert(n, k):
    if not n: return Node(k)
    if k < n.k: n.l = avl_insert(n.l, k)
    else: n.r = avl_insert(n.r, k)
    upd(n); b = H(n.l) - H(n.r)
    if b > 1:
        if k > n.l.k: n.l = rot_l(n.l)          # left-right case
        return rot_r(n)
    if b < -1:
        if k < n.r.k: n.r = rot_r(n.r)          # right-left case
        return rot_l(n)
    return n
def preorder(n): return [] if not n else [n.k] + preorder(n.l) + preorder(n.r)

# ---------- plain BST height, Fenwick, sparse table, Bloom filter, persistent BST
def bst_height(keys):
    root, best = None, 0
    nodes = {}
    for k in keys:
        if not nodes: nodes[k] = [None, None]; root = k; continue
        cur, d = root, 1
        while True:
            side = 0 if k < cur else 1
            nxt = nodes[cur][side]
            if nxt is None: nodes[cur][side] = k; nodes[k] = [None, None]; break
            cur, d = nxt, d + 1
        best = max(best, d)
    return best + 1                               # levels: nodes on the longest root-to-leaf path

class Fenwick:
    def __init__(self, a):
        self.t = [0] * (len(a) + 1)
        for i, v in enumerate(a, 1): self.add(i, v)
    def add(self, i, v):
        path = []
        while i < len(self.t): self.t[i] += v; path.append(i); i += i & -i
        return path
    def prefix(self, i):
        s, path = 0, []
        while i: s += self.t[i]; path.append(i); i &= i - 1
        return s, path

def sparse(a):                                 # t[j][i] = min of a[i .. i + 2^j - 1]
    t, j = [list(a)], 1
    while (1 << j) <= len(a):
        prev, half = t[-1], 1 << (j - 1)
        t.append([min(prev[i], prev[i + half]) for i in range(len(a) - (1 << j) + 1)]); j += 1
    return t
def rmq(t, l, r):
    j = (r - l + 1).bit_length() - 1
    return min(t[j][l], t[j][r - (1 << j) + 1])

def pbst_nodes(keys):                          # nodes allocated by a persistent (path-copying) BST
    root, made = None, 0
    def ins(n, k):
        nonlocal made
        made += 1
        if n is None: return (k, None, None)
        return (n[0], ins(n[1], k), n[2]) if k < n[0] else (n[0], n[1], ins(n[2], k))
    for k in keys: root = ins(root, k)
    return made

if __name__ == "__main__":
    n = 16
    for name, kw in (("no heuristics", dict(by_size=False, compress=False)), ("union by size", dict(by_size=True, compress=False))):
        d = DSU(n, **kw)
        if name == "no heuristics":
            for i in range(n - 1): d.union(i + 1, i)         # old tree is linked under the new element: a chain
        else:
            step = 1
            while step < n:
                for i in range(0, n, 2 * step): d.union(i, i + step)
                step *= 2
        print(f"{name:14s}: max depth after {n-1} unions = {max(d.depth(x) for x in range(n))}")
    d = DSU(n, by_size=False, compress=True)
    for i in range(n - 1): d.union(i + 1, i)
    d2 = DSU(n, by_size=False, compress=False)
    for i in range(n - 1): d2.union(i + 1, i)
    s0 = d2.steps; d2.find(0); first = d2.steps - s0; s1 = d2.steps; d2.find(0); second = d2.steps - s1
    s0 = d.steps; d.find(0); f1 = d.steps - s0; s1 = d.steps; d.find(0); f2 = d.steps - s1
    print(f"find(0) on a chain: without compression {first} then {second} steps; with compression {f1} then {f2} steps")
    random.seed(1); N = 20000; ops = [(random.randrange(N), random.randrange(N)) for _ in range(N)]
    for name, kw in (("none", dict(by_size=False, compress=False)), ("size only", dict(by_size=True, compress=False)),
                     ("compression only", dict(by_size=False, compress=True)), ("size + compression", dict(by_size=True, compress=True))):
        d = DSU(N, **kw)
        for a, b in ops: d.union(a, b)
        for a, b in ops: d.find(a)
        print(f"  random ops N={N}, {name:18s}: total find steps = {d.steps}")
    root = None
    for k in (10, 20, 30, 40, 50, 25): root = avl_insert(root, k)
    print("AVL preorder after inserting 10,20,30,40,50,25:", preorder(root), "| height", root.h)
    keys = list(range(1000)); r = None
    for k in keys: r = avl_insert(r, k)
    print("sorted inserts n=1000: plain BST height", bst_height(keys), "| AVL height", r.h, "| bound 1.44*log2(n+1) =", round(1.44 * math.log2(1001), 1))
    f = lambda h: 1 if h == 1 else 2 if h == 2 else f(h - 1) + f(h - 2) + 1     # h = number of levels
    print("min AVL nodes for 1..6 levels:", [f(h) for h in range(1, 7)], "| level bound for n=10^6:", int(math.log(10**6 + 1) / math.log((1 + 5 ** .5) / 2)))
    random.seed(2); m, nk = 500, 1000; table = [[] for _ in range(m)]; ks = random.sample(range(10**9), nk)
    for k in ks: table[hash(k) % m].append(k)
    succ = sum(table[hash(k) % m].index(k) + 1 for k in ks) / nk
    miss = [random.randrange(10**9, 2 * 10**9) for _ in range(5000)]; uns = sum(len(table[hash(k) % m]) for k in miss) / len(miss)
    print(f"chaining alpha={nk/m} (keys examined): successful {succ:.2f} (theory ~{1+nk/m/2:.2f}), unsuccessful {uns:.2f} (theory {nk/m:.2f})")
    for a in (0.5, 0.9): print(f"linear probing alpha={a}: successful {0.5*(1+1/(1-a)):.1f}, unsuccessful {0.5*(1+1/(1-a)**2):.1f} probes (Knuth)")
    bm, bk, bn = 100000, 7, 10000; bits = bytearray(bm); R = random.Random(3)
    def mix(z):                                    # splitmix64 finaliser
        z = (z + 0x9E3779B97F4A7C15) & (2**64 - 1); z = ((z ^ (z >> 30)) * 0xBF58476D1CE4E5B9) & (2**64 - 1)
        z = ((z ^ (z >> 27)) * 0x94D049BB133111EB) & (2**64 - 1); return z ^ (z >> 31)
    pos = lambda x: [(mix(x) + i * (mix(~x & (2**64 - 1)) | 1)) % bm for i in range(bk)]   # double hashing
    for x in range(bn):
        for p in pos(x): bits[p] = 1
    fp = sum(all(bits[p] for p in pos(x)) for x in range(10**6, 10**6 + 20000)) / 20000
    print(f"Bloom m/n=10, k=7: theory {(1 - math.exp(-bk * bn / bm)) ** bk:.4f}, measured {fp:.4f}")
    fw = Fenwick([3, 2, -1, 6, 5, 4, -3, 3]); print("Fenwick prefix(7) =", fw.prefix(7), "| update path of index 3:", Fenwick([0] * 8).add(3, 1))
    st = sparse([5, 2, 4, 7, 1, 3, 6]); print("sparse table min over a[1..5]:", rmq(st, 1, 5), "| table levels:", len(st))
    random.seed(4); ks = random.sample(range(10**6), 1000)
    print(f"persistent BST, n=1000: {pbst_nodes(ks)} nodes allocated in total vs {1000 * 1001 // 2} for copying whole versions")
