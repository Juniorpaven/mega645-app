import json, sys, random, math
from collections import Counter
path = sys.argv[1]
rows = [json.loads(l) for l in open(path) if l.strip()]
rows = [(r['date'], sorted(r['result'])) for r in rows]
rows.sort()
last = rows[-1][0]
cut = str(int(last[:4]) - 3) + last[4:]
data = [r for r in rows if r[0] >= cut]
print(f"Dữ liệu: {len(data)} kỳ, {data[0][0]} -> {data[-1][0]}")
draws = [d[1] for d in data]
N = len(draws)

# 1. Kiểm tra tính ngẫu nhiên tổng thể: chi-square tần suất 45 số
cnt = Counter(n for d in draws for n in d)
exp = N * 6 / 45
chi2 = sum((cnt[i] - exp) ** 2 / exp for i in range(1, 46))
print(f"\n[1] Chi-square đều 45 số: {chi2:.1f} (df=44, ngưỡng 5% ≈ 60.5; <60.5 = không bác bỏ được 'đều')")
print(f"    Số ra nhiều nhất: {cnt.most_common(3)}, ít nhất: {cnt.most_common()[-3:]}; kỳ vọng mỗi số ≈ {exp:.1f}")

# 2. Tự tương quan: số ở kỳ t có xu hướng lặp ở kỳ t+1 không?
rep = [len(set(draws[i]) & set(draws[i-1])) for i in range(1, N)]
print(f"\n[2] TB số lặp từ kỳ liền trước: {sum(rep)/len(rep):.3f} (kỳ vọng ngẫu nhiên = 6*6/45 = 0.800)")

# 3. Backtest 'rổ 30 số' theo nhiều quy tắc chọn, nhìn lại W kỳ (5-10-30)
def pool_hot(hist, k=30):
    c = Counter(n for d in hist for n in d)
    return set(sorted(range(1, 46), key=lambda n: (-c[n], n))[:k])
def pool_cold(hist, k=30):
    c = Counter(n for d in hist for n in d)
    return set(sorted(range(1, 46), key=lambda n: (c[n], n))[:k])
def pool_gap(hist, k=30):  # số lâu chưa ra nhất ('chu kỳ')
    gap = {}
    for n in range(1, 46):
        g = 0
        for d in reversed(hist):
            if n in d: break
            g += 1
        gap[n] = g
    return set(sorted(range(1, 46), key=lambda n: (-gap[n], n))[:k])
def pool_recent(hist, k=30):  # 30 số xuất hiện gần nhất
    seen = []
    for d in reversed(hist):
        for n in d:
            if n not in seen: seen.append(n)
        if len(seen) >= k: break
    return set(seen[:k])

rules = {'HOT (nhiều nhất)': pool_hot, 'COLD (ít nhất)': pool_cold, 'GAP (lâu chưa ra)': pool_gap, 'RECENT (vừa ra gần đây)': pool_recent}
E = 6 * 30 / 45  # kỳ vọng số bóng rơi vào rổ 30 = 4.0
# xác suất lý thuyết để cả 6 số trong rổ 30 / >=5 trong rổ
from math import comb
def p_in(k): return comb(30, k) * comb(15, 6 - k) / comb(45, 6)
print(f"\n[3] Rổ 30 số: kỳ vọng ngẫu nhiên = {E:.3f} số/kỳ rơi vào rổ; P(6/6 trong rổ)={p_in(6):.4f}, P(>=5)={p_in(5)+p_in(6):.4f}")
print(f"    {'Quy tắc':26s} {'W':>3s} {'TB số vào rổ':>13s} {'z':>6s} {'%kỳ ≥5/6':>9s} {'%kỳ 6/6':>8s}")
sd = math.sqrt(6 * (30/45) * (15/45) * (45-6)/(45-1))  # hypergeometric sd of one draw
for name, f in rules.items():
    for W in (5, 10, 30):
        hits = []
        for t in range(W, N):
            p = f(draws[t-W:t])
            hits.append(len(p & set(draws[t])))
        m = sum(hits) / len(hits)
        z = (m - E) / (sd / math.sqrt(len(hits)))
        ge5 = sum(h >= 5 for h in hits) / len(hits)
        eq6 = sum(h == 6 for h in hits) / len(hits)
        print(f"    {name:26s} {W:>3d} {m:>13.3f} {z:>6.2f} {ge5:>9.1%} {eq6:>8.1%}")

# 4. 'Chu kỳ giống nhau': tìm cửa sổ W kỳ trước giống nhất (tương tự tần suất) trong quá khứ -> xem kỳ sau có giống không
def vec(hist):
    c = Counter(n for d in hist for n in d)
    return [c[n] for n in range(1, 46)]
def cos(a, b):
    na = math.sqrt(sum(x*x for x in a)); nb = math.sqrt(sum(x*x for x in b))
    return sum(x*y for x, y in zip(a, b)) / (na*nb)
print("\n[4] 'Tìm mẫu giống trong quá khứ rồi dự đoán kỳ sau' (analog): rổ 30 = số ra nhiều nhất ở các kỳ SAU những lần mẫu giống")
for W in (5, 10):
    res = []
    for t in range(max(W*3, 200), N):   # đủ lịch sử để tìm
        cur = vec(draws[t-W:t])
        best = sorted(((cos(cur, vec(draws[s-W:s])), s) for s in range(W, t-1)), reverse=True)[:10]
        c = Counter(n for _, s in best for n in draws[s])
        pool = set(sorted(range(1, 46), key=lambda n: (-c[n], n))[:30])
        res.append(len(pool & set(draws[t])))
    m = sum(res)/len(res); z = (m - E)/(sd/math.sqrt(len(res)))
    print(f"    W={W:>2d}: TB số vào rổ = {m:.3f} (kỳ vọng {E:.3f}), z = {z:.2f}, n={len(res)}")

# 5. So với rổ NGẪU NHIÊN thuần túy (mô phỏng) để thấy dao động bình thường
random.seed(1)
sims = []
for _ in range(2000):
    tot = 0
    for t in range(N - 10):
        tot += len(set(random.sample(range(1, 46), 30)) & set(draws[t+10]))
    sims.append(tot / (N - 10))
sims.sort()
print(f"\n[5] Rổ 30 số NGẪU NHIÊN, 2000 lần mô phỏng: TB {sum(sims)/len(sims):.3f}; khoảng 95% = [{sims[50]:.3f}, {sims[1949]:.3f}]")
print("    => mọi chiến lược nằm trong khoảng này đều KHÔNG khác ngẫu nhiên.")
