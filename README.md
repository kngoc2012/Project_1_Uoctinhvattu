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

Yêu cầu Node.js 22.13 trở lên.

```bash
cd backend
npm run db:reset
```

## Nguồn dữ liệu

Định mức tham khảo Định mức vật tư trong xây dựng (văn bản 1784/BXD-VP) và Thông tư 38/2026/TT-BXD; đơn giá theo công bố giá vật liệu của Sở Xây dựng Hà Nội. Dữ liệu hiện tại là **giá trị tham khảo, chờ chủ thầu xác nhận** (cột `da_xac_nhan` trong bảng `dinh_muc`). Chi tiết ở Mục 14 của báo cáo.

## Tiến độ

| Sprint | Nội dung | Trạng thái |
|---|---|---|
| Sprint 0 | Khảo sát, thiết kế CSDL, dữ liệu nền | Đang làm |
| Sprint 1 | Nền tảng + ước tính nhanh | Chưa bắt đầu |
| Sprint 2 | Tính chi tiết theo cấu kiện | Chưa bắt đầu |
| Sprint 3 | Tổng hợp vật tư, chi phí, xuất file, PWA | Chưa bắt đầu |
| Sprint 4 | Kiểm chứng, hoàn thiện | Chưa bắt đầu |
