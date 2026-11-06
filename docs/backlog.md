# Product Backlog và tiến độ Sprint

Cập nhật cột **Trạng thái** mỗi khi xong một User Story. Chi tiết từng User Story xem báo cáo `docs/bao-cao/`.

## Product Backlog

| ID | User Story | Ưu tiên | Điểm | Sprint | Trạng thái |
|---|---|---|---|---|---|
| US01 | Đăng nhập để dữ liệu công trình được bảo mật | Must | 3 | 1 | Xong |
| US02 | Tạo, sửa, xóa, nhân bản công trình | Must | 3 | 1 | Xong |
| US03 | Quản lý vật tư, định mức, đơn giá | Must | 5 | 1 | Xong |
| US04 | Ước tính nhanh theo diện tích, số tầng, móng, mái | Must | 5 | 1 | Xong |
| US05 | Chia công trình thành hạng mục | Must | 2 | 2 | Chưa làm |
| US06 | Nhập kích thước móng, cột, dầm, sàn, tường | Must | 8 | 2 | Chưa làm |
| US07 | Tự tính khối lượng và vật tư từng cấu kiện | Must | 8 | 2 | Chưa làm |
| US08 | Nhân bản cấu kiện, sao chép cả tầng | Should | 3 | 2 | Chưa làm |
| US09 | Tổng hợp vật tư có hao hụt | Must | 5 | 3 | Chưa làm |
| US10 | Tổng chi phí và biểu đồ tỷ lệ | Must | 5 | 3 | Chưa làm |
| US11 | Xuất Excel danh sách vật tư | Should | 3 | 3 | Chưa làm |
| US12 | Xuất PDF báo giá | Should | 3 | 3 | Chưa làm |
| US13 | Cài app (PWA) lên điện thoại | Should | 3 | 3 | Đã cấu hình PWA, chờ thử trên điện thoại |
| US14 | So sánh ước tính nhanh với tính chi tiết | Could | 3 | 4 | Chưa làm |
| US15 | Nhập vật tư đã mua, cảnh báo vượt dự trù | Could | 5 | 4 | Chưa làm |

## Sprint 0 – Hiểu nghiệp vụ, chuẩn bị dữ liệu

**Mục tiêu:** có cấu trúc dự án, thiết kế CSDL và bộ dữ liệu nền ban đầu để Sprint 1 bắt đầu lập trình.

- [x] Tạo repo Git, cấu trúc thư mục (`backend/`, `frontend/`, `docs/`)
- [x] Thiết kế CSDL: `backend/db/schema.sql` (10 bảng, ràng buộc cho luật R1–R7)
- [x] Dữ liệu nền ban đầu: 9 vật tư, 9 công tác, 28 dòng định mức, đơn giá, hệ số quy đổi (`backend/db/seed/*.csv`)
- [x] Script tạo CSDL: `npm run db:reset`
- [x] Bộ câu hỏi phỏng vấn chủ thầu: `docs/sprint-0/phong-van-chu-thau.md`
- [x] Phác thảo màn hình: `docs/sprint-0/thiet-ke-man-hinh.md`
- [x] Phỏng vấn chủ thầu lần 1 (06/11/2026): xác nhận hệ số m², đơn giá/m², giá vật tư, nhân công, dự phòng
- [x] Thay giá minh họa bằng giá thực tế của chủ thầu (6/9 vật tư)
- [x] Số liệu kiểm chứng công trình 1 (2 tầng, 5×20 m)
- [x] Phỏng vấn lần 2: hệ số sân/ban công/tum, xác nhận định mức bê tông/xây/trát, PCB40 cho mái, chi phí thực tế công trình 1
- [ ] Lưu bản vẽ công trình 1 vào `docs/kiem-chung/`
- [ ] Hỏi giá PCB40, gạch lát, ván khuôn, nước (mục 7 file phỏng vấn)
- [ ] Bổ sung công tác còn thiếu lên khoảng 20 (chống thấm, ốp, sơn, mái tôn…)

**Sprint Review:** cho chủ thầu xem file CSV định mức (mở bằng Excel) và danh sách màn hình.

**Retrospective:** _(ghi sau khi kết thúc Sprint)_

## Sprint 1 – Nền tảng + ước tính nhanh

**Mục tiêu:** chủ thầu đăng nhập, tạo công trình và ước tính được chi phí theo m².

- [x] Backend Node.js + Express, chia lớp routes → services → repositories
- [x] US01 Đăng ký / đăng nhập (scrypt + JWT); người đăng ký đầu tiên là admin
- [x] US02 Công trình: tạo, sửa, xóa, nhân bản, lọc theo trạng thái, vòng đời trạng thái (R7)
- [x] US03 Dữ liệu nền: sửa hao hụt (R5), thêm giá theo ngày (R6), sửa / xác nhận định mức, hệ số, đơn giá/m², tham số
- [x] US04 Ước tính nhanh: tự tính lại khi đổi thông số, có phần phụ (sân, ban công, tum) và dự phòng
- [x] Giao diện React + Ant Design, responsive, PWA (manifest, service worker, icon)
- [x] 25 test tự động (unit + API) đều đạt
- [x] Làm lại giao diện theo góp ý: màu cam đất, font Be Vietnam Pro, ô nhập bo tròn; trang đăng nhập và đăng ký riêng (bố cục chia đôi trên máy tính, một cột trên điện thoại, khẩu hiệu "Tính đúng vật tư, báo đúng giá")
- [x] Đăng ký thêm số điện thoại, tỉnh/thành; đăng nhập bằng email hoặc số điện thoại; mật khẩu ít nhất 8 ký tự có chữ và số
- [ ] Sprint Review: chủ thầu dùng thử bản demo 1, ghi lại góp ý

**Retrospective:** _(ghi sau Sprint Review)_
