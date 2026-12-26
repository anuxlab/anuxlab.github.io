import math, random

def linear(a, x):                              # returns (index or -1, comparisons)
    for i, v in enumerate(a):
        if v == x: return i, i + 1
    return -1, len(a)

def binary(a, x):                              # returns (index, probed positions)
    lo, hi, probes = 0, len(a) - 1, []
    while lo <= hi:
        mid = lo + (hi - lo) // 2              # avoids overflow in fixed-width languages
        probes.append(mid)
        if a[mid] == x: return mid, probes
        if a[mid] < x: lo = mid + 1
        else: hi = mid - 1
    return -1, probes

def jump(a, x):                                # returns (index, comparisons)
    n, m, c, prev = len(a), max(1, int(math.sqrt(len(a)))), 0, 0
    while prev < n:
        c += 1
        if a[min(prev + m, n) - 1] >= x: break
        prev += m
    for i in range(prev, min(prev + m, n)):
        c += 1
        if a[i] == x: return i, c
    return -1, c

def interpolation(a, x):                       # returns (index, probe count)
    lo, hi, c = 0, len(a) - 1, 0
    while lo <= hi and a[lo] <= x <= a[hi]:
        pos = lo if a[hi] == a[lo] else lo + (x - a[lo]) * (hi - lo) // (a[hi] - a[lo])
        c += 1
        if a[pos] == x: return pos, c
        if a[pos] < x: lo = pos + 1
        else: hi = pos - 1
    return -1, c

def exponential(a, x):                         # works without knowing len(a) in advance
    c, hi = 1, 1
    while hi < len(a) and a[hi] < x: hi *= 2; c += 1
    lo = hi // 2
    i, probes = binary(a[lo:min(hi, len(a) - 1) + 1], x)
    return (lo + i if i >= 0 else -1), c + len(probes)

def rotated(a, x):                             # distinct values, sorted then rotated
    lo, hi, probes = 0, len(a) - 1, []
    while lo <= hi:
        mid = (lo + hi) // 2; probes.append(mid)
        if a[mid] == x: return mid, probes
        if a[lo] <= a[mid]:
            if a[lo] <= x < a[mid]: hi = mid - 1
            else: lo = mid + 1
        else:
            if a[mid] < x <= a[hi]: lo = mid + 1
            else: hi = mid - 1
    return -1, probes

def staircase(m, x):                           # rows and columns ascending
    r, c, probes = 0, len(m[0]) - 1, 0
    while r < len(m) and c >= 0:
        probes += 1
        if m[r][c] == x: return (r, c), probes
        if m[r][c] > x: c -= 1
        else: r += 1
    return None, probes

def quickselect_cmps(a, k, cnt):               # k-th smallest, counts comparisons
    p = random.choice(a); cnt[0] += len(a) - 1
    lo, hi = [v for v in a if v < p], [v for v in a if v > p]
    if k < len(lo): return quickselect_cmps(lo, k, cnt)
    if k >= len(a) - len(hi): return quickselect_cmps(hi, k - (len(a) - len(hi)), cnt)
    return p

A = [2, 5, 8, 12, 16, 23, 38, 56, 72, 91]
print("binary 23, 91, 40:", [(x,) + (lambda r: (r[0], len(r[1])))(binary(A, x)) for x in (23, 91, 40)])
print("linear 91:", linear(A, 91), "| jump 91:", jump(A, 91))
U = [10 * i for i in range(1000)]; G = [2 ** i for i in range(20)]
print("interpolation, uniform n=1000, x=7340:", interpolation(U, 7340), "| geometric 2^i, x=2^15:", interpolation(G, 2 ** 15))
print("exponential, index 1000 of 10^6:", exponential(list(range(10**6)), 1000))
print("rotated 5:", rotated([23, 38, 56, 72, 91, 2, 5, 8], 5))
print("staircase 6:", staircase([[1, 4, 7], [2, 5, 8], [3, 6, 9]], 6))
random.seed(3); n = 100000; tot = 0
for _ in range(20):
    c = [0]; quickselect_cmps(random.sample(range(10 * n), n), n // 2, c); tot += c[0]
print(f"quickselect median, n={n}: mean comparisons/n = {tot / 20 / n:.2f}  (theory 2(1+ln2) = {2*(1+math.log(2)):.2f})")
print("binary worst case, n=10^6 / 10^9:", int(math.log2(10**6)) + 1, int(math.log2(10**9)) + 1)
