def prefix_function(p):
    pi = [0] * len(p)
    for i in range(1, len(p)):
        k = pi[i - 1]
        while k and p[i] != p[k]:
            k = pi[k - 1]
        pi[i] = k + (p[i] == p[k])
    return pi

def kmp(text, p):                        # all match positions, p non-empty
    pi, k, out = prefix_function(p), 0, []
    for i, ch in enumerate(text):
        while k and ch != p[k]:
            k = pi[k - 1]
        k += ch == p[k]
        if k == len(p):
            out.append(i - k + 1)
            k = pi[k - 1]
    return out

def longest_palindrome(s):               # Manacher
    t = "^#" + "#".join(s) + "#$"
    r, c, right = [0] * len(t), 0, 0
    for i in range(1, len(t) - 1):
        if i < right:
            r[i] = min(right - i, r[2 * c - i])
        while t[i + r[i] + 1] == t[i - r[i] - 1]:
            r[i] += 1
        if i + r[i] > right:
            c, right = i, i + r[i]
    n, i = max((v, i) for i, v in enumerate(r))
    return s[(i - n) // 2:(i + n) // 2]

def bwt(s):                              # teaching version, s ends with "$"
    return "".join(row[-1] for row in sorted(s[i:] + s[:i] for i in range(len(s))))

print(prefix_function("ababaca"))
print(kmp("abababacaba", "ababaca"))
print(longest_palindrome("forgeeksskeegfor"))
print(bwt("banana$"))
