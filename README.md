# Mega 6/45 Pro

Ứng dụng web (React + Vite + PWA) dùng để thống kê và sinh bộ vé Mega 6/45 theo nhiều chiến lược. App kết nối với file Google Sheets `AUTO_DATA_MEGA` để lấy kết quả, ghi dự đoán và đối soát hiệu quả.

> ⚠️ Xổ số là ngẫu nhiên. Các bộ lọc (tần suất, nóng/lạnh, tổng, AC, …) **không làm tăng xác suất trúng**, chúng chỉ quyết định bạn mua *những bộ số nào*. Sheet `DOI_SOAT_CUON_CHIEU` có nhóm đối chứng ngẫu nhiên để bạn tự kiểm chứng điều này bằng dữ liệu thật.

## Kiến trúc và vòng lặp tự động

```
Vietlott ──► Apps Script (cào mỗi giờ + khi job gọi SYNC) ──► Google Sheets AUTO_DATA_MEGA
                                                               ├─ DATA_MEGA            (nguồn dữ liệu DUY NHẤT)
                                                               ├─ DU_DOAN_LOG          (vé dự đoán của mọi chiến lược)
                                                               └─ DOI_SOAT_CUON_CHIEU  (báo cáo: trùng 0–6 số, ROI, so với nhóm ngẫu nhiên)
GitHub Actions (CN/T4/T6 ~19:20) ─ tools/predict.ts: SYNC ► lấy 60 kỳ ► sinh vé bằng src/strategies.ts ► ghi DU_DOAN_LOG
Web (Firebase Hosting): tự làm mới kết quả mỗi 5 phút, hiển thị vé theo thuật toán, có cửa sổ "Báo cáo"
Firestore: chỉ lưu trạng thái "nuôi vé" (lockedMatrix, currentDay)
```

Mỗi kỳ: kết quả mới về → Apps Script đối soát vé của kỳ trước với kết quả đó → báo cáo cập nhật → job sinh dự đoán cho kỳ kế tiếp → lặp lại.

| Thư mục / file | Vai trò |
|---|---|
| `src/strategies.ts` | Toàn bộ chiến lược sinh vé, viết dạng hàm thuần. Dùng RNG có seed nên cùng dữ liệu luôn cho cùng bộ vé. |
| `src/Mega645FilterEngine.ts` | Bộ lọc 10 quy luật và thuật toán bao thu gọn. |
| `src/sheetsApi.ts` | Client gọi Apps Script. |
| `src/components.tsx` | Các component hiển thị. |
| `tools/predict.ts` | Job tự động sinh dự đoán và ghi vào Sheets (`npm run predict`, chạy bởi `.github/workflows/auto-predict.yml`). |
| `src/backtest.ts`, `tools/backtest.ts` | Kiểm tra lịch sử 6 cách đánh (`npm run backtest`, chạy bởi `.github/workflows/backtest.yml`), dữ liệu cho 6 sheet `DS_*`. |
| `tools/e2e/` | Chạy thử cả vòng lặp ở máy bằng bản giả lập Google Sheets. |
| `apps-script/` | Mã nguồn Apps Script cho file Sheets. Xem [hướng dẫn cài](apps-script/README.md). |

Các chiến lược được ghi vào sheet (mỗi cách **30 vé/kỳ**, cùng chi phí, hằng số `TICKETS_PER_STRATEGY`):

| Mã | Nội dung |
|---|---|
| `COMBINATORIAL_10` | 10 quy luật + bao thu gọn, 30 vé |
| `BALANCED` | Hệ thống số cố định (41–45, đuôi 3/8, số nhỏ), 30 vé |
| `WHEEL` | Bao 10 số: khuôn 10 vé + 20 tổ hợp cùng rổ, 30 vé |
| `REVERSE_WHEEL_8` | Bao ngược 8 số, 4 vé |
| `AVOID_POPULAR` | Tránh số phổ biến, 30 vé. **Không tăng xác suất trúng**, chỉ giảm khả năng phải chia Jackpot |
| `EXP_TREND_DOWN` | Thử nghiệm: xu hướng giảm 10/50 kỳ, 30 vé. Backtest 8 năm không khác ngẫu nhiên, chỉ để theo dõi so với nhóm đối chứng |
| `RANDOM_10` | Đối chứng ngẫu nhiên, 30 vé (giữ mã cũ để không đứt dữ liệu) |

> Các số 11, 22, 33, 44 bị loại khỏi mọi bộ vé (`EXCLUDED_NUMBERS` trong `src/strategies.ts`), nhưng vẫn được tính trong thống kê tần suất.

## Chạy ở máy

```bash
npm ci
npm run dev      # http://localhost:5173
npm test         # unit test (vitest)
npm run lint
npm run build
```

Có thể khai báo các biến tuỳ chọn sau trong file `.env.local`:

```
VITE_GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/.../exec
VITE_SHEETS_TOKEN=<trùng với API_TOKEN trong Apps Script>
```

## Triển khai

- **Job tự động:** thêm GitHub Secret `SCRIPT_URL` (và `SHEETS_TOKEN` nếu dùng token). Xem [apps-script/README.md](apps-script/README.md#vòng-lặp-tự-động).
- **Web app:** push lên `main`, GitHub Actions sẽ chạy lint, test, build rồi deploy lên Firebase Hosting.
  - Có thể thêm các secret `VITE_GOOGLE_SCRIPT_URL` và `VITE_SHEETS_TOKEN` nếu dùng.
- **Firestore rules:** workflow không deploy rules, cần chạy tay bằng lệnh `firebase deploy --only firestore:rules`.
- **Apps Script:** xem [apps-script/README.md](apps-script/README.md).
