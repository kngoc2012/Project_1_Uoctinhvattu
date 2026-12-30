# Hệ thống Ước tính Vật tư và Chi phí Xây dựng

Project I – Đại học Bách khoa Hà Nội. Ứng dụng web (PWA) giúp chủ thầu nhà dân ước tính khối lượng vật tư và chi phí dự trù, với hai chế độ:

- **Ước tính nhanh theo m²**: diện tích quy đổi × đơn giá/m², dùng khi chưa có bản vẽ.
- **Tính chi tiết theo cấu kiện**: khối lượng cấu kiện × định mức × đơn giá, dùng khi đã có bản vẽ.

## Công nghệ

| Lớp | Công nghệ |
|---|---|
| Giao diện | React + Vite, PWA |
| Backend | Node.js + Express |
| Cơ sở dữ liệu | SQLite (`node:sqlite`) |

## Cấu trúc thư mục

```
backend/
  db/schema.sql        Thiết kế CSDL
  db/seed/*.csv        Dữ liệu nền: vật tư, định mức, đơn giá, hệ số (mở được bằng Excel)
  db/init-db.mjs       Script tạo CSDL từ schema và dữ liệu nền
frontend/              Giao diện (từ Sprint 1)
docs/
  bao-cao/             Báo cáo tổng quan đề tài
  backlog.md           Product backlog và tiến độ Sprint
  sprint-0/            Phỏng vấn chủ thầu, phác thảo màn hình
```

## Chạy thử

Yêu cầu Node.js 22.13 trở lên. Cần mở **2 terminal**.

**Terminal 1 – backend** (http://localhost:4000)

```bash
cd backend
npm install
npm run db:reset   # chỉ lần đầu; chạy lại sẽ XÓA toàn bộ dữ liệu
npm run dev
```

**Terminal 2 – giao diện** (http://localhost:5173)

```bash
cd frontend
npm install
npm run dev
```

Mở http://localhost:5173, đăng ký tài khoản (tài khoản đầu tiên là admin: sửa được định mức của Bộ, giá công bố và các số liệu dùng chung; tài khoản sau là chủ thầu: có giá thực tế và định mức riêng của mình). Tắt server bằng `Ctrl + C`.

**Chạy test** (trong `backend`): `npm test`

**Cài lên điện thoại (PWA):** chạy `npm run build` rồi `npm run preview` trong `frontend`; mở trang bằng Chrome trên điện thoại (cùng mạng Wi-Fi) và chọn "Thêm vào màn hình chính".

## Nguồn dữ liệu

- **Định mức, cấp phối, hao hụt:** Phụ lục VII "Định mức sử dụng vật liệu xây dựng" kèm Thông tư 38/2026/TT-BXD của Bộ Xây dựng (mã hiệu ghi trong cột `nguon` của bảng `dinh_muc`, `vat_tu`).
- **Giá vật liệu:** công bố giá của Sở Xây dựng từng tỉnh, thành (34 đơn vị), theo khu vực; mỗi dòng giá ghi số văn bản. Dữ liệu mẫu: Ninh Bình khu vực 5, 6 (Nam Định cũ) theo công bố 11452/CB-SXD tháng 9/2026. Tỉnh khác: vào **Dữ liệu nền → Vật tư & giá → Nhập bảng giá** (file CSV).
- Chi tiết ở Mục 14 của báo cáo.

## Tiến độ

| Sprint | Nội dung | Trạng thái |
|---|---|---|
| Sprint 0 | Khảo sát, thiết kế CSDL, dữ liệu nền | Xong |
| Sprint 1 | Nền tảng + ước tính nhanh | Xong, chờ chủ thầu dùng thử |
| Sprint 2 | Tính chi tiết theo cấu kiện | Xong, chờ chủ thầu dùng thử |
| Sprint 3 | Tổng hợp vật tư (hao hụt), chi phí, xuất Excel và báo giá PDF | Xong |
| Sprint 4 | Kiểm chứng, hoàn thiện | Chưa bắt đầu |
