import random, math
from collections import deque

def naive(t, p):                                   # (positions, character comparisons)
    n, m, c, out = len(t), len(p), 0, []
    for s in range(n - m + 1):
        j = 0
        while j < m:
            c += 1
            if t[s + j] != p[j]: break
            j += 1
        if j == m: out.append(s)
    return out, c
def prefix_function(p):
    pi = [0] * len(p)
    for i in range(1, len(p)):
        k = pi[i - 1]
        while k and p[i] != p[k]: k = pi[k - 1]
        pi[i] = k + (p[i] == p[k])
    return pi
def kmp(t, p):                                     # (positions, character comparisons)
    pi, k, c, out = prefix_function(p), 0, 0, []
    for i, ch in enumerate(t):
        while True:
            if k < len(p):
                c += 1
                if ch == p[k]: k += 1; break
            if k == 0: break
            k = pi[k - 1]
        if k == len(p): out.append(i - k + 1); k = pi[k - 1]
    return out, c
def z_function(s):
    n, z, l, r = len(s), [0] * len(s), 0, 0
    z[0] = n
    for i in range(1, n):
        if i < r: z[i] = min(r - i, z[i - l])
        while i + z[i] < n and s[z[i]] == s[i + z[i]]: z[i] += 1
        if i + z[i] > r: l, r = i, i + z[i]
    return z
def rabin_karp(t, p, q, base=10):                  # (true matches, spurious hits, hash of pattern); digits count as their value
    val = lambda c: int(c) if c.isdigit() else ord(c)
    n, m = len(t), len(p); h = pow(base, m - 1, q); hp = ht = 0
    for i in range(m): hp = (hp * base + val(p[i])) % q; ht = (ht * base + val(t[i])) % q
    out, spur, hashes = [], 0, []
    for s in range(n - m + 1):
        hashes.append(ht)
        if ht == hp:
            if t[s:s + m] == p: out.append(s)
            else: spur += 1
        if s < n - m: ht = ((ht - val(t[s]) * h) * base + val(t[s + m])) % q
    return out, spur, hp, hashes
def horspool(t, p):                                # (positions, comparisons)
    n, m = len(t), len(p); shift = {ch: m - 1 - i for i, ch in enumerate(p[:-1])}; s, c, out = 0, 0, []
    while s <= n - m:
        j = m - 1
        while j >= 0:
            c += 1
            if t[s + j] != p[j]: break
            j -= 1
        if j < 0: out.append(s)
        s += shift.get(t[s + m - 1], m)
    return out, c
class AhoCorasick:
    def __init__(self, pats):
        self.go, self.fail, self.out = [{}], [0], [[]]
        for w in pats:
            u = 0
            for ch in w:
                if ch not in self.go[u]: self.go.append({}); self.fail.append(0); self.out.append([]); self.go[u][ch] = len(self.go) - 1
                u = self.go[u][ch]
            self.out[u].append(w)
        q = deque(self.go[0].values())
        while q:
            u = q.popleft()
            for ch, v in self.go[u].items():
                f = self.fail[u]
                while f and ch not in self.go[f]: f = self.fail[f]
                self.fail[v] = self.go[f].get(ch, 0) if self.go[f].get(ch, 0) != v else 0
                self.out[v] += self.out[self.fail[v]]; q.append(v)
    def scan(self, t):
        u, res = 0, []
        for i, ch in enumerate(t):
            while u and ch not in self.go[u]: u = self.fail[u]
            u = self.go[u].get(ch, 0)
            for w in self.out[u]: res.append((i - len(w) + 1, w))
        return sorted(res)
def suffix_array(s): return sorted(range(len(s)), key=lambda i: s[i:])
def lcp_kasai(s, sa):
    n, rank, lcp, h = len(s), [0] * len(s), [0] * len(s), 0
    for i, x in enumerate(sa): rank[x] = i
    for i in range(n):
        if rank[i]:
            j = sa[rank[i] - 1]
            while i + h < n and j + h < n and s[i + h] == s[j + h]: h += 1
            lcp[rank[i]] = h; h = max(h - 1, 0)
        else: h = 0
    return lcp
def bwt(s): return "".join(s[i - 1] for i in suffix_array(s))      # s ends with a unique smallest "$"
def inverse_bwt(b):
    n, order = len(b), sorted(range(len(b)), key=lambda i: (b[i], i)); row = b.index("$"); out = ""
    for _ in range(n): row = order[row]; out += b[row]
    return out
def fm_count(b, p):                                # backward search: number of occurrences of p
    first = sorted(b); C = {ch: first.index(ch) for ch in set(b)}
    occ = lambda ch, i: b[:i].count(ch); lo, hi = 0, len(b)
    for ch in reversed(p):
        if ch not in C: return 0, []
        lo, hi = C[ch] + occ(ch, lo), C[ch] + occ(ch, hi)
        if lo >= hi: return 0, [(ch, lo, hi)]
    return hi - lo, (lo, hi)
def manacher(s):
    t = "^#" + "#".join(s) + "#$"; r, c, right = [0] * len(t), 0, 0
    for i in range(1, len(t) - 1):
        if i < right: r[i] = min(right - i, r[2 * c - i])
        while t[i + r[i] + 1] == t[i - r[i] - 1]: r[i] += 1
        if i + r[i] > right: c, right = i, i + r[i]
    n, i = max((v, i) for i, v in enumerate(r)); return s[(i - n) // 2:(i + n) // 2]
def minhash(A, B, k, seed=1):
    rng, U, agree = random.Random(seed), sorted(A | B), 0
    for _ in range(k):
        perm = {u: rng.random() for u in U}; agree += min(A, key=perm.get) == min(B, key=perm.get)
    return agree / k

if __name__ == "__main__":
    print("prefix function 'ababaca':", prefix_function("ababaca"), "| 'aabaaab':", prefix_function("aabaaab"))
    print("KMP 'abababacaba' for 'ababaca':", kmp("abababacaba", "ababaca"), "| naive:", naive("abababacaba", "ababaca"))
    for n in (1000, 10000): t = "a" * n; p = "a" * 9 + "b"; print(f"worst case n={n}, pattern a^9 b: naive {naive(t, p)[1]:,} comparisons | KMP {kmp(t, p)[1]:,} (bound 2n = {2*n:,}) | Horspool {horspool(t, p)[1]:,}")
    print("Z 'aabxaab':", z_function("aabxaab"), "| occurrences of 'aab' in 'aabxaabxaab' via Z on 'aab$aabxaabxaab':", [i - 4 for i, v in enumerate(z_function("aab$aabxaabxaab")) if i > 3 and v == 3])
    for q in (13, 101, 1000003):
        out, sp, hp, hs = rabin_karp("2359023141526739921", "31415", q); print(f"Rabin-Karp text 2359023141526739921, pattern 31415, q={q}: matches {out}, spurious hits {sp}, pattern hash {hp}")
    print("windows hashes (q=13):", rabin_karp("2359023141526739921", "31415", 13)[3])
    t = "a needle in a haystack with a needle inside"; print("'needle' comparisons: naive", naive(t, "needle")[1], "| KMP", kmp(t, "needle")[1], "| Horspool", horspool(t, "needle")[1], "| positions", naive(t, "needle")[0])
    ac = AhoCorasick(["he", "she", "his", "hers"]); print("Aho-Corasick states:", len(ac.go), "| scan 'ushers':", ac.scan("ushers"), "| fail links:", {u: ac.fail[u] for u in range(1, len(ac.go)) if ac.fail[u]})
    s = "banana"; sa = suffix_array(s); lcp = lcp_kasai(s, sa); print("suffix array banana:", sa, [s[i:] for i in sa], "| LCP:", lcp, "| distinct substrings:", len(s) * (len(s) + 1) // 2 - sum(lcp), "| longest repeated:", s[sa[lcp.index(max(lcp))]:][:max(lcp)])
    b = bwt("banana$"); print("BWT banana$:", b, "| inverse:", inverse_bwt(b), "| FM count 'ana':", fm_count(b, "ana"), "| 'nan':", fm_count(b, "nan"), "| 'xyz':", fm_count(b, "xyz")[0])
    print("Manacher:", manacher("forgeeksskeegfor"))
    A, B = set("abcd"), set("cde"); print("MinHash Jaccard exact", len(A & B) / len(A | B), "| estimates k=10, 100, 2000:", [round(minhash(A, B, k), 2) for k in (10, 100, 2000)])
