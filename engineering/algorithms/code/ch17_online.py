import random
from collections import OrderedDict

def ski_cost(B, days):                           # buy on day B after renting B-1 days
    return days if days < B else (B - 1) + B

def lru(seq, k):
    c, f = OrderedDict(), 0
    for p in seq:
        if p in c: c.move_to_end(p)
        else:
            f += 1
            if len(c) == k: c.popitem(last=False)
            c[p] = True
    return f

def fifo(seq, k):
    c, f = [], 0
    for p in seq:
        if p not in c:
            f += 1
            if len(c) == k: c.pop(0)
            c.append(p)
    return f

def opt(seq, k):                                 # Belady: evict the page used farthest in the future
    c, f = set(), 0
    for i, p in enumerate(seq):
        if p in c: continue
        f += 1
        if len(c) == k:
            nxt = lambda q: next((j for j in range(i + 1, len(seq)) if seq[j] == q), float("inf"))
            c.remove(max(c, key=nxt))
        c.add(p)
    return f

def secretary_exact(n, r):                       # P(select the best) when skipping the first r
    return sum(r / n / (i - 1) for i in range(r + 1, n + 1)) if r else 1 / n

B = 10
print("ski rental B=10: worst ratio of break-even =", max(ski_cost(B, d) / min(d, B) for d in range(1, 200)), "= 2 - 1/B =", 2 - 1 / B)
print("ski rental: day-1 'always buy' on a 1-day trip:", B / 1, "| 'always rent' on a 1000-day trip:", 1000 / B)
k = 3; adv = [1, 2, 3, 4] * 10
print(f"cyclic k+1=4 pages, k=3, 40 requests: LRU {lru(adv, k)}, FIFO {fifo(adv, k)}, OPT {opt(adv, k)}")
seq = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]
print("textbook sequence, k=3: LRU, FIFO, OPT =", lru(seq, 3), fifo(seq, 3), opt(seq, 3))
n = 100; best = max(range(1, n), key=lambda r: secretary_exact(n, r))
print(f"secretary n=100: best cutoff r = {best}, exact success probability = {secretary_exact(n, best):.4f}, 1/e = {1/2.718281828:.4f}")
rng = random.Random(5); wins = 0
for _ in range(20000):
    perm = rng.sample(range(n), n); bar = max(perm[:best]); pick = next((x for x in perm[best:] if x > bar), perm[-1]); wins += pick == n - 1
print("simulation (20,000 trials):", round(wins / 20000, 2))
print("Belady's anomaly, FIFO on the textbook sequence: k=3 ->", fifo(seq, 3), "faults, k=4 ->", fifo(seq, 4), "faults | LRU k=3,4:", lru(seq, 3), lru(seq, 4))
