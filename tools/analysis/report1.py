import json, math, sys
import numpy as np
d = json.load(open(sys.argv[1]))
out = d['out']; print("Backtest walk-forward:", d['N']-d['START'], "kỳ gần nhất (mỗi kỳ chỉ dùng dữ liệu TRƯỚC kỳ đó)")
price = 10000
rnd = np.array(out['RANDOM_10']['perDraw'])
print(f"\n{'Chiến lược':18s}{'vé/kỳ':>6s}{'TB trùng/vé':>12s}{'z vs 0.8':>9s}{'Δ vs RANDOM':>12s}{'z Δ':>6s}{'vé ≥3 số':>9s}{'G2':>4s}{'G1':>4s}{'ROI(không JP)':>14s}")
for k, o in out.items():
    pd = np.array(o['perDraw'], dtype=float)
    ok = ~np.isnan(pd)
    pd = pd[ok]
    tk = o['tickets']
    mean = pd.mean()
    # z theo từng kỳ (kỳ độc lập, vé trong kỳ tương quan)
    z = (mean - 0.8) / (pd.std(ddof=1) / math.sqrt(len(pd)))
    diff = pd - rnd[ok]
    zd = diff.mean() / (diff.std(ddof=1) / math.sqrt(len(diff))) if k != 'RANDOM_10' else float('nan')
    h = o['hits']
    ge3 = sum(h[3:])
    cost = tk * price
    roi = (o['prize'] - cost) / cost
    print(f"{k:18s}{tk/len(pd):>6.1f}{mean:>12.3f}{z:>9.2f}{diff.mean():>12.3f}{zd:>6.2f}{ge3:>9d}{h[4]:>4d}{h[5]:>4d}{roi:>14.1%}")
print("\nPhân bố số trùng/vé (đếm vé):")
for k, o in out.items(): print(f"  {k:18s}", o['hits'][:6], f"(tổng {o['tickets']} vé)")
# lý thuyết
from math import comb
tot = comb(45,6)
p = [comb(6,k)*comb(39,6-k)/tot for k in range(7)]
print("\nLý thuyết 1 vé ngẫu nhiên: ", [f"{x:.5f}" for x in p[:6]], "P6=%.2e" % p[6])
print("TB trùng = 0.800; sd/vé = %.3f" % math.sqrt(sum(((k-0.8)**2)*p[k] for k in range(7))))
ev = p[3]*30000+p[4]*300000+p[5]*10_000_000
print(f"EV/vé không JP = {ev:,.0f}đ ({ev/price:.1%}); cộng JP 12 tỷ = {ev+p[6]*12e9:,.0f}đ ({(ev+p[6]*12e9)/price:.1%})")
# power: cần bao nhiêu kỳ để phát hiện lift
sd10 = np.std(rnd[~np.isnan(rnd)], ddof=1)
print(f"\nsd của TB trùng/vé theo kỳ với 10 vé: {sd10:.3f}")
for lift in (0.02, 0.04, 0.08):
    n = (2*sd10/lift)**2   # z=2, so với hằng số 0.8
    print(f"  Phát hiện mức tăng +{lift:.2f} số/vé (≈{lift/0.8:.0%}) ở z=2 cần ~{n:,.0f} kỳ ≈ {n/3/52:.1f} năm (3 kỳ/tuần)")
