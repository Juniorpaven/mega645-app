import { describe, expect, it } from 'vitest';
import { runBacktest } from './backtest';
import { analyze, formatDrawLine, type Draw } from './strategies';

// 45 kỳ giả lập có tính quy luật để test ổn định
const draws: Draw[] = Array.from({ length: 45 }, (_, i) => {
  const d = new Date(Date.UTC(2026, 0, 1 + i * 2));
  const base = (i * 7) % 39;
  return { date: d.toISOString().slice(0, 10), numbers: [1, 2, 3, 4, 5, 6].map(k => ((base + k * 6) % 45) + 1).sort((a, b) => a - b) };
});

describe('runBacktest', () => {
  const rows = runBacktest(draws, 10);

  it('kiểm tra đúng số kỳ, mỗi kỳ đủ 7 nhóm (6 cách đánh + đối chứng)', () => {
    const targets = new Set(rows.map(r => r.target));
    expect(targets.size).toBe(10);
    expect(rows).toHaveLength(70);
  });

  it('phân bố trùng 0..6 cộng lại đúng số vé', () => {
    rows.forEach(r => {
      expect(r.hits).toHaveLength(7);
      expect(r.hits.reduce((a, b) => a + b, 0)).toBe(r.tickets);
    });
  });

  it('không nhìn trước: kết quả trùng với việc chạy tay chỉ bằng dữ liệu trước kỳ đó', () => {
    const t = draws.length - 1;
    const history = draws.slice(t - 60 < 0 ? 0 : t - 60, t).reverse();
    const manual = analyze(history.map(formatDrawLine)).strategies.COMBINATORIAL_10;
    const actual = draws[t].numbers;
    const hits = [0, 0, 0, 0, 0, 0, 0];
    manual.forEach(tk => { hits[tk.numbers.filter(n => actual.includes(n)).length]++; });
    const row = rows.find(r => r.target === draws[t].date && r.strategy === 'COMBINATORIAL_10');
    expect(row?.hits).toEqual(hits);
  });

  it('không đủ 30 kỳ lịch sử thì không kiểm tra', () => {
    expect(runBacktest(draws.slice(0, 30), 10)).toEqual([]);
  });
});
