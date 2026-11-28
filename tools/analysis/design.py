import json, sys, itertools, random
from collections import Counter
from math import comb
T = json.load(open(sys.argv[1]))
def cover(tickets, pool, t):
    subs = set()
    for tk in tickets:
        for c in itertools.combinations(tk, t): subs.add(c)
    allc = list(itertools.combinations(sorted(pool), t))
    return sum(c in subs for c in allc)/len(allc)
print("== COMBINATORIAL_10 (30 vé, 40 ngữ cảnh gần nhất) ==")
cs=[]; mx=[]; cov3=[]; cov4=[]; distinct=[]
for tks in T['COMBINATORIAL_10']:
    pool = sorted({n for t in tks for n in t})
    c = Counter(n for t in tks for n in t)
    mx.append(max(c.values())); distinct.append(len(pool))
    cov3.append(cover(tks, pool, 3)); cov4.append(cover(tks, pool, 4))
print(f"  số khác nhau dùng trong 30 vé: TB {sum(distinct)/len(distinct):.1f}/15")
print(f"  1 số xuất hiện nhiều nhất trong {sum(mx)/len(mx):.1f}/30 vé (đều nhau sẽ là 12/30)")
print(f"  phủ bộ 3 số trong rổ: {sum(cov3)/len(cov3):.0%} | phủ bộ 4 số: {sum(cov4)/len(cov4):.1%}")
tks = T['COMBINATORIAL_10'][-1]
c = Counter(n for t in tks for n in t)
print("  kỳ gần nhất, số lần xuất hiện:", sorted(c.items(), key=lambda x:-x[1]))
# thử thay tie-break ngẫu nhiên + greedy phủ (tham khảo)
def greedy(pool, k=30, seed=1):
    rnd = random.Random(seed); cands = list(itertools.combinations(pool, 6)); rnd.shuffle(cands)
    cands = cands[:1500]; covered=set(); chosen=[]
    for _ in range(k):
        best=None; bs=-1
        for cnd in cands:
            s = sum(sub not in covered for sub in itertools.combinations(cnd,4))
            if s>bs: bs=s; best=cnd
        chosen.append(best); covered.update(itertools.combinations(best,4))
    return chosen
pool = sorted({n for t in tks for n in t})
g = greedy(pool)
c2 = Counter(n for t in g for n in t)
print(f"  [đối chiếu] greedy phủ bộ-4: phủ 4-số {cover(g,pool,4):.1%}, 3-số {cover(g,pool,3):.0%}, số nhiều nhất {max(c2.values())}/30")
print("\n== WHEEL (khuôn 10 vé trên rổ 10 số) ==")
TPL=[[0,1,2,3,4,5],[0,1,2,6,7,8],[0,1,3,4,6,9],[0,2,3,5,7,8],[1,4,5,6,8,9],[2,3,4,7,8,9],[0,3,5,6,7,9],[1,2,4,5,8,9],[3,4,6,7,8,5],[0,1,2,9,4,8]]
cnt = Counter(i for t in TPL for i in t); print("  mỗi vị trí xuất hiện:", [cnt[i] for i in range(10)], "(đều nhau = 6)")
print("  Bảo đảm: nếu kỳ quay có j số nằm trong rổ 10 số thì vé tốt nhất trùng tối thiểu bao nhiêu / TB bao nhiêu:")
for j in range(2,7):
    best=[]
    for sub in itertools.combinations(range(10), j):
        best.append(max(len(set(t)&set(sub)) for t in TPL))
    print(f"   j={j}: tối thiểu {min(best)}, TB {sum(best)/len(best):.2f}   (P(j số trong rổ) ngẫu nhiên = {comb(10,j)*comb(35,6-j)/comb(45,6):.4f})")
print("\n== REVERSE_WHEEL_8 (4 vé trên 8 số) ==")
T4=[[0,1,2,3,4,5],[0,1,2,3,6,7],[0,1,4,5,6,7],[2,3,4,5,6,7]]
for j in range(3,7):
    best=[max(len(set(t)&set(sub)) for t in T4) for sub in itertools.combinations(range(8), j)]
    print(f"   j={j} số trong 8 số: tối thiểu {min(best)}, TB {sum(best)/len(best):.2f}   (P ngẫu nhiên = {comb(8,j)*comb(37,6-j)/comb(45,6):.5f})")
print("\n== BALANCED: số hay xuất hiện nhất qua 40 kỳ ==")
c = Counter(n for tks in T['BALANCED'] for t in tks for n in t)
tot = sum(c.values()); print("  ", [(n, f"{v/tot:.0%}") for n,v in c.most_common(10)], "| số khác nhau:", len(c))
print("  Vé BALANCED kỳ gần nhất:", T['BALANCED'][-1][:5])
print("\n== AVOID_POPULAR: số ≤31 TB/vé:", sum(sum(n<=31 for n in t) for tks in T['AVOID_POPULAR'] for t in tks)/sum(len(t) for t in T['AVOID_POPULAR']))
