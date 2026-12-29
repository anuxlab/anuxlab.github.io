from math import dist, inf
from itertools import combinations

def cross(o, a, b):                          # >0 left turn, <0 right turn, 0 collinear
    return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

def convex_hull(pts):                        # Andrew's monotone chain, counter-clockwise
    pts = sorted(set(pts))
    if len(pts) <= 2:
        return pts
    def half(seq):
        h = []
        for p in seq:
            while len(h) >= 2 and cross(h[-2], h[-1], p) <= 0:
                h.pop()
            h.append(p)
        return h[:-1]
    return half(pts) + half(pts[::-1])

def area(poly):                              # shoelace formula
    return abs(sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2)
                   in zip(poly, poly[1:] + poly[:1]))) / 2

def segments_intersect(p1, p2, p3, p4):      # proper crossing or touching
    def on(a, b, c):                         # c collinear with a-b: inside its box?
        return min(a[0], b[0]) <= c[0] <= max(a[0], b[0]) and \
               min(a[1], b[1]) <= c[1] <= max(a[1], b[1])
    d1, d2 = cross(p3, p4, p1), cross(p3, p4, p2)
    d3, d4 = cross(p1, p2, p3), cross(p1, p2, p4)
    if d1 * d2 < 0 and d3 * d4 < 0:
        return True
    return any(d == 0 and on(a, b, c) for d, a, b, c in
               ((d1, p3, p4, p1), (d2, p3, p4, p2), (d3, p1, p2, p3), (d4, p1, p2, p4)))

def closest_pair(pts):                       # divide and conquer, returns distance
    P = sorted(pts)
    def rec(P):
        n = len(P)
        if n <= 3:
            return min((dist(a, b) for a, b in combinations(P, 2)), default=inf)
        mid = P[n // 2][0]
        d = min(rec(P[:n // 2]), rec(P[n // 2:]))
        strip = sorted((p for p in P if abs(p[0] - mid) < d), key=lambda p: p[1])
        for i, a in enumerate(strip):
            for b in strip[i + 1:i + 8]:     # at most 7 neighbours matter
                d = min(d, dist(a, b))
        return d
    return rec(P)

pts = [(0, 0), (4, 0), (4, 4), (0, 4), (2, 2), (1, 3), (2, 0)]
h = convex_hull(pts)
print(h, area(h))
print(segments_intersect((0, 0), (4, 4), (0, 4), (4, 0)), segments_intersect((0, 0), (1, 1), (2, 2), (3, 3)))
q = [(0, 0), (3, 4), (5, 1), (4, 4), (1, 1), (9, 9)]
print(round(closest_pair(q), 4), round(min(dist(a, b) for a, b in combinations(q, 2)), 4))
