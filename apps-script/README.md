# Apps Script cho file Google Sheets `AUTO_DATA_MEGA`

Script này được gắn với file Sheets. Nó làm 4 việc:

1. **Tự cào kết quả** Mega 6/45 mỗi giờ.
   - Nguồn chính: bộ dữ liệu JSONL đối chiếu từ Vietlott ([vietvudanh/vietlott-data](https://github.com/vietvudanh/vietlott-data)), có lịch sử từ kỳ 00198 (25/10/2017).
   - Nguồn dự phòng: trang kết quả của vietlott.vn.
2. **Nhận dự đoán** của tất cả chiến lược từ app. Mỗi cặp (kỳ, chiến lược) chỉ được ghi một lần, nên không còn ghi trùng.
3. **Đối soát** từng vé với **kỳ quay kế tiếp** sau kỳ dùng để dự đoán.
4. **Lập báo cáo** hiệu quả theo chiến lược. Có nhóm đối chứng ngẫu nhiên và mốc lý thuyết để biết chiến lược nào thật sự khác so với mua ngẫu nhiên.

## Cấu trúc 3 sheet sau khi cài

| Sheet | Nội dung |
|---|---|
| `DATA_MEGA` | Cột Ngày, Bóng 1 → 6, Kỳ quay, Nguồn (`GITHUB` / `VIETLOTT` / `MANUAL`), Cập nhật lúc. Kỳ mới nhất ở dòng 2. |
| `DU_DOAN_LOG` | Bảng phẳng, mỗi dòng là 1 vé, với các cột: Thời gian ghi, Dựa trên kỳ, Chiến lược, STT, 6 số, Kỳ đối soát, Kết quả, Số trùng, Giải, Tiền thưởng, Trạng thái. Có sẵn bộ lọc, nên chỉ cần lọc theo `Chiến lược` hoặc `Trạng thái`. |
| `DOI_SOAT_CUON_CHIEU` | Phần A là tổng hợp 30 kỳ gần nhất, phần B là toàn bộ lịch sử, phần C là chi tiết từng kỳ theo từng chiến lược. |

## Cài đặt (khoảng 5 phút)

1. Mở file Sheets, chọn **Tiện ích mở rộng → Apps Script**.
2. Xoá toàn bộ code cũ trong `Code.gs` rồi dán nội dung file [`Code.gs`](./Code.gs) vào.
   - Nếu muốn dùng manifest: vào ⚙️ *Cài đặt dự án*, bật **Hiển thị tệp kê khai "appsscript.json"** rồi dán nội dung [`appsscript.json`](./appsscript.json).
3. Chọn hàm `setupMega` trên thanh công cụ, bấm **Chạy** và cấp quyền. Hàm này sẽ:
   - sao lưu 3 sheet cũ thành các sheet ẩn `BK_*_<thời gian>`;
   - nạp toàn bộ lịch sử kỳ quay vào `DATA_MEGA`;
   - chuyển `DU_DOAN_LOG` cũ (dạng khối) sang bảng phẳng, gắn nhãn chiến lược `LEGACY_30`;
   - đối soát và dựng lại báo cáo;
   - xoá các trigger cũ, tạo trigger `syncResults` chạy mỗi giờ.
4. **Triển khai lại Web App, giữ nguyên URL.** Vào **Triển khai → Quản lý các lần triển khai**, bấm ✏️ ở bản đang dùng, chọn *Phiên bản: Phiên bản mới*, rồi bấm **Triển khai**.
   - Đừng chọn "Triển khai mới", vì sẽ ra URL khác và app sẽ không gọi được.
   - Phần *Thực thi với tư cách* để là **Tôi**, *Người có quyền truy cập* để là **Bất kỳ ai**.
5. (Tuỳ chọn, nên làm) **Chống spam**:
   - Vào ⚙️ *Cài đặt dự án → Thuộc tính tập lệnh* và thêm `API_TOKEN = <chuỗi bất kỳ>`.
   - Đặt cùng chuỗi đó vào biến `VITE_SHEETS_TOKEN` khi build app: tạo GitHub Secret tên `VITE_SHEETS_TOKEN`, hoặc dùng file `.env.local` khi chạy ở máy.
   - Lưu ý: token nằm trong bundle JS nên chỉ chặn được bot và spam thông thường, không phải bảo mật tuyệt đối.
   - Khi đã đặt `API_TOKEN`, bản app cũ chưa có token sẽ bị từ chối ghi.

Sau khi cài, menu **🎯 Mega 6/45** xuất hiện trong Sheets với 3 mục: cào và đối soát ngay, chỉ lập lại báo cáo, và chạy lại setup.

## API (app React dùng)

- `GET ?action=draws&limit=60`: trả về `{status:"SUCCESS", data:[{date:"yyyy-mm-dd", numbers:[..6], id}]}`, mới nhất đứng đầu.
- `GET ?action=summary`: trả về tóm tắt hiệu quả 30 kỳ theo chiến lược, dạng JSON.
- `POST {action:"LOG_PREDICTIONS", basedOnDate, strategies:{TEN_CHIEN_LUOC:[[6 số], ...]}, token}`
- `GET ?action=overview`: tổng quan 6 cách đánh (theo dõi thật và kiểm tra lịch sử).
- `POST {action:"LOG_BACKTEST", window, codeVersion, rows:[{target, result, strategy, tickets, hits:[7]}], token}`: ghi kết quả kiểm tra lịch sử (do `tools/backtest.ts` gửi).
- `POST {action:"SYNC", token}`: cào kết quả ngay và đối soát (dùng cho job tự động).
- `POST {action:"ADD_DRAW_RESULT", date, numbers, token}`: dùng cho kỳ nhập tay. Nguồn tự động sẽ ghi đè nếu số chính thức khác.
- Script vẫn nhận payload cũ `{action:"LOG_PREDICTIONS", targetDate:"Dự đoán sau kỳ X", tickets}`, nên bản app cũ vẫn chạy được.

## Vòng lặp tự động

```
GitHub Actions (CN/T4/T6 ~19:20 giờ VN, dự phòng 09:30 hằng ngày)
  1. POST SYNC            -> Apps Script cào kết quả kỳ mới ngay, đối soát vé của kỳ trước, dựng lại báo cáo
  2. GET draws            -> lấy 60 kỳ gần nhất
  3. tools/predict.ts     -> sinh vé của mọi chiến lược bằng đúng code của app
  4. POST LOG_PREDICTIONS -> ghi DU_DOAN_LOG cho kỳ KẾ TIẾP (server chống trùng theo kỳ + chiến lược)
Kỳ kế tiếp có kết quả -> lặp lại từ bước 1. Trigger hằng giờ của Apps Script là phương án dự phòng cho bước cào.
```

Cài đặt cho job tự động (GitHub → Settings → Secrets and variables → Actions):
- `SCRIPT_URL`: URL Web App Apps Script (kết thúc bằng `/exec`).
- `SHEETS_TOKEN`: trùng với `API_TOKEN` trong Thuộc tính tập lệnh. Nếu chưa đặt `API_TOKEN`, để trống.
- (nếu dùng token) `VITE_SHEETS_TOKEN`: cùng giá trị, để web build kèm token.

Chạy thử ngay: tab **Actions → Tự động cập nhật kết quả và sinh dự đoán → Run workflow**.
Workflow có lịch chỉ chạy từ nhánh `main`. Với repo công khai, GitHub tự tắt workflow có lịch sau 60 ngày repo không có hoạt động: lúc đó bấm **Enable workflow**.

## 6 sheet đối soát riêng (DS_*)

Mỗi cách đánh của luồng động có một sheet riêng. Từ 28/11/2026, **mọi cách đánh đều sinh 30 vé/kỳ** (cùng chi phí 300.000đ) để so sánh công bằng; kỳ đầu tiên (đối soát 29/11) vẫn là số vé cũ vì dự đoán đã ghi trước khi đổi. Nhóm đối chứng `RANDOM_10` dùng làm mốc so sánh trong từng sheet.

| Sheet | Cách đánh |
|---|---|
| `DS_10_QUY_LUAT` | 10 quy luật + bao thu gọn (30 vé) |
| `DS_SO_CO_DINH` | Hệ thống số cố định (30 vé) |
| `DS_BAO_10_SO` | Bao 10 số (30 vé) |
| `DS_DANH_NGUOC` | Đánh ngược rổ 8 số (30 vé) |
| `DS_TRANH_PHO_BIEN` | Tránh số phổ biến (30 vé) |
| `DS_THU_NGHIEM` | Thử nghiệm: xu hướng giảm (30 vé) |

Mỗi sheet gồm:
- **Tóm tắt** (dòng 5–7):
  - **A. Theo dõi thật**: dùng vé job tự động sinh trước mỗi kỳ.
  - **B. Kiểm tra lịch sử**: chạy lại đúng thuật toán hiện tại trên N kỳ quá khứ, mỗi kỳ chỉ dùng dữ liệu trước kỳ đó.
  - **Lý thuyết**: mốc của một vé ngẫu nhiên.
  - Cột "Đang đi đúng hướng?" chỉ kết luận khi có từ 100 kỳ trở lên và |z| ≥ 2,64 khi so cặp với nhóm ngẫu nhiên cùng kỳ (đã hiệu chỉnh cho 6 cách đánh).
- **Bảng từng kỳ** cho A và B: số vé trùng 0 đến 6 số, trung bình số trùng, nhóm ngẫu nhiên cùng kỳ, lãi/lỗ kỳ và lũy kế, trung bình lũy kế.
- **Biểu đồ** trung bình số trùng/vé lũy kế, so với nhóm ngẫu nhiên và mốc 0,8.

Phần B có dữ liệu sau khi chạy workflow **Actions → "Kiểm tra lịch sử các cách đánh" → Run workflow** (mặc định 300 kỳ). Kết quả lưu ở sheet `BACKTEST_DU_LIEU`. Workflow tự chạy lại khi thuật toán thay đổi trên `main`. Phần A tự cập nhật mỗi lần có kết quả mới.

Với `EXP_TREND_DOWN`, cấu hình được chọn trên chính dữ liệu lịch sử, nên phần B **không dùng để kết luận**. Chỉ phần A (sau ngày chốt 26/11/2026) mới có giá trị.

Web: nút **Báo cáo** hiện bảng tổng quan 6 cách đánh, lấy từ `GET ?action=overview`.

## Cách đọc báo cáo

- **TB số trùng/vé**: một vé ngẫu nhiên trung bình trùng **0,8 số**.
- **Hệ số so ngẫu nhiên** = TB số trùng / 0,8. Giá trị 1,00 nghĩa là ngang với mua ngẫu nhiên.
- **z so với 0,8** và **z so với RANDOM_10**: tính trên trung bình từng kỳ (các kỳ độc lập, còn vé trong cùng kỳ thì tương quan). z so với RANDOM_10 là so sánh **cặp trên cùng kỳ quay**, nhạy hơn.
- **Đánh giá** chỉ kết luận khi đủ điều kiện:
  - tối thiểu **100 kỳ** (`CFG.MIN_DRAWS_VERDICT`); trước đó hiện "Chưa đủ dữ liệu (x/100 kỳ)";
  - vượt ngưỡng hiệu chỉnh theo số chiến lược đang so sánh (Bonferroni, ví dụ 6 chiến lược cần |z| ≥ 2,64);
  - chiến lược chọn **sau khi nhìn dữ liệu quá khứ** (`EXP_TREND_DOWN`, `AVOID_POPULAR`) chỉ tính các kỳ sau ngày chốt `CFG.FORWARD_FROM` (26/11/2026).
- **Vé trùng 0 → 6 số**: số vé theo từng mức trùng; cột 3, 4, 5, 6 là Giải Ba, Nhì, Nhất, Jackpot.
- **Tiền thưởng** đã trừ thuế 10% phần vượt 10 triệu mỗi lần trúng (`CFG.TAX_ENABLED`; chỉ ảnh hưởng Jackpot).
- **Dòng LÝ THUYẾT**: kỳ vọng toán học của 1 vé 10.000đ là khoảng 1.370đ tiền thưởng, chưa tính Jackpot (ROI khoảng −86%).
- **RANDOM_10** là nhóm đối chứng do app sinh ngẫu nhiên mỗi kỳ, dùng để so sánh trên cùng các kỳ quay.
