/**
 * Job tự động (chạy bởi .github/workflows/auto-predict.yml, hoặc chạy tay: npm run predict)
 *
 *   1. Bảo Google Sheets cào kết quả mới nhất ngay (action SYNC)
 *   2. Lấy 60 kỳ gần nhất từ DATA_MEGA
 *   3. Sinh vé của TẤT CẢ chiến lược bằng đúng code của app (src/strategies.ts)
 *   4. Ghi vào DU_DOAN_LOG cho kỳ KẾ TIẾP (server chống ghi trùng theo kỳ + chiến lược)
 *
 * Kỳ sau khi có kết quả, Apps Script tự đối soát và dựng báo cáo trong DOI_SOAT_CUON_CHIEU.
 * Biến môi trường: SCRIPT_URL (bắt buộc), SHEETS_TOKEN (nếu Apps Script có đặt API_TOKEN).
 */
import { analyze, formatDrawLine, STRATEGY_LABELS, type Draw, type StrategyId } from '../src/strategies';

const SCRIPT_URL = process.env.SCRIPT_URL;
const TOKEN = process.env.SHEETS_TOKEN ?? '';

if (!SCRIPT_URL) {
  console.error('Thiếu SCRIPT_URL (URL Web App Apps Script, kết thúc bằng /exec). Hãy thêm GitHub Secret SCRIPT_URL.');
  process.exit(1);
}

// Apps Script trả 302 sang script.googleusercontent.com cho POST; fetch tự theo redirect và lấy nội dung JSON.
const post = async (payload: Record<string, unknown>) => {
  const res = await fetch(SCRIPT_URL, {
    method: 'POST',
    redirect: 'follow',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...payload, token: TOKEN }),
  });
  const text = await res.text();
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error(`Phản hồi không phải JSON (HTTP ${res.status}): ${text.slice(0, 200)}`);
  }
};

const getDraws = async (limit: number): Promise<Draw[]> => {
  const res = await fetch(`${SCRIPT_URL}?action=draws&limit=${limit}`, { redirect: 'follow' });
  const json = (await res.json()) as { status: string; message?: string; data?: { date: string; numbers: number[] }[] };
  if (json.status !== 'SUCCESS' || !Array.isArray(json.data)) throw new Error(json.message ?? 'Không lấy được danh sách kỳ quay');
  return json.data.map(d => ({ date: d.date, numbers: d.numbers }));
};

const summaryLine = (text: string) => {
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) {
    import('node:fs').then(fs => fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY!, text + '\n'));
  }
};

const main = async () => {
  // 1. Cào kết quả mới nhất (không chặn nếu lỗi: trigger hằng giờ trên Sheets vẫn chạy)
  try {
    const sync = await post({ action: 'SYNC' });
    console.log('SYNC:', sync.status, sync.message ?? '');
  } catch (err) {
    console.warn('SYNC thất bại, dùng dữ liệu đã có:', String(err));
  }

  // 2. Dữ liệu
  const draws = await getDraws(60);
  if (draws.length < 30) throw new Error(`Chỉ có ${draws.length} kỳ, cần ≥ 30 để sinh dự đoán`);
  const basedOn = draws[0].date;
  const ageDays = Math.floor((Date.now() - new Date(basedOn + 'T12:00:00+07:00').getTime()) / 86400000);
  if (ageDays > 4) console.warn(`Cảnh báo: kỳ mới nhất (${basedOn}) đã ${ageDays} ngày — có thể chưa cào được kết quả mới.`);

  // 3. Sinh vé bằng đúng thuật toán của app
  const result = analyze(draws.map(formatDrawLine));
  const strategies: Record<string, number[][]> = {};
  (Object.keys(result.strategies) as StrategyId[]).forEach(id => {
    const tickets = result.strategies[id].map(t => t.numbers);
    if (tickets.length > 0) strategies[id] = tickets;
  });
  if (Object.keys(strategies).length === 0) throw new Error('Không có chiến lược nào sinh được vé');

  // 4. Ghi vào Sheets
  const res = await post({ action: 'LOG_PREDICTIONS', basedOnDate: basedOn, strategies });
  if (res.status !== 'SUCCESS') throw new Error(`Ghi dự đoán thất bại: ${JSON.stringify(res)}`);

  const logged = (res.logged as string[] | undefined) ?? [];
  const skipped = (res.skipped as string[] | undefined) ?? [];
  summaryLine(`### Dự đoán sau kỳ ${basedOn}`);
  summaryLine(`- Đã ghi mới: ${logged.length ? logged.map(id => STRATEGY_LABELS[id as StrategyId] ?? id).join(', ') : '(không có — đã ghi trước đó)'}`);
  if (skipped.length) summaryLine(`- Bỏ qua vì đã có: ${skipped.join(', ')}`);
  summaryLine(`- Số dòng ghi: ${String(res.rows ?? 0)}`);
};

main().catch(err => {
  console.error('LỖI:', err instanceof Error ? err.message : err);
  process.exit(1);
});
