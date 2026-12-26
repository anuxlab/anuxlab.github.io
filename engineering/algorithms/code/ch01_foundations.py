import math, random

def insertion_ops(a):                        # (comparisons, shifts)
    a, cmp_, sh = list(a), 0, 0
    for i in range(1, len(a)):
        key, j = a[i], i - 1
        while j >= 0:
            cmp_ += 1
            if a[j] <= key: break
            a[j + 1] = a[j]; j -= 1; sh += 1
        a[j + 1] = key
    return cmp_, sh

def merge_cmps(a):                           # comparisons made by merge sort
    if len(a) <= 1: return list(a), 0
    m = len(a) // 2
    l, cl = merge_cmps(a[:m]); r, cr = merge_cmps(a[m:])
    out, i, j, c = [], 0, 0, 0
    while i < len(l) and j < len(r):
        c += 1
        if l[i] <= r[j]: out.append(l[i]); i += 1
        else: out.append(r[j]); j += 1
    return out + l[i:] + r[j:], cl + cr + c

random.seed(1)
print(f"{'n':>6} {'insertion cmp':>14} {'n^2/4':>10} {'merge cmp':>10} {'n log2 n':>10}")
for n in (100, 400, 1600):
    a = random.sample(range(10 * n), n)
    print(f"{n:>6} {insertion_ops(a)[0]:>14} {n*n//4:>10} {merge_cmps(a)[1]:>10} {round(n*math.log2(n)):>10}")

print("crossover 2^n > n^100 at n =", next(n for n in range(2, 5000) if n > 100 * math.log2(n)))
F = [0, 1]
for _ in range(29): F.append(F[-1] + F[-2])
print("F30 =", F[30], "| phi^30/sqrt5 =", round(((1 + 5**.5) / 2) ** 30 / 5**.5))
print("counter flips for n=16:", sum(bin(i ^ (i - 1)).count("1") for i in range(1, 17)), "| 2n - popcount(n) =", 32 - 1)
