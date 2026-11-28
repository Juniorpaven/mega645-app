// File: src/backtest.ts
// Kiểm tra lịch sử (walk-forward): với MỖI kỳ quá khứ, chạy đúng thuật toán hiện tại chỉ với dữ liệu TRƯỚC kỳ đó,
// rồi so vé sinh ra với kết quả thật của kỳ đó. Không có "nhìn trước" dữ liệu tương lai.

import { analyze, formatDrawLine, type Draw, type StrategyId } from './strategies';

/** Số kỳ quá khứ đưa vào thuật toán cho mỗi lần dự đoán (giống job tự động: 60 kỳ gần nhất) */
export const BACKTEST_HISTORY = 60;

export type BacktestRow = {
  /** Kỳ được dự đoán (yyyy-mm-dd) */
  target: string;
  /** Kết quả thật của kỳ đó */
  result: number[];
  strategy: StrategyId;
  tickets: number;
  /** hits[k] = số vé trùng đúng k số (k = 0..6) */
  hits: number[];
};

/**
 * @param drawsChrono kỳ quay tăng dần theo ngày (cũ nhất trước)
 * @param count số kỳ gần nhất cần kiểm tra
 */
export const runBacktest = (drawsChrono: Draw[], count: number): BacktestRow[] => {
  const rows: BacktestRow[] = [];
  const start = Math.max(30, drawsChrono.length - count); // cần tối thiểu 30 kỳ trước đó để thuật toán chạy
  for (let t = start; t < drawsChrono.length; t++) {
    const history = drawsChrono.slice(Math.max(0, t - BACKTEST_HISTORY), t).reverse(); // mới nhất trước
    const { strategies } = analyze(history.map(formatDrawLine));
    const actual = drawsChrono[t].numbers;
    (Object.keys(strategies) as StrategyId[]).forEach(id => {
      const tickets = strategies[id];
      if (tickets.length === 0) return;
      const hits = [0, 0, 0, 0, 0, 0, 0];
      tickets.forEach(tk => { hits[tk.numbers.filter(n => actual.includes(n)).length]++; });
      rows.push({ target: drawsChrono[t].date, result: [...actual], strategy: id, tickets: tickets.length, hits });
    });
  }
  return rows;
};
