# Stress test backend Photobooth

Chỉ gọi API đọc (GET). Cần Node >= 20, không cần `npm install`.

## Chạy độc lập (chưa cần backend)

```powershell
node stress/stress.mjs --mock --profile stress
```

BE giả trong `mock-server.mjs`, chỉnh bằng `--mock-latency 30` (ms) và `--mock-capacity 50`
(số request xử lý cùng lúc). Dùng để kiểm tra script, profile và ngưỡng đạt/không đạt.
**Số liệu này không nói gì về sức chịu tải của backend thật.**

## Chạy với backend thật

Bật backend local (`http://localhost:5092`), dùng tài khoản test đã tắt 2FA:

```powershell
$env:STRESS_USER = '<tài khoản test>'
$env:STRESS_PASS = '<mật khẩu>'
node stress/stress.mjs --profile smoke
```

| Profile  | Tải                                 | Dùng để                      |
| -------- | ----------------------------------- | ---------------------------- |
| `smoke`  | 1 user, 15s                         | Kiểm tra script và API       |
| `load`   | 30 user, ~4 phút                    | Tải bình thường              |
| `stress` | 25 → 400 user, 5 phút               | Tìm điểm gãy                 |
| `spike`  | 10 → 300 → 10 user                  | Tải tăng đột ngột và hồi phục |
| `soak`   | 25 user, 30 phút                    | Rò rỉ bộ nhớ / kết nối       |

Tuỳ chọn: `--scenario mixed|dashboard|lists`, `--stages 10:30,50:60`, `--think 1000`,
`--max-error 5`, `--max-p95 2000`, `--out result.json`, `--url <địa chỉ>`.

Địa chỉ không phải localhost bị chặn trừ khi thêm `--allow-remote`.
Đừng chạy vào production khi chưa được phép.

Exit code: `0` đạt ngưỡng, `1` không đạt, `2` không chạy được.

## Đọc kết quả

Ở profile `stress`, xem bảng theo stage: điểm gãy là stage mà `rps` không tăng nữa
trong khi `p95` hoặc `errorPct` tăng mạnh.

Nếu máy chạy test cũng là máy chạy backend thì hai bên tranh CPU, số liệu chỉ để so sánh tương đối.

## Chưa bao gồm

API ghi (tạo invoice, thanh toán, voucher) và API/WebSocket mà máy booth dùng:
repo frontend này không có định nghĩa của chúng.
