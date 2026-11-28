# Báo cáo đánh giá các thuật toán của Mega 6/45 Pro

Ngày: 28/11/2026 · Dữ liệu: 1.396 kỳ thật (kỳ 00198 ngày 25/10/2017 → kỳ 01593 ngày 25/11/2026), nguồn `vietvudanh/vietlott-data`, đã đối chiếu với `DATA_MEGA`.

## 1. Kết luận ngắn

1. **App không có thuật toán nào tính "xác suất trúng" theo nghĩa dự báo.** Thứ app gọi là "điểm sức khoẻ" (0–100) là điểm *cân đối hình dạng* của bộ số (tổng, chẵn/lẻ, liền kề…), không phải xác suất.
2. **Không chiến lược nào làm tăng xác suất trúng một cách đáng tin.** Bộ lọc 10 quy luật loại ~56% không gian bộ số nhưng cũng loại ~56% bộ số thật (kết quả thật qua lọc 44,1%, bộ ngẫu nhiên 44,0%). Backtest từng kỳ trên 300 kỳ gần nhất cho kết quả nằm quanh mức ngẫu nhiên, trừ hai chiến lược có điểm z cao nhưng bị thiên lệch chọn lọc (mục 4.3).
3. **Công cụ đối soát trên Sheets đúng về toán, nhưng ngưỡng kết luận quá thấp** (5 kỳ). Cần ~180 kỳ để phát hiện mức tăng +5% và ~730 kỳ cho +2%.
4. **Kỳ vọng tiền thưởng của mọi vé xấp xỉ như nhau:** 1.370đ trên 10.000đ (13,7%) chưa tính Jackpot, khoảng 28% nếu Jackpot là 12 tỷ. Các phép đo ROI âm 85–93% trong backtest khớp với lý thuyết.

## 2. Các thuật toán đang dùng

| # | Thuật toán | File | Việc nó làm | Có tính "xác suất"? |
|---|---|---|---|---|
| 1 | Tần suất 30 kỳ + phân tầng nóng/ấm/lạnh | `strategies.ts` (`frequencyOf`, `selectPool`), `Mega645FilterEngine.ts` (`getTemperatureStratification`) | Đếm số lần xuất hiện của 45 số trong 30 kỳ, chia 15 nóng / 15 ấm / 15 lạnh (hoà thì ưu tiên gần số 23) | Không. Là thống kê mô tả |
| 2 | Bộ lọc 10 quy luật (R1–R10) | `Mega645FilterEngine.ts` (`validateTicket10Rules`) | Trừ điểm theo tổng, chẵn/lẻ, thấp/cao, AC, liền kề, đầu số, đuôi số, độ rộng, số nguyên tố, lặp kỳ trước, phân tầng nhiệt | Không. Là điểm cân đối |
| 3 | Bao thu gọn 15 số → 30 vé (`COMBINATORIAL_10`) | `generateAbbreviatedWheel` | Sinh C(15,6)=5.005 bộ, giữ điểm ≥ 60, chọn 30 vé điểm cao, hai vé trùng tối đa 3 số (nới dần lên 4, rồi bỏ giới hạn) | Không |
| 4 | Bao 10 số khuôn 10 vé (`WHEEL`) | `strategies.ts` (`WHEEL_TEMPLATE`) | Rổ 4 nóng + 4 ấm + 2 lạnh, ghép theo khuôn cố định | Không |
| 5 | Cân bằng (`BALANCED`) | `balancedStrategy` | Sinh ngẫu nhiên có seed từ các số **cố định**: 41, 42, 43, 45 (đầu), 3/13/23/8/18/28/38 (đuôi 3/8), 1–19 (bù) | Không |
| 6 | Bao ngược 8 số (`REVERSE_WHEEL_8`) | `reverseWheel8Strategy` | Hai số neo top tần suất, ba số gốc ±1, 4 vé theo khuôn 8 số | Không |
| 7 | Tránh số phổ biến (`AVOID_POPULAR`) | `avoidPopularStrategy` | Chấm điểm "độ phổ biến" theo ngày sinh, số may mắn, liền kề, cấp số cộng, chọn 10 bộ điểm thấp | Không. Chỉ nhằm giảm khả năng chia Jackpot |
| 8 | Thử nghiệm xu hướng giảm (`EXP_TREND_DOWN`) | `trendDownStrategy` | Rổ 10 số có tần suất 10 kỳ thấp hơn nhiều so với 50 kỳ, bao khuôn 10 vé | Không |
| 9 | Đối chứng ngẫu nhiên (`RANDOM_10`) | `randomControlStrategy` | 10 bộ ngẫu nhiên có seed | Mốc so sánh |
| 10 | Đối soát & kết luận trên Sheets | `apps-script/Code.gs` (`pMatch_`, `zScore_`, `summaryRows_`) | Tính xác suất lý thuyết, z-score theo từng kỳ so với 0,8 số trùng/vé | **Có**, và đúng (xem 3.4) |

Ngoài lề: tất cả số 11, 22, 33, 44 bị loại khỏi vé (`EXCLUDED_NUMBERS`).

## 3. Kết quả đo

### 3.1 Backtest từng kỳ (walk-forward) trên 300 kỳ gần nhất

Mỗi kỳ chỉ dùng dữ liệu trước kỳ đó (60 kỳ gần nhất), sinh vé rồi so với kết quả thật. Mức ngẫu nhiên: 0,800 số trùng/vé.

| Chiến lược | Vé/kỳ | TB số trùng/vé | z so với 0,8 | Δ so với RANDOM | z của Δ | Vé trùng ≥3 | ROI (không Jackpot) |
|---|---|---|---|---|---|---|---|
| WHEEL | 10 | 0,795 | −0,13 | −0,013 | −0,35 | 83 | −88,1% |
| BALANCED | 15 | 0,864 | 2,01 | +0,056 | 1,56 | 122 | −85,9% |
| REVERSE_WHEEL_8 | 4 | 0,770 | −0,82 | −0,038 | −1,02 | 17 | −93,5% |
| COMBINATORIAL_10 | 30 | 0,788 | −0,47 | −0,020 | −0,66 | 217 | −90,1% |
| AVOID_POPULAR | 10 | 0,819 | 0,72 | +0,011 | 0,39 | 78 | −89,5% |
| EXP_TREND_DOWN | 10 | 0,899 | 2,85 | +0,091 | 2,48 | 91 | −84,6% |
| RANDOM_10 | 10 | 0,808 | 0,51 | 0 | — | 64 | −91,8% |

Không vé nào trùng 6 số, và chỉ có vài vé trùng 5 số.

### 3.2 Bộ lọc 10 quy luật có "chọn" đúng bộ trúng không?

So sánh 400 kỳ thật với 1.500 bộ ngẫu nhiên cho mỗi kỳ, cùng ngữ cảnh 30 kỳ trước.

| Quy luật | Kết quả thật vi phạm | Bộ ngẫu nhiên vi phạm |
|---|---|---|
| R1 Tổng 95–181 | 15,0% | 15,0% |
| R2 Chẵn/lẻ | 16,5% | 18,5% |
| R3 Thấp/cao | 16,8% | 18,7% |
| R4 AC ≥ 6 | 4,0% | 4,7% |
| R5 Liền kề | 5,8% | 5,8% |
| R6 Đầu số | 7,0% | 7,1% |
| R7 Đuôi số | 9,8% | 9,7% |
| R8 Độ rộng | 8,0% | 8,1% |
| R8 Số nguyên tố | 17,2% | 15,5% |
| R9 Lặp kỳ trước | 1,2% | 2,4% |
| R10 Nhiệt độ | 7,0% | 9,6% |

- R1–R8 trên 300.000 bộ ngẫu nhiên: **44,0%** thoả tất cả; trên 1.396 kỳ thật: **44,1%**. Bộ lọc loại ~56% không gian và loại cùng tỷ lệ kết quả thật, nên **không làm tăng xác suất**.
- Điểm ≥ 60 (ngưỡng bao thu gọn): kết quả thật 80,0%, ngẫu nhiên 77,7%, tỷ số 1,03, nằm trong sai số (±2%).
- Các quy luật mô tả đúng hình dạng "bình thường" của bộ số ngẫu nhiên. Đó là lý do bộ thật thường qua lọc, nhưng bộ ngẫu nhiên cũng vậy.

### 3.3 Khuôn bao: bảo đảm thật sự là gì

Tính chính xác bằng vét cạn. "j số trong rổ" là số số trúng nằm trong rổ bạn chọn.

| Khuôn | Nếu có j số trúng nằm trong rổ | Vé tốt nhất trùng tối thiểu |
|---|---|---|
| WHEEL (10 số / 10 vé) | j=4: 3, j=5: 4, j=6: 4 | Xác suất j ≥ 4 chỉ ~1,6% |
| REVERSE_WHEEL_8 (8 số / 4 vé) | j=4: 3, j=5: 4, j=6: 5 | Xác suất j ≥ 4 chỉ ~0,6% |
| COMBINATORIAL (15 số / 30 vé) | Không có bảo đảm | Phủ 86% bộ 3 số và 32,9% bộ 4 số trong rổ |

Khuôn bao không tạo thêm xác suất. Nó chỉ chuyển việc "trúng 4–5 số trong rổ" thành "trúng giải" đồng thời trên nhiều vé, với cái giá là mua nhiều vé hơn.

Chi tiết `COMBINATORIAL_10`: 30 vé dùng đủ 15/15 số, nhưng số xuất hiện nhiều nhất ở 16,3/30 vé (đều là 12). Một thuật toán greedy phủ bộ 4 số cho cùng độ phủ (32,9%) với 14/30, nên chênh lệch nhỏ và không phải lỗi nặng.

### 3.4 Công thức xác suất trong Sheets: kiểm tra đúng

P(trùng k số) = C(6,k)·C(39,6−k) / C(45,6):

| k | Xác suất | Tiền thưởng |
|---|---|---|
| 3 | 0,02244 | 30.000đ |
| 4 | 0,001365 | 300.000đ |
| 5 | 0,0000287 | 10.000.000đ |
| 6 | 1,23·10⁻⁷ | Jackpot ≥ 12 tỷ |

Kỳ vọng mỗi vé 10.000đ: **1.370đ** không tính Jackpot, **2.843đ** nếu tính Jackpot 12 tỷ. Trung bình số trùng 0,800, độ lệch chuẩn 0,784 mỗi vé.

## 4. Vấn đề phát hiện

### 4.1 Tên gọi dễ gây hiểu nhầm
- "Điểm sức khoẻ 100" khiến người dùng nghĩ vé tốt hơn. Thực tế điểm này không liên hệ với xác suất trúng (mục 3.2).
- `generateAbbreviatedWheel` ghi chú "khoảng cách Hamming" nhưng thực chất giới hạn số **số chung** giữa hai vé (≤3, ≤4).
- `REVERSE_WHEEL_8` gọi `medianPool` là "vùng trung vị / loại 50% nóng", nhưng `arr.slice(22)` lấy 23 số **ít xuất hiện nhất**, tức nửa lạnh.

### 4.2 Thiết kế
- **`BALANCED` không dựa trên dữ liệu**: dùng danh sách số cố định. Qua 40 kỳ liên tiếp, bộ vé chỉ có 21 số khác nhau, riêng 42 chiếm 15% và 43 chiếm 12% lượt số. Nên coi là "hệ thống số cố định", không phải thuật toán thích nghi.
- **`generateAbbreviatedWheel`** cắt ở 25.000 tổ hợp theo thứ tự từ điển. Rổ K ≥ 19 sẽ thiên lệch về số nhỏ. Hiện K = 15 (5.005 bộ) nên chưa ảnh hưởng.
- **`AVOID_POPULAR`** dựa trên giả định về hành vi người chơi, chưa có dữ liệu để kiểm tra.

### 4.3 Thống kê
- **Ngưỡng kết luận trên Sheets quá thấp.** Sheet cho phép kết luận từ 5 kỳ. Độ lệch chuẩn của trung bình số trùng theo kỳ với 10 vé là 0,270, nên cần ~45 kỳ cho +10%, ~180 kỳ cho +5%, ~730 kỳ cho +2% (ở z = 2).
- **So sánh nhiều lần:** có 7 chiến lược, xác suất ít nhất một cái vượt |z| ≥ 2 chỉ do may mắn khoảng 30%. Cần ngưỡng Bonferroni (z ≈ 2,7 với 7 chiến lược) và nên dùng so sánh cặp với `RANDOM_10` trên cùng kỳ.
- **`EXP_TREND_DOWN` (z = 2,85) và `BALANCED` (z = 2,01) chưa đáng tin:**
  - Cấu hình `EXP_TREND_DOWN` được chọn từ 136 cấu hình trên dữ liệu **chồng lấn** với khoảng backtest này.
  - Mô phỏng 25 bộ dữ liệu ngẫu nhiên cho thấy cấu hình "tốt nhất" trên phần cũ trung bình z = 2,28, và quay về 0,13 trên phần mới.
  - Cách xác nhận đúng là theo dõi dữ liệu tương lai trên Sheets (đã bật).

### 4.4 Tài chính
- ROI trong Sheets chưa trừ thuế thu nhập từ trúng thưởng (phần vượt 10 triệu đồng chịu 10%) và giả định Jackpot cố định 12 tỷ (thực tế có thể tích luỹ cao hơn).

## 5. Khuyến nghị

Ưu tiên cao
1. Đổi tên "Điểm sức khoẻ" thành "Độ cân đối hình dạng" và thêm dòng chú thích "không phải xác suất trúng".
2. Trên Sheets, nâng ngưỡng kết luận tối thiểu lên 100 kỳ, dùng ngưỡng Bonferroni và hiển thị z của hiệu so với `RANDOM_10`. Chỉ in "Tốt hơn ngẫu nhiên" khi vượt cả hai điều kiện.
3. Giữ `RANDOM_10` làm nhóm đối chứng cố định và giữ nguyên các chiến lược trong lúc theo dõi, để dữ liệu mới là kiểm chứng thật.

Ưu tiên trung bình
4. Sửa tên và chú thích `medianPool` và "Hamming" cho đúng.
5. Ghi rõ `BALANCED` là hệ thống số cố định, hoặc cho nó dùng dữ liệu nếu muốn thích nghi.
6. Đặt giới hạn K ≤ 18 trong `generateAbbreviatedWheel`.

Ưu tiên thấp
7. Thêm thuế và Jackpot thực tế vào bảng ROI.

## 6. Phương pháp và cách tái lập

- Script nằm trong `tools/analysis/`:
  - `backtest.py`: kiểm tra độ đều, tự tương quan, rổ 30 số;
  - `search.py`: tìm cấu hình có kiểm chứng ngoài mẫu và mô phỏng dữ liệu ngẫu nhiên;
  - `rules.py`: so sánh 10 quy luật với bộ ngẫu nhiên;
  - `report1.py`: đọc kết quả walk-forward và tính ROI, z, công suất;
  - `design.py`: kiểm tra bảo đảm của các khuôn bao.
- Walk-forward: gọi `analyze()` trong `src/strategies.ts` với 60 kỳ trước mỗi kỳ trong 300 kỳ gần nhất, rồi so với kết quả thật. File dữ liệu thô là bộ JSONL của `vietvudanh/vietlott-data`.
- Hạn chế: báo cáo này **không dùng agy** vì lệnh đó không có trong môi trường cloud của phiên làm việc, và máy tính của bạn chưa kết nối.
- Mức phát hiện: 300 kỳ chỉ đủ để loại bỏ các hiệu ứng lớn (≥ ~10%). Các hiệu ứng nhỏ hơn cần nhiều kỳ hơn nhiều.
