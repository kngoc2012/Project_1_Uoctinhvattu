# Product Backlog và tiến độ Sprint

Cập nhật cột **Trạng thái** mỗi khi xong một User Story. Chi tiết từng User Story xem báo cáo `docs/bao-cao/`.

## Product Backlog

| ID | User Story | Ưu tiên | Điểm | Sprint | Trạng thái |
|---|---|---|---|---|---|
| US01 | Đăng nhập để dữ liệu công trình được bảo mật | Must | 3 | 1 | Xong |
| US02 | Tạo, sửa, xóa, nhân bản công trình | Must | 3 | 1 | Xong |
| US03 | Quản lý vật tư, định mức, đơn giá | Must | 5 | 1 | Xong |
| US04 | Ước tính nhanh theo diện tích, số tầng, móng, mái | Must | 5 | 1 | Xong |
| US05 | Chia công trình thành hạng mục | Must | 2 | 2 | Xong |
| US06 | Nhập kích thước móng, cột, dầm, sàn, tường | Must | 8 | 2 | Xong |
| US07 | Tự tính khối lượng và vật tư từng cấu kiện | Must | 8 | 2 | Xong |
| US08 | Nhân bản cấu kiện, sao chép cả tầng | Should | 3 | 2 | Xong |
| US09 | Tổng hợp vật tư có hao hụt | Must | 5 | 3 | Xong |
| US10 | Tổng chi phí và biểu đồ tỷ lệ | Must | 5 | 3 | Xong |
| US11 | Xuất Excel danh sách vật tư | Should | 3 | 3 | Xong |
| US12 | Xuất PDF báo giá | Should | 3 | 3 | Xong |
| ~~US13~~ | ~~Cài app (PWA) lên điện thoại~~ | – | – | – | **Bỏ khỏi phạm vi** (13/12/2026): chỉ làm ứng dụng web trên máy tính |
| ~~US14~~ | ~~So sánh ước tính nhanh với tính chi tiết~~ | – | – | – | **Bỏ khỏi phạm vi** (30/12/2026) |
| US15 | Nhập vật tư đã mua, cảnh báo vượt dự trù | Could | 5 | 4 | Chưa làm |
| US16 | Quên mật khẩu: admin đặt lại, người dùng tự đổi mật khẩu | Should | 3 | 4 | Xong |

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
- [x] US03 Dữ liệu nền: sửa hao hụt (R5), thêm giá theo ngày (R6), sửa định mức, hệ số, đơn giá/m², tham số
- [x] US04 Ước tính nhanh: tự tính lại khi đổi thông số, có phần phụ (sân, ban công, tum) và dự phòng
- [x] Giao diện React + Ant Design, responsive, PWA (manifest, service worker, icon)
- [x] 25 test tự động (unit + API) đều đạt
- [x] Làm lại giao diện theo góp ý: màu cam đất, font Be Vietnam Pro, ô nhập bo tròn; trang đăng nhập và đăng ký riêng (bố cục chia đôi trên máy tính, một cột trên điện thoại, khẩu hiệu "Tính đúng vật tư, báo đúng giá")
- [x] Đăng ký thêm số điện thoại, tỉnh/thành; đăng nhập bằng email hoặc số điện thoại; mật khẩu ít nhất 8 ký tự có chữ và số
- [ ] Sprint Review: chủ thầu dùng thử bản demo 1, ghi lại góp ý

**Retrospective:** _(ghi sau Sprint Review)_

## Sprint 2 – Tính chi tiết theo cấu kiện

**Mục tiêu:** nhập cấu kiện từ bản vẽ và tự tính khối lượng, vật tư.

- [x] US05 Hạng mục: thêm, đổi tên, xóa, sắp theo thứ tự
- [x] US06 Form cấu kiện theo loại: móng, cột, dầm, sàn, tường, hoàn thiện (tiết diện nhập bằng cm, chiều dài bằng m)
- [x] US07 Module tính toán `khoiLuong.js`: khối lượng bê tông / xây / hoàn thiện, ván khuôn, cốt thép theo hàm lượng; nhân định mức ra vật tư; cộng dồn theo hạng mục và cả công trình
- [x] US08 Nhân bản cấu kiện, sao chép cả hạng mục (tầng 2 giống tầng 1)
- [x] R3, R4 kiểm tra ở máy chủ; công tác phải đúng loại cấu kiện; R7 chặn sửa công trình đã hoàn thành
- [x] Đối chiếu ví dụ tính tay: 12 cột 22×22, cao 3,6 m, M250 → 2,09 m³ bê tông, 777,8 kg xi măng (372 kg/m³ theo Thông tư 38/2026)
- [x] 48 test tự động đều đạt (thêm 14 unit test tính khối lượng, 8 test API)
- [ ] Nhập thử công trình thật của chủ thầu khi có bản vẽ kết cấu (dùng ở Sprint 4)
- [ ] Sprint Review với chủ thầu

**Retrospective:** _(ghi sau Sprint Review)_

### Bổ sung Sprint 2 – Dữ liệu theo văn bản Bộ Xây dựng và giá theo khu vực (07/11/2026)

- [x] Định mức, cấp phối, hao hụt theo **Phụ lục VII Thông tư 38/2026/TT-BXD** (thay văn bản 1784/BXD-VP năm 2007); đánh dấu công tác trát, láng, lát đã gồm hao hụt
- [x] Danh mục **34 tỉnh, thành** (địa giới từ 01/7/2025), mỗi tỉnh có "Toàn tỉnh" và khu vực con theo công bố giá của Sở Xây dựng
- [x] Hai loại giá: **công bố** (bắt buộc số văn bản) và **thực tế**; khu vực chưa có giá riêng dùng giá toàn tỉnh
- [x] Giá thật Ninh Bình khu vực 5, 6 (Nam Định cũ) từ công bố **11452/CB-SXD** tháng 9/2026
- [x] Nhập cả bảng giá từ file CSV (Excel), tải file mẫu; một dòng sai thì không lưu dòng nào
- [x] Công trình chọn khu vực và nguồn giá (dùng ở Sprint 3 khi tính tiền)
- [x] **Phân quyền:** định mức của Bộ, hao hụt, giá công bố, hệ số, đơn giá/m² mặc định và tham số dùng chung chỉ admin sửa được (kiểm tra ở backend, trả 403)
- [x] **Định mức riêng** của từng chủ thầu: chỉ áp dụng cho công trình của người đó, có nút "Về định mức của Bộ", màn hình bóc tách báo rõ khi đang dùng; bỏ cột "Xác nhận"
- [x] **Giá thực tế** thuộc riêng người nhập; giá công bố dùng chung
- [x] 61 test tự động đều đạt
- [x] Định mức xi măng: theo Thông tư 38/2026 (M250 = 372 kg/m³ ở độ sụt 6÷8 cm); số của chủ thầu chỉ để tham khảo
- [x] Thêm móng bè hệ số 35% (số của chủ thầu, tham khảo; chưa tìm thấy văn bản Bộ Xây dựng quy định hệ số này)

## Sprint 3 – Chi phí và xuất báo giá

**Mục tiêu:** từ vật tư đã bóc tách ra được danh sách cần mua, thành tiền, tổng chi phí; xuất được Excel và PDF.

**Thay đổi phạm vi (13/12/2026):** bỏ US13 (PWA). App là ứng dụng web thuần, chạy trên máy tính; đã gỡ `vite-plugin-pwa` và icon PWA.

### Chuẩn bị
- [ ] Commit tài liệu ôn tập và bản sửa test (định mức theo Thông tư 38)
- [ ] Thêm test: không cho chuyển "đang thi công → nháp" (R7)

### US09 – Tổng hợp vật tư có hao hụt
*Là chủ thầu, tôi muốn biết số vật tư **cần mua** (đã cộng hao hụt, quy ra bao/đơn vị mua) để đặt hàng đúng, không thiếu không thừa.*

Tiêu chí chấp nhận:
- [x] Số cần mua = số theo định mức × (1 + tỷ lệ hao hụt của vật tư) – lấy `vat_tu.ty_le_hao_hut` (Thông tư 38)
- [x] Công tác **đã gồm hao hụt** (`dinh_muc.da_gom_hao_hut = 1`, ví dụ trát, láng, lát) thì không cộng thêm
- [x] Bê tông đổ tại chỗ cộng thêm hao hụt vữa bê tông (`tham_so.HAO_HUT_VUA_BE_TONG` = 2,5%)
- [x] Quy ra đơn vị mua và **làm tròn lên**: xi măng theo bao 50 kg (`don_vi_mua`, `he_so_mua`)
- [x] Bảng vật tư (hạng mục và cả công trình) có cột: theo định mức, hao hụt, cần mua, đơn vị mua
- [x] Unit test đối chiếu ví dụ tính tay (12 cột M250 → 805,2 kg → 17 bao; tường → 7262 viên) và test API

### US10 – Tổng chi phí và biểu đồ tỷ lệ
*Là chủ thầu, tôi muốn biết công trình **hết bao nhiêu tiền** và tiền tập trung ở đâu, để báo giá cho khách.*

Tiêu chí chấp nhận:
- [x] Đơn giá lấy theo **khu vực** và **nguồn giá** của công trình: giá thực tế của chủ thầu → giá công bố của khu vực → giá "Toàn tỉnh"; lấy giá mới nhất có ngày áp dụng không sau hôm nay
- [x] Thành tiền từng vật tư = số cần mua × đơn giá
- [x] Vật tư **chưa có giá** được báo rõ, không âm thầm tính là 0
- [x] Công trình chưa chọn khu vực thì nhắc chọn khu vực
- [x] Tổng chi phí = vật tư + nhân công + dự phòng (`tham_so.DU_PHONG` = 10%); nhân công = `tham_so.NHAN_CONG_M2` × diện tích sàn × số tầng
- [x] Biểu đồ tỷ lệ chi phí theo vật tư và theo hạng mục
- [x] Test API cho phần tính tiền

### US11 – Xuất Excel danh sách vật tư
*Là chủ thầu, tôi muốn tải danh sách vật tư cần mua về Excel để gửi cửa hàng vật liệu.*

Tiêu chí chấp nhận:
- [x] Nút "Xuất Excel" trong tab Chi tiết theo cấu kiện
- [x] File gồm: tên công trình, khu vực, ngày lập; bảng vật tư (tên, quy cách, số lượng cần mua, đơn vị mua, đơn giá, thành tiền) và dòng tổng
- [x] Mở bằng Excel hiển thị đúng tiếng Việt
- [x] Định dạng file: **.xlsx** (in đậm, định dạng tiền, giữ tiếng Việt; CSV không làm được)

### US12 – Xuất PDF báo giá
*Là chủ thầu, tôi muốn có bản báo giá PDF để gửi khách.*

Tiêu chí chấp nhận:
- [x] Nút "Báo giá PDF" mở bản in gồm: thông tin công trình, chủ nhà, khu vực, ngày lập; bảng chi phí; nhân công, dự phòng, tổng tiền (có số tiền bằng chữ)
- [x] Bản in ẩn menu, nút bấm; vừa khổ A4; tiếng Việt đúng
- [x] Lưu thành PDF bằng chức năng In của trình duyệt

### Kết thúc Sprint
- [x] Toàn bộ test đạt, build frontend thành công
- [ ] Cập nhật bảng Product Backlog, gộp `sprint-3` vào `main`, đẩy lên GitHub

**Sprint Review:** cho chủ thầu xem báo giá của một công trình thật.

**Retrospective:** _(ghi sau khi kết thúc Sprint)_

## Sprint 4 – Theo dõi mua vật tư, tài khoản, kiểm chứng

**Mục tiêu:** theo dõi vật tư đã mua so với dự trù khi thi công; xử lý được việc quên mật khẩu; kiểm chứng kết quả với công trình thật.

**Thay đổi phạm vi (30/12/2026):** bỏ US14, thêm US16.

### US16 – Quên mật khẩu, đổi mật khẩu
*Là người dùng quên mật khẩu, tôi muốn nhờ quản trị viên đặt lại để vào lại được tài khoản mà không mất dữ liệu công trình.*

Tiêu chí chấp nhận:
- [x] Admin có trang danh sách tài khoản (họ tên, email, số điện thoại, vai trò) và nút "Đặt lại mật khẩu"; chủ thầu không vào được
- [x] Đặt lại thì máy chủ tạo mật khẩu tạm ngẫu nhiên, chỉ hiện một lần cho admin để admin tự báo cho người dùng (app không gửi email, tin nhắn); CSDL chỉ lưu bản đã băm
- [x] Đăng nhập bằng mật khẩu tạm thì bắt buộc đổi mật khẩu mới trước khi dùng tiếp
- [x] Người dùng tự đổi mật khẩu được trong menu tài khoản, phải nhập đúng mật khẩu cũ
- [x] Trang "Tài khoản của tôi": sửa được họ tên, số điện thoại, email, tỉnh thành; số điện thoại và email không được trùng tài khoản khác
- [x] Đổi hoặc đặt lại mật khẩu thì các phiên đăng nhập cũ hết hiệu lực
- [x] Nâng cấp CSDL đang dùng mà không mất dữ liệu; có test API

### US15 – Nhập vật tư đã mua, cảnh báo vượt dự trù
*Là chủ thầu đang thi công, tôi muốn ghi lại vật tư đã mua để biết đã mua bao nhiêu so với dự trù và phát hiện sớm khi vượt.*

Tiêu chí chấp nhận:
- [ ] Công trình "Đang thi công" ghi được từng lần mua: vật tư, số lượng theo đơn vị mua (bao, viên…), đơn giá, ngày mua, ghi chú; sửa, xóa được
- [ ] Bảng so sánh từng vật tư: dự trù, đã mua, còn lại, phần trăm
- [ ] Cảnh báo khi đã mua vượt dự trù, ghi rõ vượt bao nhiêu
- [ ] Tổng tiền đã mua so với tiền vật tư dự trù
- [ ] Công trình hoàn thành hoặc lưu trữ thì chỉ được xem (R7); có test API

### Kiểm chứng
- [ ] Nhập một công trình thật của chủ thầu, so kết quả với vật tư đã mua thực tế

### Kết thúc Sprint
- [ ] Toàn bộ test đạt, build frontend thành công
- [ ] Cập nhật bảng Product Backlog, gộp `sprint-4` vào `main`, đẩy lên GitHub
