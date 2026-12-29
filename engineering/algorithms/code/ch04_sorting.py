import random, math
from itertools import product

def inversions(a): return sum(a[i] > a[j] for i in range(len(a)) for j in range(i + 1, len(a)))

def insertion(a):                                   # (sorted, comparisons, shifts)
    a, c, s = list(a), 0, 0
    for i in range(1, len(a)):
        k, j = a[i], i - 1
        while j >= 0:
            c += 1
            if a[j] <= k: break
            a[j + 1] = a[j]; j -= 1; s += 1
        a[j + 1] = k
    return a, c, s

def selection(a):                                   # (sorted, comparisons, swaps) - unstable
    a, c, sw = list(a), 0, 0
    for i in range(len(a) - 1):
        m = i
        for j in range(i + 1, len(a)):
            c += 1
            if a[j] < a[m]: m = j
        if m != i: a[i], a[m] = a[m], a[i]; sw += 1
    return a, c, sw

def sift(a, i, n):                                  # max-heap sift-down
    while 2 * i + 1 < n:
        c = 2 * i + 1
        if c + 1 < n and a[c + 1] > a[c]: c += 1
        if a[i] >= a[c]: return
        a[i], a[c] = a[c], a[i]; i = c

def heap_sort(a):
    a = list(a); n = len(a)
    for i in range(n // 2 - 1, -1, -1): sift(a, i, n)
    built = list(a)
    for e in range(n - 1, 0, -1): a[0], a[e] = a[e], a[0]; sift(a, 0, e)
    return a, built

def quick(a, cnt, rnd=True):                        # Lomuto partition, counts comparisons
    if len(a) <= 1: return list(a)
    p = random.choice(a) if rnd else a[-1]
    lo, eq, hi = [x for x in a if x < p], [x for x in a if x == p], [x for x in a if x > p]
    cnt[0] += len(a) - 1
    return quick(lo, cnt, rnd) + eq + quick(hi, cnt, rnd)

def lomuto(a):                                      # partition trace, pivot = last
    a, i, p = list(a), -1, a[-1]
    for j in range(len(a) - 1):
        if a[j] <= p: i += 1; a[i], a[j] = a[j], a[i]
    a[i + 1], a[-1] = a[-1], a[i + 1]; return a, i + 1

def counting(keys, k):                              # stable, keys in 0..k
    cnt = [0] * (k + 1)
    for x in keys: cnt[x] += 1
    pref = [sum(cnt[:i + 1]) for i in range(k + 1)]
    out = [None] * len(keys)
    for x in reversed(keys): pref[x] -= 1; out[pref[x]] = x
    return cnt, out

def network_ok():                                   # 0-1 principle on the 4-input network
    net = [(0, 1), (2, 3), (0, 2), (1, 3), (1, 2)]
    for bits in product([0, 1], repeat=4):
        v = list(bits)
        for i, j in net:
            if v[i] > v[j]: v[i], v[j] = v[j], v[i]
        if v != sorted(v): return False
    return True

A = [5, 2, 4, 6, 1, 3]
print("inversions:", inversions(A), "| insertion (sorted, cmp, shifts):", insertion(A))
print("selection [64,25,12,22,11]:", selection([64, 25, 12, 22, 11]))
recs = [(2, "a"), (2, "b"), (1, "c")]; s = list(recs)
for i in range(2):
    m = min(range(i, 3), key=lambda j: (s[j][0], j)); s[i], s[m] = s[m], s[i]
print("selection on records", recs, "->", s, "(2a,2b order flipped: unstable)")
print("heap build / sorted [4,10,3,5,1]:", heap_sort([4, 10, 3, 5, 1]))
print("lomuto [8,3,7,1,5,6,4] ->", lomuto([8, 3, 7, 1, 5, 6, 4]))
c = [0]; quick(list(range(100)), c, rnd=False); print("quicksort last-pivot on sorted n=100:", c[0], "= n(n-1)/2 =", 100 * 99 // 2)
random.seed(4); n = 1000; runs = []
for _ in range(300): c = [0]; quick(random.sample(range(n), n), c); runs.append(c[0])
print(f"randomised quicksort n=1000: mean {sum(runs)/len(runs):.0f}, min {min(runs)}, max {max(runs)}; 2n ln n = {2*n*math.log(n):.0f}")
print("counting [4,2,2,8,3,3,1]:", counting([4, 2, 2, 8, 3, 3, 1], 8))
print("0-1 principle, 4-input network sorts all 16 binary inputs:", network_ok())
print("lower bounds ceil(log2 n!) n=5,10:", math.ceil(math.log2(math.factorial(5))), math.ceil(math.log2(math.factorial(10))))
