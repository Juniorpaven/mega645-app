/**
 * Kiểm tra lịch sử cho 6 cách đánh + nhóm đối chứng, rồi gửi kết quả lên Google Sheets (action LOG_BACKTEST).
 * Chạy bởi .github/workflows/backtest.yml hoặc: SCRIPT_URL=... SHEETS_TOKEN=... npm run backtest
 * Biến môi trường: SCRIPT_URL (bắt buộc), SHEETS_TOKEN, BACKTEST_DRAWS (mặc định 300), DRY_RUN=1 (chỉ in, không gửi).
 */
import { runBacktest, BACKTEST_HISTORY } from '../src/backtest';
import { STRATEGY_LABELS, type Draw, type StrategyId } from '../src/strategies';

const SCRIPT_URL = process.env.SCRIPT_URL;
const TOKEN = process.env.SHEETS_TOKEN ?? '';
const COUNT = Math.min(Math.max(parseInt(process.env.BACKTEST_DRAWS ?? '300', 10) || 300, 10), 1000);
const DRY = process.env.DRY_RUN === '1';

if (!SCRIPT_URL) {
  console.error('Thiếu SCRIPT_URL (URL Web App Apps Script, kết thúc bằng /exec).');
  process.exit(1);
}

const main = async () => {
  const res = await fetch(`${SCRIPT_URL}?action=draws&limit=${COUNT + BACKTEST_HISTORY}`, { redirect: 'follow' });
  const json = (await res.json()) as { status: string; message?: string; data?: { date: string; numbers: number[] }[] };
  if (json.status !== 'SUCCESS' || !Array.isArray(json.data)) throw new Error(json.message ?? 'Không lấy được kỳ quay');
  const chrono: Draw[] = json.data.map(d => ({ date: d.date, numbers: d.numbers })).reverse();

  const t0 = Date.now();
  const rows = runBacktest(chrono, COUNT);
  const targets = new Set(rows.map(r => r.target));
  console.log(`Đã kiểm tra ${targets.size} kỳ (${[...targets][0]} → ${[...targets].pop()}) trong ${((Date.now() - t0) / 1000).toFixed(1)}s`);

  // Tóm tắt nhanh trong log
  const by: Record<string, { t: number; m: number; h3: number }> = {};
  rows.forEach(r => {
    const a = (by[r.strategy] ??= { t: 0, m: 0, h3: 0 });
    a.t += r.tickets;
    a.m += r.hits.reduce((s, c, k) => s + c * k, 0);
    a.h3 += r.hits[3] + r.hits[4] + r.hits[5] + r.hits[6];
  });
  Object.entries(by).forEach(([id, a]) =>
    console.log(`  ${(STRATEGY_LABELS[id as StrategyId] ?? id).padEnd(32)} TB trùng/vé ${(a.m / a.t).toFixed(3)} | vé trúng ≥3 số: ${a.h3}`));

  if (DRY) return;
  const post = await fetch(SCRIPT_URL, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'LOG_BACKTEST',
      token: TOKEN,
      window: targets.size,
      codeVersion: (process.env.GITHUB_SHA ?? 'local').slice(0, 7),
      rows,
    }),
  });
  const text = await post.text();
  let out: Record<string, unknown>;
  try { out = JSON.parse(text); } catch { throw new Error(`Phản hồi không phải JSON: ${text.slice(0, 200)}`); }
  if (out.status !== 'SUCCESS') throw new Error(`Ghi kiểm tra lịch sử thất bại: ${JSON.stringify(out)}`);
  console.log('Đã ghi lên Google Sheets:', JSON.stringify(out));
};

main().catch(err => {
  console.error('LỖI:', err instanceof Error ? err.message : err);
  process.exit(1);
});
