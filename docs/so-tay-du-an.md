# Sổ tay dự án – đọc lại trước mỗi buổi báo cáo

Tóm tắt toàn bộ dự án để báo cáo hằng tuần với giảng viên hướng dẫn. Chi tiết tiến độ: `docs/backlog.md`. Kế hoạch đầy đủ: `docs/bao-cao/Tong-quan-du-an-Uoc-tinh-vat-tu.pdf`.

## 1. Đề tài trong 3 câu

- **Vấn đề:** chủ thầu nhà dân (bố của sinh viên, ở Nam Định) tính vật tư và chi phí bằng tay, mất thời gian, dễ sai, giá đổi lại phải tính lại.
- **Giải pháp:** ứng dụng web cài được lên điện thoại (PWA – Progressive Web App) với 2 chế độ tính: **ước tính nhanh theo m²** (chưa có bản vẽ) và **bóc tách theo cấu kiện** (đã có bản vẽ).
- **Điểm mạnh:** số liệu theo văn bản nhà nước (Thông tư 38/2026 của Bộ Xây dựng, công bố giá của Sở Xây dựng), mọi luật nghiệp vụ có test tự động.

## 2. Hai công thức lõi

| Chế độ | Công thức | File code |
|---|---|---|
| 1. Ước tính nhanh | Diện tích quy đổi = Σ diện tích × hệ số (móng, tầng, mái, sân…); Chi phí = diện tích quy đổi × đơn giá/m² + dự phòng | `backend/src/services/uocTinhNhanh.js` |
| 2. Bóc tách | Khối lượng cấu kiện (dài × rộng × cao × số lượng) × định mức = vật tư; cộng dồn theo hạng mục và cả công trình | `backend/src/services/khoiLuong.js` |

Ví dụ tính tay (dùng khi thuyết trình): 12 cột 22×22 cm cao 3,6 m, bê tông M250 → 0,22 × 0,22 × 3,6 × 12 = **2,09 m³** → xi măng 2,09 × 372 = **778 kg** (≈ 15,6 bao).

Ví dụ ước tính nhanh: nhà 100 m², 3 tầng, móng băng (50%), mái BTCT (50%) → 50 + 300 + 50 = 400 m² quy đổi × 4 triệu = **1,6 tỷ**.

## 3. Kiến trúc

```
Trình duyệt / điện thoại (React + Ant Design, PWA)
        │  gọi API (JSON, kèm token JWT)
        ▼
Backend Node.js + Express
  routes      → nhận yêu cầu, kiểm tra đăng nhập, quyền admin
  services    → luật nghiệp vụ, công thức tính (hàm thuần, dễ test)
  repositories→ đọc/ghi CSDL
        ▼
SQLite (backend/db/app.db) – 14 bảng
```

- Mật khẩu mã hóa bằng **scrypt**, đăng nhập trả **JWT** (token).
- Dữ liệu nền (định mức, giá, hệ số) nằm trong bảng, đổi số không phải sửa code. File gốc: `backend/db/seed/*.csv`, mở được bằng Excel.

### Các bảng CSDL (`backend/db/schema.sql`)

| Nhóm | Bảng |
|---|---|
| Người dùng, công trình | `nguoi_dung`, `cong_trinh`, `hang_muc`, `cau_kien` |
| Định mức | `cong_tac` (VD: bê tông M250), `vat_tu`, `dinh_muc` (của Bộ), `dinh_muc_rieng` (của từng chủ thầu) |
| Giá | `tinh_thanh` (34), `khu_vuc`, `don_gia` (giá công bố / thực tế, theo ngày) |
| Chế độ 1 | `he_so_quy_doi`, `don_gia_m2`, `tham_so` (dự phòng 10%, nhân công…) |

## 4. Luật nghiệp vụ và kiểm thử

| Luật | Nội dung | Kỹ thuật test |
|---|---|---|
| R1 | Diện tích sàn > 0 và ≤ 1.000 m²; 1–5 tầng | Giá trị biên |
| R2 | Hệ số theo loại móng, mái | Bảng quyết định |
| R3 | Kích thước, số lượng cấu kiện > 0 | Giá trị biên, phân lớp tương đương |
| R4 | Diện tích cửa < diện tích tường | Giá trị biên |
| R5 | Hao hụt 0–10% | Giá trị biên |
| R6 | Dùng giá có ngày áp dụng gần nhất ≤ ngày tính, đúng khu vực | Phân lớp tương đương |
| R7 | Công trình "Hoàn thành" chỉ xem, không sửa | Chuyển trạng thái |
| R8 | Chỉ admin sửa dữ liệu dùng chung; định mức riêng, giá thực tế chỉ tác dụng với người nhập | Bảng quyết định |

**61 test tự động** (`cd backend && npm test`): unit test công thức + test API.

## 5. Đã làm theo từng Sprint

| Sprint | Kết quả | Git |
|---|---|---|
| 0 | Phỏng vấn chủ thầu, thiết kế CSDL, dữ liệu nền, phác thảo màn hình | Đã commit, gộp vào `main` |
| 1 | Đăng ký/đăng nhập (email hoặc số điện thoại), quản lý công trình + vòng đời trạng thái, dữ liệu nền, ước tính nhanh, giao diện cam đất, PWA | Đã commit, gộp vào `main` |
| 2 | Hạng mục, 6 loại cấu kiện, tự tính khối lượng và vật tư, nhân bản cấu kiện, sao chép tầng; định mức theo Thông tư 38/2026; giá theo 34 tỉnh và khu vực, nhập bảng giá CSV; móng bè; đơn giá/m² riêng cho từng công trình; phân quyền admin, định mức riêng, giá thực tế riêng | **Chưa commit** (đang ở nhánh `sprint-2`) |
| 3 | Tổng hợp vật tư có hao hụt, quy đổi bao/xe, chi phí + biểu đồ, xuất Excel/PDF, đưa app lên mạng để cài trên điện thoại | Chưa làm |
| 4 | Kiểm chứng với công trình thật, so sánh 2 chế độ, nhập vật tư đã mua, đăng nhập Google, quên mật khẩu | Chưa làm |

## 6. Quyết định quan trọng (thầy hay hỏi "tại sao")

| Quyết định | Lý do |
|---|---|
| PWA thay vì app native | Một bộ code cho máy tính và điện thoại, vẫn cài được như app; app native là hướng phát triển |
| Định mức theo Thông tư 38/2026, số của bố chỉ tham khảo | Có căn cứ pháp lý, kiểm chứng được; ai muốn số khác thì nhập định mức riêng |
| M250 = 372 kg xi măng/m³ | Mã 11.11324 Phụ lục VII Thông tư 38/2026 (xi măng PCB30, độ sụt 6–8 cm) |
| Hệ số quy đổi m² là số của chủ thầu | Không tìm thấy văn bản nhà nước quy định; app ghi rõ là tham khảo |
| Giá chia theo tỉnh và khu vực | Mỗi Sở Xây dựng công bố giá riêng, chia khu vực; sau sáp nhập còn 34 tỉnh, thành |
| Không đọc bản vẽ tự động | Bài toán mức nghiên cứu, sai một kích thước là lệch toàn bộ chi phí |
| SQLite | Gọn, không cần cài máy chủ CSDL; có thể chuyển MySQL sau |
| Dùng AI hỗ trợ viết code | Giảng viên cho phép; công thức tính được đối chiếu tay và có unit test |

## 6b. Bản đồ file – "file X của em đâu?"

```
Project1-Uoc-tinh-vat-tu/
├─ README.md                 Giới thiệu, cách cài và chạy
├─ .gitignore                Những file Git bỏ qua (node_modules, dist, *.db)
├─ docs/                     Tài liệu
│  ├─ bao-cao/               Báo cáo tổng quan (HTML + PDF)
│  ├─ backlog.md             Product backlog, tiến độ từng Sprint
│  ├─ so-tay-du-an.md        File này
│  ├─ sprint-0/              Phỏng vấn chủ thầu, phác thảo màn hình
│  └─ kiem-chung/            (trống) số liệu công trình thật để kiểm chứng
├─ backend/                  Máy chủ (Node.js + Express)
│  ├─ package.json           "Lý lịch" backend: tên, lệnh chạy, thư viện dùng
│  ├─ package-lock.json      Phiên bản chính xác của từng thư viện (tự sinh)
│  ├─ node_modules/          Code thư viện tải về (không đưa lên Git)
│  ├─ db/
│  │  ├─ schema.sql          Thiết kế CSDL: 14 bảng, ràng buộc R1–R7
│  │  ├─ seed/*.csv          Dữ liệu nền: vật tư, định mức, giá, hệ số (mở bằng Excel)
│  │  ├─ init-db.mjs         Tạo CSDL từ schema + seed (lệnh npm run db:reset)
│  │  └─ app.db              File CSDL SQLite đang chạy (không đưa lên Git)
│  ├─ src/
│  │  ├─ server.js           Điểm khởi động: mở cổng 4000
│  │  ├─ app.js              Lắp các route, middleware, xử lý lỗi
│  │  ├─ db.js               Mở kết nối CSDL
│  │  ├─ loi.js              Định nghĩa lỗi nghiệp vụ (400, 403, 404…)
│  │  ├─ middleware/xacThuc.js   Kiểm tra token đăng nhập, quyền admin
│  │  ├─ routes/             Khai báo API: auth, cong-trinh, du-lieu-nen, boc-tach
│  │  ├─ services/           Luật nghiệp vụ + công thức
│  │  │  ├─ uocTinhNhanh.js  Công thức chế độ 1 (theo m²)
│  │  │  ├─ khoiLuong.js     Công thức chế độ 2 (theo cấu kiện)
│  │  │  ├─ kiemTra.js       Hàm kiểm tra dữ liệu dùng chung (R1, R2…)
│  │  │  └─ authService.js   Đăng ký, đăng nhập, scrypt, JWT
│  │  └─ repositories/       Câu lệnh SQL đọc/ghi từng nhóm bảng
│  └─ test/                  61 test tự động (npm test)
└─ frontend/                 Giao diện (React + Vite)
   ├─ package.json           "Lý lịch" frontend: lệnh dev/build, thư viện
   ├─ package-lock.json      Phiên bản chính xác thư viện
   ├─ index.html             Trang HTML duy nhất; React vẽ mọi thứ vào <div id="root">
   ├─ vite.config.js         Cấu hình Vite: cấu hình PWA (manifest), chuyển /api sang backend
   ├─ public/                Icon app (pwa-192.png, pwa-512.png…)
   ├─ dist/                  Bản build để đưa lên mạng (npm run build sinh ra)
   └─ src/
      ├─ main.jsx            Điểm khởi động giao diện: theme màu, router
      ├─ App.jsx             Khung trang: thanh menu, các đường dẫn
      ├─ api.js              Hàm gọi API, gắn token
      ├─ auth.jsx            Trạng thái đăng nhập, useLaAdmin
      ├─ pages/              Các trang: đăng nhập, đăng ký, danh sách, chi tiết công trình, dữ liệu nền
      └─ components/         Mảnh giao diện: form công trình, ước tính nhanh, bóc tách, form cấu kiện, bảng giá
```

**Câu thầy hay hỏi:**

| Thầy hỏi | File |
|---|---|
| Công thức tính ở đâu? | `backend/src/services/uocTinhNhanh.js`, `khoiLuong.js` |
| Thiết kế CSDL đâu? | `backend/db/schema.sql` |
| Dữ liệu định mức, giá lấy ở đâu? | `backend/db/seed/*.csv` (cột `nguon` ghi văn bản) |
| Test đâu? | `backend/test/` (chạy `npm test` trong `backend`) |
| Mã hóa mật khẩu, đăng nhập? | `backend/src/services/authService.js`, `middleware/xacThuc.js` |
| Phân quyền admin? | `middleware/xacThuc.js` (`yeuCauAdmin`), `routes/duLieuNenRoutes.js` |
| PWA cấu hình ở đâu? | `frontend/vite.config.js` (phần `VitePWA`), icon trong `frontend/public/` |
| Dùng những thư viện gì? | `package.json` (mục `dependencies`) của backend và frontend |

## 7. Chạy thử

Mở 2 terminal:

```bash
cd backend
npm run dev
```

```bash
cd frontend
npm run dev
```

Mở http://localhost:5173. Tài khoản đăng ký đầu tiên là admin.

## 8. Việc còn tồn đọng

- Commit Sprint 2 và gộp vào `main`; tạo repo GitHub.
- Sprint Review với chủ thầu cho Sprint 1, 2 (ghi góp ý, Retrospective vào `docs/backlog.md`).
- Xin bản vẽ kết cấu và số liệu vật tư thực tế 2–3 công trình để kiểm chứng (lưu vào `docs/kiem-chung/`).
- Bổ sung công tác còn thiếu (chống thấm, ốp, sơn, mái tôn, cầu thang…); hiện có 10 công tác.
- Thử giao diện trên điện thoại.

## 9. Nhật ký báo cáo hằng tuần

Ghi lại sau mỗi buổi gặp thầy: đã báo cáo gì, thầy góp ý gì, việc tuần sau.

| Ngày | Nội dung báo cáo | Góp ý của thầy | Việc tuần sau |
|---|---|---|---|
| | | | |
