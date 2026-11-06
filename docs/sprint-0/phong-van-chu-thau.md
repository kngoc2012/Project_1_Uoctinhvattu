# Phỏng vấn chủ thầu (Sprint 0)

Mục tiêu: xác nhận số liệu nền trước khi lập trình phần tính toán. Ghi câu trả lời trực tiếp vào file này, sau đó cập nhật các file CSV trong `backend/db/seed/` và đổi `da_xac_nhan` thành 1 cho định mức đã được xác nhận.

- Người được phỏng vấn: Bố (chủ thầu)
- Người phỏng vấn: Lê Khánh Ngọc
- Ngày phỏng vấn: 06/11/2026

## 1. Cách làm hiện tại

| # | Câu hỏi | Trả lời |
|---|---|---|
| 1.1 | Hiện bố tính vật tư bằng cách nào (giấy, Excel, ước lượng theo kinh nghiệm)? | Excel |
| 1.2 | Một căn nhà 3 tầng mất bao lâu để tính xong? | 3 ngày |
| 1.3 | Bố hay bị sai ở bước nào nhất? Vật tư nào hay thiếu / thừa nhất? | Hay bị thừa/thiếu, đạt 90-95% |
| 1.4 | Kết quả đưa cho khách và cửa hàng vật liệu ở dạng gì (giấy, Zalo, Excel)? | Excel |

## 2. Ước tính nhanh theo m² (chế độ 1)

| # | Câu hỏi | Giá trị ban đầu trong app | Bố xác nhận | Đã cập nhật vào app |
|---|---|---|---|---|
| 2.1 | Hệ số móng đơn / móng băng / móng cọc | 30% / 50% / 40% | Giống | ✅ Giữ nguyên |
| 2.2 | Hệ số mái tôn / mái bê tông / mái ngói | 30% / 50% / 70% | Giống | ✅ Giữ nguyên |
| 2.3 | Hệ số tầng hầm | 150% | 130% thôi | ✅ Sửa thành 130% |
| 2.4 | Đơn giá xây thô / m² (phổ thông, khá, cao cấp) | 3,8 / 4,2 / 4,8 triệu | 4 / 4,5 / 7-8 triệu | ✅ 4 / 4,5 / 7,5 triệu |
| 2.5 | Đơn giá trọn gói / m² (phổ thông, khá, cao cấp) | 6,0 / 7,0 / 8,5 triệu | 7-7,5 / 8-9 / 10-11 triệu | ✅ 7,25 / 8,5 / 10,5 triệu |
| 2.6 | Có tính sân, ban công, tum theo hệ số riêng không? | Chưa có | Có tính hệ số riêng: 10% (câu 6.1) | ✅ Sân, ban công, tum 10% |

## 3. Định mức vật tư (chế độ 2)

| # | Công tác | Giá trị đang dùng (tham khảo ĐM 1784/BXD-VP) | Bố xác nhận / sửa |
|---|---|---|---|
| 3.1 | 1 m³ bê tông M250 đá 1×2 | 415 kg XM, 0,455 m³ cát vàng, 0,887 m³ đá, 185 l nước | Đúng (câu 6.5) |
| 3.2 | 1 m³ bê tông M200 đá 1×2 | 350 kg XM, 0,481 m³ cát vàng, 0,900 m³ đá, 185 l nước | Đúng (câu 6.5) |
| 3.3 | 1 m³ bê tông lót M150 | 288 kg XM, 0,505 m³ cát vàng, 0,913 m³ đá | Đúng (câu 6.5) |
| 3.4 | 1 m³ xây tường gạch đặc | 550 viên gạch, 0,29 m³ vữa M75 | Đúng (câu 6.5) |
| 3.5 | 1 m² tường 110 thực tế dùng bao nhiêu viên? | ≈ 60 viên (550 × 0,11) | Đúng (câu 6.5) |
| 3.6 | 1 m² trát tường dày 1,5 cm | 0,017 m³ vữa | Đúng (câu 6.5) |
| 3.7 | Hàm lượng thép (kg/m³ bê tông): móng, cột, dầm, sàn | Chưa có | Tùy theo thiết kế từng loại nhà → app cho nhập theo từng cấu kiện |
| 3.8 | Bố dùng xi măng PCB30 hay PCB40? Có quy đổi lượng xi măng không? | PCB30 | PCB30 để xây, PCB40 để đổ mái |
| 3.9 | Tỷ lệ hao hụt thực tế: xi măng, cát, đá, gạch, thép | 1% / 2% / 1,5% / 1,5% / 2% | Đúng (câu 6.5) |
| 3.10 | Còn công tác nào hay dùng mà app chưa có (chống thấm, ốp, sơn, mái tôn…)? | | Không biết |

## 4. Giá và mua vật tư

| # | Câu hỏi | Trả lời | Đã cập nhật vào app |
|---|---|---|---|
| 4.1 | Bố mua vật tư ở đâu, giá có hay thay đổi không? | Mua ở cửa hàng lẻ, giá biến đổi theo giá thị trường | ✅ Ghi nguồn "Cửa hàng lẻ" |
| 4.2 | Giá hiện tại | Xi măng 70.000 đ/bao (50 kg); cát vàng 750.000 đ/m³; cát đen 430.000 đ/m³; đá 1×2 500.000 đ/m³; gạch 1.400 đ/viên; thép 14.000 đ/kg | ✅ Bảng đơn giá ngày 06/11/2026 |
| 4.3 | Nhân công tính theo m² hay theo ngày công? Đơn giá bao nhiêu? | Theo m², 1.500.000 đ/m² | ✅ Tham số `NHAN_CONG_M2` |
| 4.4 | Bố thường để dự phòng bao nhiêu % chi phí? | 10% | ✅ Tham số `DU_PHONG` |

## 5. Số liệu kiểm chứng (rất quan trọng)

Số liệu thực tế để so sánh với kết quả app ở Sprint 4.

| # | Thông tin | Công trình 1 | Công trình 2 |
|---|---|---|---|
| 5.1 | Kích thước, số tầng, loại móng, loại mái | 2 tầng, rộng 5 m, dài 20 m, cọc bê tông, móng đài, mái bằng | |
| 5.2 | Tổng xi măng đã mua | 50 tấn | |
| 5.3 | Tổng cát, đá đã mua | 60-70 m³ cát, 50 m³ đá | |
| 5.4 | Tổng gạch, thép đã mua | Gạch 40.000 viên, thép 6 tấn | |
| 5.5 | Tổng chi phí thực tế | Dự trù 1,20 tỷ; thực tế 1,32 tỷ (vượt 10%), gồm cả hoàn thiện (câu 6.6) | |
| 5.6 | Có bản vẽ không? | Có | |

## 6. Câu hỏi bổ sung (hỏi lại bố)

| # | Câu hỏi | Trả lời | Đã cập nhật vào app |
|---|---|---|---|
| 6.1 | Hệ số sân, ban công, tum là bao nhiêu %? | 10% | ✅ Nhóm hệ số `phu`: sân, ban công, tum 10% |
| 6.2 | Giá theo khoảng (7-8 triệu) thì bố thường báo khách mức thấp, giữa hay cao? | Giữa | ✅ Đơn giá/m² lấy mức giữa |
| 6.3 | Đơn giá nhân công 1,5 triệu/m² tính trên m² sàn hay m² quy đổi? Áp cho xây thô hay trọn gói? | m² sàn, xây trọn gói | ✅ Mô tả tham số `NHAN_CONG_M2` |
| 6.4 | Bê tông đổ mái dùng PCB40 thì 1 m³ bê tông dùng bao nhiêu kg xi măng? | 380 kg | ✅ Công tác mới `BT_M250_PCB40` (cát, đá, nước tạm lấy như M250) |
| 6.5 | Các định mức 3.1–3.6 và hao hụt 3.9 có đúng với thực tế không? | Đúng | ✅ `da_xac_nhan = 1` cho bê tông, xây, trát |
| 6.6 | Công trình 1: chi phí dự trù và thực tế? Có tính cả hoàn thiện không? | Ban đầu 1 tỷ 200 triệu; thực tế 1 tỷ 320 triệu (xây, trát, ốp, lát, điện nước, cửa, nhôm, kính, sơn). Có tính cả hoàn thiện | ✅ Ghi vào mục 5.5 |
| 6.7 | Bản vẽ công trình 1 có chụp / scan được không? | Có bản online và bản giấy; bản online rõ | ⏳ Lưu bản online vào `docs/kiem-chung/` |

## 7. Còn cần hỏi (không gấp)

| # | Câu hỏi | Vì sao cần |
|---|---|---|
| 7.1 | Giá xi măng PCB40 hiện tại là bao nhiêu / bao? | App đang tạm lấy bằng giá PCB30 (70.000 đ/bao) |
| 7.2 | Bê tông mái PCB40 dùng cát, đá, nước có khác M250 thường không? | App đang tạm lấy như M250 |
| 7.3 | Giá nước, gạch lát 600×600, ván khuôn? | 3 vật tư còn dùng giá minh họa |
