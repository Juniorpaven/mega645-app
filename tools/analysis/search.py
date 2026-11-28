import json, sys, math
import numpy as np

rows = sorted((json.loads(l)['date'], json.loads(l)['result']) for l in open(sys.argv[1]) if l.strip())
N_ALL = len(rows)
M = np.zeros((N_ALL, 45), dtype=np.int8)
for i, (_, r) in enumerate(rows):
    for n in r: M[i, n-1] = 1
print(f"Tổng {N_ALL} kỳ ({rows[0][0]} -> {rows[-1][0]})")

WARM = 60
WINDOWS = [3, 5, 7, 10, 15, 20, 30, 50]
KS = [10, 15, 20, 30]
RULES = ['hot', 'cold', 'gap_long', 'gap_short', 'trend_up', 'trend_down']

def score_matrix(M, rule, W):
    """score[t, n] chỉ dùng thông tin TRƯỚC kỳ t."""
    N = M.shape[0]
    cs = np.vstack([np.zeros((1, 45)), np.cumsum(M, axis=0)])  # cs[t] = tổng trước kỳ t
    t = np.arange(N)
    lo = np.maximum(t - W, 0)
    cntW = cs[t] - cs[lo]
    if rule == 'hot': return cntW
    if rule == 'cold': return -cntW
    if rule in ('gap_long', 'gap_short'):
        gap = np.zeros((N, 45)); last = np.full(45, -1)
        for i in range(N):
            gap[i] = i - last - 1 if True else 0
            last = np.where(M[i] == 1, i, last)
        return gap if rule == 'gap_long' else -gap
    L = 50
    loL = np.maximum(t - L, 0)
    cntL = cs[t] - cs[loL]
    trend = cntW / np.maximum(t - lo, 1)[:, None] - cntL / np.maximum(t - loL, 1)[:, None]
    return trend if rule == 'trend_up' else -trend

def hits_for(score, M, k, idx):
    eps = np.arange(45)[None, :] * 1e-9
    s = score[idx] - eps
    top = np.argpartition(-s, k - 1, axis=1)[:, :k]
    return np.take_along_axis(M[idx], top, axis=1).sum(axis=1)

def zstat(h, k):
    p = k / 45; mean = 6 * p; var = 6 * p * (1 - p) * 39 / 44
    return (h.mean() - mean) / math.sqrt(var / len(h))

def run(M, split=0.7):
    N = M.shape[0]
    idx_all = np.arange(WARM, N)
    cut = WARM + int((N - WARM) * split)
    tr, te = np.arange(WARM, cut), np.arange(cut, N)
    res = []
    for rule in RULES:
        Ws = [0] if rule.startswith('gap') else WINDOWS
        for W in Ws:
            sc = score_matrix(M, rule, W if W else 1)
            for k in KS:
                res.append((rule, W, k, zstat(hits_for(sc, M, k, tr), k), zstat(hits_for(sc, M, k, te), k),
                            hits_for(sc, M, k, te).mean(), 6 * k / 45))
    return res, len(tr), len(te)

def summarize(name, M):
    res, ntr, nte = run(M)
    res.sort(key=lambda r: -r[3])
    print(f"\n=== {name}: {len(res)} cấu hình; train {ntr} kỳ, test {nte} kỳ ===")
    print("Top 8 theo TRAIN (cấu hình 'đẹp nhất' tìm được) và kết quả TEST (chưa từng thấy):")
    print(f"  {'quy tắc':10s} {'W':>3s} {'rổ':>3s} {'z train':>8s} {'z test':>7s} {'TB trúng/rổ (test)':>20s}")
    for r in res[:8]:
        print(f"  {r[0]:10s} {r[1]:>3d} {r[2]:>3d} {r[3]:>8.2f} {r[4]:>7.2f} {r[5]:>10.3f} (ngẫu nhiên {r[6]:.3f})")
    zs_tr = np.array([r[3] for r in res]); zs_te = np.array([r[4] for r in res])
    print(f"  Toàn bộ cấu hình: z train max={zs_tr.max():.2f}, z test max={zs_te.max():.2f}, test có |z|>1.96: {(abs(zs_te)>1.96).sum()}/{len(res)}"
          f" (ngẫu nhiên thuần túy kỳ vọng ≈ {0.05*len(res):.0f})")
    print(f"  Tương quan giữa z train và z test của các cấu hình: {np.corrcoef(zs_tr, zs_te)[0,1]:.2f} (≈0 nghĩa là điểm train không dự báo được test)")
    return res[0]

# A. Dữ liệu thật (toàn bộ ~8 năm) và 3 năm gần nhất
best_all = summarize("DỮ LIỆU THẬT — toàn bộ lịch sử", M)
last3 = M[-468:]
best3 = summarize("DỮ LIỆU THẬT — 3 năm gần nhất", last3)

# B. Dữ liệu NGẪU NHIÊN giả lập, cùng quy trình: 'cấu hình tốt nhất' thường tốt đến đâu chỉ do may?
rng = np.random.default_rng(7)
def fake(n):
    F = np.zeros((n, 45), dtype=np.int8)
    for i in range(n): F[i, rng.choice(45, 6, replace=False)] = 1
    return F
bt, be = [], []
for rep in range(25):
    res, _, _ = run(fake(N_ALL))
    res.sort(key=lambda r: -r[3])
    bt.append(res[0][3]); be.append(res[0][4])
print(f"\n=== MÔ PHỎNG: 25 bộ dữ liệu NGẪU NHIÊN ({N_ALL} kỳ), mỗi bộ tìm 'cấu hình tốt nhất' trên train ===")
print(f"  z train của cấu hình tốt nhất: TB {np.mean(bt):.2f} (min {np.min(bt):.2f}, max {np.max(bt):.2f})  <- 'đẹp' hoàn toàn do may mắn khi thử nhiều cấu hình")
print(f"  z test của cấu hình đó:        TB {np.mean(be):.2f} (min {np.min(be):.2f}, max {np.max(be):.2f})  <- quay về ≈ 0")
print(f"\nSo sánh: dữ liệu thật, cấu hình tốt nhất toàn bộ lịch sử: z train {best_all[3]:.2f} -> z test {best_all[4]:.2f}")
print(f"         dữ liệu thật, 3 năm gần nhất:                    z train {best3[3]:.2f} -> z test {best3[4]:.2f}")
