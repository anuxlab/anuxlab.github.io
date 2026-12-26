from itertools import combinations
from fractions import Fraction

def best_subset(items, cap):                      # brute force over all 2^n subsets
    subsets = (c for r in range(len(items) + 1) for c in combinations(items, r))
    return max((sum(v for _, v in c), c) for c in subsets if sum(w for w, _ in c) <= cap)

def power(x, n):                                  # iteration with a checked invariant
    result, base, e = 1, x, n
    while e > 0:
        assert result * base ** e == x ** n       # invariant: result * base^e = x^n
        if e & 1: result *= base
        base *= base; e >>= 1
    return result

def hanoi(n, a="A", b="B", c="C", moves=None):    # tree recursion; move n disks a -> c
    moves = [] if moves is None else moves
    if n:
        hanoi(n - 1, a, c, b, moves); moves.append((a, c)); hanoi(n - 1, b, a, c, moves)
    return moves

def karatsuba(x, y, stats):                       # stats[0] counts single-digit products
    if x < 10 or y < 10:
        stats[0] += 1; return x * y
    m = max(len(str(x)), len(str(y))) // 2
    a, b = divmod(x, 10**m); c, d = divmod(y, 10**m)
    ac, bd, mid = karatsuba(a, c, stats), karatsuba(b, d, stats), karatsuba(a + b, c + d, stats)
    return ac * 10**(2*m) + (mid - ac - bd) * 10**m + bd

def euclid_steps(a, b):                           # decrease and conquer
    steps = 0
    while b: a, b = b, a % b; steps += 1
    return a, steps

def merge_sort(a, cnt):                           # cnt[0] counts comparisons
    if len(a) <= 1: return a
    l, r = merge_sort(a[:len(a)//2], cnt), merge_sort(a[len(a)//2:], cnt)
    out = []
    while l and r:
        cnt[0] += 1; out.append(l.pop(0) if l[0] <= r[0] else r.pop(0))
    return out + l + r

def gauss(A, b):                                  # transform and conquer, exact fractions
    n = len(A); M = [[Fraction(v) for v in row] + [Fraction(bi)] for row, bi in zip(A, b)]
    for i in range(n):
        p = max(range(i, n), key=lambda r: abs(M[r][i])); M[i], M[p] = M[p], M[i]
        for r in range(i + 1, n):
            f = M[r][i] / M[i][i]; M[r] = [x - f * y for x, y in zip(M[r], M[i])]
    x = [0] * n
    for i in reversed(range(n)):
        x[i] = (M[i][n] - sum(M[i][j] * x[j] for j in range(i + 1, n))) / M[i][i]
    return [str(v) for v in x]

print("knapsack:", best_subset([(2, 12), (1, 10), (3, 20), (2, 15)], 5))
print("3^13 =", power(3, 13), "| 2^10 =", power(2, 10))
print("hanoi moves n=4,10:", len(hanoi(4)), len(hanoi(10)))
s = [0]; print("karatsuba 1234*5678 =", karatsuba(1234, 5678, s), "| digit products:", s[0], "(schoolbook 16)")
print("gcd(1071,462):", euclid_steps(1071, 462), "| gcd(89,55):", euclid_steps(89, 55))
c = [0]; merge_sort([8, 7, 6, 5, 4, 3, 2, 1], c); print("merge comparisons n=8 (reversed):", c[0])
c = [0]; merge_sort([1, 3, 2, 7, 4, 6, 5, 8], c); print("merge comparisons n=8 (worst-case input):", c[0])
print("gauss:", gauss([[2, 1, -1], [-3, -1, 2], [-2, 1, 2]], [8, -11, -3]))
