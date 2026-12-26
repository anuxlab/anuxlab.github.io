from math import gcd

def sieve(n):                                # primes <= n
    ok = bytearray([1]) * (n + 1)
    ok[:2] = b"\x00\x00"
    for i in range(2, int(n ** 0.5) + 1):
        if ok[i]:
            ok[i * i::i] = bytearray(len(ok[i * i::i]))
    return [i for i in range(n + 1) if ok[i]]

def ext_gcd(a, b):                           # returns (g, x, y) with ax + by = g
    if b == 0:
        return a, 1, 0
    g, x, y = ext_gcd(b, a % b)
    return g, y, x - (a // b) * y

def mod_inv(a, m):
    g, x, _ = ext_gcd(a, m)
    if g != 1:
        raise ValueError("no inverse")
    return x % m

def crt(rem, mod):                           # pairwise coprime moduli
    M = 1
    for m in mod: M *= m
    return sum(r * (M // m) * mod_inv(M // m, m) for r, m in zip(rem, mod)) % M

def is_prime(n):                             # Miller-Rabin, deterministic below 3.3e24
    if n < 2: return False
    for p in (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37):
        if n % p == 0: return n == p
    d, s = n - 1, 0
    while d % 2 == 0:
        d //= 2; s += 1
    for a in (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37):
        x = pow(a, d, n)
        if x in (1, n - 1): continue
        for _ in range(s - 1):
            x = x * x % n
            if x == n - 1: break
        else:
            return False
    return True

def pollard_rho(n, c=1):                     # a non-trivial factor of composite n
    f = lambda x: (x * x + c) % n
    x = y = 2
    d = 1
    while d == 1:
        x, y = f(x), f(f(y))
        d = gcd(abs(x - y), n)
    return d if d != n else pollard_rho(n, c + 1)

def ntt(a, invert=False, mod=998244353, g=3):
    n, j = len(a), 0                         # n is a power of two
    for i in range(1, n):
        bit = n >> 1
        while j & bit:
            j ^= bit; bit >>= 1
        j ^= bit
        if i < j: a[i], a[j] = a[j], a[i]
    length = 2
    while length <= n:
        w = pow(g, (mod - 1) // length, mod)
        if invert: w = pow(w, mod - 2, mod)
        for i in range(0, n, length):
            t = 1
            for k in range(i, i + length // 2):
                u, v = a[k], a[k + length // 2] * t % mod
                a[k], a[k + length // 2] = (u + v) % mod, (u - v) % mod
                t = t * w % mod
        length <<= 1
    if invert:
        inv = pow(n, mod - 2, mod)
        a[:] = [x * inv % mod for x in a]

def poly_mul(p, q):                          # coefficients, low degree first
    n = 1
    while n < len(p) + len(q): n *= 2
    fp, fq = p + [0] * (n - len(p)), q + [0] * (n - len(q))
    ntt(fp); ntt(fq)
    prod = [x * y % 998244353 for x, y in zip(fp, fq)]
    ntt(prod, True)
    return prod[:len(p) + len(q) - 1]

print(len(sieve(100)))
print(ext_gcd(240, 46))
print(mod_inv(3, 11), pow(3, 200, 13))
print(crt([2, 3, 2], [3, 5, 7]))
print(is_prime(561), is_prime(2**61 - 1))
d = pollard_rho(8051)
print(d * (8051 // d) == 8051 and 1 < d < 8051)
print(poly_mul([1, 2, 3], [4, 5]))
