# Chạy thử cả vòng lặp ở máy (không cần Google)

`mock.js` mô phỏng Google Sheets/Apps Script; `server.js` chạy **nguyên `apps-script/Code.gs`** sau một cổng HTTP.
Cho job `tools/predict.ts` gọi vào để kiểm tra: cào → sinh dự đoán → ghi log → kỳ sau tự đối soát → báo cáo.

```bash
# 1. Dữ liệu: danh sách kỳ quay tăng dần theo ngày dạng [["2026-11-18",[6,18,20,27,29,32]], ...]
curl -sS https://raw.githubusercontent.com/vietvudanh/vietlott-data/master/data/power645.jsonl -o /tmp/p.jsonl
python3 -c "import json;r=sorted((j['date'],sorted(j['result'])) for j in map(json.loads,open('/tmp/p.jsonl')) );json.dump(r,open('/tmp/draws.json','w'))"

# 2. Máy chủ giả (bỏ 3 kỳ cuối; /advance thêm lần lượt từng kỳ; /dump xem Sheets)
DRAWS_JSON=/tmp/draws.json TOKEN=secret123 node tools/e2e/server.cjs &

# 3. Chạy job: lần 1 ghi dự đoán, chạy lại phải bỏ qua, sau /advance sẽ đối soát kỳ trước
SCRIPT_URL=http://127.0.0.1:8765/exec SHEETS_TOKEN=secret123 npm run predict
curl -s localhost:8765/advance
SCRIPT_URL=http://127.0.0.1:8765/exec SHEETS_TOKEN=secret123 npm run predict
curl -s localhost:8765/dump | head -c 2000
```
