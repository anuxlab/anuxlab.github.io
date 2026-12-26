import math, random

# ---------------- splay tree (recursive splay: zig, zig-zig, zig-zag), counts rotations
class S:
    def __init__(self, k): self.k, self.l, self.r = k, None, None
rot = [0]
def rr(y): x = y.l; y.l, x.r = x.r, y; rot[0] += 1; return x
def rl(x): y = x.r; x.r, y.l = y.l, x; rot[0] += 1; return y
def splay(t, k):
    if t is None or t.k == k: return t
    if k < t.k:
        if t.l is None: return t
        if k < t.l.k: t.l.l = splay(t.l.l, k); t = rr(t)                       # zig-zig
        elif k > t.l.k:
            t.l.r = splay(t.l.r, k)
            if t.l.r: t.l = rl(t.l)                                           # zig-zag
        return rr(t) if t.l else t
    if t.r is None: return t
    if k > t.r.k: t.r.r = splay(t.r.r, k); t = rl(t)
    elif k < t.r.k:
        t.r.l = splay(t.r.l, k)
        if t.r.l: t.r = rr(t.r)
    return rl(t) if t.r else t
def s_insert(t, k):
    if t is None: return S(k)
    t = splay(t, k)
    if t.k == k: return t
    n = S(k)
    if k < t.k: n.r, n.l, t.l = t, t.l, None
    else: n.l, n.r, t.r = t, t.r, None
    return n
def pre(t): return [] if t is None else [t.k] + pre(t.l) + pre(t.r)
def height(t): return 0 if t is None else 1 + max(height(t.l), height(t.r))

# ---------------- treap with explicit priorities (max-heap on priority)
class T:
    def __init__(self, k, p): self.k, self.p, self.l, self.r = k, p, None, None
def t_insert(t, k, p):
    if t is None: return T(k, p)
    if k < t.k:
        t.l = t_insert(t.l, k, p)
        if t.l.p > t.p: x = t.l; t.l, x.r = x.r, t; t = x
    else:
        t.r = t_insert(t.r, k, p)
        if t.r.p > t.p: y = t.r; t.r, y.l = y.l, t; t = y
    return t
def t_pre(t): return [] if t is None else [(t.k, t.p)] + t_pre(t.l) + t_pre(t.r)
def t_heap_ok(t): return t is None or all(c is None or (c.p <= t.p and t_heap_ok(c)) for c in (t.l, t.r))
def t_avg_depth(t, d=1): return 0 if t is None else d + t_avg_depth(t.l, d + 1) + t_avg_depth(t.r, d + 1)

# ---------------- B-tree and B+ tree (max_keys per node = m)
class B:
    def __init__(self, leaf): self.keys, self.kids, self.leaf, self.next = [], [], leaf, None
def b_insert(root, k, m, plus, stats):
    def ins(n):
        if n.leaf:
            if k in n.keys: return None
            n.keys.append(k); n.keys.sort()
            if len(n.keys) <= m: return None
            mid = len(n.keys) // 2; stats[0] += 1; r = B(True)
            if plus: r.keys, n.keys = n.keys[mid:], n.keys[:mid]; r.next, n.next = n.next, r; return r.keys[0], r   # copy up
            up = n.keys[mid]; r.keys, n.keys = n.keys[mid + 1:], n.keys[:mid]; return up, r                       # move up
        i = sum(1 for x in n.keys if x <= k) if plus else sum(1 for x in n.keys if x < k)
        res = ins(n.kids[i])
        if res is None: return None
        n.keys.insert(i, res[0]); n.kids.insert(i + 1, res[1])
        if len(n.keys) <= m: return None
        mid = len(n.keys) // 2; stats[0] += 1; r = B(False); up = n.keys[mid]
        r.keys, r.kids = n.keys[mid + 1:], n.kids[mid + 1:]; n.keys, n.kids = n.keys[:mid], n.kids[:mid + 1]; return up, r
    res = ins(root)
    if res: nr = B(False); nr.keys, nr.kids = [res[0]], [root, res[1]]; return nr
    return root
def levels(root):
    out, cur = [], [root]
    while cur: out.append([n.keys for n in cur]); cur = [c for n in cur for c in n.kids]
    return out
def leaf_scan(root, a, b):                       # B+ tree range query: returns (keys, pages read)
    n, pages = root, 1
    while not n.leaf:
        n = n.kids[sum(1 for x in n.keys if x <= a)]; pages += 1
    out = []
    while n:
        out += [x for x in n.keys if a <= x <= b]
        if n.keys and n.keys[-1] > b: break
        n = n.next
        if n: pages += 1
    return out, pages

if __name__ == "__main__":
    t = None
    for k in range(1, 6): t = s_insert(t, k)
    print("splay: insert 1..5, preorder (each insert splays to root):", pre(t))
    t = splay(t, 1); print("  after splay(1):", pre(t), "| rotations so far:", rot[0])
    n = 1000; rot[0] = 0; t = None
    for k in range(1, n + 1): t = s_insert(t, k)
    build = rot[0]; rot[0] = 0; t = splay(t, 1); first = rot[0]; h1 = height(t); rot[0] = 0
    for k in range(2, n + 1): t = splay(t, k)
    print(f"splay n={n}: sorted inserts cost {build} rotations; first access of key 1 costs {first} (height before {n}, after {h1}); keys 2..{n} in order cost {rot[0]} more (3 log2 n + 1 = {3*math.log2(n)+1:.0f} per op bound)")
    r = None
    for k, p in ((5, 90), (3, 70), (8, 60), (1, 50)): r = t_insert(r, k, p)
    print("treap after (key,priority) 5/90, 3/70, 8/60, 1/50:", t_pre(r))
    r = t_insert(r, 4, 95); print("  insert 4 with priority 95:", t_pre(r), "| heap ok:", t_heap_ok(r))
    random.seed(7); n = 1000; depths = []
    for _ in range(40):
        r = None
        for k in random.sample(range(10**6), n): r = t_insert(r, k, random.random())
        depths.append(t_avg_depth(r) / n)
    H = sum(1 / i for i in range(1, n + 1)); print(f"treap n={n}: mean node depth {sum(depths)/len(depths):.2f} levels (theory 2(1+1/n)H_n - 3 = {2*(1+1/n)*H-3:.2f})")
    r = None
    for k in range(1, 1001): r = t_insert(r, k, random.random())
    print("treap on SORTED keys, n=1000: mean depth", round(t_avg_depth(r) / 1000, 2), "levels (no degeneration)")
    for plus in (False, True):
        root, st = B(True), [0]
        for k in (10, 20, 30, 40, 50, 60, 70): root = b_insert(root, k, 3, plus, st)
        print(("B+ tree" if plus else "B-tree "), "max 3 keys/node, inserts 10..70 by 10:", levels(root), "| splits:", st[0])
    print("B+ range [25,65]:", leaf_scan(root, 25, 65), "(keys, pages read)")
    for page, key, ptr in ((8192, 8, 8),):
        f = page // (key + ptr); print(f"B+ fan-out for {page}-byte page, {key}+{ptr} byte entries ~ {f}; keys reachable at 4 levels: {f**4:.2e}")
    print("height bound h <= log_t((n+1)/2): t=500, n=10^9 ->", round(math.log((10**9 + 1) / 2, 500), 2))
