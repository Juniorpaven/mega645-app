import json, random, math, sys
from collections import Counter
rows = json.load(open(sys.argv[1]))
draws = [r[1] for r in rows]
PR = {2,3,5,7,11,13,17,19,23,29,31,37,41,43}
def strat(hist):
    c = Counter(n for d in hist for n in d)
    arr = sorted(range(1,46), key=lambda n:(-c[n], abs(n-23)))
    return set(arr[:15]), set(arr[30:])
def rules(nums, last, hot, cold):
    s = 100; fails=set()
    sm = sum(nums)
    if sm<95 or sm>181: fails.add('R1'); s-=25
    ev = sum(n%2==0 for n in nums)
    if ev<2 or ev>4: fails.add('R2'); s-=20
    lo = sum(n<=22 for n in nums)
    if lo<2 or lo>4: fails.add('R3'); s-=20
    ac = len({abs(a-b) for i,a in enumerate(nums) for b in nums[i+1:]})-5
    if ac<6: fails.add('R4'); s-=30
    pairs=0; three=False; st=1
    for i in range(5):
        if nums[i+1]==nums[i]+1:
            pairs+=1; st+=1
            if st>=3: three=True
        else: st=1
    if three or pairs>2: fails.add('R5'); s-=30
    dec=Counter(min(4,n//10) for n in nums)
    if len(dec)<3 or max(dec.values())>3: fails.add('R6'); s-=20
    tl=Counter(n%10 for n in nums)
    if len(tl)<4 or max(tl.values())>2: fails.add('R7'); s-=15
    rg = nums[-1]-nums[0]
    if rg<22 or rg>43: fails.add('R8r'); s-=15
    pc = sum(n in PR for n in nums)
    if pc<1 or pc>3: fails.add('R8p'); s-=15
    if len(last)>=6 and sum(n in last for n in nums)>2: fails.add('R9'); s-=35
    h=sum(n in hot for n in nums); c=sum(n in cold for n in nums)
    if h>=5 or c>=4 or (h==0 and c==0): fails.add('R10'); s-=25
    return max(0,s), fails
random.seed(3)
N=len(draws); T0 = N-400
fa=Counter(); fr=Counter(); passA=0; passR=0; nR=0
ctxn=0
allpassA=0; allpassR=0
for t in range(T0, N):
    hist = draws[t-30:t]; last = draws[t-1]
    hot,cold = strat(hist)
    s,f = rules(draws[t], set(last), hot, cold)
    ctxn+=1
    passA += s>=60; allpassA += (len(f)==0)
    for r in f: fa[r]+=1
    M=1500; pr=0; ap=0
    for _ in range(M):
        c = sorted(random.sample(range(1,46),6))
        s2,f2 = rules(c, set(last), hot, cold)
        pr += s2>=60; ap += (len(f2)==0)
        for r in f2: fr[r]+=1/M
    passR += pr/M; allpassR += ap/M; nR+=1
print(f"Phân tích 10 quy luật trên {ctxn} kỳ gần nhất (mỗi kỳ dùng 30 kỳ trước làm ngữ cảnh), so với {1500} bộ ngẫu nhiên/kỳ")
print(f"{'Quy luật':8s}{'KQ thật vi phạm':>16s}{'Ngẫu nhiên vi phạm':>20s}")
for r in ['R1','R2','R3','R4','R5','R6','R7','R8r','R8p','R9','R10']:
    print(f"{r:8s}{fa[r]/ctxn:>16.1%}{fr[r]/ctxn:>20.1%}")
print(f"\nĐạt điểm ≥60 (ngưỡng bộ lọc bao thu gọn): KQ thật {passA/ctxn:.1%}  |  bộ ngẫu nhiên {passR/nR:.1%}  | tỷ số {passA/ctxn/(passR/nR):.3f}")
print(f"Qua TẤT CẢ quy luật (không vi phạm nào):   KQ thật {allpassA/ctxn:.1%}  |  bộ ngẫu nhiên {allpassR/nR:.1%} | tỷ số {allpassA/ctxn/(allpassR/nR):.3f}")
# toàn không gian R1-R8 (không phụ thuộc ngữ cảnh)
tot=0; ok=0; K=300000
for _ in range(K):
    c = sorted(random.sample(range(1,46),6))
    s,f = rules(c,set(),set(),set(range(100,200)))  # tắt R9,R10 (R10 sẽ vi phạm hot=0&cold=0 -> bỏ qua)
    f.discard('R10'); ok += (len(f)==0)
print(f"\nR1–R8 trên {K:,} bộ ngẫu nhiên: {ok/K:.1%} bộ thoả tất cả => bộ lọc loại ~{1-ok/K:.0%} không gian")
real_ok=0
for d in draws:
    s,f = rules(d,set(),set(),set(range(100,200))); f.discard('R10'); real_ok += (len(f)==0)
print(f"R1–R8 trên {len(draws)} kỳ thật lịch sử: {real_ok/len(draws):.1%} thoả tất cả")
