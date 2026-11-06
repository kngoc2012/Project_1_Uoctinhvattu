# Phác thảo màn hình (Sprint 0)

Giao diện responsive, ưu tiên điện thoại (chủ thầu dùng ở công trường), cài được dạng PWA.

## Danh sách màn hình

| # | Màn hình | User Story | Sprint |
|---|---|---|---|
| M1 | Đăng nhập | US01 | 1 |
| M2 | Danh sách công trình (lọc theo trạng thái) | US02 | 1 |
| M3 | Thông tin công trình | US02 | 1 |
| M4 | Ước tính nhanh theo m² | US04 | 1 |
| M5 | Dữ liệu nền: vật tư, định mức, đơn giá, hệ số | US03 | 1 |
| M6 | Hạng mục và cấu kiện | US05–US08 | 2 |
| M7 | Tổng hợp vật tư và chi phí | US09–US10 | 3 |
| M8 | Xuất Excel / PDF | US11–US12 | 3 |

## M2 – Danh sách công trình

```
┌──────────────────────────────┐
│ Công trình           [+ Mới] │
│ [Tất cả][Báo giá][Thi công]  │
├──────────────────────────────┤
│ Nhà anh Hùng – 5×20, 3 tầng  │
│ Đang báo giá · 1,6 tỷ        │
├──────────────────────────────┤
│ Nhà chị Lan – 4×15, 2 tầng   │
│ Đang thi công · 1,1 tỷ       │
└──────────────────────────────┘
```

## M4 – Ước tính nhanh theo m²

```
┌──────────────────────────────┐
│ ← Nhà anh Hùng               │
│ [Ước tính nhanh] [Chi tiết]  │
├──────────────────────────────┤
│ Diện tích sàn   [ 100 ] m²   │
│ Số tầng         [  3  ]      │
│ Móng   (●) Băng ( ) Đơn ( )Cọc│
│ Mái    (●) BTCT ( ) Tôn ( )Ngói│
│ Gói    (●) Xây thô ( ) Trọn gói│
│ Mức    [ Phổ thông ▾ ]       │
├──────────────────────────────┤
│ Móng      100 × 50%  =  50 m²│
│ Tầng      100 × 3    = 300 m²│
│ Mái       100 × 50%  =  50 m²│
│ Tổng quy đổi           400 m²│
│ Chi phí dự kiến    1,52 tỷ đ │
│              [Xuất báo giá]  │
└──────────────────────────────┘
```

## M6 – Hạng mục và cấu kiện

```
┌──────────────────────────────┐
│ ← Nhà anh Hùng · Chi tiết    │
│ Móng | Tầng 1 | Tầng 2 | Mái │
├──────────────────────────────┤
│ Cột C1  22×22 cm × 3,6 m ×12 │
│   BT M250 · 2,09 m³   [⧉][✎] │
│ Dầm D1  22×30 cm × 4,5 m × 8 │
│   BT M250 · 2,38 m³   [⧉][✎] │
│ Tường 110 · 20 × 3,3 m       │
│   trừ cửa 6 m² · 6,6 m³      │
├──────────────────────────────┤
│ [+ Cấu kiện] [Sao chép tầng] │
└──────────────────────────────┘
```

## M7 – Tổng hợp vật tư

```
┌──────────────────────────────┐
│ Vật tư      Cần mua  Thành tiền│
│ Xi măng     43,8 t   70,1 tr │
│   ≈ 876 bao                  │
│ Cát vàng    71,4 m³  32,1 tr │
│ Gạch đặc    38.760   54,3 tr │
│ ...                          │
├──────────────────────────────┤
│ Vật tư            820 tr     │
│ Nhân công         450 tr     │
│ Dự phòng 5%        64 tr     │
│ TỔNG            1,33 tỷ      │
│ [Biểu đồ] [Excel] [PDF]      │
└──────────────────────────────┘
```

Các con số trên chỉ để minh họa bố cục.
