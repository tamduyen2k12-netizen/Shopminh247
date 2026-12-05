# Shopminh247 — Hệ thống bán tài khoản AI, Phần mềm & VPS Cloud 24/7

Website thương mại điện tử **Shopminh247** tích hợp đầy đủ trang bán hàng + trang Quản trị (`/admin`) **đồng bộ thời gian thực liên tục** (Server-Sent Events + BroadcastChannel + Version Polling), tối ưu để đẩy lên GitHub và triển khai 1 chạm trên **Vercel**.

## Tính năng chính

### 1. Trang bán hàng (`/` — Shopminh247)
- Giao diện hiện đại chuẩn shop công nghệ: Hero tìm kiếm nhanh, Slider Banner quảng cáo, 4 thẻ cam kết uy tín, Danh mục, Sản phẩm hot, các khối sản phẩm theo danh mục (Gemini - Antigravity - Veo, Cursor Now, API-CODEX, CapCut, ChatGPT, Canva), bảng giá **VPS Cloud NVMe** và Footer hỗ trợ 24/7.
- Giỏ hàng trượt & thanh toán hoàn chỉnh:
  - Áp dụng mã giảm giá (mẫu sẵn: `MINH247` giảm 10%, `SINHVIEN` giảm 15.000₫).
  - Thanh toán qua **VietQR tự động** hoặc **Số dư ví Shopminh247**.
  - **Giao tự động 24/7**: Tự động xuất tài khoản / API Key từ kho ngay sau khi thanh toán.
  - Cấu hình chọn hệ điều hành (OS) & chu kỳ 1/3/6/12 tháng cho **VPS Cloud**.
- Đăng nhập / Đăng ký khách hàng, Nạp tiền vào ví qua VietQR, Tra cứu & Lịch sử đơn hàng.

### 2. Trang Quản trị toàn diện (`/admin`)
- Truy cập trực tiếp qua đường dẫn `/admin` (ẩn hoàn toàn khỏi giao diện người dùng).
- Bảo mật bằng phiên đăng nhập HTTP-only cookie ký HMAC-SHA256.
- Mọi đơn hàng sau khi khách đặt và xác nhận chuyển khoản đều báo trực tiếp về trang Quản trị và **chỉ gửi tài khoản / đơn hàng sau khi Quản trị viên xác nhận đã nhận được tiền**.
- **10 phân hệ quản trị đồng bộ trực tiếp**:
  1. **Tổng quan**: Doanh thu, đơn chờ xử lý, biểu đồ lượt bán theo danh mục, cảnh báo hết hàng & nhật ký đồng bộ.
  2. **Đơn hàng**: Lọc/tìm đơn, duyệt thanh toán, nhập tài khoản / IP VPS bàn giao, hoàn tiền về ví khách.
  3. **Sản phẩm**: Thêm / Sửa / Xóa / Bật-tắt Hot & Ẩn-hiện, tùy chỉnh ảnh hoặc chọn bộ icon có sẵn.
  4. **Kho Key / TK tự động**: Nhập hàng loạt nhiều dòng cùng lúc, tự động đồng bộ số lượng tồn kho.
  5. **Danh mục**: Thêm / Ẩn / Xóa danh mục (tự động xuất hiện trên trang chủ).
  6. **VPS Cloud**: Thêm / Sửa / Xóa gói VPS, gắn nhãn `Phổ biến`.
  7. **Mã giảm giá**: Tạo & quản lý voucher giảm % hoặc tiền mặt.
  8. **Banner & Slider**: Tùy biến slide banner trang chủ.
  9. **Khách hàng & Nạp ví**: Duyệt yêu cầu nạp VietQR (cộng số dư tức thì), cộng tiền nhanh, đổi quyền Admin.
  10. **Cài đặt hệ thống & Sao lưu**: Chỉnh tên shop, tiêu đề Hero, thanh thông báo, thông tin ngân hàng VietQR, bật/tắt chế độ bảo trì, xuất sao lưu JSON.

### 3. Đồng bộ liên tục (Real-Time Sync)
- **SSE (`/api/sync/stream`)** + **BroadcastChannel** + **Version Polling (`/api/store?since=<v>`)** giúp mọi chỉnh sửa ở `/admin` phản ánh ngay sang `/` và mọi đơn hàng/lệnh nạp tiền từ khách hiện ngay ở `/admin` không cần F5.

---

## Chạy cục bộ (Local Development)

```bash
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:3000` (Trang bán hàng) và `http://localhost:3000/admin` (Trang quản trị).

---

## Đẩy lên GitHub & Triển khai trên Vercel

### Bước 1: Đẩy mã nguồn lên GitHub
```bash
git init
git add .
git commit -m "feat: initial Shopminh247 storefront and live-synced admin"
git branch -M main
git remote add origin https://github.com/<tai-khoan-cua-ban>/shopminh247.git
git push -u origin main
```

### Bước 2: Cài đặt trên Vercel
1. Truy cập [vercel.com/new](https://vercel.com/new) và chọn repository `shopminh247` vừa đẩy lên GitHub.
2. Vercel tự động nhận diện **Next.js** (không cần chỉnh Build Command).
3. Trong mục **Environment Variables**, thêm:
   - `SESSION_SECRET`: chuỗi ngẫu nhiên bảo mật (>= 32 ký tự).
   - `ADMIN_EMAIL` & `ADMIN_PASSWORD`: tài khoản quản trị riêng của bạn.
4. **(Khuyên dùng để lưu dữ liệu vĩnh viễn trên Vercel)**: Vào tab **Storage** trên Vercel -> kết nối **Upstash Redis** (miễn phí). Vercel tự thêm `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` — ứng dụng sẽ tự động chuyển từ `Local JSON` sang `Cloud Redis` đồng bộ đa vùng!
5. Nhấn **Deploy** và hoàn tất.
